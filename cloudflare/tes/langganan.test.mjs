import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { HARI, hariIni, siapkanServer, sisaHari } from "./alat.mjs";

const s = siapkanServer();
const nanti = (hari) => new Date(Date.now() + hari * HARI).toISOString();
const akun = (orang) =>
  s.satu("SELECT plan, status, expired_at, json_extract(metadata_json, '$.paket') AS paket FROM users WHERE id = ?", orang.id);
const saldoLsq = async (orang) => (await s.satu("SELECT COALESCE(SUM(amount), 0) AS n FROM coin_ledger WHERE user_id = ?", orang.id)).n;
const beriLsq = (orang, jumlah) =>
  s.ubah(
    "INSERT INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, created_at) VALUES (?, ?, ?, 'topup', 0, ?, ?)",
    randomUUID(), orang.id, jumlah, randomUUID(), new Date().toISOString(),
  );
const setujui = async (orang, paket, amount, isi = {}) => {
  const admin = await s.admin();
  const kirim = await orang.post("/api/member/payments", { package: { id: paket }, amount, ...isi });
  assert.equal(kirim.status, 201, kirim.teks);
  const jawaban = await admin.patch(`/api/admin/payments/${kirim.data.id}`, { status: "DISETUJUI" });
  assert.equal(jawaban.status, 200, jawaban.teks);
};
const profil = async (orang) => (await orang.get("/api/auth/me")).data.user;

describe("paket aktif", () => {
  test("paket yang tampil mengikuti plan, jenis paket, dan tanggal habis", async () => {
    const kasus = [
      [{ plan: "FREE" }, "FREE"],
      [{ plan: "FREE", paket: "BASIC", habis: nanti(5) }, "BASIC"],
      [{ plan: "PRO", habis: nanti(5) }, "PRO"],
      [{ plan: "PRO", paket: "MAX", habis: nanti(5) }, "MAX"],
      [{ plan: "PRO", paket: "MAX", habis: nanti(-1) }, "FREE"],
      [{ plan: "FREE", paket: "BASIC", habis: nanti(-1) }, "FREE"],
    ];
    for (const [isi, tier] of kasus) assert.equal((await profil(await s.member(isi))).tier, tier, JSON.stringify(isi));
  });

  test("masa aktif yang lewat menurunkan status menjadi GUEST", async () => {
    const orang = await s.member({ habis: nanti(-1) });
    assert.equal((await profil(orang)).status, "GUEST");
    assert.equal((await akun(orang)).status, "GUEST");
  });

  test("batas AI harian mengikuti paket", async () => {
    const batas = async (isi) => (await (await s.member(isi)).get("/api/member/ai/quota")).data;
    const [gratis, pro] = [await batas({ plan: "FREE" }), await batas({ plan: "PRO", habis: nanti(5) })];
    assert.match(JSON.stringify(gratis), /"limit":5\b/);
    assert.match(JSON.stringify(pro), /"limit":50\b/);
  });
});

describe("perpanjang dan pindah paket", () => {
  test("perpanjang paket yang sama menambah ke sisa hari", async () => {
    const orang = await s.member({ plan: "PRO", paket: "PRO", habis: nanti(10) });
    await setujui(orang, "pro-1", 29_000);
    const sisa = sisaHari((await akun(orang)).expired_at);
    assert.ok(sisa > 37.9 && sisa < 41.1, String(sisa));
  });

  test("pindah ke MAX mengonversi sisa PRO sesuai harga", async () => {
    const orang = await s.member({ plan: "PRO", paket: "PRO", habis: nanti(59) });
    await setujui(orang, "max-1", 59_000);
    const { paket, expired_at } = await akun(orang);
    const sisa = sisaHari(expired_at);
    assert.equal(paket, "MAX");
    assert.ok(sisa > 28 + 28.9 && sisa < 31 + 29.1, String(sisa));
  });

  test("Basic tidak memberi hak PRO", async () => {
    const orang = await s.member();
    await setujui(orang, "basic-1", 15_000);
    const { plan, paket } = await akun(orang);
    assert.deepEqual([plan, paket], ["FREE", "BASIC"]);
    assert.equal((await profil(orang)).tier, "BASIC");
  });
});

describe("tukar LSQ jadi langganan", () => {
  const tukar = (orang, isi) => orang.post("/api/member/coins/redeem-pro", isi);

  test("saldo cukup untuk satu kali tukar tidak bisa dipakai dua kali", async () => {
    const orang = await s.member();
    await beriLsq(orang, 30_000);
    const jawaban = await Promise.all([1, 2, 3].map(() => tukar(orang, { tier: "PRO", months: 1 })));
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [200, 409, 409]);
    assert.equal(await saldoLsq(orang), 1_000);
    const { plan, expired_at } = await akun(orang);
    assert.equal(plan, "PRO");
    assert.ok(sisaHari(expired_at) < 31.1);
  });

  test("saldo kurang, harga usang, dan jumlah bulan salah ditolak", async () => {
    const orang = await s.member();
    await beriLsq(orang, 28_999);
    assert.equal((await tukar(orang, { tier: "PRO", months: 1 })).status, 409);
    await beriLsq(orang, 100_000);
    assert.equal((await tukar(orang, { tier: "PRO", months: 1, price: 15_000 })).status, 409);
    assert.equal((await tukar(orang, { tier: "PRO", months: 0 })).status, 400);
    assert.equal((await tukar(orang, { tier: "PRO", months: 13 })).status, 400);
    assert.equal(await saldoLsq(orang), 128_999);
    assert.equal((await akun(orang)).plan, "FREE");
  });

  test("tidak bisa turun paket saat paket di atasnya masih aktif", async () => {
    const orang = await s.member({ plan: "PRO", paket: "MAX", habis: nanti(5) });
    await beriLsq(orang, 100_000);
    assert.equal((await tukar(orang, { tier: "PRO", months: 1 })).status, 409);
    assert.equal(await saldoLsq(orang), 100_000);
  });
});

describe("Langgananku", () => {
  test("dibuat, diubah, dihapus, dan hanya terlihat pemiliknya", async () => {
    const orang = await s.member();
    const lain = await s.member();
    const buat = await orang.post("/api/member/subscriptions", { name: "Netflix", amount: 65_000, anchor_date: hariIni() });
    assert.equal(buat.status, 201, buat.teks);
    const jalur = `/api/member/subscriptions/${buat.data.id}`;
    assert.equal((await orang.put(jalur, { amount: 70_000 })).status, 200);
    assert.equal((await orang.get("/api/member/subscriptions")).data.items[0].amount, 70_000);
    assert.deepEqual((await lain.get("/api/member/subscriptions")).data.items, []);
    assert.equal((await lain.put(jalur, { amount: 1 })).status, 404);
    assert.equal((await lain.hapus(jalur)).status, 404);
    assert.equal((await orang.hapus(jalur)).status, 200);
    assert.deepEqual((await orang.get("/api/member/subscriptions")).data.items, []);
  });
});

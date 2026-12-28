import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { siapkanServer, sisaHari } from "./alat.mjs";

const s = siapkanServer();
const kirimTiket = (orang, paket, amount, isi = {}) => orang.post("/api/member/payments", { package: { id: paket }, amount, method: "Transfer", ...isi });
const tiketBaru = async (orang, paket = "pro-1", amount = 29_000) => {
  const jawaban = await kirimTiket(orang, paket, amount);
  assert.equal(jawaban.status, 201, jawaban.teks);
  return jawaban.data.id;
};
const atur = (admin, id, status) => admin.patch(`/api/admin/payments/${id}`, { status });
const akun = (orang) =>
  s.satu("SELECT plan, status, expired_at, json_extract(metadata_json, '$.paket') AS paket FROM users WHERE id = ?", orang.id);
const lsq = async (orang) => (await s.satu("SELECT COALESCE(SUM(amount), 0) AS n FROM coin_ledger WHERE user_id = ?", orang.id)).n;
const statusTiket = async (id) => (await s.satu("SELECT status FROM payments WHERE id = ?", id)).status;

describe("mengirim pembayaran", () => {
  test("durasi, paket, dan identitas diambil dari server, bukan dari kiriman", async () => {
    const orang = await s.member();
    const { data } = await orang.post("/api/member/payments", {
      package: { id: "pro-1", durationMonths: 1200, tier: "MAX", price: 1 },
      amount: 29_000,
      user_id: "orang-lain",
      user_email: "palsu@tes.id",
      status: "DISETUJUI",
    });
    const tiket = await s.satu("SELECT * FROM payments WHERE id = ?", data.id);
    const paket = JSON.parse(tiket.package_json);
    assert.equal(tiket.user_id, orang.id);
    assert.equal(tiket.user_email, orang.email);
    assert.equal(tiket.status, "MENUNGGU");
    assert.deepEqual([paket.tier, paket.durationMonths, paket.expectedPrice, paket.bonus], ["PRO", 1, 29_000, 2_900]);
    assert.equal((await akun(orang)).plan, "FREE");
  });

  test("paket tidak dikenal, nominal salah, dan bukti milik orang lain ditolak", async () => {
    const orang = await s.member();
    assert.equal((await kirimTiket(orang, "tidak-ada", 29_000)).status, 400);
    assert.equal((await kirimTiket(orang, "pro-1", 0)).status, 400);
    assert.equal((await kirimTiket(orang, "pro-1", -29_000)).status, 400);
    assert.equal((await kirimTiket(orang, "pro-1", 29_000, { proof_id: crypto.randomUUID() })).status, 400);
    assert.equal((await kirimTiket(orang, "pro-1", 29_000, { proof_image_url: "https://jahat.example/a.png" })).status, 400);
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM payments WHERE user_id = ?", orang.id)).n, 0);
  });

  test("paling banyak lima tiket menunggu", async () => {
    const orang = await s.member();
    for (let i = 0; i < 5; i++) await tiketBaru(orang);
    assert.equal((await kirimTiket(orang, "pro-1", 29_000)).status, 429);
  });
});

describe("persetujuan admin", () => {
  test("menyetujui mengaktifkan paket sebulan dan memberi bonus sekali", async () => {
    const admin = await s.admin();
    const orang = await s.member({ status: "GUEST", habis: "2020-01-01T00:00:00.000Z" });
    const id = await tiketBaru(orang);
    const jawaban = await Promise.all(Array.from({ length: 6 }, () => atur(admin, id, "DISETUJUI")));
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [200, 409, 409, 409, 409, 409]);
    const { plan, status, paket, expired_at } = await akun(orang);
    assert.deepEqual([plan, status, paket], ["PRO", "AKTIF", "PRO"]);
    assert.ok(sisaHari(expired_at) > 27 && sisaHari(expired_at) < 31.1, expired_at);
    assert.equal(await lsq(orang), 2_900);
  });

  test("tiket yang sudah disetujui tidak bisa ditolak atau disetujui lagi", async () => {
    const admin = await s.admin();
    const orang = await s.member();
    const id = await tiketBaru(orang);
    assert.equal((await atur(admin, id, "DISETUJUI")).status, 200);
    const sesudah = await akun(orang);
    for (const status of ["DITOLAK", "DISETUJUI", "MENUNGGU"]) assert.equal((await atur(admin, id, status)).status, 409);
    assert.deepEqual(await akun(orang), sesudah);
    assert.equal(await statusTiket(id), "DISETUJUI");
  });

  test("menolak tidak mengubah paket", async () => {
    const admin = await s.admin();
    const orang = await s.member();
    const sebelum = await akun(orang);
    const id = await tiketBaru(orang);
    assert.equal((await atur(admin, id, "DITOLAK")).status, 200);
    assert.deepEqual(await akun(orang), sebelum);
    assert.equal(await lsq(orang), 0);
    assert.equal((await atur(admin, id, "ASAL")).status, 400);
  });

  test("membatalkan mengembalikan paket lama dan menarik bonus, sekali saja", async () => {
    const admin = await s.admin();
    const orang = await s.member({ status: "GUEST", habis: "2020-01-01T00:00:00.000Z" });
    const sebelum = await akun(orang);
    const id = await tiketBaru(orang);
    await atur(admin, id, "DISETUJUI");
    const jawaban = await Promise.all([1, 2, 3].map(() => admin.post(`/api/admin/payments/${id}/batalkan`, { alasan: "uang belum masuk" })));
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [200, 409, 409]);
    assert.deepEqual(await akun(orang), sebelum);
    assert.equal(await lsq(orang), 0);
    assert.equal(await statusTiket(id), "DIBATALKAN");
    assert.equal((await atur(admin, id, "DISETUJUI")).status, 409);
  });

  test("member biasa tidak bisa menyetujui, membatalkan, atau melihat pembayaran", async () => {
    const orang = await s.member();
    const id = await tiketBaru(orang);
    assert.equal((await atur(orang, id, "DISETUJUI")).status, 403);
    assert.equal((await orang.post(`/api/admin/payments/${id}/batalkan`)).status, 403);
    assert.equal((await orang.get("/api/admin/payments")).status, 403);
    assert.equal((await orang.get(`/api/admin/payments/${id}/bukti`)).status, 403);
    assert.equal(await statusTiket(id), "MENUNGGU");
  });
});

describe("top up LSQ", () => {
  test("koin masuk sekali dan tercatat sebagai pengeluaran di rekening asal", async () => {
    const admin = await s.admin();
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    const jawaban = await kirimTiket(orang, "koin-25", 25_000, { account_id: rekening });
    assert.equal(jawaban.status, 201, jawaban.teks);
    await Promise.all([1, 2, 3].map(() => atur(admin, jawaban.data.id, "DISETUJUI")));
    assert.equal(await lsq(orang), 25_000);
    assert.equal(await s.saldo(rekening), 75_000);
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM transactions WHERE user_id = ?", orang.id)).n, 1);
    assert.equal((await akun(orang)).plan, "FREE");
  });
});

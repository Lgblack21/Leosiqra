import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Response } from "miniflare";
import { FOTO, hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer({ OPENROUTER_API_KEY: "kunci-ai-palsu" });
const CHAT = "https://openrouter.ai/api/v1/chat/completions";
const MAKAN = "/api/member/meals";
const SEHAT = "/api/member/health";
const PIRING = {
  is_food: true, name: "Nasi <b>goreng</b>", emoji: "🍳", price_idr: 18_200, score: 4, tip: "Tambah sayur",
  items: [{ name: "Nasi", portion: "1 piring", kcal: 300, protein: 6.04, carbs: 60, fat: 2 }, { name: "Telur", kcal: 90, protein: 7, carbs: 1, fat: 6 }],
};
let panggilan = 0;
const jawab = (isi, status = 200) => {
  s.palsu[CHAT] = () => {
    panggilan++;
    return status === 200 ? Response.json({ choices: [{ message: { content: JSON.stringify(isi) } }] }) : new Response("rusak", { status });
  };
};
beforeEach(() => {
  panggilan = 0;
  jawab(PIRING);
});

const member = async (pilihan) => {
  const orang = await s.member(pilihan);
  for (const jenis of ["ai", "kesehatan"]) assert.equal((await orang.post("/api/member/izin", { jenis, setuju: true })).status, 200);
  return orang;
};
const lsq = async (orang) => (await s.satu("SELECT COALESCE(SUM(amount), 0) AS n FROM coin_ledger WHERE user_id = ?", orang.id)).n;
const beriLsq = (orang, jumlah) =>
  s.ubah(
    "INSERT INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, created_at) VALUES (?, ?, ?, 'topup', 0, ?, ?)",
    randomUUID(), orang.id, jumlah, randomUUID(), new Date().toISOString(),
  );
const kirim = (orang, jalur, isi) => orang.post(jalur, { request_id: randomUUID(), ...isi });
const transaksi = (orang) => s.baris("SELECT type, amount, category, sub_category, related_type, date FROM transactions WHERE user_id = ?", orang.id);
const dibuat = (jawaban) => {
  assert.equal(jawaban.status, 201, jawaban.teks);
  return jawaban.data.id;
};

describe("analisis makanan", () => {
  test("gratis sekali sehari, lalu 200 LSQ, lalu ditolak", async () => {
    const orang = await member();
    await beriLsq(orang, 200);
    const analisis = () => orang.post(`${MAKAN}/analyze`, { text: "nasi goreng telur" });
    const { data } = await analisis();
    assert.deepEqual([data.name, data.kcal, data.protein, data.price_estimate, data.charged], ["Nasi b goreng /b", 390, 13, 18_000, "free"]);
    const bayar = await Promise.all([analisis(), analisis()]);
    assert.deepEqual(bayar.map((j) => j.status).sort(), [200, 402]);
    assert.equal(bayar.find((j) => j.status === 200).data.price, 200);
    assert.deepEqual([await lsq(orang), panggilan], [0, 2]);
  });

  test("jatah dan LSQ kembali kalau AI gagal, tapi terpakai kalau bukan makanan", async () => {
    const orang = await member();
    await beriLsq(orang, 200);
    const analisis = (isi = { imageBase64: FOTO }) => orang.post(`${MAKAN}/analyze`, isi);
    const sisa = async () => [(await orang.get(MAKAN)).data.ai.used, await lsq(orang)];
    jawab({}, 500);
    const rusak = await analisis();
    assert.equal(rusak.status, 503);
    assert.ok(!/OpenRouter|rusak/.test(rusak.teks));
    assert.equal((await analisis({ text: "a" })).status, 400);
    assert.deepEqual(await sisa(), [0, 200]);
    jawab({ is_food: false, name: "", items: [] });
    assert.equal((await analisis()).status, 422);
    assert.deepEqual(await sisa(), [1, 200]);
    jawab({}, 500);
    await analisis();
    assert.deepEqual(await sisa(), [1, 200]);
    jawab({ is_food: false });
    await analisis();
    assert.deepEqual(await sisa(), [1, 0]);
  });
});

describe("catatan makan", () => {
  test("memotong saldo sekali walau dikirim dua kali", async () => {
    const orang = await member();
    const rekening = await s.rekening(orang, 100_000);
    const isi = { request_id: randomUUID(), name: "Kopi susu", time: "16:00", kcal: 180, price: 22_000, record_expense: true, account_id: rekening, photoBase64: FOTO };
    const jawaban = await Promise.all([orang.post(MAKAN, isi), orang.post(MAKAN, isi)]);
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [200, 201]);
    assert.equal(await s.saldo(rekening), 78_000);
    assert.deepEqual(await transaksi(orang), [
      { type: "pengeluaran", amount: 22_000, category: "Makanan & Minuman", sub_category: "Jajan & Kopi", related_type: "meal", date: hariIni() },
    ]);
    const { data } = await orang.get(MAKAN);
    assert.deepEqual([data.items.length, data.items[0].slot, data.items[0].recorded, data.items[0].has_photo, data.foodSpendWeek, data.streak], [1, "camilan", 1, 1, 22_000, 1]);
    assert.equal((await orang.get(`${MAKAN}/${isi.request_id}/photo`)).header.get("content-type"), "image/png");
    assert.equal((await orang.hapus(`${MAKAN}/${isi.request_id}`)).data.tx_kept, true);
    assert.equal(await s.saldo(rekening), 78_000);
    assert.equal((await orang.get(`${MAKAN}/${isi.request_id}/photo`)).status, 404);
  });

  test("rekening asing, foto palsu, dan catatan orang lain ditolak", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const [punyaAsing, dolar] = await Promise.all([s.rekening(asing), s.rekening(orang, 100, "USD")]);
    const catat = (isi) => kirim(orang, MAKAN, { name: "Bakso", ...isi });
    const hasil = await Promise.all([
      catat({ price: 1000, record_expense: true, account_id: punyaAsing }),
      catat({ price: 10, record_expense: true, account_id: dolar }),
      catat({ photoBase64: Buffer.from("<svg onload=1>").toString("base64") }),
      catat({ name: " " }),
      orang.post(MAKAN, { name: "Tanpa nomor" }),
    ]);
    assert.deepEqual(hasil.map((j) => j.status), [400, 400, 400, 400, 400]);
    assert.equal((await orang.get(MAKAN)).data.items.length, 0);
    const id = dibuat(await catat({}));
    assert.deepEqual(
      (await Promise.all([asing.patch(`${MAKAN}/${id}`, { name: "X" }), asing.hapus(`${MAKAN}/${id}`), asing.get(`${MAKAN}/${id}/photo`)])).map((j) => j.status),
      [404, 404, 404],
    );
  });

  test("bisa diubah, dan target kalori dijaga batasnya", async () => {
    const orang = await member();
    const id = dibuat(await kirim(orang, MAKAN, { name: "Bakso", time: "12:00", date: hariIni(-1) }));
    const ubah = (isi) => orang.patch(`${MAKAN}/${id}`, isi);
    assert.equal((await ubah({ name: "Bakso urat", kcal: 420.4, slot: "malam", time: "19:30" })).status, 200);
    assert.deepEqual((await Promise.all([ubah({}), ubah({ kcal: -1 }), ubah({ slot: "sahur" }), ubah({ time: "25:00" })])).map((j) => j.status), [400, 400, 400, 400]);
    const [catatan] = (await orang.get(`${MAKAN}?date=${hariIni(-1)}`)).data.items;
    assert.deepEqual([catatan.name, catatan.kcal, catatan.slot, catatan.time], ["Bakso urat", 420, "malam", "19:30"]);
    assert.equal((await orang.put(`${MAKAN}/target`, { kcal: 1800 })).status, 200);
    assert.equal((await orang.put(`${MAKAN}/target`, { kcal: 500 })).status, 400);
    assert.equal((await orang.get(MAKAN)).data.target, 1800);
  });
});

describe("biaya dan cek kesehatan", () => {
  test("biaya kesehatan memotong saldo sekali dan masuk ringkasan setahun", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const [rekening, punyaAsing] = await Promise.all([s.rekening(orang, 500_000), s.rekening(asing)]);
    const isi = { request_id: randomUUID(), amount: 150_000, sub: "Dokter", account_id: rekening };
    await Promise.all([orang.post(`${SEHAT}/costs`, isi), orang.post(`${SEHAT}/costs`, isi)]);
    dibuat(await kirim(orang, `${SEHAT}/costs`, { amount: 50_000, sub: "Karangan", account_id: rekening }));
    assert.equal(await s.saldo(rekening), 300_000);
    assert.equal((await kirim(orang, `${SEHAT}/costs`, { amount: 1000, account_id: punyaAsing })).status, 400);
    assert.equal((await kirim(orang, `${SEHAT}/costs`, { amount: 0, account_id: rekening })).status, 400);
    const { costs } = (await orang.get(`${SEHAT}/summary`)).data;
    assert.deepEqual([costs.total, costs.bySub], [200_000, [{ sub: "Dokter", total: 150_000 }, { sub: "Lainnya", total: 50_000 }]]);
  });

  test("hasil cek hanya menyimpan angka wajar dan biayanya sekali", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const rekening = await s.rekening(orang, 100_000);
    const isi = { request_id: randomUUID(), item_key: "tekanan-darah", label: "Tensi", date: hariIni(), cost: 25_000, account_id: rekening, results: { sis: 120, dia: 999, karangan: 1 } };
    const jawaban = await Promise.all([orang.post(`${SEHAT}/checks`, isi), orang.post(`${SEHAT}/checks`, isi)]);
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [200, 201]);
    assert.equal(await s.saldo(rekening), 75_000);
    const { records } = (await orang.get(`${SEHAT}/checks`)).data;
    assert.deepEqual(records.map((r) => [r.item_key, r.results, r.recorded]), [["tekanan-darah", { sis: 120 }, 1]]);
    assert.equal((await kirim(orang, `${SEHAT}/checks`, { item_key: "gula-darah", date: hariIni(1) })).status, 400);
    assert.equal((await asing.hapus(`${SEHAT}/checks/${isi.request_id}`)).status, 404);
    assert.equal((await orang.hapus(`${SEHAT}/checks/${isi.request_id}`)).data.tx_kept, true);
    assert.equal((await orang.put(`${SEHAT}/profile`, { birth_year: 1800, sex: "l" })).status, 400);
    await orang.put(`${SEHAT}/profile`, { birth_year: 1990, sex: "l", catin: true });
    assert.deepEqual((await orang.get(`${SEHAT}/checks`)).data.profile, { birthYear: 1990, sex: "l", catin: true });
  });
});

describe("asuransi", () => {
  const polis = async (orang, isi = {}) =>
    dibuat(await orang.post(`${SEHAT}/policies`, { insurer_name: "Asuransi Tes", kind: "kesehatan", period: "bulanan", premium: 200_000, ...isi }));
  const jatuhTempo = async (id) => (await s.satu("SELECT next_due FROM health_policies WHERE id = ?", id)).next_due;

  test("bayar premi memotong saldo sekali dan memajukan jatuh tempo", async () => {
    const orang = await member();
    const rekening = await s.rekening(orang, 1_000_000);
    const id = await polis(orang, { next_due: "2027-01-31" });
    const bayar = (request_id = randomUUID()) => orang.post(`${SEHAT}/policies/${id}/pay`, { request_id, account_id: rekening });
    const nomor = randomUUID();
    await Promise.all([bayar(nomor), bayar(nomor)]);
    assert.equal(await s.saldo(rekening), 800_000);
    assert.equal(await jatuhTempo(id), "2027-02-28");
    const dua = await Promise.all([bayar(), bayar()]);
    assert.deepEqual(dua.map((j) => j.status).sort(), [200, 201]);
    assert.equal(await jatuhTempo(id), "2027-03-31");
    assert.equal(await s.saldo(rekening), 600_000);
    assert.deepEqual((await transaksi(orang)).map((t) => [t.category, t.sub_category, t.related_type]), Array(2).fill(["Kesehatan", "Asuransi", "health_premium"]));
  });

  test("polis divalidasi dan milik sendiri, klaim lepas saat polis dihapus", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const id = await polis(orang);
    const salah = [{ insurer_name: "" }, { kind: "karangan" }, { premium: -1 }, { next_due: "2026-02-31" }, { account_id: await s.rekening(asing) }];
    for (const isi of salah) {
      assert.equal((await orang.post(`${SEHAT}/policies`, { insurer_name: "X", kind: "jiwa", ...isi })).status, 400);
      assert.equal((await orang.patch(`${SEHAT}/policies/${id}`, isi)).status, 400);
    }
    assert.equal((await orang.patch(`${SEHAT}/policies/${id}`, { product: "Gold" })).status, 200);
    const klaim = dibuat(await orang.post(`${SEHAT}/claims`, { title: "Rawat inap", amount: 100_000, policy_id: id }));
    assert.deepEqual(
      (await Promise.all([
        asing.patch(`${SEHAT}/policies/${id}`, { product: "X" }), asing.hapus(`${SEHAT}/policies/${id}`), asing.post(`${SEHAT}/policies/${id}/pay`),
        asing.patch(`${SEHAT}/claims/${klaim}`, { status: "cair" }), asing.hapus(`${SEHAT}/claims/${klaim}`),
        asing.post(`${SEHAT}/claims`, { title: "X", amount: 1, policy_id: id }),
      ])).map((j) => j.status),
      [404, 404, 404, 404, 404, 400],
    );
    assert.equal((await orang.get(`${SEHAT}/summary`)).data.claims[0].insurer_name, "Asuransi Tes");
    await orang.hapus(`${SEHAT}/policies/${id}`);
    const { policies, claims } = (await orang.get(`${SEHAT}/summary`)).data;
    assert.deepEqual([policies.length, claims.map((k) => [k.id, k.policy_id])], [0, [[klaim, null]]]);
  });

  test("klaim cair menambah saldo sekali sesuai nominal yang disetujui", async () => {
    const orang = await member();
    const rekening = await s.rekening(orang, 0);
    const id = dibuat(await orang.post(`${SEHAT}/claims`, { title: "Rawat inap", amount: 1_000_000 }));
    const ubah = (isi) => orang.patch(`${SEHAT}/claims/${id}`, isi);
    assert.equal((await ubah({ status: "karangan" })).status, 400);
    await ubah({ status: "disetujui", approved_amount: 750_000 });
    await Promise.all([ubah({ status: "cair", account_id: rekening }), ubah({ status: "cair", account_id: rekening })]);
    await ubah({ status: "cair", account_id: rekening });
    assert.equal(await s.saldo(rekening), 750_000);
    assert.deepEqual((await transaksi(orang)).map((t) => [t.type, t.amount, t.category]), [["pemasukan", 750_000, "Klaim Asuransi"]]);
    const [klaim] = (await orang.get(`${SEHAT}/summary`)).data.claims;
    assert.deepEqual([klaim.status, klaim.paid_at, klaim.recorded], ["cair", hariIni(), 1]);
  });
});

describe("pengingat harian", () => {
  const harian = async () => {
    await Promise.all([s.cron("0 3 * * *"), s.cron("0 3 * * *")]);
    await s.cron("0 3 * * *");
  };
  const notif = (orang, url) => s.baris("SELECT title, body FROM notifications WHERE user_id = ? AND url = ?", orang.id, url);

  test("premi, klaim, dan cek tahunan diingatkan sekali; yang dimatikan tidak", async () => {
    const [orang, senyap, beku] = await Promise.all([member(), member(), member()]);
    await s.ubah("UPDATE users SET metadata_json = json_set(metadata_json, '$.prefs', json('{\"notify\":{\"bills\":false}}')) WHERE id = ?", senyap.id);
    for (const siapa of [orang, senyap, beku]) {
      dibuat(await siapa.post(`${SEHAT}/policies`, { insurer_name: "Asuransi Tes", kind: "jiwa", premium: 200_000, next_due: hariIni(3) }));
      dibuat(await siapa.post(`${SEHAT}/policies`, { insurer_name: "Lain", kind: "jiwa", next_due: hariIni(2) }));
      dibuat(await siapa.post(`${SEHAT}/claims`, { title: "Rawat inap", amount: 1, submitted_at: hariIni(-14) }));
      dibuat(await siapa.post(`${SEHAT}/claims`, { title: "Baru", amount: 1, submitted_at: hariIni(-13) }));
      dibuat(await kirim(siapa, `${SEHAT}/checks`, { item_key: "tekanan-darah", date: hariIni(-360), free: true }));
      dibuat(await kirim(siapa, `${SEHAT}/checks`, { item_key: "vaksin:flu", date: hariIni(-360), free: true }));
      dibuat(await kirim(siapa, `${SEHAT}/checks`, { item_key: "gula-darah", date: hariIni(-360), free: true }));
      dibuat(await kirim(siapa, `${SEHAT}/checks`, { item_key: "gula-darah", date: hariIni(-30), free: true }));
    }
    await s.ubah("UPDATE users SET status = 'NONAKTIF' WHERE id = ?", beku.id);
    await harian();
    const asuransi = (await notif(orang, "/sehat#asuransi")).map((n) => n.title.replace(/\s/g, " ")).sort();
    assert.deepEqual(asuransi, ['📋 Klaim "Rawat inap" belum ada kabar', "🛡️ Premi Asuransi Tes Rp 200.000 — 3 hari lagi"].sort());
    const cek = await notif(orang, "/sehat#cek");
    assert.equal(cek.length, 1);
    assert.match(cek[0].body, /^1 cek kesehatan/);
    for (const siapa of [senyap, beku]) {
      assert.deepEqual([await notif(siapa, "/sehat#asuransi"), await notif(siapa, "/sehat#cek")], [[], []]);
    }
  });
});

test("tanpa izin Data Kesehatan tidak bisa mencatat, dan mencabutnya menghapus catatan", async () => {
  const orang = await s.member();
  const izin = (setuju) => orang.post("/api/member/izin", { jenis: "kesehatan", setuju });
  const catat = async () =>
    (await Promise.all([
      kirim(orang, MAKAN, { name: "Bakso" }),
      orang.post(`${SEHAT}/claims`, { title: "Rawat inap", amount: 1 }),
      orang.post("/api/member/fit/weights", { kg: 70 }),
    ])).map((j) => j.status);
  const jumlah = async () => [
    (await orang.get(MAKAN)).data.items.length,
    (await orang.get(`${SEHAT}/summary`)).data.claims.length,
    (await orang.get("/api/member/fit")).data.weights.length,
  ];
  assert.deepEqual(await catat(), [403, 403, 403]);
  await izin(true);
  assert.deepEqual(await catat(), [201, 201, 201]);
  assert.deepEqual(await jumlah(), [1, 1, 1]);
  await izin(false);
  assert.deepEqual(await catat(), [403, 403, 403]);
  assert.deepEqual(await jumlah(), [0, 0, 0]);
});

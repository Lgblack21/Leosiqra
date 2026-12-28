import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const cepat = (orang, rekening, isi = {}) =>
  orang.post("/api/member/quick-transaction", { type: "pengeluaran", amount: 25_000, category: "Makanan", account_id: rekening, ...isi });
const jumlahTransaksi = async (orang) => (await s.satu("SELECT COUNT(*) AS n FROM transactions WHERE user_id = ?", orang.id)).n;

describe("catat cepat", () => {
  test("pengeluaran memotong saldo dan pemasukan menambah saldo", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    assert.equal((await cepat(orang, rekening)).status, 201);
    assert.equal(await s.saldo(rekening), 75_000);
    assert.equal((await cepat(orang, rekening, { type: "pemasukan", amount: 40_000 })).status, 201);
    assert.equal(await s.saldo(rekening), 115_000);
    const daftar = (await orang.get("/api/member/transactions")).data.items;
    assert.deepEqual(daftar.map((t) => t.amount).sort((a, b) => a - b), [25_000, 40_000]);
  });

  test("tanpa kategori tetap tercatat sebagai Lainnya", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    for (const category of [undefined, " "]) assert.equal((await cepat(orang, rekening, { category })).status, 201);
    assert.deepEqual((await orang.get("/api/member/transactions")).data.items.map((t) => t.category), ["Lainnya", "Lainnya"]);
    assert.equal(await s.saldo(rekening), 50_000);
  });

  test("kiriman yang sama tidak tercatat dua kali", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    const id = randomUUID();
    const jawaban = await Promise.all(Array.from({ length: 5 }, () => cepat(orang, rekening, { id })));
    assert.ok(jawaban.every((j) => j.data.ok && j.data.id === id), jawaban.map((j) => j.teks).join());
    assert.equal((await cepat(orang, rekening, { id })).data.duplicate, true);
    assert.equal(await jumlahTransaksi(orang), 1);
    assert.equal(await s.saldo(rekening), 75_000);
  });

  test("nominal, tanggal, dan rekening yang salah ditolak tanpa mengubah saldo", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    for (const isi of [{ amount: 0 }, { amount: -5 }, { amount: "abc" }, { type: "lainnya" }, { date: hariIni(1) }, { account_id: "" }]) {
      assert.equal((await cepat(orang, rekening, isi)).status, 400, JSON.stringify(isi));
    }
    assert.equal((await cepat(orang, randomUUID())).status, 404);
    assert.equal(await s.saldo(rekening), 100_000);
    assert.equal(await jumlahTransaksi(orang), 0);
  });

  test("mata uang asing disimpan dengan nilai rupiahnya", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100, "USD");
    const { data } = await cepat(orang, rekening, { amount: 10 });
    assert.deepEqual(await s.satu("SELECT amount, amount_idr, currency FROM transactions WHERE id = ?", data.id), {
      amount: 10,
      amount_idr: 160_000,
      currency: "USD",
    });
    assert.equal(await s.saldo(rekening), 90);
  });
});

describe("transaksi lengkap", () => {
  const buat = (orang, isi) => orang.post("/api/member/transactions", { type: "pengeluaran", amount: 10_000, category: "Makanan", date: hariIni(), ...isi });

  test("dibuat, diubah, lalu dihapus dengan saldo kembali", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    const { data } = await cepat(orang, rekening);
    assert.equal((await orang.put(`/api/member/transactions/${data.id}`, { note: "makan siang", tags: ["kantor"] })).status, 200);
    const baris = await s.satu("SELECT note, payload_json FROM transactions WHERE id = ?", data.id);
    assert.equal(baris.note, "makan siang");
    assert.deepEqual(JSON.parse(baris.payload_json).tags, ["kantor"]);
    assert.equal((await orang.hapus(`/api/member/transactions/${data.id}?reverse=1`)).status, 200);
    assert.equal(await s.saldo(rekening), 100_000);
    assert.equal((await orang.hapus(`/api/member/transactions/${data.id}?reverse=1`)).status, 404);
    assert.equal(await s.saldo(rekening), 100_000);
  });

  test("dua permintaan hapus bersamaan hanya mengembalikan saldo sekali", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    const { data } = await cepat(orang, rekening);
    await Promise.all([1, 2, 3].map(() => orang.hapus(`/api/member/transactions/${data.id}?reverse=1`)));
    assert.equal(await s.saldo(rekening), 100_000);
  });

  test("isian wajib diperiksa", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang);
    assert.equal((await buat(orang, { account_id: rekening })).status, 201);
    assert.equal((await buat(orang, { account_id: rekening, category: undefined })).status, 400);
    assert.equal((await buat(orang, { account_id: undefined })).status, 400);
    assert.equal((await buat(orang, { account_id: rekening, date: undefined })).status, 400);
    assert.equal((await buat(orang, { account_id: rekening, amount: 0 })).status, 400);
  });

  test("piutang memotong saldo, nominalnya terkunci, dan hapus mengembalikannya", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    const { data } = await buat(orang, { type: "debt", category: "Piutang", amount: 30_000, account_id: rekening, apply_balance: true });
    assert.equal(data.balance_applied, true);
    assert.equal(await s.saldo(rekening), 70_000);
    assert.equal((await orang.put(`/api/member/transactions/${data.id}`, { amount: 1 })).status, 409);
    await orang.hapus(`/api/member/transactions/${data.id}?reverse=1`);
    assert.equal(await s.saldo(rekening), 100_000);
  });
});

describe("transfer", () => {
  test("memindahkan saldo sekali walau dikirim dua kali, dan bisa dihapus utuh", async () => {
    const orang = await s.member();
    const asal = await s.rekening(orang, 100_000);
    const tujuan = await s.rekening(orang, 5_000);
    const isi = { from_account_id: asal, to_account_id: tujuan, amount: 20_000, date: hariIni(), id: randomUUID() };
    const [satu] = await Promise.all([orang.post("/api/member/transfer", isi), orang.post("/api/member/transfer", isi)]);
    assert.ok(satu.status < 300, satu.teks);
    assert.equal(await s.saldo(asal), 80_000);
    assert.equal(await s.saldo(tujuan), 25_000);
    const baris = await s.baris("SELECT id FROM transactions WHERE user_id = ?", orang.id);
    assert.equal(baris.length, 2);
    await orang.hapus(`/api/member/transactions/${baris[0].id}?reverse=1`);
    assert.equal(await s.saldo(asal), 100_000);
    assert.equal(await s.saldo(tujuan), 5_000);
    assert.equal(await jumlahTransaksi(orang), 0);
  });

  test("bayar kartu kredit dengan ref yang sama hanya sekali", async () => {
    const orang = await s.member();
    const kas = await s.rekening(orang, 500_000);
    const kartu = (await orang.post("/api/member/accounts", { name: "Kartu", type: "Credit Card", balance: -200_000 })).data.id;
    const isi = { from_account_id: kas, amount: 150_000, date: hariIni(), ref: randomUUID() };
    assert.equal((await orang.post(`/api/member/accounts/${kartu}/pay`, isi)).status, 201);
    assert.equal((await orang.post(`/api/member/accounts/${kartu}/pay`, isi)).data.duplicate, true);
    assert.equal(await s.saldo(kas), 350_000);
    assert.equal(await s.saldo(kartu), -50_000);
  });
});

describe("milik orang lain", () => {
  test("rekening dan transaksi orang lain tidak bisa dipakai, dilihat, diubah, atau dihapus", async () => {
    const korban = await s.member();
    const orang = await s.member();
    const rekening = await s.rekening(korban, 100_000);
    const { data } = await cepat(korban, rekening);
    assert.equal((await cepat(orang, rekening)).status, 404);
    assert.equal(
      (await orang.post("/api/member/transactions", { type: "pengeluaran", amount: 1, category: "X", account_id: rekening, date: hariIni() })).status,
      400,
    );
    assert.deepEqual((await orang.get("/api/member/transactions")).data.items, []);
    assert.deepEqual((await orang.get("/api/member/accounts")).data.items, []);
    assert.equal((await orang.put(`/api/member/transactions/${data.id}`, { note: "x" })).status, 404);
    assert.equal((await orang.hapus(`/api/member/transactions/${data.id}?reverse=1`)).status, 404);
    assert.equal(await s.saldo(rekening), 75_000);
    assert.equal(await jumlahTransaksi(korban), 1);
  });
});

describe("transaksi rutin", () => {
  const jadwal = (orang, isi) => orang.post("/api/member/recurring", { name: "Listrik", category: "Tagihan", interval: "Bulanan", next_date: hariIni(), ...isi });

  test("tercatat sekali walau jadwal server jalan berkali-kali", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    assert.equal((await jadwal(orang, { type: "Pengeluaran", amount: 30_000, account_id: rekening })).status, 201);
    await Promise.all([s.cron("0 3 * * *"), s.cron("0 3 * * *")]);
    await s.cron("0 3 * * *");
    assert.equal(await jumlahTransaksi(orang), 1);
    assert.equal(await s.saldo(rekening), 70_000);
    const { next_date } = await s.satu("SELECT next_date FROM recurring WHERE user_id = ?", orang.id);
    assert.ok(next_date.slice(0, 10) > hariIni());
  });

  test("setoran tabungan masuk tabungan, bukan pengeluaran", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    await jadwal(orang, { type: "Tabungan", category: "Liburan", amount: 10_000, account_id: rekening });
    await s.cron("0 3 * * *");
    assert.equal(await jumlahTransaksi(orang), 0);
    assert.equal((await s.satu("SELECT SUM(amount) AS n FROM savings WHERE user_id = ?", orang.id)).n, 10_000);
    assert.equal(await s.saldo(rekening), 90_000);
  });
});

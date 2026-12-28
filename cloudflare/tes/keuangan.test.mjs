import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const jumlahTransaksi = async (orang) => (await s.satu("SELECT COUNT(*) AS n FROM transactions WHERE user_id = ?", orang.id)).n;
const total = (orang) => s.satu("SELECT COALESCE(total_income, 0) AS masuk, COALESCE(total_expenses, 0) AS keluar FROM users WHERE id = ?", orang.id);

describe("patungan dan bayar piutang", () => {
  const patungan = (orang, rekening, isi = {}) =>
    orang.post("/api/member/debts/split", { total: 100_000, names: ["Ani", "Budi"], account_id: rekening, note: "Makan", request_id: randomUUID(), ...isi });

  test("tagihan dibagi habis, bagian sendiri jadi pengeluaran, dan kiriman ganda ditolak", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 500_000);
    const request_id = randomUUID();
    const jawaban = await Promise.all([patungan(orang, rekening, { request_id }), patungan(orang, rekening, { request_id })]);
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [201, 409]);
    const { data } = jawaban.find((j) => j.status === 201);
    assert.deepEqual(data.shares.map((b) => b.amount), [33_334, 33_333]);
    assert.equal(data.myShare, 33_333);
    assert.equal(await s.saldo(rekening), 400_000);
    assert.equal((await total(orang)).keluar, 33_333);
    assert.equal(await jumlahTransaksi(orang), 3);
  });

  test("tanpa nama, tanpa total, atau dengan rekening orang lain ditolak", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang);
    const lain = await s.rekening(await s.member());
    for (const isi of [{ names: [] }, { total: 0 }, { request_id: "x" }, { account_id: lain }]) {
      assert.equal((await patungan(orang, rekening, isi)).status, 400, JSON.stringify(isi));
    }
    assert.equal(await jumlahTransaksi(orang), 0);
    assert.equal(await s.saldo(lain), 100_000);
  });

  test("cicilan bersamaan tidak bisa melebihi sisa, lalu pelunasan menutup catatan", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 500_000);
    const { data } = await patungan(orang, rekening, { names: ["Ani"], include_me: false });
    const bayar = (amount) => orang.post(`/api/member/debts/${data.ids[0]}/pay`, { amount });
    assert.equal(await s.saldo(rekening), 400_000);
    assert.equal((await bayar(0)).status, 400);
    const cicilan = await Promise.all([bayar(60_000), bayar(60_000)]);
    const masuk = cicilan.filter((j) => j.status === 201).reduce((n, j) => n + j.data.paid, 0);
    assert.ok(masuk === 60_000 || masuk === 100_000, String(masuk));
    assert.equal(await s.saldo(rekening), 400_000 + masuk);
    if (masuk < 100_000) assert.equal((await bayar(999_999)).data.settled, true);
    assert.equal(await s.saldo(rekening), 500_000);
    assert.equal((await s.satu("SELECT payment_status FROM transactions WHERE id = ?", data.ids[0])).payment_status, "lunas");
    assert.equal((await bayar(1)).status, 409);
    const asing = await s.member();
    assert.equal((await asing.post(`/api/member/debts/${data.ids[0]}/pay`, { amount: 1 })).status, 404);
  });
});

describe("impor dan ekspor", () => {
  const baris = [
    { date: "2026-03-01", note: "Kopi", amount: 20_000, type: "pengeluaran" },
    { date: "2026-03-01", note: "Kopi", amount: 20_000, type: "pengeluaran" },
    { date: "2026-03-02", note: "Gaji", amount: 5_000_000, type: "pemasukan" },
    { date: "salah", note: "Rusak", amount: 1 },
  ];
  const impor = (orang, accountId, rows = baris) => orang.post("/api/member/transactions/import", { accountId, rows, fileName: "maret.csv" });

  test("baris dobel dan rusak dilewati, saldo tetap, dan impor bisa dibatalkan", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang);
    const { data } = await impor(orang, rekening);
    assert.deepEqual([data.inserted, data.skipped, data.total], [2, 2, 4]);
    assert.equal(await s.saldo(rekening), 100_000);
    assert.equal((await impor(orang, rekening)).data.inserted, 0);
    assert.deepEqual((await orang.post("/api/member/imports/check", { accountId: rekening, rows: baris })).data.duplicates, [0, 1, 2]);
    const [riwayat] = (await orang.get("/api/member/imports")).data.items;
    assert.deepEqual([riwayat.name, riwayat.rows_count, riwayat.expense], ["maret.csv", 2, 20_000]);
    const asing = await s.member();
    assert.equal((await asing.hapus(`/api/member/imports/${data.batchId}`)).status, 404);
    assert.equal((await orang.hapus(`/api/member/imports/${data.batchId}`)).data.deleted, 2);
    assert.equal(await jumlahTransaksi(orang), 0);
  });

  test("impor ke rekening orang lain ditolak", async () => {
    const orang = await s.member();
    const lain = await s.rekening(await s.member());
    assert.equal((await impor(orang, lain)).status, 404);
    assert.equal((await impor(orang, lain, [])).status, 400);
  });

  test("CSV berisi transaksi sendiri sesuai rentang dan aman dari rumus", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang);
    await impor(orang, rekening, [...baris, { date: "2026-04-01", note: "=1+1", amount: 7_000 }]);
    const maret = await orang.get("/api/member/transactions/export.csv?from=2026-03-01&to=2026-03-31");
    assert.equal(maret.status, 200);
    assert.match(maret.header.get("content-type"), /text\/csv/);
    assert.equal(maret.teks.split("\r\n").length, 3);
    const semua = (await orang.get("/api/member/transactions/export.csv")).teks;
    assert.ok(semua.includes("'=1+1"), semua);
    assert.equal((await orang.get("/api/member/transactions/export.csv?from=2026-05-01&to=2026-03-01")).status, 400);
    assert.ok(!(await (await s.member()).get("/api/member/transactions/export.csv")).teks.includes("Kopi"));
  });
});

describe("rekening", () => {
  test("urutan, nama, dan data kartu bisa diubah hanya oleh pemiliknya", async () => {
    const orang = await s.member();
    const [a, b] = [await s.rekening(orang), await s.rekening(orang)];
    assert.equal((await orang.put("/api/member/accounts/reorder", { ids: [b, a] })).status, 200);
    assert.deepEqual((await orang.get("/api/member/accounts")).data.items.map((r) => r.id), [b, a]);
    assert.equal((await orang.put(`/api/member/accounts/${a}`, { name: "Dompet", credit_limit: 5_000_000 })).status, 200);
    const baris = await s.satu("SELECT name, payload_json FROM accounts WHERE id = ?", a);
    assert.equal(baris.name, "Dompet");
    assert.equal(JSON.parse(baris.payload_json).creditLimit, 5_000_000);
    const asing = await s.member();
    assert.equal((await asing.put(`/api/member/accounts/${a}`, { name: "Curian" })).status, 404);
    assert.equal((await asing.hapus(`/api/member/accounts/${a}`)).status, 404);
  });

  test("rekening yang masih punya transaksi tidak bisa dihapus", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang);
    const { data } = await orang.post("/api/member/quick-transaction", { type: "pengeluaran", amount: 1_000, category: "Makanan", account_id: rekening });
    assert.equal((await orang.hapus(`/api/member/accounts/${rekening}`)).data.transactionCount, 1);
    await orang.hapus(`/api/member/transactions/${data.id}?reverse=1`);
    assert.equal((await orang.hapus(`/api/member/accounts/${rekening}`)).status, 200);
  });

  test("penyesuaian saldo tercatat sekali, menolak angka usang, dan bisa dibalik", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    const sesuaikan = (isi) => orang.post(`/api/member/accounts/${rekening}/adjust`, { actual: 80_000, expected: 100_000, request_id: randomUUID(), ...isi });
    const request_id = randomUUID();
    const jawaban = await Promise.all([sesuaikan({ request_id }), sesuaikan({ request_id })]);
    assert.ok(jawaban.every((j) => j.data.ok), jawaban.map((j) => j.teks).join());
    assert.equal(await s.saldo(rekening), 80_000);
    assert.equal(await jumlahTransaksi(orang), 1);
    assert.deepEqual(await total(orang), { masuk: 0, keluar: 0 });
    assert.equal((await sesuaikan({ actual: 50_000 })).status, 409);
    await orang.hapus(`/api/member/transactions/${jawaban[0].data.id}?reverse=1`);
    assert.equal(await s.saldo(rekening), 100_000);
  });

  test("selisih harian dibagi rata tanpa sisa dan masuk pengeluaran", async () => {
    const orang = await s.member();
    const rekening = await s.rekening(orang, 100_000);
    await orang.post("/api/member/quick-transaction", { type: "pengeluaran", amount: 10_000, category: "Makanan", account_id: rekening, date: hariIni(-3) });
    const { data } = await orang.post(`/api/member/accounts/${rekening}/adjust`, { actual: 80_000, expected: 90_000, request_id: randomUUID(), daily: true });
    assert.equal(data.days, 3);
    assert.equal(await s.saldo(rekening), 80_000);
    const baris = await s.baris("SELECT amount FROM transactions WHERE user_id = ? AND category = 'Pengeluaran tak tercatat' ORDER BY date", orang.id);
    assert.deepEqual(baris.map((b) => b.amount), [3_333, 3_333, 3_334]);
    assert.equal((await total(orang)).keluar, 20_000);
  });
});

describe("budget", () => {
  test("dibuat, diubah, dihapus, dan hanya oleh pemiliknya", async () => {
    const orang = await s.member();
    const { data } = await orang.post("/api/member/budgets", { category: "Makanan", amount: 1_000_000 });
    for (const isi of [{ amount: 0 }, { amount: 1, type: "x" }, { amount: 1, period: "x" }]) {
      assert.equal((await orang.post("/api/member/budgets", isi)).status, 400, JSON.stringify(isi));
    }
    const asing = await s.member();
    assert.equal((await asing.put(`/api/member/budgets/${data.id}`, { amount: 5 })).status, 404);
    assert.equal((await asing.hapus(`/api/member/budgets/${data.id}`)).status, 404);
    assert.equal((await orang.put(`/api/member/budgets/${data.id}`, { amount: 2_000_000 })).status, 200);
    assert.equal((await orang.get("/api/member/budgets")).data.items[0].amount, 2_000_000);
    assert.equal((await orang.hapus(`/api/member/budgets/${data.id}`)).status, 200);
    assert.deepEqual((await orang.get("/api/member/budgets")).data.items, []);
  });
});

describe("daftar harga member", () => {
  test("harga dan bonus dihitung server, potongan muncul kalau naik paket", async () => {
    const orang = await s.member({ plan: "PRO", paket: "PRO", habis: new Date(Date.now() + 15 * 86_400_000).toISOString() });
    const paket = (await orang.get("/api/member/payment-info")).data.item.pro_packages;
    const max = paket.find((p) => p.id === "max-1");
    assert.equal(max.price, 59_000);
    assert.ok(max.upgrade.bayar < 59_000 && max.upgrade.bayar > 0, JSON.stringify(max));
    assert.equal(paket.find((p) => p.id === "basic-1").upgrade, undefined);
  });
});

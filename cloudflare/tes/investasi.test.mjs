import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { RAHASIA_PROMO, hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const JALUR = "/api/member/investments";
const siapkan = async (saldo = 10_000_000) => {
  const orang = await s.member();
  const rekening = await s.rekening(orang, saldo);
  const catat = (isi) => orang.post(`${JALUR}/entry`, { account_id: rekening, date_invested: hariIni(-1), ...isi });
  const saham = (isi = {}) => catat({ type: "Saham", transaction_type: "Beli", stock_code: "bbca", shares_count: 100, price_per_share: 9_000, ...isi });
  const barang = (isi = {}) => catat({ type: "Lainnya", transaction_type: "Pembelian", name: "Emas Antam", category: "Emas", unit: "gram", quantity: 2, price_per_unit: 1_000_000, ...isi });
  const deposito = (isi = {}) =>
    catat({
      type: "Deposito", transaction_type: "Penempatan", name: "Deposito Tes", amount_invested: 1_000_000, return_percentage: 10, tax_percentage: 20,
      date_invested: hariIni(-366), target_date: hariIni(-1), ...isi,
    });
  const baris = (id) => s.satu("SELECT * FROM investments WHERE id = ?", id);
  const uang = async () => {
    const t = await s.satu("SELECT COALESCE(total_income, 0) AS masuk, COALESCE(total_expenses, 0) AS keluar, COALESCE(total_investment, 0) AS investasi FROM users WHERE id = ?", orang.id);
    const { n } = await s.satu("SELECT COUNT(*) AS n FROM transactions WHERE user_id = ?", orang.id);
    return [await s.saldo(rekening), t.masuk, t.keluar, t.investasi, n];
  };
  return { orang, rekening, catat, saham, barang, deposito, baris, uang };
};
const dibuat = async (janji) => {
  const jawaban = await janji;
  assert.equal(jawaban.status, 201, jawaban.teks);
  return jawaban.data;
};

describe("beli", () => {
  test("modal dihitung server, kiriman ganda tercatat sekali, dan hapus mengembalikan semuanya", async () => {
    const t = await siapkan();
    const id = randomUUID();
    const jawaban = await Promise.all([t.saham({ id, amount_invested: 1 }), t.saham({ id, amount_invested: 1 })]);
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [200, 201]);
    assert.deepEqual(await t.uang(), [9_100_000, 0, 900_000, 900_000, 1]);
    const { name, amount_invested, exchange_code } = await t.baris(id);
    assert.deepEqual([name, amount_invested, exchange_code], ["BBCA", 900_000, "IDX"]);
    const hapus = await Promise.all([t.orang.hapus(`${JALUR}/${id}?reverse=1`), t.orang.hapus(`${JALUR}/${id}?reverse=1`)]);
    assert.deepEqual(hapus.map((j) => j.status).sort(), [200, 404]);
    assert.deepEqual(await t.uang(), [10_000_000, 0, 0, 0, 0]);
  });

  test("isian yang tidak masuk akal ditolak tanpa mengubah uang", async () => {
    const t = await siapkan();
    for (const isi of [{ shares_count: 0 }, { price_per_share: -1 }, { date_invested: hariIni(2) }, { transaction_type: "Jual" }, { account_id: randomUUID() }]) {
      assert.equal((await t.saham(isi)).status, 400);
    }
    assert.equal((await t.deposito({ target_date: hariIni(-366) })).status, 400);
    assert.deepEqual(await t.uang(), [10_000_000, 0, 0, 0, 0]);
  });

  test("edit menghitung ulang dari awal, bukan menumpuk", async () => {
    const t = await siapkan();
    const { id } = await dibuat(t.saham());
    const ubah = await t.orang.put(`${JALUR}/${id}/rebook`, { transaction_type: "Beli", stock_code: "BBCA", shares_count: 200, price_per_share: 10_000, date_invested: hariIni(-1) });
    assert.equal(ubah.status, 200, ubah.teks);
    assert.deepEqual(await t.uang(), [8_000_000, 0, 2_000_000, 2_000_000, 1]);
    await t.orang.hapus(`${JALUR}/${id}?reverse=1`);
    assert.deepEqual(await t.uang(), [10_000_000, 0, 0, 0, 0]);
  });
});

describe("jual", () => {
  test("jual sebagian mengurangi modal sesuai porsinya, dan tidak bisa melebihi yang dimiliki", async () => {
    const t = await siapkan();
    const { id } = await dibuat(t.saham());
    const jual = (quantity) => t.orang.post(`${JALUR}/${id}/sell`, { quantity, price: 12_000 });
    assert.equal((await jual(101)).status, 400);
    const bersamaan = await Promise.all([jual(40), jual(40)]);
    assert.deepEqual(bersamaan.map((j) => j.status).sort(), [201, 409]);
    const { data } = bersamaan.find((j) => j.status === 201);
    assert.deepEqual([data.proceeds, data.costBasis, data.remaining], [480_000, 360_000, 60]);
    assert.deepEqual(await t.uang(), [9_580_000, 480_000, 900_000, 540_000, 2]);
    const sisa = await t.baris(id);
    assert.deepEqual([sisa.shares_count, sisa.amount_invested, sisa.status], [60, 540_000, "Active"]);

    await t.orang.hapus(`${JALUR}/${data.id}?reverse=1`);
    const balik = await t.baris(id);
    assert.deepEqual([balik.shares_count, balik.amount_invested], [100, 900_000]);
    assert.deepEqual(await t.uang(), [9_100_000, 0, 900_000, 900_000, 1]);
  });

  test("jual habis menutup posisi", async () => {
    const t = await siapkan();
    const { id } = await dibuat(t.barang());
    await dibuat(t.orang.post(`${JALUR}/${id}/sell`, { quantity: 2, price: 900_000 }));
    assert.equal((await t.baris(id)).status, "Closed");
    assert.deepEqual(await t.uang(), [9_800_000, 1_800_000, 2_000_000, 0, 2]);
    assert.equal((await t.orang.post(`${JALUR}/${id}/sell`, { quantity: 1, price: 900_000 })).status, 409);
  });
});

describe("deposito", () => {
  const cron = async () => {
    await Promise.all([s.cron("0 3 * * *"), s.cron("0 3 * * *")]);
    await s.cron("0 3 * * *");
  };

  test("dicairkan sebelum jatuh tempo tanpa bunga, sesudahnya dengan bunga bersih", async () => {
    const awal = await siapkan();
    const muda = (await dibuat(awal.deposito({ date_invested: hariIni(-10), target_date: hariIni(20) }))).id;
    const cair = await Promise.all([awal.orang.post(`${JALUR}/${muda}/cairkan`), awal.orang.post(`${JALUR}/${muda}/cairkan`)]);
    assert.deepEqual(cair.map((j) => j.status).sort(), [201, 409]);
    assert.deepEqual(await awal.uang(), [10_000_000, 1_000_000, 1_000_000, 0, 2]);

    const akhir = await siapkan();
    const tua = (await dibuat(akhir.deposito())).id;
    const { data } = await akhir.orang.post(`${JALUR}/${tua}/cairkan`);
    assert.deepEqual([data.total, data.matured], [1_080_000, true]);
    assert.equal(await s.saldo(akhir.rekening), 10_080_000);
    await akhir.orang.hapus(`${JALUR}/${data.id}?reverse=1`);
    assert.equal((await akhir.baris(tua)).status, "Active");
    assert.equal(await s.saldo(akhir.rekening), 9_000_000);
  });

  test("jatuh tempo diproses sekali sesuai pilihannya", async () => {
    const [cair, bunga, penuh, belum] = await Promise.all([siapkan(), siapkan(), siapkan(), siapkan()]);
    const id = {
      cair: (await dibuat(cair.deposito({ maturity_action: "cairkan" }))).id,
      bunga: (await dibuat(bunga.deposito({ maturity_action: "aro_bunga" }))).id,
      penuh: (await dibuat(penuh.deposito({ maturity_action: "aro_full" }))).id,
      belum: (await dibuat(belum.deposito({ target_date: hariIni(5) }))).id,
    };
    await cron();
    assert.deepEqual(await cair.uang(), [10_080_000, 1_080_000, 1_000_000, 0, 2]);
    assert.equal((await cair.baris(id.cair)).status, "Closed");
    assert.deepEqual(await bunga.uang(), [9_080_000, 80_000, 1_000_000, 1_000_000, 2]);
    assert.deepEqual(await penuh.uang(), [9_000_000, 0, 1_000_000, 1_080_000, 1]);
    assert.equal((await penuh.baris(id.penuh)).amount_invested, 1_080_000);
    for (const [t, i] of [[bunga, id.bunga], [penuh, id.penuh]]) {
      const { status, target_date } = await t.baris(i);
      assert.equal(status, "Active");
      assert.ok(target_date.slice(0, 10) > hariIni(20));
    }
    assert.deepEqual(await belum.uang(), [9_000_000, 0, 1_000_000, 1_000_000, 1]);
  });
});

describe("nilai pasar", () => {
  test("tiap jenis dinilai dari sumbernya tanpa mengubah modal dan saldo", async () => {
    s.palsu["https://query1.finance.yahoo.com/v8/finance/chart/BBCA.JK"] = { chart: { result: [{ meta: { currency: "IDR", regularMarketPrice: 10_000, previousClose: 8_000 } }] } };
    s.palsu["https://api.coingecko.com/api/v3/simple/price?symbols=btc"] = { btc: { idr: 1_500_000_000 } };
    await s.simpanBerkas("market/funds-v1.json", { items: [{ i: "77", n: "Dana Tes", v: 1_250, d: "", t: "", c: "IDR", m: "", s: 1 }] });
    await s.simpanBerkas("market/bonds-v1.json", { items: [{ c: "ORI027T3", n: "ORI", r: 6, k: "", f: "", m: "2030-01-01", p: 102, d: null, cur: "IDR", g: 1, s: 1 }] });
    const t = await siapkan(100_000_000);
    const id = {
      saham: (await dibuat(t.saham())).id,
      emas: (await dibuat(t.barang())).id,
      kripto: (await dibuat(t.barang({ name: "Bitcoin (BTC)", category: "Kripto", unit: "koin", quantity: 0.01, price_per_unit: 1_000_000_000 }))).id,
      dana: (await dibuat(t.barang({ name: "Dana Tes", category: "Reksa Dana", unit: "unit", quantity: 1_000, price_per_unit: 1_000, stock_code: "77", exchange_code: "RD" }))).id,
      obligasi: (await dibuat(t.barang({ name: "ORI027T3", category: "Obligasi", unit: "", quantity: 5_000_000, price_per_unit: 1, stock_code: "ORI027T3", exchange_code: "OBL" }))).id,
      lain: (await dibuat(t.barang({ name: "Tanah", category: "Properti", unit: "m2" }))).id,
    };
    const sebelum = await t.uang();
    const segar = await t.orang.put(`${JALUR}/gold-buyback`, { price: 1_400_000 });
    assert.equal(segar.data.updated, 5, segar.teks);
    const nilai = {};
    for (const [jenis, i] of Object.entries(id)) nilai[jenis] = (await t.baris(i)).current_value;
    assert.deepEqual(nilai, { saham: 1_000_000, emas: 2_800_000, kripto: 15_000_000, dana: 1_250_000, obligasi: 5_100_000, lain: 2_000_000 });
    assert.equal((await t.baris(id.saham)).amount_invested, 900_000);
    assert.deepEqual(await t.uang(), sebelum);
    assert.equal((await t.orang.post(`${JALUR}/refresh-prices`, { force: true })).data.cached, true);
    assert.equal((await t.orang.put(`${JALUR}/gold-buyback`, { price: 5 })).status, 400);
  });

  test("kiriman harga harian dijaga kuncinya dan dipakai penyegaran harian", async () => {
    const t = await siapkan();
    const dana = (await dibuat(t.barang({ name: "Dana Harian", category: "Reksa Dana", unit: "unit", quantity: 1_000, price_per_unit: 1_000, stock_code: "500", exchange_code: "RD" }))).id;
    const daftar = (jumlah) => ({ items: Array.from({ length: jumlah }, (_, i) => ({ i: String(i + 201), n: `Dana ${i}`, v: 1_100, d: "", t: "", c: "IDR", m: "", s: 1 })) });
    const kirim = (isi, kunci = RAHASIA_PROMO) => s.pengunjung().post("/api/promo/market-data?kind=funds", isi, { "x-promo-secret": kunci });
    assert.equal((await kirim(daftar(300), "salah")).status, 401);
    assert.equal((await kirim(daftar(299))).status, 422);
    assert.equal((await kirim(daftar(300))).data.count, 300);
    assert.equal((await t.orang.get("/api/member/market/funds")).data.items.length, 300);
    const sebelum = await t.uang();
    await s.cron("0 3 * * *");
    const { current_value, amount_invested } = await t.baris(dana);
    assert.deepEqual([current_value, amount_invested], [1_100_000, 1_000_000]);
    assert.deepEqual(await t.uang(), sebelum);
  });

  test("harga dan pencarian saham butuh login dan gagal dengan rapi", async () => {
    s.palsu["https://query1.finance.yahoo.com/v1/finance/search?q=bank"] = { quotes: [{ symbol: "BBRI.JK", longname: "Bank Rakyat", quoteType: "EQUITY" }, { symbol: "X", quoteType: "FUTURE" }] };
    s.palsu["https://query1.finance.yahoo.com/v8/finance/chart/BMRI.JK"] = { chart: { result: [{ meta: { currency: "IDR", regularMarketPrice: 6_000, previousClose: 5_000 } }] } };
    const { orang } = await siapkan();
    const harga = await orang.get("/api/member/stock-price?symbol=bmri");
    assert.deepEqual(harga.data, { price: 6_000, currency: "IDR", changePercent: 20 });
    assert.deepEqual((await orang.get("/api/member/stock-search?q=bank")).data.items.map((i) => [i.symbol, i.exchangeCode]), [["BBRI", "IDX"]]);
    assert.deepEqual([(await orang.get("/api/member/stock-price?symbol=TIDAKADA")).status, (await orang.get("/api/member/stock-price")).status], [502, 400]);
    assert.equal((await s.pengunjung().get("/api/member/stock-price?symbol=BBCA")).status, 401);
  });
});

test("orang lain tidak bisa melihat atau mengubah investasi", async () => {
  const [t, asing] = await Promise.all([siapkan(), siapkan()]);
  const { id } = await dibuat(t.saham());
  const dep = (await dibuat(t.deposito())).id;
  const sebelum = await t.uang();
  const coba = [
    asing.orang.post(`${JALUR}/${id}/sell`, { quantity: 1, price: 1, account_id: asing.rekening }),
    asing.orang.post(`${JALUR}/${dep}/cairkan`),
    asing.orang.put(`${JALUR}/${id}/rebook`, { transaction_type: "Beli", stock_code: "X", shares_count: 1, price_per_share: 1 }),
    asing.orang.put(`${JALUR}/${id}`, { name: "x" }),
    asing.orang.hapus(`${JALUR}/${id}`),
    asing.orang.hapus(`${JALUR}/${id}?reverse=1`),
  ];
  assert.deepEqual((await Promise.all(coba)).map((j) => j.status), coba.map(() => 404));
  assert.deepEqual((await asing.orang.get(JALUR)).data.items, []);
  assert.equal((await asing.saham({ account_id: t.rekening })).status, 400);
  assert.deepEqual(await t.uang(), sebelum);
});

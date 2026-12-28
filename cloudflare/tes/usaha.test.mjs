import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { SANDI, hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const ref = () => ({ request_id: randomUUID() });
const PRO = { plan: "PRO", paket: "PRO", habis: "2099-01-01T00:00:00.000Z" };

const siapkan = async (saldo = 1_000_000) => {
  const orang = await s.member(PRO);
  const toko = await s.usaha(orang, { saldo });
  const jual = (amount, isi = {}) => orang.post(`${toko.jalur}/sale`, { amount, product: "Kopi", ...ref(), ...isi });
  const biaya = (amount, isi = {}) => orang.post(`${toko.jalur}/expense`, { amount, item: "Gula", ...ref(), ...isi });
  const kasLain = async (name, kind = "bank") => (await orang.post(`${toko.jalur}/accounts`, { name, kind, ...ref() })).data.id;
  return { orang, ...toko, jual, biaya, kasLain, saldo: () => s.saldoKas(toko.kas) };
};
const dibuat = async (janji) => {
  const jawaban = await janji;
  assert.equal(jawaban.status, 201, jawaban.teks);
  return jawaban.data;
};

describe("penjualan dan biaya", () => {
  test("mengubah kas sekali, dan hapus mengembalikannya", async () => {
    const t = await siapkan();
    const sama = ref();
    assert.deepEqual((await Promise.all([t.jual(50_000, sama), t.jual(50_000, sama)])).map((j) => j.status).sort(), [201, 409]);
    const biaya = await dibuat(t.biaya(20_000));
    assert.equal(await t.saldo(), 1_030_000);
    assert.equal((await t.biaya(1_030_001)).data.code, "kas_kurang");
    assert.equal((await t.orang.hapus(`${t.jalur}/entries/${biaya.id}`)).status, 200);
    assert.equal(await t.saldo(), 1_050_000);
    assert.equal((await t.orang.get("/api/member/transactions")).data.items.length, 0);
  });

  test("potongan marketplace dan uang yang belum cair", async () => {
    const t = await siapkan();
    const { id } = await dibuat(t.jual(100_000, { channel_type: "marketplace", channel: "Toko Online", fees: [{ label: "Admin", amount: 8_000 }] }));
    assert.equal(await t.saldo(), 1_000_000);
    const cair = (isi) => t.orang.post(`${t.jalur}/entries/${id}/settle`, { shop_account_id: t.kas, ...isi });
    assert.equal((await cair({ net: 100_001 })).status, 400);
    assert.equal((await cair()).status, 200);
    assert.equal((await cair()).status, 409);
    assert.equal(await t.saldo(), 1_092_000);
  });

  test("bon dibayar bertahap tanpa melebihi sisa", async () => {
    const t = await siapkan();
    const { id } = await dibuat(t.jual(100_000, { bon: { party: "Bu Sri", due: hariIni(7) } }));
    const bayar = (amount) => t.orang.post(`${t.jalur}/entries/${id}/pay`, { amount, ...ref() });
    assert.equal(await t.saldo(), 1_000_000);
    await dibuat(bayar(40_000));
    assert.equal((await bayar(60_001)).status, 409);
    assert.deepEqual((await Promise.all([bayar(60_000), bayar(60_000)])).map((j) => j.status).sort(), [201, 409]);
    assert.equal(await t.saldo(), 1_100_000);
    assert.equal((await t.orang.hapus(`${t.jalur}/entries/${id}`)).status, 409);
  });

  test("utang supplier mengurangi kas hanya saat dibayar", async () => {
    const t = await siapkan();
    const { id } = await dibuat(t.biaya(300_000, { tempo: { party: "Agen", due: hariIni(3) } }));
    assert.equal(await t.saldo(), 1_000_000);
    await dibuat(t.orang.post(`${t.jalur}/entries/${id}/pay`, { amount: 300_000, ...ref() }));
    assert.equal(await t.saldo(), 700_000);
  });

  test("pesanan dengan DP menjadi penjualan saat diambil", async () => {
    const t = await siapkan();
    const { id } = await dibuat(t.orang.post(`${t.jalur}/orders`, { amount: 200_000, party: "Pak Joko", pickup: hariIni(2), dp: 50_000, ...ref() }));
    assert.equal(await t.saldo(), 1_050_000);
    const ambil = (pay_now) => t.orang.post(`${t.jalur}/entries/${id}/ambil`, { pay_now, ...ref() });
    assert.equal((await ambil(150_001)).status, 400);
    assert.ok((await ambil(150_000)).data.ok);
    assert.equal((await ambil(0)).status, 409);
    assert.equal(await t.saldo(), 1_200_000);
    const omzet = (await t.orang.get("/api/member/shops")).data.items[0];
    assert.equal(omzet.book_month, 200_000);
  });
});

describe("kas usaha", () => {
  test("setor, ambil, dan pindah menjaga jumlah uang", async () => {
    const t = await siapkan(100_000);
    const pribadi = await s.rekening(t.orang, 500_000);
    const bank = await t.kasLain("Bank");
    const pindah = (direction, amount, isi = {}) => t.orang.post(`${t.jalur}/transfer`, { direction, amount, personal_account_id: pribadi, ...ref(), ...isi });
    await dibuat(pindah("setor", 200_000));
    assert.deepEqual([await t.saldo(), await s.saldo(pribadi)], [300_000, 300_000]);
    await dibuat(pindah("ambil", 50_000));
    await dibuat(pindah("pindah", 100_000, { to_account_id: bank }));
    assert.deepEqual([await t.saldo(), await s.saldoKas(bank), await s.saldo(pribadi)], [150_000, 100_000, 350_000]);
    assert.equal((await pindah("ambil", 150_001)).data.code, "kas_kurang");
    const pasangan = (await t.orang.get("/api/member/transactions")).data.items[0];
    assert.equal((await t.orang.hapus(`/api/member/transactions/${pasangan.id}?reverse=1`)).status, 409);
    assert.equal((await t.orang.hapus(t.jalur)).status, 409);
  });

  test("tutup kasir mencatat selisih dan memisahkan QRIS", async () => {
    const t = await siapkan(100_000);
    const bank = await t.kasLain("Bank");
    await dibuat(t.jual(30_000, { pay_method: "qris" }));
    await dibuat(t.jual(20_000));
    const tutup = (isi) => t.orang.post(`${t.jalur}/tutup`, { shop_account_id: t.kas, counted: 118_000, non_tunai: 30_000, to_account_id: bank, balance: 150_000, ...ref(), ...isi });
    assert.equal((await tutup({ balance: 140_000 })).data.code, "saldo_berubah");
    const { diff } = await dibuat(tutup());
    assert.equal(diff, -2_000);
    assert.deepEqual([await t.saldo(), await s.saldoKas(bank)], [118_000, 30_000]);
  });

  test("retur mengembalikan uang dan tidak bisa melebihi barangnya", async () => {
    const t = await siapkan();
    const { id } = await dibuat(t.jual(40_000, { items: [{ name: "Kopi", price: 20_000, qty: 2, key: "|Kopi" }] }));
    const retur = (qty, amount) => t.orang.post(`${t.jalur}/retur/${id}`, { items: [{ i: 0, qty }], amount, ...ref() });
    assert.equal((await retur(3, 40_000)).status, 400);
    await dibuat(retur(1, 20_000));
    assert.equal(await t.saldo(), 1_020_000);
    assert.equal((await retur(2, 20_000)).status, 400);
  });

  test("biaya rutin otomatis tercatat sekali walau jadwal server berulang", async () => {
    const t = await siapkan();
    const id = randomUUID();
    await dibuat(t.orang.post(`${t.jalur}/rutin`, { name: "Sewa", amount: 100_000, freq: "bulanan", day: 1, mode: "otomatis", request_id: id }));
    await s.ubah("UPDATE shop_recurring SET next_date = ? WHERE id = ?", hariIni(), id);
    await Promise.all([s.cron("0 3 * * *"), s.cron("0 3 * * *")]);
    await s.cron("0 3 * * *");
    assert.equal(await t.saldo(), 900_000);
  });
});

describe("stok, pelanggan, dan laporan", () => {
  test("resep memotong stok, dan hapus penjualan mengembalikannya", async () => {
    const t = await siapkan();
    const bahan = (await dibuat(t.orang.post(`${t.jalur}/stock/materials`, { name: "Biji", unit: "gram", stock: 100 }))).id;
    assert.equal((await t.orang.put(`${t.jalur}/stock/recipes`, { product_key: "|Kopi", items: [{ material_id: bahan, qty: 15 }] })).data.items, 1);
    const stok = async () => (await t.orang.get(`${t.jalur}/stock`)).data.materials[0].stock;
    const { id } = await dibuat(t.jual(40_000, { items: [{ name: "Kopi", price: 20_000, qty: 2, key: "|Kopi" }] }));
    assert.equal(await stok(), 70);
    await t.orang.hapus(`${t.jalur}/entries/${id}`);
    assert.equal(await stok(), 100);
    const { delta } = await dibuat(t.orang.post(`${t.jalur}/stock/moves`, { material_id: bahan, kind: "opname", qty: 95, ...ref() }));
    assert.equal(delta, -5);
  });

  test("nomor invoice berurutan dan riwayat pelanggan digabung", async () => {
    const t = await siapkan();
    const a = await dibuat(t.jual(10_000, { buyer: "Bu Sri" }));
    const b = await dibuat(t.jual(15_000, { buyer: "bu  sri" }));
    const nomor = async (id) => (await t.orang.post(`${t.jalur}/invoice/${id}`, {})).data.number;
    const [satu, dua] = [await nomor(a.id), await nomor(b.id)];
    assert.notEqual(satu, dua);
    assert.equal(await nomor(a.id), satu);
    const [pelanggan] = (await t.orang.get(`${t.jalur}/pelanggan`)).data.items;
    assert.deepEqual([pelanggan.nota, pelanggan.belanja], [2, 25_000]);
  });

  test("laporan dan modal produk", async () => {
    const t = await siapkan();
    await t.orang.put(t.jalur, { products: [{ name: "Kopi", price: 20_000 }] });
    assert.equal((await t.orang.put(`${t.jalur}/costs`, { costs: [{ key: "|Kopi", cost: 8_000 }] })).status, 200);
    await dibuat(t.jual(20_000, { items: [{ name: "Kopi", price: 20_000, qty: 1, key: "|Kopi" }] }));
    await dibuat(t.biaya(5_000));
    const { data } = await t.orang.get(`${t.jalur}/report`);
    assert.deepEqual([data.sales.length, data.sales[0].amount, data.expenses[0].amount], [1, 20_000, 5_000]);
    assert.equal(JSON.parse((await s.satu("SELECT payload_json FROM shop_entries WHERE shop_id = ? AND type = 'jual'", t.id)).payload_json).cogs, 8_000);
    const arus = (await t.orang.get(`${t.jalur}/arus`)).data;
    assert.equal(arus.saldo, 1_015_000);
  });
});

describe("kasir dan sambungan website", () => {
  test("Kasir mencatat penjualan ke kasnya, tidak bisa membuka data pemilik", async () => {
    const t = await siapkan();
    const username = `kas-${randomUUID().slice(0, 8)}`;
    await dibuat(t.orang.post("/api/member/staff", { name: "Rina", username, password: SANDI, shop_ids: [t.id], role: "kasir", kas: { [t.id]: t.kas } }));
    const kasir = s.pengunjung();
    assert.equal((await kasir.post("/api/staff/login", { username, password: "salah-sandi" })).status, 401);
    await kasir.post("/api/staff/login", { username, password: SANDI });
    await dibuat(kasir.post(`/api/staff/shops/${t.id}/sale`, { amount: 25_000, product: "Teh", ...ref() }));
    assert.equal(await t.saldo(), 1_025_000);
    assert.equal((await kasir.get("/api/staff/me")).data.shops.length, 1);
    assert.equal((await kasir.get("/api/member/shops")).status, 401);
    const lain = await siapkan();
    assert.equal((await kasir.post(`/api/staff/shops/${lain.id}/sale`, { amount: 1, ...ref() })).status, 403);
  });

  test("batas akun tim kembali ke gratis saat PRO habis, akun yang ada tetap", async () => {
    const t = await siapkan();
    const tambah = (nama) => t.orang.post("/api/member/staff", { name: nama, username: `tim-${randomUUID().slice(0, 8)}`, password: SANDI, shop_ids: [t.id], role: "kasir", kas: { [t.id]: t.kas } });
    await s.ubah("UPDATE users SET plan = 'PRO', expired_at = '2099-01-01T00:00:00.000Z' WHERE id = ?", t.orang.id);
    await dibuat(tambah("Satu"));
    await dibuat(tambah("Dua"));
    await s.ubah("UPDATE users SET expired_at = '2026-01-01T00:00:00.000Z' WHERE id = ?", t.orang.id);
    assert.equal((await tambah("Tiga")).status, 409);
    const daftar = (await t.orang.get("/api/member/staff")).data;
    assert.deepEqual([daftar.items.length, daftar.limit], [2, 1]);
  });

  test("website mencatat order sekali dan butuh kunci yang benar", async () => {
    const t = await siapkan();
    const { key } = await dibuat(t.orang.post(`${t.jalur}/hook`, { account_id: await s.rekening(t.orang) }));
    const kirim = (kunci, isi) => s.pengunjung().post(`/api/hooks/shop/${t.id}`, isi, { authorization: `Bearer ${kunci}` });
    const order = { order_id: "INV-1", amount: 30_000 };
    assert.equal((await kirim(`lsq_shk_${"a".repeat(43)}`, order)).status, 401);
    assert.equal((await kirim(key, order)).status, 201);
    assert.equal((await kirim(key, order)).data.duplicate, true);
    assert.equal(await t.saldo(), 1_030_000);
    await t.orang.hapus(`${t.jalur}/hook`);
    assert.equal((await kirim(key, { ...order, order_id: "INV-2" })).status, 401);
  });

  test("usaha orang lain tidak bisa dibuka atau diubah", async () => {
    const t = await siapkan();
    const asing = await s.member(PRO);
    for (const bagian of ["book", "report", "stock", "pelanggan", "arus"]) assert.equal((await asing.get(`${t.jalur}/${bagian}`)).status, 404, bagian);
    assert.equal((await asing.post(`${t.jalur}/sale`, { amount: 1_000, ...ref() })).status, 404);
    assert.equal((await asing.hapus(t.jalur)).status, 404);
  });
});

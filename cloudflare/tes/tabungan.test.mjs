import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const siapkan = async () => {
  const orang = await s.member();
  const rekening = await s.rekening(orang, 1_000_000);
  const simpan = (amount, isi = {}) => orang.post("/api/member/savings", { amount, category: "Liburan", from_account: rekening, date: hariIni(), apply_balance: true, ...isi });
  const jadwal = (isi = {}) => orang.post("/api/member/recurring", { name: "Liburan", type: "Tabungan", category: "Liburan", amount: 50_000, interval: "Bulanan", next_date: hariIni(5), account_id: rekening, ...isi });
  return { orang, rekening, simpan, jadwal, saldo: () => s.saldo(rekening) };
};

describe("tabungan", () => {
  test("setoran dan penarikan menggeser saldo, dan hapus membaliknya sekali", async () => {
    const t = await siapkan();
    const setor = (await t.simpan(300_000)).data.id;
    const tarik = (await t.simpan(100_000, { transaction_type: "Penarikan" })).data.id;
    assert.equal(await t.saldo(), 800_000);
    const hapus = (id) => t.orang.hapus(`/api/member/savings/${id}?reverse=1`);
    assert.deepEqual((await Promise.all([hapus(setor), hapus(setor)])).map((j) => j.status).sort(), [200, 404]);
    assert.equal(await t.saldo(), 1_100_000);
    await hapus(tarik);
    assert.equal(await t.saldo(), 1_000_000);
  });

  test("tanpa apply_balance hanya mencatat, tidak menyentuh saldo", async () => {
    const t = await siapkan();
    const { data } = await t.simpan(300_000, { apply_balance: undefined });
    assert.equal(await t.saldo(), 1_000_000);
    assert.equal((await t.orang.hapus(`/api/member/savings/${data.id}`)).status, 200);
    assert.equal(await t.saldo(), 1_000_000);
  });

  test("nominal, jenis, mata uang, dan rekening yang salah ditolak", async () => {
    const [t, asing] = await Promise.all([siapkan(), siapkan()]);
    for (const isi of [{ amount: 0 }, { amount: -5 }, { transaction_type: "Hilang" }, { currency: "USD" }, { from_account: asing.rekening }]) {
      assert.equal((await t.simpan(10_000, isi)).status, 400, JSON.stringify(isi));
    }
    const { data } = await t.simpan(10_000);
    assert.equal((await asing.orang.hapus(`/api/member/savings/${data.id}?reverse=1`)).status, 404);
    assert.deepEqual((await asing.orang.get("/api/member/savings")).data.items, []);
    assert.deepEqual([await t.saldo(), await asing.saldo()], [990_000, 1_000_000]);
  });
});

describe("target tabungan", () => {
  test("kemajuan dihitung dari setoran dikurangi penarikan", async () => {
    const t = await siapkan();
    assert.equal((await t.jadwal({ target_amount: 400_000, icon: "🏖️", color: "#FF0000", target_date: "2030-01-01" })).status, 201);
    await t.simpan(300_000);
    await t.simpan(100_000, { transaction_type: "Penarikan" });
    const [target] = (await t.orang.get("/api/member/savings-goals")).data.items;
    assert.deepEqual([target.currentTotal, target.targetAmount, target.progressPercent, target.color, target.targetDate], [200_000, 400_000, 50, "#ff0000", "2030-01-01"]);
    assert.equal((await t.jadwal({ category: "liburan", target_amount: 1 })).status, 409);
  });
});

describe("jadwal rutin", () => {
  test("diubah dan dihapus hanya oleh pemiliknya, isian aneh ditolak", async () => {
    const [t, asing] = await Promise.all([siapkan(), siapkan()]);
    const { id } = (await t.jadwal({ target_amount: 400_000, icon: "🏖️" })).data;
    const jalur = `/api/member/recurring/${id}`;
    const ubah = (orang, isi) => orang.put(jalur, isi);
    for (const isi of [{ amount: -1 }, { interval: "Kapan-kapan" }, { status: "HILANG" }, { type: "Transfer" }, { type: "Pengeluaran" }, { account_id: asing.rekening }, {}]) {
      assert.equal((await ubah(t.orang, isi)).status, 400, JSON.stringify(isi));
    }
    assert.equal((await t.jadwal({ type: "Pengeluaran", amount: 0 })).status, 400);
    assert.equal((await ubah(asing.orang, { amount: 1 })).status, 404);
    assert.equal((await asing.orang.hapus(jalur)).status, 404);
    assert.equal((await ubah(t.orang, { amount: 75_000, target_amount: 500_000 })).status, 200);
    const [baris] = (await t.orang.get("/api/member/recurring")).data.items;
    assert.equal(baris.amount, 75_000);
    assert.deepEqual(JSON.parse(baris.payload_json), { targetAmount: 500_000, icon: "🏖️" });
    assert.equal((await t.orang.hapus(jalur)).status, 200);
    assert.deepEqual((await t.orang.get("/api/member/recurring")).data.items, []);
  });

  test("telat sebentar disusul, telat lama dilompati, yang dijeda dibiarkan", async () => {
    const [sebentar, lama, jeda] = await Promise.all([siapkan(), siapkan(), siapkan()]);
    const harian = { type: "Pengeluaran", category: "Kopi", amount: 10_000, interval: "Harian" };
    await sebentar.jadwal({ ...harian, next_date: hariIni(-2) });
    await lama.jadwal({ ...harian, interval: "Bulanan", next_date: hariIni(-10) });
    await jeda.jadwal({ ...harian, next_date: hariIni(-2), status: "PAUSED" });
    await Promise.all([s.cron("0 3 * * *"), s.cron("0 3 * * *")]);
    await s.cron("0 3 * * *");
    assert.deepEqual([await sebentar.saldo(), await lama.saldo(), await jeda.saldo()], [970_000, 1_000_000, 1_000_000]);
    const tanggal = await s.baris("SELECT substr(date, 1, 10) AS d FROM transactions WHERE user_id = ? ORDER BY date", sebentar.orang.id);
    assert.deepEqual(tanggal.map((b) => b.d), [hariIni(-2), hariIni(-1), hariIni()]);
    const { next_date } = await s.satu("SELECT next_date FROM recurring WHERE user_id = ?", lama.orang.id);
    assert.ok(next_date.slice(0, 10) > hariIni());
    assert.deepEqual((await s.baris("SELECT title FROM notifications WHERE user_id = ?", lama.orang.id)).map((k) => k.title), ["Jadwal Berulang Terlewat"]);
  });
});

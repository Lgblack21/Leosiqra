import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { FOTO, hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer();
const ref = () => ({ request_id: randomUUID() });
const siapkan = async (pilihan) => {
  const orang = await s.member({ plan: "PRO", paket: "PRO", habis: "2099-01-01T00:00:00.000Z" });
  const toko = await s.usaha(orang, pilihan);
  const kabar = async () => (await s.baris("SELECT title, body, url FROM notifications WHERE user_id = ? ORDER BY title", orang.id)).map((k) => ({ ...k, title: k.title.replaceAll("\u00a0", " "), body: k.body.replaceAll("\u00a0", " ") }));
  const matikan = (jenis) => s.ubah("UPDATE users SET metadata_json = json_set(metadata_json, '$.prefs', json(?)) WHERE id = ?", JSON.stringify({ notify: { [jenis]: false } }), orang.id);
  return { orang, ...toko, kabar, matikan, saldo: () => s.saldoKas(toko.kas) };
};
const dibuat = async (janji) => {
  const jawaban = await janji;
  assert.equal(jawaban.status, 201, jawaban.teks);
  return jawaban.data;
};
const berulang = async (cron, waktu) => {
  await Promise.all([s.cron(cron, waktu), s.cron(cron, waktu)]);
  await s.cron(cron, waktu);
};

describe("ringkasan tagihan pinjaman", () => {
  const pagi = (menit = 0) => new Date(`${hariIni()}T00:0${menit}:00.000Z`);
  const usahaPinjaman = async () => {
    const t = await siapkan({ jenis: "pinjaman", saldo: 5_000_000 });
    const jalur = `${t.jalur}/pinjaman`;
    const pinjam = async (mulai, isi = {}) => {
      const { id } = (await t.orang.post(`${jalur}/peminjam`, { name: `Orang ${randomUUID().slice(0, 4)}`, wa: "081234567890", address: "Jalan Tes 1" })).data;
      for (const foto of ["foto", "ktp"]) await t.orang.put(`${jalur}/peminjam/${id}/${foto}`, { imageBase64: FOTO });
      await dibuat(t.orang.post(`${jalur}/peminjam/${id}/daftar`, { consent: true }));
      const due_dates = Array.from({ length: 10 }, (_, i) => hariIni(mulai + i));
      return (await dibuat(t.orang.post(`${jalur}/loans`, {
        borrower_id: id, principal: 500_000, admin_fee: 0, installment: 60_000, count: 10, frequency: "harian", date: hariIni(mulai - 1), due_dates, ...ref(), ...isi,
      }))).id;
    };
    const bayar = (id, amount) => dibuat(t.orang.post(`${jalur}/loans/${id}/pay`, { amount, ...ref() }));
    const uang = async () => [await t.saldo(), await s.baris("SELECT id, total, status, due_dates_json FROM shop_loans WHERE owner_id = ? ORDER BY id", t.orang.id), await s.baris("SELECT id, type, amount FROM shop_entries WHERE owner_id = ? ORDER BY id", t.orang.id)];
    return { ...t, pinjam, bayar, uang };
  };

  test("menjumlah tagihan dan tunggakan, sekali sehari, tanpa menyentuh uang", async () => {
    const t = await usahaPinjaman();
    await t.pinjam(-1);
    await t.bayar(await t.pinjam(-1), 60_000);
    await t.bayar(await t.pinjam(-1), 120_000);
    await t.pinjam(1);
    const sebelum = await t.uang();
    await berulang("* * * * *", pagi());
    await s.cron("* * * * *", pagi(9));
    assert.deepEqual(await t.kabar(), [{
      title: "🤝 Tagihan hari ini: 2 peminjam · Rp 180.000",
      body: "1 orang nunggak (Rp 60.000). Buka Tagihan hari ini di Usaha Tes.",
      url: `/usahaku?id=${t.id}#tagihan`,
    }]);
    assert.deepEqual(await t.uang(), sebelum);
  });

  test("hari tanpa jadwal hanya menyebut tunggakan", async () => {
    const t = await usahaPinjaman();
    const id = await t.pinjam(-10);
    await t.bayar(id, 500_000);
    await s.cron("* * * * *", pagi());
    const [kabar] = await t.kabar();
    assert.equal(kabar.title, "🤝 Tidak ada jadwal tagih hari ini · 1 tunggakan");
    assert.match(kabar.body, /Tunggakan Rp 100\.000 /);
  });

  test("diam di luar jam 7 pagi, saat dimatikan, dan saat akun nonaktif", async () => {
    const [biasa, mati, nonaktif] = await Promise.all([usahaPinjaman(), usahaPinjaman(), usahaPinjaman()]);
    for (const t of [biasa, mati, nonaktif]) await t.pinjam(-1);
    await s.cron("* * * * *", new Date(`${hariIni()}T01:00:00.000Z`));
    assert.deepEqual(await biasa.kabar(), []);
    await mati.matikan("loans");
    await s.ubah("UPDATE users SET status = 'NONAKTIF' WHERE id = ?", nonaktif.orang.id);
    await s.cron("* * * * *", pagi());
    assert.deepEqual([(await biasa.kabar()).length, await mati.kabar(), await nonaktif.kabar()], [1, [], []]);
  });
});

describe("pengingat utang supplier", () => {
  test("H-3 dan H-1 dikirim sekali dengan sisa yang benar, tanpa mengubah kas", async () => {
    const t = await siapkan();
    const utang = async (party, hari, bayar = 0) => {
      const { id } = await dibuat(t.orang.post(`${t.jalur}/expense`, { amount: 300_000, item: "Gula", tempo: { party, due: hariIni(hari) }, ...ref() }));
      if (bayar) await dibuat(t.orang.post(`${t.jalur}/entries/${id}/pay`, { amount: bayar, ...ref() }));
    };
    await utang("Agen A", 3, 100_000);
    await utang("Agen B", 1);
    await utang("Agen C", 2);
    await utang("Agen D", 3, 300_000);
    const saldo = await t.saldo();
    await berulang("0 3 * * *");
    const kabar = await t.kabar();
    assert.deepEqual(kabar.map((k) => k.title), ["🧾 Utang ke Agen A jatuh tempo 3 hari lagi", "🧾 Utang ke Agen B jatuh tempo besok"]);
    assert.match(kabar[0].body, /^Sisa Rp 200\.000, /);
    assert.match(kabar[1].body, /^Sisa Rp 300\.000, /);
    assert.equal(await t.saldo(), saldo);
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM shop_entries WHERE owner_id = ? AND type = 'biaya' AND amount = 300000", t.orang.id)).n, 4);
  });

  test("diam saat pengingat tagihan dimatikan", async () => {
    const t = await siapkan();
    await dibuat(t.orang.post(`${t.jalur}/expense`, { amount: 300_000, item: "Gula", tempo: { party: "Agen", due: hariIni(1) }, ...ref() }));
    await t.matikan("bills");
    await s.cron("0 3 * * *");
    assert.deepEqual(await t.kabar(), []);
  });
});

describe("biaya rutin", () => {
  const rutin = async (t, isi = {}, mundur = 0) => {
    const id = randomUUID();
    const hari = new Date(`${hariIni(mundur)}T00:00:00Z`).getUTCDay() || 7;
    await dibuat(t.orang.post(`${t.jalur}/rutin`, { name: "Sewa", amount: 100_000, freq: "mingguan", day: hari, mode: "otomatis", request_id: id, ...isi }));
    await s.ubah("UPDATE shop_recurring SET next_date = ? WHERE id = ?", hariIni(mundur), id);
    return async () => (await s.satu("SELECT next_date FROM shop_recurring WHERE id = ?", id)).next_date;
  };
  const catatan = (t) => s.baris("SELECT date FROM shop_entries WHERE owner_id = ? AND type = 'biaya' ORDER BY date", t.orang.id);

  test("yang tertinggal disusul satu per satu tanpa dobel", async () => {
    const t = await siapkan();
    const berikut = await rutin(t, {}, -14);
    await berulang("0 3 * * *");
    assert.equal(await t.saldo(), 700_000);
    assert.deepEqual((await catatan(t)).map((c) => c.date), [hariIni(-14), hariIni(-7), hariIni()]);
    assert.equal(await berikut(), hariIni(7));
    const kabar = await t.kabar();
    assert.equal(kabar.length, 3);
    assert.ok(kabar.every((k) => k.title === "🧾 Sewa dicatat otomatis" && k.body === "Rp 100.000 dari Kas toko · Usaha Tes."));
  });

  test("mode ingatkan memberi tahu sekali tanpa memotong kas", async () => {
    const t = await siapkan();
    const berikut = await rutin(t, { mode: "ingatkan" });
    await berulang("0 3 * * *");
    assert.deepEqual((await t.kabar()).map((k) => k.title), ["🧾 Waktunya bayar Sewa"]);
    assert.deepEqual([await t.saldo(), await catatan(t), await berikut()], [1_000_000, [], hariIni()]);
  });

  test("kas kurang tidak dicatat, diberi tahu sekali, lalu tercatat setelah kas cukup", async () => {
    const t = await siapkan({ saldo: 50_000 });
    const berikut = await rutin(t);
    await berulang("0 3 * * *");
    assert.deepEqual((await t.kabar()).map((k) => k.title), ["⚠️ Sewa belum tercatat"]);
    assert.deepEqual([await t.saldo(), await catatan(t), await berikut()], [50_000, [], hariIni()]);
    await dibuat(t.orang.post(`${t.jalur}/sale`, { amount: 100_000, product: "Kopi", ...ref() }));
    await s.cron("0 3 * * *");
    assert.deepEqual([await t.saldo(), await berikut()], [50_000, hariIni(7)]);
  });
});

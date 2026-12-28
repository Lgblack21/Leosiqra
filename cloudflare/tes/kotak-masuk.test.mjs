import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { SANDI, hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer({ OPENROUTER_API_KEY: "kunci-ai" });
const KOTAK = "/api/member/inbox";
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);
const isiKotak = async (orang) => (await orang.get(KOTAK)).data.items;
const usulan = (lain = {}) => ({ id: randomUUID(), aplikasi: "BCA mobile", jenis: "pengeluaran", nominal: 25_000, catatan: "Warung Bu Sri", waktu: Date.now(), ...lain });
const kirim = (orang, ...items) => orang.post(`${KOTAK}/notif`, { items });

describe("usulan dari notifikasi HP", () => {
  test("kirim ulang tidak dobel dan yang rusak dilewati", async () => {
    const orang = await s.member();
    const benar = usulan();
    const rusak = [usulan({ nominal: -1 }), usulan({ jenis: "transfer" }), usulan({ aplikasi: "" }), usulan({ id: "1" }), usulan({ waktu: Date.now() - 61 * 86_400_000 }), null];
    assert.equal((await kirim(orang, benar, ...rusak)).data.diterima, 1);
    await Promise.all([kirim(orang, benar), kirim(orang, benar)]);
    const items = await isiKotak(orang);
    assert.deepEqual(items.map((i) => [i.source, i.sender, i.suggestion.amount, i.suggestion.type]), [["notif", "BCA mobile", 25_000, "pengeluaran"]]);
    assert.equal((await orang.post(`${KOTAK}/notif`, { items: Array.from({ length: 51 }, () => usulan()) })).status, 400);
  });

  test("kategori mengikuti catatan yang sama milik sendiri", async () => {
    const [orang, lain] = await Promise.all([s.member(), s.member()]);
    await s.catat(orang, "pengeluaran", 1, "Makan", hariIni(), { note: "warung bu sri" });
    for (const o of [orang, lain]) await kirim(o, usulan());
    assert.deepEqual([(await isiKotak(orang))[0].suggestion.category, (await isiKotak(lain))[0].suggestion.category], ["Makan", null]);
  });

  test("disimpan hanya sekali, dan hanya oleh pemiliknya", async () => {
    const [orang, lain] = await Promise.all([s.member(), s.member()]);
    await kirim(orang, usulan(), usulan({ nominal: 9_000 }));
    const [satu, dua] = (await isiKotak(orang)).map((i) => `${KOTAK}/${i.id}`);
    assert.equal((await lain.post(`${satu}/claim`)).status, 409);
    await lain.post(`${satu}/ignore`);
    assert.equal((await isiKotak(orang)).length, 2);
    assert.deepEqual((await status([orang.post(`${satu}/claim`), orang.post(`${satu}/claim`)])).sort(), [200, 409]);
    await orang.post(`${satu}/release`);
    assert.equal((await isiKotak(orang)).length, 2);

    await orang.post(`${satu}/claim`);
    const milikLain = randomUUID();
    const milikSendiri = randomUUID();
    await s.catat(lain, "pengeluaran", 1, "Makan", hariIni(), { id: milikLain });
    await s.catat(orang, "pengeluaran", 1, "Makan", hariIni(), { id: milikSendiri });
    assert.deepEqual(await status([orang.post(`${satu}/link`, { transactionId: milikLain }), orang.post(`${satu}/link`, { transactionId: milikSendiri })]), [404, 200]);
    await orang.post(`${satu}/release`);
    await orang.post(`${dua}/ignore`);
    assert.deepEqual(await isiKotak(orang), []);
  });

  test("transaksi yang sama dari email ditandai kembar", async () => {
    const orang = await s.member();
    await kirim(orang, usulan(), usulan({ nominal: 1_000 }));
    await s.ubah(
      "INSERT INTO inbox_items (id, user_id, source, source_ref, title, suggestion_json, received_at, created_at) VALUES (?, ?, 'email', 'x', 'Email', ?, ?, ?)",
      randomUUID(), orang.id, JSON.stringify({ type: "pengeluaran", amount: 25_000 }), new Date().toISOString(), new Date().toISOString(),
    );
    const kembar = Object.fromEntries((await isiKotak(orang)).map((i) => [`${i.source} ${i.suggestion.amount}`, i.kembar?.source ?? null]));
    assert.deepEqual(kembar, { "notif 25000": "email", "notif 1000": null, "email 25000": "notif" });
  });
});

describe("email bank yang diteruskan", () => {
  const nyalakan = async (orang) => {
    await orang.post(`${KOTAK}/email`, { aksi: "aktifkan" });
    return (await orang.post(`${KOTAK}/email/alamat`, { password: SANDI })).data.alamat;
  };
  const surat = (isi, { dari = "notifikasi@bca.co.id", judul = "Transaksi Berhasil", id = randomUUID() } = {}) =>
    [`From: ${dari}`, `Subject: ${judul}`, `Message-ID: <${id}@tes>`, `Date: ${new Date().toUTCString()}`, "Content-Type: text/plain; charset=utf-8", "", isi].join("\r\n");
  const BELANJA = "Pembayaran berhasil\nNominal: Rp 45.000\nMerchant: Toko Maju\n";

  test("alamat utuh hanya keluar dengan kata sandi", async () => {
    const orang = await s.member();
    const awal = await orang.post(`${KOTAK}/email`, { aksi: "aktifkan" });
    assert.match(awal.data.alamat, /•/);
    assert.equal((await orang.post(`${KOTAK}/email/alamat`, { password: "salah" })).status, 400);
    assert.match((await orang.post(`${KOTAK}/email/alamat`, { password: SANDI })).data.alamat, /^catat-[a-z0-9]{12}@leosiqra\.com$/);
    assert.equal((await orang.post(`${KOTAK}/email`, { aksi: "hapus semua" })).status, 400);
  });

  test("jadi satu usulan walau terkirim dua kali, tanpa AI", async () => {
    const orang = await s.member();
    const alamat = await nyalakan(orang);
    const email = surat(BELANJA);
    for (let i = 0; i < 2; i++) assert.equal((await s.kirimEmail("notifikasi@bca.co.id", alamat, email)).ditolak, null);
    const items = await isiKotak(orang);
    assert.deepEqual(items.map((i) => [i.source, i.sender, i.suggestion.amount, i.suggestion.note]), [["email", "BCA", 45_000, "Toko Maju"]]);
    assert.deepEqual((await s.notif(orang)).map((n) => [n.title, n.url]), [["Transaksi baru dari email", "/kotak-masuk"]]);
    assert.equal(s.keluar.filter((k) => k.url.includes("openrouter")).length, 0);
  });

  test("email berisi kode rahasia dibuang tanpa jejak", async () => {
    const orang = await s.member();
    const alamat = await nyalakan(orang);
    await s.kirimEmail("notifikasi@bca.co.id", alamat, surat("Kode OTP adalah 123456 untuk Rp 50.000", { judul: "Kode OTP" }));
    for (const isi of [
      "OTP123456 untuk transaksi Rp 50.000",
      "O.T.P: 123456. Transaksi Rp 50.000",
      "Gunakan 765432 sebagai kode transaksi Rp 1.000.000",
      "Masukkan kode berikut:\n882211\nuntuk pembayaran Rp 75.000",
      "TAC 445566 untuk transfer Rp 20.000",
      "PIN sementara: 123456. Limit Rp 5.000.000",
    ])
      await s.kirimEmail("notifikasi@bca.co.id", alamat, surat(isi, { judul: "Informasi transaksi" }));
    assert.deepEqual(await isiKotak(orang), []);
    assert.equal(s.keluar.filter((k) => k.url.includes("openrouter")).length, 0);
  });

  test("imbauan OTP dan kode referensi tidak membuang email transaksi", async () => {
    const orang = await s.member();
    const alamat = await nyalakan(orang);
    await s.kirimEmail("notifikasi@bca.co.id", alamat, surat(`${BELANJA}\nKode referensi: 12345678\nJangan berikan PIN atau kode OTP kepada siapa pun.`));
    assert.equal((await isiKotak(orang)).length, 1);
  });

  test("email yang tidak dikenal hanya dibaca AI kalau diizinkan", async () => {
    const orang = await s.member({ plan: "PRO", paket: "PRO", habis: "2099-01-01T00:00:00.000Z" });
    const alamat = await nyalakan(orang);
    const keAi = () => s.keluar.filter((k) => k.url.includes("openrouter.ai/api/v1/chat"));
    const kirimSatu = () => s.kirimEmail("toko@contoh.id", alamat, surat("Halo, ada Rp 70.000 dari rekening 1234567890.", { dari: "toko@contoh.id", judul: "Info" }));
    await kirimSatu();
    assert.deepEqual((await isiKotak(orang)).map((i) => i.suggestion), [null]);
    assert.equal(keAi().length, 0);
    assert.equal((await orang.post("/api/member/izin", { jenis: "ai", setuju: true })).status, 200);
    await kirimSatu();
    assert.ok(keAi().length > 0 && keAi().every((k) => k.isi.includes("70.000") && !k.isi.includes("1234567890")));
  });

  test("alamat lama, salah, dan akun nonaktif ditolak", async () => {
    const orang = await s.member();
    const lama = await nyalakan(orang);
    await orang.post(`${KOTAK}/email`, { aksi: "ganti" });
    const baru = (await orang.post(`${KOTAK}/email/alamat`, { password: SANDI })).data.alamat;
    const coba = async (ke) => (await s.kirimEmail("notifikasi@bca.co.id", ke, surat(BELANJA))).ditolak;
    assert.deepEqual([await coba(lama), await coba("catat-aaaaaaaaaaaa@leosiqra.com"), await coba(baru)], ["Alamat tidak dikenal", "Alamat tidak dikenal", null]);
    await s.ubah("UPDATE users SET status = 'NONAKTIF' WHERE id = ?", orang.id);
    assert.equal(await coba(baru), "Alamat tidak dikenal");
  });
});

describe("notifikasi dan email untuk transaksi yang sama", () => {
  const MENIT = 60_000;
  const suratBca = (nominal, merchant, waktu) =>
    ["From: notifikasi@bca.co.id", "Subject: Transaksi Berhasil", `Message-ID: <${randomUUID()}@tes>`, `Date: ${new Date(waktu).toUTCString()}`, "Content-Type: text/plain; charset=utf-8", "", `Pembayaran berhasil\nNominal: Rp ${nominal}\nMerchant: ${merchant}\n`].join("\r\n");
  const siapkan = async () => {
    const orang = await s.member();
    await orang.post(`${KOTAK}/email`, { aksi: "aktifkan" });
    const alamat = (await orang.post(`${KOTAK}/email/alamat`, { password: SANDI })).data.alamat;
    return { orang, email: (merchant = "Toko Maju", waktu = Date.now()) => s.kirimEmail("notifikasi@bca.co.id", alamat, suratBca(45_000, merchant, waktu)) };
  };
  const notif = (lain = {}) => usulan({ nominal: 45_000, catatan: "TOKO MAJU JKT", ...lain });
  const simpan = async (orang, item) => {
    const id = randomUUID();
    assert.equal((await orang.post(`${KOTAK}/${item.id}/claim`)).status, 200);
    await s.catat(orang, "pengeluaran", item.suggestion.amount, "Makan", hariIni(), { id });
    assert.equal((await orang.post(`${KOTAK}/${item.id}/link`, { transactionId: id })).status, 200);
    return id;
  };
  const baris = (orang) => s.baris("SELECT source, status, transaction_id FROM inbox_items WHERE user_id = ? ORDER BY source", orang.id);

  test("jadi satu kartu, satu kabar, dan sekali simpan", async () => {
    const { orang, email } = await siapkan();
    await kirim(orang, notif({ mungkinTransfer: true }));
    await email();
    const items = await isiKotak(orang);
    assert.deepEqual(items.map((i) => [i.source, i.gabungan?.source, i.kembar, i.suggestion.note, i.suggestion.mungkin_transfer]), [["email", "notif", null, "Toko Maju", true]]);
    assert.deepEqual(await s.notif(orang), []);
    const tx = await simpan(orang, items[0]);
    assert.deepEqual(await isiKotak(orang), []);
    assert.deepEqual(await baris(orang), ["email", "notif"].map((source) => ({ source, status: "DISIMPAN", transaction_id: tx })));
  });

  test("batal simpan mengembalikan satu kartu, tolak membuang keduanya", async () => {
    const { orang, email } = await siapkan();
    await kirim(orang, notif());
    await email();
    const [item] = await isiKotak(orang);
    await orang.post(`${KOTAK}/${item.id}/claim`);
    await orang.post(`${KOTAK}/${item.id}/release`);
    assert.deepEqual((await isiKotak(orang)).map((i) => i.gabungan?.id), [item.gabungan.id]);
    const lain = await s.member();
    await lain.post(`${KOTAK}/${randomUUID()}/ignore`, { gabungan: item.gabungan.id });
    assert.equal((await isiKotak(orang)).length, 1);
    await orang.post(`${KOTAK}/${item.id}/ignore`, { gabungan: item.gabungan.id });
    assert.deepEqual((await baris(orang)).map((b) => b.status), ["DIABAIKAN", "DIABAIKAN"]);
  });

  test("yang datang setelah pasangannya disimpan tidak muncul lagi", async () => {
    const { orang, email } = await siapkan();
    await email();
    const tx = await simpan(orang, (await isiKotak(orang))[0]);
    const item = notif({ waktu: Date.now() - MENIT });
    await kirim(orang, item);
    await kirim(orang, item);
    assert.deepEqual(await isiKotak(orang), []);
    assert.deepEqual((await baris(orang)).map((b) => b.transaction_id), [tx, tx]);
    await kirim(orang, notif());
    assert.deepEqual((await isiKotak(orang)).map((i) => [i.source, i.kembar?.tersimpan]), [["notif", true]]);
  });

  test("tetap muncul kalau transaksi pasangannya sudah dihapus atau belum jadi", async () => {
    for (const hapus of [true, false]) {
      const { orang, email } = await siapkan();
      await email();
      const [item] = await isiKotak(orang);
      if (hapus) await s.ubah("DELETE FROM transactions WHERE id = ?", await simpan(orang, item));
      else await orang.post(`${KOTAK}/${item.id}/claim`);
      await kirim(orang, notif());
      assert.deepEqual((await isiKotak(orang)).map((i) => [i.source, i.kembar?.tersimpan]), [["notif", true]]);
    }
  });

  test("yang meragukan tetap dipisah dengan peringatan", async () => {
    const kasus = {
      "bank lain": [notif({ aplikasi: "Livin' by Mandiri" })],
      "bank tidak dikenal": [notif({ aplikasi: "blu by BCA Digital" })],
      "nama lain": [notif({ catatan: "Apotek Sehat" })],
      "lewat 15 menit": [notif({ waktu: Date.now() - 20 * MENIT })],
      "dua calon": [notif(), notif()],
    };
    for (const [nama, daftar] of Object.entries(kasus)) {
      const { orang, email } = await siapkan();
      await kirim(orang, ...daftar);
      await email();
      const items = await isiKotak(orang);
      assert.equal(items.length, daftar.length + 1, nama);
      assert.ok(items.every((i) => i.gabungan === null && i.kembar), nama);
    }
    const { orang, email } = await siapkan();
    await kirim(orang, notif({ jenis: "pemasukan" }), notif({ nominal: 45_001 }));
    await email();
    assert.deepEqual((await isiKotak(orang)).map((i) => [i.gabungan, i.kembar]), Array(3).fill([null, null]));
  });

  test("dua belanja bernominal sama masing-masing jadi satu kartu", async () => {
    const { orang, email } = await siapkan();
    const tadi = Date.now() - 60 * MENIT;
    await kirim(orang, notif(), notif({ waktu: tadi }));
    await email();
    await email("Toko Maju", tadi);
    const items = await isiKotak(orang);
    assert.deepEqual(items.map((i) => [i.gabungan?.source, i.kembar]), Array(2).fill(["notif", null]));
    await simpan(orang, items[0]);
    assert.deepEqual((await isiKotak(orang)).map((i) => i.id), [items[1].id]);
  });

  test("tolak tanpa isi permintaan tetap jalan", async () => {
    const { orang } = await siapkan();
    await kirim(orang, notif());
    const [item] = await isiKotak(orang);
    assert.equal((await orang.post(`${KOTAK}/${item.id}/ignore`, new Uint8Array())).status, 200);
    assert.deepEqual(await isiKotak(orang), []);
  });
});

describe("tautan Google Sheets dan Calendar", () => {
  const FEED = "/api/member/feeds";
  const jalur = (url) => new URL(url).pathname;

  test("isi hanya milik pembuat tautan, dan tautan lama mati", async () => {
    const [orang, lain, publik] = [await s.member(), await s.member(), s.pengunjung()];
    await s.catat(orang, "pengeluaran", 12_345, "Makan", hariIni(), { note: '=HYPERLINK("x")' });
    await s.catat(lain, "pengeluaran", 99_999, "Rahasia", hariIni());
    const lama = jalur((await orang.post(`${FEED}/sheets`)).data.url);
    const csv = await publik.get(lama);
    assert.equal(csv.status, 200);
    assert.ok(csv.teks.includes("12345") && !csv.teks.includes("Rahasia"));
    assert.ok(!/(^|,|")=HYPERLINK/m.test(csv.teks));
    const baru = jalur((await orang.post(`${FEED}/sheets`)).data.url);
    assert.deepEqual(await status([publik.get(lama), publik.get(baru), publik.get(baru.replace("sheets", "calendar")), publik.get(`${baru.slice(0, -6)}${baru.at(-6) === "a" ? "bb" : "aa"}.csv`)]), [404, 200, 404, 404]);
    assert.equal((await orang.post(`${FEED}/lain`)).status, 404);
    await orang.hapus(`${FEED}/sheets`);
    assert.equal((await publik.get(baru)).status, 404);
    assert.deepEqual((await orang.get(FEED)).data, { sheets: null, calendar: null });
  });

  test("kalender memuat jadwal rutin dan jatuh tempo kartu", async () => {
    const orang = await s.member();
    const akun = await s.rekening(orang);
    await s.ubah("INSERT INTO recurring (id, user_id, name, type, category, account_id, amount, interval, next_date, created_at, updated_at) VALUES (?, ?, 'Internet, rumah', 'Pengeluaran', 'Tagihan', ?, 300000, 'Bulanan', '2027-03-13', 'x', 'x')", randomUUID(), orang.id, akun);
    await s.ubah(`INSERT INTO accounts (id, user_id, name, type, balance, currency, payload_json, created_at, updated_at) VALUES (?, ?, 'Kartu Tes', 'Credit Card', 0, 'IDR', '{"statementDay":25,"dueDay":13}', 'x', 'x')`, randomUUID(), orang.id);
    const { teks, header } = await s.pengunjung().get(jalur((await orang.post(`${FEED}/calendar`)).data.url));
    assert.match(header.get("content-type"), /text\/calendar/);
    assert.equal(teks.match(/BEGIN:VEVENT/g).length, 2);
    assert.ok(teks.includes("DTSTART;VALUE=DATE:20270313") && teks.includes("Internet\\, rumah") && teks.includes("Jatuh tempo Kartu Tes"));
  });

  test("akun yang dinonaktifkan langsung di database kehilangan tautannya", async () => {
    const orang = await s.member();
    const tautan = jalur((await orang.post(`${FEED}/sheets`)).data.url);
    await s.ubah("UPDATE users SET status = 'NONAKTIF' WHERE id = ?", orang.id);
    assert.equal((await s.pengunjung().get(tautan)).status, 404);
    await s.ubah("UPDATE users SET status = 'AKTIF' WHERE id = ?", orang.id);
    assert.equal((await s.pengunjung().get(tautan)).status, 404);
  });
});

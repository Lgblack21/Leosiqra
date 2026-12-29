import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { siapkanServer } from "./alat.mjs";

const s = siapkanServer({ CLOUDINARY_CLOUD_NAME: "awan", CLOUDINARY_API_KEY: "kunci", CLOUDINARY_API_SECRET: "rahasia-awan", TELEGRAM_BOT_TOKEN: "bot", TELEGRAM_CHAT_ID: "1", COMPOSIO_API_KEY: "composio" });
s.palsu["https://api.telegram.org/"] = { ok: true };
const HARIAN = "0 3 * * *";
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);
const emailKe = (orang) => s.keluar.filter((k) => k.url.startsWith("https://api.resend.com/") && k.isi.includes(orang.email)).map((k) => JSON.parse(k.isi));
const jalankan = async (waktu, cron = HARIAN) => {
  await s.jam(waktu);
  await Promise.all([s.cron(cron, new Date(waktu)), s.cron(cron, new Date(waktu))]);
};

describe("laporan bulanan lewat email", () => {
  const PILIHAN = "/api/member/email-report";

  test("sekali per bulan, hanya untuk yang menyalakan, dan gagal kirim dicoba lagi", async () => {
    const [orang, diam, kosong] = await Promise.all([s.member(), s.member(), s.member()]);
    assert.equal((await orang.put(PILIHAN, { enabled: "ya" })).status, 400);
    for (const o of [orang, kosong]) await o.put(PILIHAN, { enabled: true });
    assert.deepEqual([(await orang.get(PILIHAN)).data.enabled, (await diam.get(PILIHAN)).data.enabled], [true, false]);
    for (const o of [orang, diam]) {
      await s.catat(o, "pemasukan", 5_000_000, "Gaji", "2027-02-01");
      await s.catat(o, "pengeluaran", 1_200_000, "Makan", "2027-02-10");
      await s.catat(o, "pengeluaran", 2_000_000, "Investasi Saham", "2027-02-11");
      await s.catat(o, "pengeluaran", 777_000, "Makan", "2027-03-01");
    }
    s.resendMati = true;
    await jalankan("2027-03-02T03:00:00.000Z");
    s.resendMati = false;
    s.keluar.length = 0;
    await jalankan("2027-03-03T03:00:00.000Z");
    await jalankan("2027-03-04T03:00:00.000Z");
    const [surat, ...lagi] = emailKe(orang);
    assert.deepEqual([lagi.length, emailKe(diam).length, emailKe(kosong).length], [0, 0, 0]);
    const teks = surat.text.replaceAll("\u00a0", " ");
    assert.match(surat.subject, /Februari 2027/);
    assert.ok(teks.includes("Pemasukan: Rp 5.000.000") && teks.includes("Pengeluaran: Rp 1.200.000") && teks.includes("Selisih: Rp 3.800.000"));

    const tautan = new URL(surat.headers["List-Unsubscribe"].slice(1, -1));
    const publik = s.pengunjung();
    const jalur = tautan.pathname + tautan.search;
    const salah = jalur.replace(orang.id, diam.id);
    assert.deepEqual([(await publik.get(jalur)).status, (await publik.post(salah)).status], [200, 400]);
    assert.equal((await orang.get(PILIHAN)).data.enabled, true);
    assert.equal((await publik.post(jalur)).status, 200);
    assert.equal((await orang.get(PILIHAN)).data.enabled, false);
  });

  test("tidak dikirim sesudah tanggal 7", async () => {
    const orang = await s.member();
    await orang.put(PILIHAN, { enabled: true });
    await s.catat(orang, "pengeluaran", 1_000, "Makan", "2027-02-10");
    await jalankan("2027-03-08T03:00:00.000Z");
    assert.equal(emailKe(orang).length, 0);
    await s.jam(null);
  });
});

describe("kirim data ke email sendiri", () => {
  const JALUR = "/api/member/email-data";
  const kirim = (orang, isi = {}) => orang.post(JALUR, isi);

  test("tujuan selalu email akun, isi sesuai rentang, dua kali sehari", async () => {
    const [orang, lain] = await Promise.all([s.member(), s.member()]);
    assert.equal((await kirim(orang)).status, 400);
    await s.catat(orang, "pengeluaran", 11_111, "Makan", "2026-11-05");
    await s.catat(orang, "pengeluaran", 22_222, "Makan", "2026-12-05");
    await s.catat(lain, "pengeluaran", 33_333, "Rahasia", "2026-11-05");
    assert.deepEqual(await status([kirim(orang, { from: "2026-02-30" }), kirim(orang, { from: "2026-12-01", to: "2026-11-01" })]), [400, 400]);
    s.resendMati = true;
    assert.equal((await kirim(orang)).status, 502);
    s.resendMati = false;
    s.keluar.length = 0;
    const hasil = await status([1, 2, 3, 4].map(() => kirim(orang, { from: "2026-11-01", to: "2026-11-30", email: lain.email, to_email: lain.email })));
    assert.deepEqual(hasil.sort(), [200, 200, 429, 429]);
    assert.equal(emailKe(lain).length, 0);
    const [surat] = emailKe(orang);
    assert.deepEqual(surat.to, [orang.email]);
    const csv = Buffer.from(surat.attachments[0].content, "base64").toString();
    assert.ok(csv.includes("11111") && !csv.includes("22222") && !csv.includes("33333"));
  });

  test("batas 25 kiriman sehari untuk semua orang", async () => {
    const orang = await s.member();
    await s.catat(orang, "pengeluaran", 1_000, "Makan", "2026-11-05");
    const terpakai = (await s.satu("SELECT COUNT(*) AS n FROM monthly_report_log WHERE period LIKE 'data/%'")).n;
    for (let i = terpakai; i < 25; i++) await s.ubah("INSERT INTO monthly_report_log (user_id, period, status, created_at) VALUES (?, ?, 'terkirim', ?)", (await s.buatAkun()).id, `data/lain/${i}`, new Date().toISOString());
    assert.equal((await kirim(orang)).status, 429);
  });
});

describe("saran dan laporan AI", () => {
  const JALUR = "/api/member/feedback";

  test("isian diperiksa, email disamarkan, dan isi laporan AI tidak keluar", async () => {
    const orang = await s.member();
    const pesan = (lain) => orang.post(JALUR, { category: "saran", message: "Tolong tambah <b>grafik</b>", rating: 9, page: "http://luar", ...lain });
    assert.deepEqual(await status([pesan({ category: "lain" }), pesan({ message: "abc" }), pesan({ message: "x".repeat(1001) })]), [400, 400, 400]);
    assert.equal((await pesan()).status, 201);
    assert.equal((await pesan({ category: "ai", message: "Saldo saya disebut Rp 9.876.543" })).status, 201);
    const kabar = s.keluar.filter((k) => k.url.includes("api.telegram.org")).map((k) => k.isi).join("\n");
    assert.ok(kabar.includes("&lt;b&gt;grafik") && !kabar.includes(orang.email) && !kabar.includes("9.876.543"));
    const milik = (await orang.get(JALUR)).data.items;
    assert.deepEqual(milik.map((i) => [i.category, i.rating]).sort(), [["ai", null], ["saran", null]]);
  });

  test("maksimal 10 sehari", async () => {
    const orang = await s.member();
    for (let i = 0; i < 10; i++) await s.ubah("INSERT INTO feedback (id, user_id, category, message, created_at, updated_at) VALUES (?, ?, 'saran', 'x', ?, 'x')", randomUUID(), orang.id, new Date().toISOString());
    assert.equal((await orang.post(JALUR, { category: "saran", message: "Yang ke-11" })).status, 429);
  });

  test("hanya admin yang membaca semua dan membalas", async () => {
    const [orang, lain, admin] = [await s.member(), await s.member(), await s.admin()];
    const { id } = (await orang.post(JALUR, { category: "kritik", message: "Tombolnya kecil" })).data;
    const ADMIN = "/api/admin/feedback";
    assert.deepEqual(await status([orang.get(ADMIN), orang.patch(`${ADMIN}/${id}`, { reply: "x" })]), [403, 403]);
    assert.deepEqual(await status([admin.patch(`${ADMIN}/${id}`, {}), admin.patch(`${ADMIN}/${id}`, { status: "aneh" }), admin.patch(`${ADMIN}/tidak-ada`, { status: "dibaca" })]), [400, 400, 404]);
    assert.equal((await admin.patch(`${ADMIN}/${id}`, { reply: "Sudah dibesarkan" })).status, 200);
    const [balasan] = (await orang.get(JALUR)).data.items;
    assert.deepEqual([balasan.admin_reply, balasan.status], ["Sudah dibesarkan", "selesai"]);
    assert.deepEqual((await lain.get(JALUR)).data.items, []);
    assert.ok((await admin.get(ADMIN)).data.items.some((i) => i.id === id && i.user_email === orang.email));
  });
});

describe("wawasan dan tantangan", () => {
  test("wawasan bulanan dan mingguan tidak menghitung investasi", async () => {
    const [orang, baru] = await Promise.all([s.member(), s.member()]);
    await s.jam("2027-03-10T03:00:00.000Z");
    for (const [jumlah, kategori, tanggal] of [
      [300_000, "Makan", "2027-01-10"], [300_000, "Makan", "2027-02-10"], [200_000, "Makan", "2027-03-09"], [50_000, "Makan", "2027-03-01"],
      [9_000_000, "Investasi Saham", "2027-03-09"], [1_000_000, "Investasi Saham", "2027-03-02"],
    ]) await s.catat(orang, "pengeluaran", jumlah, kategori, tanggal);
    await s.ubah("INSERT INTO budgets (id, user_id, type, category, amount, period, created_at, updated_at) VALUES (?, ?, 'pengeluaran', 'Makan', 400000, 'monthly', 'x', 'x')", randomUUID(), orang.id);
    const bulanan = (await orang.get("/api/member/insights")).data.items;
    assert.deepEqual(bulanan.map((i) => i.id), ["anomaly-Makan", "budget-Makan", "monthly-trend"]);
    assert.match(bulanan[0].title, /naik 158%/);
    const { data } = await orang.get("/api/member/insights/weekly");
    assert.deepEqual([data.period, data.items[0].id, data.items[0].nilai.persen], [{ start: "2027-03-04", end: "2027-03-10" }, "weekly-spike-Makan", 300]);
    assert.deepEqual((await baru.get("/api/member/insights/weekly")).data.items.map((i) => i.id), ["weekly-empty"]);
    await s.jam(null);
  });

  test("streak, bulan surplus, dan level dihitung dari catatan sendiri", async () => {
    const orang = await s.member();
    await s.jam("2027-03-10T03:00:00.000Z");
    for (const hari of ["07", "08", "09"]) await s.catat(orang, "pengeluaran", 1_000, "Makan", `2027-03-${hari}`);
    for (const bulan of ["01", "02"]) {
      await s.catat(orang, "pemasukan", 100_000, "Gaji", `2027-${bulan}-05`);
      await s.catat(orang, "pengeluaran", 500_000, "Emas", `2027-${bulan}-06`, { related_type: "investasi" });
    }
    const { data } = await orang.get("/api/member/gamification");
    assert.deepEqual([data.streakDays, data.surplusStreakMonths, data.xp, data.level.level], [3, 2, 130, 2]);
    assert.deepEqual(data.badges.filter((b) => b.unlocked), []);
    await s.jam(null);
  });
});

describe("layanan pendukung", () => {
  test("me: identitas sendiri, kontak publik tanpa email pribadi", async () => {
    const orang = await s.member();
    await s.ubah("UPDATE admin_settings SET billing_email = 'pribadi@contoh.id' WHERE id = 'global'");
    const [masuk, tamu] = await Promise.all([orang.get("/api/auth/me"), s.pengunjung().get("/api/auth/me")]);
    assert.deepEqual([masuk.data.user.id, tamu.data.user, tamu.data.contact.billingEmail], [orang.id, null, "support@leosiqra.com"]);
    assert.ok(!tamu.teks.includes("pribadi@contoh.id") && !masuk.teks.includes("password"));
  });

  test("logo hanya untuk domain di daftar, dan hasilnya disimpan", async () => {
    const orang = await s.member();
    s.palsu["https://itunes.apple.com/"] = { results: [{ sellerName: "Netflix, Inc.", artworkUrl512: "https://gambar.tes/logo.png" }] };
    s.palsu["https://gambar.tes/"] = () => new Response(new Uint8Array(700), { headers: { "content-type": "image/png" } });
    assert.deepEqual(await status([s.pengunjung().get("/api/logo?d=netflix.com"), orang.get("/api/logo?d=127.0.0.1")]), [401, 404]);
    assert.ok(!s.keluar.some((k) => k.url.includes("127.0.0.1")));
    const logo = await orang.get("/api/logo?d=netflix.com");
    assert.deepEqual([logo.status, logo.header.get("content-type")], [200, "image/png"]);
    s.keluar.length = 0;
    assert.equal((await orang.get("/api/logo?d=netflix.com")).status, 200);
    assert.equal(s.keluar.length, 0);
  });

  test("kabar disaring, digabung, dan tautan luar https saja", async () => {
    const orang = await s.member();
    const berita = (judul, tautan, hari = 0) => `<item><title><![CDATA[${judul}]]></title><link>${tautan}</link><description>Isi</description><pubDate>${new Date(Date.now() - hari * 86_400_000).toUTCString()}</pubDate></item>`;
    s.palsu["https://www.cnbcindonesia.com/market/rss"] = () => new Response([
      berita("BI tahan suku bunga acuan bulan ini", "https://berita.tes/1"),
      berita("BI tahan suku bunga acuan bulan ini lagi", "https://berita.tes/2"),
      berita("Harga emas Antam naik tajam", "https://berita.tes/3"),
      berita("Harga emas lama", "https://berita.tes/4", 8),
      berita("Emas dan rupiah tanpa kunci", "http://berita.tes/5"),
      berita("Foto artis dan harga emas", "https://berita.tes/6"),
    ].join(""));
    const { data } = await orang.get("/api/member/kabar");
    assert.deepEqual(data.items.map((i) => [i.topic, i.related]).sort(), [["bunga", 1], ["emas", 0]]);
  });

  test("tanda tangan upload terkunci ke folder sendiri", async () => {
    const orang = await s.member();
    const { data } = await orang.post("/api/member/uploads/cloudinary-signature", { folder: "orang-lain" });
    assert.equal(data.folder, `leosiqra/${orang.id}`);
    assert.equal(data.signature, createHash("sha1").update(`allowed_formats=${data.allowedFormats}&folder=${data.folder}&timestamp=${data.timestamp}rahasia-awan`).digest("hex"));
    assert.ok(!JSON.stringify(data).includes("rahasia-awan"));
    const { data: tanda } = await orang.post("/api/member/uploads/sign", { fileName: "../../a b.png" });
    assert.match(tanda.key, new RegExp(`^payments/${orang.id}/[^/]+$`));
  });

  test("aplikasi dibuka hanya menerima nama yang dikenal", async () => {
    const orang = await s.member();
    assert.deepEqual(await status([orang.post("/api/member/app-opened", { app: "$.role" }), orang.post("/api/member/app-opened", { app: "leosiqra" })]), [400, 200]);
    assert.ok(JSON.parse((await s.satu("SELECT metadata_json AS m FROM users WHERE id = ?", orang.id)).m).appOpenedLeosiqra);
  });

  test("logo bank diisi admin tanpa menimpa logo upload", async () => {
    const [orang, admin] = [await s.member(), await s.adminPin()];
    const akun = async (nama, logo) => {
      const id = randomUUID();
      await s.ubah("INSERT INTO accounts (id, user_id, name, type, balance, currency, logo_url, created_at, updated_at) VALUES (?, ?, ?, 'Bank Account', 0, 'IDR', ?, 'x', 'x')", id, orang.id, nama, logo);
      return id;
    };
    const [kosong, punya, asing] = [await akun("BCA", null), await akun("BCA", "https://awan.tes/sendiri.png"), await akun("Dompet Ajaib", null)];
    const JALUR = "/api/admin/debug/backfill-bank-logos";
    assert.deepEqual([(await orang.post(JALUR)).status, (await admin.post(JALUR)).status], [403, 200]);
    const logo = async (id) => (await s.satu("SELECT logo_url AS l FROM accounts WHERE id = ?", id)).l;
    assert.match(await logo(kosong), /domain=bca\.co\.id/);
    assert.deepEqual([await logo(punya), await logo(asing)], ["https://awan.tes/sendiri.png", null]);
  });

  test("sisa masa aktif sambungan lama dikembalikan sekali", async () => {
    const orang = await s.member();
    const habis = new Date(Date.now() + 45 * 86_400_000).toISOString();
    await s.ubah("UPDATE users SET metadata_json = ? WHERE id = ?", JSON.stringify({ appActive: { gmail: habis }, prefs: { bahasa: "id" } }), orang.id);
    await s.ubah("INSERT INTO coin_ledger (id, user_id, amount, kind, idem_key, created_at) VALUES (?, ?, 50000, 'topup', ?, '2026-01-01')", randomUUID(), orang.id, randomUUID());
    for (const [harga, waktu] of [[10_000, "2026-11-01"], [20_000, "2026-12-01"]]) {
      await s.ubah("INSERT INTO coin_ledger (id, user_id, amount, kind, idem_key, created_at) VALUES (?, ?, ?, 'app_activation', ?, ?)", randomUUID(), orang.id, -harga, `app:gmail:${randomUUID()}`, waktu);
    }
    const waktu = new Date("2026-12-28T00:04:00.000Z");
    await Promise.all([s.cron("* * * * *", waktu), s.cron("* * * * *", waktu)]);
    assert.deepEqual((await s.baris("SELECT amount FROM coin_ledger WHERE user_id = ? AND kind = 'app_activation_refund'", orang.id)).map((r) => r.amount), [25_000]);
    assert.deepEqual(JSON.parse((await s.satu("SELECT metadata_json AS m FROM users WHERE id = ?", orang.id)).m), { prefs: { bahasa: "id" } });
  });
});

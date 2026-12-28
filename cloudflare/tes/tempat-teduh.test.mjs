import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Response } from "miniflare";
import { RAHASIA_PROMO, siapkanServer } from "./alat.mjs";

const s = siapkanServer({ QF_CLIENT_ID: "qf-palsu", QF_CLIENT_SECRET: "qf-palsu", APIINDONESIA_KEY: "kunci-api-palsu", GOOGLE_TTS_API_KEY: "kunci-suara-palsu" });
const PETA = "/api/member/places";
const API = "https://use.apiindonesia.id/api/v1";
const SUARA = "https://texttospeech.googleapis.com/v1/text:synthesize";
const NOMINATIM = "https://nominatim.openstreetmap.org";
const keluarKe = (awal) => s.keluar.filter((k) => k.url.startsWith(awal));
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);
const bulanSuara = () => new Date(Date.now() - 8 * 3_600_000).toISOString().slice(0, 7);
const mp3 = () => Response.json({ audioContent: Buffer.from("suara").toString("base64") });

describe("peta belanja", () => {
  test("lokasi hanya untuk transaksi sendiri, bisa diganti dan dihapus", async () => {
    const [orang, asing] = await Promise.all([s.member(), s.member()]);
    const rekening = await s.rekening(orang);
    const { data } = await orang.post("/api/member/quick-transaction", { type: "pengeluaran", amount: 20_000, category: "Kopi", account_id: rekening });
    const id = data.id ?? data.transaction?.id ?? (await s.satu("SELECT id FROM transactions WHERE user_id = ?", orang.id)).id;
    const jalur = `${PETA}/${id}`;
    assert.equal((await orang.put(jalur, { lat: -6.2, lng: 106.8, name: "Warung", source: "gps" })).status, 200);
    await orang.put(jalur, { lat: -6.21234567, lng: 106.8, name: "Kedai", source: "karangan" });
    assert.deepEqual(await status([asing.put(jalur, { lat: 1, lng: 1 }), orang.put(jalur, { lat: 91, lng: 1 }), orang.put(jalur, { lng: 1 })]), [404, 400, 400]);
    const { items } = (await orang.get(PETA)).data;
    assert.deepEqual(items.map((i) => [i.tx_id, i.lat, i.name, i.source, i.amount]), [[id, -6.212346, "Kedai", "pin", 20_000]]);
    assert.deepEqual((await asing.get(PETA)).data.items, []);
    await asing.hapus(jalur);
    assert.equal((await asing.hapus(PETA)).data.deleted, 0);
    assert.equal((await orang.hapus(PETA)).data.deleted, 1);
    assert.equal((await s.satu("SELECT COUNT(*) AS n FROM transactions WHERE id = ?", id)).n, 1);
  });

  test("pencarian tempat disimpan sementara dan tidak mengirim data pengguna", async () => {
    const [orang, lain] = await Promise.all([s.member(), s.member()]);
    s.palsu[`${NOMINATIM}/search`] = [{ lat: "-6.9", lon: "107.6", name: "Gedung Sate", display_name: "Gedung Sate, Bandung" }, { lat: "x", lon: "1" }];
    const cari = (siapa, q) => siapa.get(`${PETA}/search?q=${encodeURIComponent(q)}`);
    const { items } = (await cari(orang, "gedung sate")).data;
    assert.deepEqual(items, [{ lat: -6.9, lng: 107.6, name: "Gedung Sate", address: "Gedung Sate, Bandung" }]);
    assert.deepEqual((await cari(lain, "Gedung  Sate")).data.items, items);
    const panggilan = keluarKe(`${NOMINATIM}/search`);
    assert.equal(panggilan.length, 1);
    assert.ok(!panggilan[0].url.includes(orang.id) && !panggilan[0].url.includes("@"));
    assert.equal((await cari(orang, "ab")).status, 400);
    s.palsu[`${NOMINATIM}/search`] = () => new Response("rusak", { status: 500 });
    assert.equal((await cari(orang, "monas")).status, 502);
  });

  test("wilayah dibaca maksimal 4 titik sekali jalan, sisanya menunggu", async () => {
    const orang = await s.member();
    s.palsu[`${NOMINATIM}/reverse`] = { address: { country_code: "id", village: "Citarum", district: "Bandung Wetan", city: "Bandung", state: "Jawa Barat" } };
    const points = [1, 2, 3, 4, 5].map((i) => ({ lat: -6.9 - i / 100, lng: 107.6 }));
    const baca = async () => (await orang.post(`${PETA}/areas`, { points })).data;
    const awal = await baca();
    assert.deepEqual([Object.keys(awal.areas).length, awal.pending], [4, 1]);
    assert.deepEqual(awal.areas["-6.910,107.600"], { kel: "Citarum", kec: "Bandung Wetan", kota: "Bandung", prov: "Jawa Barat" });
    const lanjut = await baca();
    assert.deepEqual([Object.keys(lanjut.areas).length, lanjut.pending, keluarKe(`${NOMINATIM}/reverse`).length], [5, 0, 5]);
  });
});

describe("Teduh dan hari libur", () => {
  test("murattal meminta token ulang sekali kalau ditolak, lalu disimpan sementara", async () => {
    const orang = await s.member();
    s.palsu["https://oauth2.quran.foundation/oauth2/token"] = { access_token: "token-palsu", expires_in: 3600 };
    let ke = 0;
    s.palsu["https://apis.quran.foundation/content/api/v4/recitations/7/by_chapter/1"] = () =>
      ke++ === 0
        ? new Response("", { status: 401 })
        : Response.json({ audio_files: [{ verse_key: `1:${ke}`, url: `Alafasy/${ke}.mp3` }], pagination: { next_page: ke === 2 ? 2 : null } });
    const minta = (surah) => orang.get(`/api/member/teduh/audio?surah=${surah}`);
    const isi = {
      reciter: 7,
      items: [2, 3].map((n) => ({ key: `1:${n}`, url: `https://verses.quran.foundation/Alafasy/${n}.mp3` })),
    };
    assert.deepEqual((await minta(1)).data, isi);
    assert.deepEqual((await minta(1)).data, isi);
    assert.deepEqual([ke, keluarKe("https://oauth2.quran.foundation").length], [3, 2]);
    assert.equal((await minta(115)).status, 400);
    const rusak = await minta(2);
    assert.deepEqual([rusak.status, rusak.data.code], [502, "audio_unavailable"]);
    assert.ok(!/QF|qf-palsu|token/.test(rusak.teks));
    assert.equal((await s.pengunjung().get("/api/member/teduh/audio?surah=1")).status, 401);
  });

  test("libur dan jadwal sholat dirapikan, kunci tidak bocor saat layanan rusak", async () => {
    const orang = await s.member();
    s.palsu[`${API}/libur?tahun=2027`] = {
      data: [
        { date: "2027-01-01", name: "Tahun Baru", type: "libur", is_joint_leave: 0, is_active: 1 },
        { date: "2027-03-11", name: "Cuti", type: "cuti_bersama", is_joint_leave: 1, is_active: 1 },
        { date: "2027-05-05", name: "Batal", is_active: 0 },
        { date: "rusak", name: "Rusak", is_active: 1 },
      ],
    };
    s.palsu[`${API}/sholat/monthly`] = { data: [{ date: "2027-01-01T00:00", imsyak: "04:10", shubuh: "04:20", terbit: "x", dzuhur: "12:00", ashr: "15:20", maghrib: "18:10", isya: "19:25" }] };
    assert.deepEqual((await orang.get("/api/member/libur?tahun=2027")).data.items, [
      { date: "2027-01-01", nama: "Tahun Baru", jenis: "libur" }, { date: "2027-03-11", nama: "Cuti", jenis: "cuti" },
    ]);
    assert.deepEqual((await orang.get("/api/member/teduh/sholat?kota=3273&tahun=2027&bulan=1")).data.items, [
      { date: "2027-01-01", imsak: "04:10", subuh: "04:20", terbit: null, dzuhur: "12:00", ashar: "15:20", maghrib: "18:10", isya: "19:25" },
    ]);
    const rusak = await orang.get("/api/member/libur?tahun=2028");
    assert.equal(rusak.status, 502);
    assert.ok(!/apiindonesia|kunci/i.test(rusak.teks));
    assert.deepEqual(await status([orang.get("/api/member/libur?tahun=1"), orang.get("/api/member/teduh/sholat?kota=x&tahun=2027&bulan=1")]), [400, 400]);
  });
});

describe("suara Alkitab", () => {
  const PASAL = { data: { book: { id: 43, abbr: "Yoh", name: "Yohanes" }, chapter: 3, verses: [{ verse_number: 16, title: null, text: "Karena begitu besar kasih ALLAH" }] } };
  const PROMO = "/api/promo/suara-alkitab";
  const izin = { "x-promo-secret": RAHASIA_PROMO };
  const setelan = async () => (await s.pengunjung().get(PROMO, izin)).data;

  test("tiap ayat hanya dibuat sekali, lalu berhenti di batas bulanan", async () => {
    const orang = await s.member();
    s.palsu[`${API}/alkitab/passage/Yoh/3`] = PASAL;
    s.palsu[SUARA] = mp3;
    const dengar = (ayat, kitab = "Yoh") => orang.get(`/api/member/teduh/alkitab/suara?kitab=${kitab}&pasal=3&ayat=${ayat}`);
    const pertama = await dengar(16);
    assert.deepEqual([pertama.status, pertama.header.get("content-type"), pertama.teks], [200, "audio/mpeg", "suara"]);
    await dengar(16);
    assert.equal(keluarKe(SUARA).length, 1);
    assert.equal(JSON.parse(keluarKe(SUARA)[0].isi).input.text, "Karena begitu besar kasih Alah");
    assert.equal((await setelan()).terpakai, 30);
    assert.deepEqual(await status([dengar(17), dengar(0), dengar(1, "../x")]), [404, 400, 400]);
    s.palsu[`${API}/alkitab/passage/Mat/3`] = { data: { ...PASAL.data, verses: [{ verse_number: 1, title: null, text: "Ayat lain" }] } };
    assert.equal((await s.pengunjung().put(PROMO, { batas: 30 }, izin)).data.batas, 30);
    const habis = await dengar(1, "Mat");
    assert.deepEqual([habis.status, habis.data.code, keluarKe(SUARA).length], [429, "tts_kuota", 1]);
    assert.deepEqual(await status([s.pengunjung().put(PROMO, { batas: 1_000_001 }, izin), s.pengunjung().get(PROMO)]), [400, 401]);
    assert.equal((await s.pengunjung().put(PROMO, { batas: null }, izin)).data.batas, 900_000);
  });

  test("cicilan terjadwal maksimal 10 ayat sekali jalan, melanjutkan posisi, dan menyisakan cadangan", async () => {
    const menit7 = new Date("2026-12-28T05:07:00.000Z");
    const ayat = Array.from({ length: 12 }, (_, i) => ({ verse_number: i + 1, text: `Ayat ${i + 1}` }));
    s.palsu[`${API}/alkitab/books`] = { data: [{ abbr: "Kej", chapter_count: 1, testament: "PL" }, { abbr: "Mrk", chapter_count: 1, testament: "PB" }] };
    s.palsu[`${API}/alkitab/passage/Mrk/1`] = { data: { verses: ayat } };
    s.palsu[`${API}/alkitab/passage/Kej/1`] = { data: { verses: ayat.slice(0, 2) } };
    s.palsu[SUARA] = mp3;
    const sebelum = keluarKe(SUARA).length;
    const dibuat = () => keluarKe(SUARA).length - sebelum;
    await s.cron("* * * * *", menit7);
    assert.equal(dibuat(), 10);
    assert.deepEqual((await setelan()).progres, { b: 0, c: 1, v: 10, kitab: "Mrk" });
    await s.simpanBerkas(`alkitab-suara/kuota/${bulanSuara()}.json`, { chars: 799_900 });
    await s.cron("* * * * *", menit7);
    assert.equal(dibuat(), 10);
    await s.simpanBerkas(`alkitab-suara/kuota/${bulanSuara()}.json`, { chars: 0 });
    await s.cron("* * * * *", menit7);
    assert.equal(dibuat(), 14);
    assert.equal((await setelan()).progres.selesai, true);
    await s.cron("* * * * *", menit7);
    assert.equal(dibuat(), 14);
  });
});

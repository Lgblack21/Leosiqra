import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Response } from "miniflare";
import { FOTO, HARI, hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer({ OPENROUTER_API_KEY: "kunci-ai-palsu" });
const CHAT = "https://openrouter.ai/api/v1/chat/completions";
const FOKUS = "/api/member/focus";
const CERITA = "/api/member/stories";
const KANVAS = "/api/member/canvas";
const PRO = { plan: "PRO", paket: "PRO", habis: "2099-01-01T00:00:00.000Z" };
const status = async (daftar) => (await Promise.all(daftar)).map((j) => j.status);
const waktu = (geser) => new Date(Date.now() + geser).toISOString();
const MENIT = 60_000;

describe("fokus", () => {
  const sesi = (isi = {}) => ({ id: randomUUID(), kind: "kerja", planned_min: 25, focus_sec: 1500, completed: true, started_at: waktu(-30 * MENIT), ended_at: waktu(-5 * MENIT), ...isi });

  test("sesi tersimpan sekali, milik sendiri, dan bisa dihapus", async () => {
    const [orang, asing] = await Promise.all([s.member(), s.member()]);
    const isi = sesi({ label: " Laporan ", kind: "karangan" });
    assert.deepEqual((await status([orang.post(FOKUS, isi), orang.post(FOKUS, isi)])).sort(), [200, 201]);
    const { items } = (await orang.get(FOKUS)).data;
    assert.deepEqual(items.map((i) => [i.id, i.kind, i.label, i.focus_sec, i.completed]), [[isi.id, "lainnya", "Laporan", 1500, 1]]);
    assert.deepEqual((await asing.get(FOKUS)).data.items, []);
    assert.equal((await asing.hapus(`${FOKUS}/${isi.id}`)).status, 404);
    assert.equal((await orang.hapus(`${FOKUS}/${isi.id}`)).status, 200);
    assert.deepEqual((await orang.get(FOKUS)).data.items, []);
  });

  test("waktu yang tidak masuk akal ditolak, jam HP yang kecepatan digeser", async () => {
    const orang = await s.member();
    const kirim = (isi) => orang.post(FOKUS, sesi(isi));
    assert.deepEqual(
      await status([
        kirim({ focus_sec: 1600 }),
        kirim({ started_at: waktu(-MENIT), ended_at: waktu(-2 * MENIT), focus_sec: 0 }),
        kirim({ started_at: waktu(-91 * HARI), ended_at: waktu(-91 * HARI + 30 * MENIT) }),
        kirim({ started_at: waktu(3 * HARI), ended_at: waktu(3 * HARI + 30 * MENIT) }),
        kirim({ planned_min: 0 }),
        kirim({ id: "1" }),
      ]),
      Array(6).fill(400),
    );
    const besok = Date.now() + HARI;
    assert.equal((await kirim({ started_at: new Date(besok - 30 * MENIT).toISOString(), ended_at: new Date(besok).toISOString() })).status, 201);
    const [sesiIni] = (await orang.get(FOKUS)).data.items;
    assert.ok(Date.parse(sesiIni.ended_at) <= Date.now());
    assert.equal(Date.parse(sesiIni.ended_at) - Date.parse(sesiIni.started_at), 30 * MENIT);
  });
});

describe("kanvas", () => {
  const buat = (orang, id = randomUUID()) => orang.post(KANVAS, { id, template: "nikah", title: "Nikah 2028" });

  test("isi disaring dan perubahan dari dua perangkat tidak saling menimpa", async () => {
    const [orang, asing] = await Promise.all([s.member(), s.member()]);
    const id = randomUUID();
    const jalur = `${KANVAS}/${id}`;
    assert.deepEqual((await status([buat(orang, id), buat(orang, id)])).sort(), [200, 201]);
    const state = {
      answers: { tamu: "200 orang", "kunci aneh!": "x" },
      nums: { dana: 1_000_000.456, rusak: "1" },
      done: { gedung: true, katering: "ya" },
      pos: { a: [99_999, 5], b: ["x", 1] },
      notes: [{ id: "n1", text: "Halo", x: 1, y: 2, color: "hitam" }, { id: "n2", x: 1, y: 2 }],
      asing: 1,
    };
    const simpan = await Promise.all([orang.put(jalur, { state, rev: 0 }), orang.put(jalur, { state: {}, rev: 0 })]);
    assert.deepEqual(simpan.map((j) => j.status).sort(), [200, 409]);
    const { rev } = (await orang.get(jalur)).data.canvas;
    assert.equal(rev, 1);
    assert.equal(simpan.find((j) => j.status === 409).data.canvas.rev, 1);
    await orang.put(jalur, { state, rev, title: " Nikah " });
    const { canvas } = (await orang.get(jalur)).data;
    assert.deepEqual([canvas.title, canvas.rev, canvas.state], ["Nikah", 2, {
      v: 1, answers: { tamu: "200 orang" }, done: { gedung: true }, nums: { dana: 1_000_000.46 }, pos: { a: [20_000, 5] },
      notes: [{ id: "n1", text: "Halo", x: 1, y: 2, color: "kuning" }],
    }]);
    assert.deepEqual(await status([asing.get(jalur), asing.put(jalur, { state: {}, rev: 2 }), asing.hapus(jalur)]), [404, 404, 404]);
    const besar = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`k${i}`, "a".repeat(1000)]));
    assert.equal((await orang.put(jalur, { state: { answers: besar }, rev: 2 })).status, 413);
    assert.equal((await orang.put(jalur, { state: {} })).status, 400);
    assert.equal((await orang.hapus(jalur)).status, 200);
    assert.equal((await orang.get(jalur)).status, 404);
  });

  test("maksimal 30 kanvas walau dikirim bersamaan", async () => {
    const orang = await s.member();
    assert.equal((await orang.post(KANVAS, { id: randomUUID(), template: "karangan", title: "X" })).status, 400);
    const jawaban = await status(Array.from({ length: 33 }, () => buat(orang)));
    assert.deepEqual([jawaban.filter((k) => k === 201).length, jawaban.filter((k) => k === 409).length], [30, 3]);
    assert.equal((await orang.get(KANVAS)).data.items.length, 30);
  });
});

describe("setelan pajak", () => {
  const jalur = (tahun) => `/api/member/tax/settings?year=${tahun}`;

  test("disimpan per tahun dan hanya isian yang dikenal", async () => {
    const [orang, asing] = await Promise.all([s.member(), s.member()]);
    const settings = {
      status: "K", tanggungan: 9, karyawan: true, gajiBruto: 120_000_000.4, usahaMode: "karangan", umkmMulai: 1999,
      omzetManual: { "01": 5_000_000, 13: 1 }, umkmSetor: { "02": { paid: true, date: "2026-02-31" }, "03": { paid: true, date: "2026-03-10" } },
      sptTanggal: "2026-03-31", dokumen: { npwp: true, karangan: true }, asing: "x",
    };
    assert.equal((await orang.put(jalur(2026), { settings })).status, 200);
    const { data } = await orang.get(jalur(2026));
    const { dokumen, ...hasil } = data.settings;
    assert.deepEqual(hasil, {
      status: "K", tanggungan: 3, karyawan: true, gajiBruto: 120_000_000, iuranPensiun: 0, pph21Dipotong: 0, usahaMode: "tidak", umkmMulai: null,
      omzetManual: { "01": 5_000_000 }, umkmSetor: { "02": { paid: true }, "03": { paid: true, date: "2026-03-10" } },
      zakat: null, penghasilanLain: 0, sptLapor: false, sptTanggal: "2026-03-31",
    });
    assert.deepEqual(Object.entries(dokumen).filter(([, ada]) => ada), [["npwp", true]]);
    assert.deepEqual([(await orang.get(jalur(2025))).data.settings, (await asing.get(jalur(2026))).data.settings], [null, null]);
    assert.deepEqual(await status([orang.get(jalur(1990)), orang.put(jalur(2026), { x: "a".repeat(17_000) }), s.pengunjung().get(jalur(2026))]), [400, 413, 401]);
  });
});

describe("cerita hari ini", () => {
  let kiriman = [];
  const jawab = (kode = 200) => {
    s.palsu[CHAT] = (teks) => {
      kiriman.push(JSON.parse(teks).messages[0].content);
      return kode === 200 ? Response.json({ choices: [{ message: { images: [{ image_url: { url: FOTO } }] } }] }) : new Response("rusak", { status: kode });
    };
  };
  beforeEach(() => {
    kiriman = [];
    jawab();
  });
  const member = async (pilihan) => {
    const orang = await s.member(pilihan);
    assert.equal((await orang.post("/api/member/izin", { jenis: "ai", setuju: true })).status, 200);
    return orang;
  };
  const beriLsq = (orang, jumlah) =>
    s.ubah(
      "INSERT INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, created_at) VALUES (?, ?, ?, 'topup', 0, ?, ?)",
      randomUUID(), orang.id, jumlah, randomUUID(), new Date().toISOString(),
    );
  const lsq = async (orang) => (await s.satu("SELECT COALESCE(SUM(amount), 0) AS n FROM coin_ledger WHERE user_id = ?", orang.id)).n;
  const hari = (geser = 0) => `${CERITA}/${hariIni(geser)}`;

  test("satu cerita per hari dengan ringkasan uang hari itu", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const rekening = await s.rekening(orang, 100_000);
    await orang.post("/api/member/quick-transaction", { type: "pengeluaran", amount: 15_000, category: "Kopi", account_id: rekening });
    await orang.put(hari(), { mood: 4, text: "Hari yang seru" });
    await orang.put(hari(), { mood: 5 });
    await orang.put(hari(-1), { text: "Kemarin" });
    const { story, summary } = (await orang.get(hari())).data;
    assert.deepEqual([story.mood, story.text, summary], [5, "Hari yang seru", { out: 15_000, in: 0, count: 1, focusSec: 0 }]);
    const { data } = await orang.get(`${CERITA}?year=${hariIni().slice(0, 4)}`);
    assert.deepEqual([data.streak, data.total, data.spend[hariIni()]], [2, 2, 15_000]);
    assert.equal((await asing.get(hari())).data.story, null);
    assert.equal((await asing.hapus(hari())).status, 404);
    assert.deepEqual(await status([orang.put(hari(1), { mood: 1 }), orang.put(`${CERITA}/2026-02-31`, { mood: 1 }), orang.put(hari(), { mood: 6 }), orang.put(hari(), {})]), [400, 400, 400, 400]);
  });

  test("foto hanya milik sendiri, bukan gambar ditolak, dan hilang saat cerita dihapus", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    assert.equal((await orang.put(`${hari()}/photo`, { imageBase64: Buffer.from("<svg onload=1>").toString("base64") })).status, 400);
    assert.equal((await orang.put(`${hari()}/photo`, { imageBase64: FOTO })).status, 200);
    const foto = await orang.get(`${hari()}/photo`);
    assert.deepEqual([foto.status, foto.header.get("content-type"), foto.header.get("cache-control")], [200, "image/png", "private, max-age=86400"]);
    assert.equal((await asing.get(`${hari()}/photo`)).status, 404);
    await orang.hapus(hari());
    assert.equal((await orang.get(`${hari()}/photo`)).status, 404);
  });

  test("ilustrasi membayar 1.000 LSQ sekali per gambar dan kembali kalau gagal", async () => {
    const orang = await member();
    const gambar = () => orang.post(`${hari()}/ai`, { style: "catair" });
    await beriLsq(orang, 1000);
    assert.equal((await gambar()).status, 400);
    await orang.put(hari(), { text: "Jalan pagi di taman", mood: 4 });
    jawab(500);
    const rusak = await gambar();
    assert.equal(rusak.status, 502);
    assert.ok(!/OpenRouter|rusak/.test(rusak.teks));
    assert.equal(await lsq(orang), 1000);
    jawab();
    kiriman = [];
    assert.deepEqual((await status([gambar(), gambar()])).sort(), [200, 402]);
    assert.equal(await lsq(orang), 0);
    assert.ok(kiriman[0].includes("cat air") && kiriman[0].includes("Jalan pagi di taman"));
    assert.equal((await orang.get(`${hari()}/ai`)).status, 200);
  });

  test("PRO memakai jatah gratis bulanan dulu, dan jatahnya kembali kalau gagal", async () => {
    const orang = await member(PRO);
    await beriLsq(orang, 1000);
    await orang.put(hari(), { text: "Jalan pagi di taman" });
    const gambar = () => orang.post(`${hari()}/ai`);
    const sisa = async () => (await orang.get(hari())).data.ai.freeLeft;
    jawab(500);
    await gambar();
    assert.equal(await sisa(), 10);
    jawab();
    const { data } = await gambar();
    assert.deepEqual([data.charged, data.ai.freeLeft, await lsq(orang)], ["free", 9, 1000]);
    await s.ubah("UPDATE users SET metadata_json = json_set(metadata_json, '$.storyAi.n', 10) WHERE id = ?", orang.id);
    assert.equal((await gambar()).data.charged, "coin");
    assert.equal(await lsq(orang), 0);
  });
});

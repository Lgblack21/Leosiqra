import { beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Response } from "miniflare";
import { FOTO, hariIni, siapkanServer } from "./alat.mjs";

const s = siapkanServer({ OPENROUTER_API_KEY: "kunci-ai-palsu" });
const CHAT = "https://openrouter.ai/api/v1/chat/completions";
const FIT = "/api/member/fit";
const PRO = { plan: "PRO", paket: "PRO", habis: "2099-01-01T00:00:00.000Z" };
const TUBUH = { sex: "l", birthYear: 1990, heightCm: 170, weightKg: 80, goalKg: 70, activity: "duduk", experience: "pernah" };
const SANGGUP = { q1: "ya", q2: "ya", q3: "ya", q4: "ya", q5: 0, q6: 0 };
const latihan = (hari) => ({ hari, judul: "Jalan", gerakan: [{ key: "jalan-kaki", set: 1, jumlah: 20 }, { key: "gerakan-karangan", set: 1, jumlah: 5 }] });
const RENCANA = {
  ringkasan: "Pelan tapi rutin",
  aturanMakan: ["Minum air putih"],
  minggu: [1, 2, 3, 4].map((ke) => ({
    ke,
    fokus: `Minggu ${ke}`,
    tips: ["Tidur cukup"],
    menu: [{ nama: "Harian", makan: [{ jam: "07.00", isi: "Bubur" }, { jam: "12.30", isi: "Nasi ayam" }, { jam: "18.00", isi: "Ikan" }] }],
    latihan: [latihan(1), latihan(3), latihan(5)],
  })),
};
const MENU = { pesan: "Semangat", makan: [{ jam: "06.00", isi: "Roti", kkal: 200, protein: 5 }, { jam: "13.00", isi: "Soto", kkal: 400, protein: 25 }], tips: ["Minum"] };
const NILAI = { skor: 8, bagus: ["Rajin mencatat"], perbaiki: ["Tambah sayur"], mingguDepan: "Lanjut" };

let kiriman = [];
const jawab = (isi, status = 200) => {
  s.palsu[CHAT] = (teks) => {
    kiriman.push(JSON.parse(teks).messages[0].content);
    return status === 200 ? Response.json({ choices: [{ message: { content: JSON.stringify(isi) } }] }) : new Response("rusak", { status });
  };
};
beforeEach(() => {
  kiriman = [];
  jawab(RENCANA);
});

const izinkan = async (orang) => {
  for (const jenis of ["ai", "kesehatan"]) assert.equal((await orang.post("/api/member/izin", { jenis, setuju: true })).status, 200);
  return orang;
};
const member = async (pilihan) => izinkan(await s.member(pilihan));
const beriLsq = (orang, jumlah) =>
  s.ubah(
    "INSERT INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, created_at) VALUES (?, ?, ?, 'topup', 0, ?, ?)",
    randomUUID(), orang.id, jumlah, randomUUID(), new Date().toISOString(),
  );
const lsq = async (orang) => (await s.satu("SELECT COALESCE(SUM(amount), 0) AS n FROM coin_ledger WHERE user_id = ?", orang.id)).n;
const pro = async (saldo = 0) => {
  const orang = await member(PRO);
  assert.equal((await orang.put(`${FIT}/profile`, TUBUH)).status, 200);
  if (saldo) await beriLsq(orang, saldo);
  return orang;
};
const mulai = (orang, isi = {}) => orang.post(`${FIT}/programs`, { request_id: randomUUID(), diet_key: "jendela-16-8", jawaban: SANGGUP, jendela_mulai: "12:00", ...isi });
const denganProgram = async (saldo = 0) => {
  const orang = await pro(saldo + 5000);
  const jawaban = await mulai(orang);
  assert.equal(jawaban.status, 201, jawaban.teks);
  return Object.assign(orang, { program: jawaban.data.program.id });
};
const minta = (orang, jalur, isi = {}) => orang.post(`${FIT}/${jalur}`, { request_id: randomUUID(), ...isi });

describe("profil, timbangan, dan latihan", () => {
  test("profil disimpan dan angka di luar batas ditolak", async () => {
    const orang = await member();
    assert.equal((await orang.get(FIT)).data.profile, null);
    for (const salah of [{ weightKg: 10 }, { heightCm: 300 }, { birthYear: 2025 }, { sex: "x" }]) {
      assert.equal((await orang.put(`${FIT}/profile`, { ...TUBUH, ...salah })).status, 400);
    }
    await orang.put(`${FIT}/profile`, { ...TUBUH, conditions: ["maag", "karangan", "maag"], activity: "karangan" });
    const { data } = await orang.get(FIT);
    assert.deepEqual([data.profile.conditions, data.profile.activity, data.profile.weightKg], [["maag"], "duduk", 80]);
    assert.deepEqual(data.weights, [{ date: hariIni(), kg: 80, waist_cm: null }]);
    assert.deepEqual([data.pro, data.history_days], [false, 7]);
  });

  test("satu timbangan per hari, paket gratis hanya melihat 7 hari", async () => {
    const [gratis, langganan] = await Promise.all([member(), member(PRO)]);
    for (const orang of [gratis, langganan]) {
      const timbang = (date, kg, lain = {}) => orang.post(`${FIT}/weights`, { date, kg, ...lain });
      await timbang(hariIni(), 80, { waist_cm: 95 });
      await timbang(hariIni(), 79);
      await timbang(hariIni(-10), 82);
      assert.deepEqual(
        (await Promise.all([timbang(hariIni(1), 80), timbang("2026-02-31", 80), timbang(hariIni(), 5), timbang(hariIni(), 80, { waist_cm: 5 })])).map((j) => j.status),
        [400, 400, 400, 400],
      );
    }
    const catatan = async (orang) => (await orang.get(FIT)).data.weights;
    assert.deepEqual(await catatan(gratis), [{ date: hariIni(), kg: 79, waist_cm: 95 }]);
    assert.equal((await catatan(langganan)).length, 2);
    assert.equal((await gratis.hapus(`${FIT}/weights/${hariIni()}`)).status, 200);
    assert.equal((await gratis.hapus(`${FIT}/weights/${hariIni()}`)).status, 404);
  });

  test("latihan dihitung dari berat badan, tidak dobel, dan milik sendiri", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    await orang.put(`${FIT}/profile`, TUBUH);
    const id = randomUUID();
    const isi = { id, items: [{ key: "jalan-kaki", set: 1, jumlah: 30 }, { key: "karangan", set: 1, jumlah: 1 }] };
    const jawaban = await Promise.all([orang.post(`${FIT}/workouts`, isi), orang.post(`${FIT}/workouts`, isi)]);
    assert.deepEqual(jawaban.map((j) => j.status).sort(), [200, 201]);
    assert.equal(jawaban[0].data.minutes, 30);
    const [catatan] = (await orang.get(FIT)).data.workouts;
    assert.deepEqual([catatan.id, catatan.kind, catatan.kcal, catatan.items], [id, "bebas", jawaban[0].data.kcal, [isi.items[0]]]);
    assert.ok(catatan.kcal > 0);
    assert.equal((await orang.post(`${FIT}/workouts`, { id: randomUUID(), items: [{ key: "karangan", set: 1, jumlah: 1 }] })).status, 400);
    assert.equal((await asing.hapus(`${FIT}/workouts/${id}`)).status, 404);
    assert.equal((await orang.hapus(`${FIT}/workouts/${id}`)).status, 200);
  });

  test("isi awal profil diambil dari Sehatku", async () => {
    const orang = await member();
    await orang.put("/api/member/health/profile", { birth_year: 1988, sex: "p" });
    await orang.post("/api/member/health/checks", { request_id: randomUUID(), item_key: "status-gizi", date: hariIni(-2), free: true, results: { bb: 61.25, tb: 158 } });
    assert.deepEqual((await orang.get(FIT)).data.prefill, { birthYear: 1988, sex: "p", weightKg: 61.3, heightCm: 158, fromCheck: hariIni(-2) });
  });
});

describe("kebiasaan harian", () => {
  test("dicatat per hari, bisa diubah, dan milik sendiri", async () => {
    const [orang, asing] = await Promise.all([member(), member()]);
    const id = randomUUID();
    const jalur = `${FIT}/habits/${id}`;
    const isi = { id, name: "Jalan", kind: "angka", target: 3000, unit: "langkah" };
    assert.equal((await orang.post(`${FIT}/habits`, isi)).status, 201);
    assert.equal((await orang.post(`${FIT}/habits`, isi)).data.duplicate, true);
    assert.equal((await asing.post(`${FIT}/habits`, isi)).status, 409);
    assert.equal((await orang.post(`${FIT}/habits`, { ...isi, id: randomUUID(), target: 0 })).status, 400);
    const catat = (value, date) => orang.put(`${jalur}/log`, { value, date });
    await catat(1000);
    await catat(3500);
    await catat(200, hariIni(-1));
    await catat(0, hariIni(-1));
    assert.deepEqual((await Promise.all([catat(1, hariIni(1)), catat(1, hariIni(-63)), catat(-1)])).map((j) => j.status), [400, 400, 400]);
    assert.deepEqual(
      (await Promise.all([asing.put(`${jalur}/log`, { value: 1 }), asing.put(jalur, { name: "X" }), asing.hapus(jalur)])).map((j) => j.status),
      [404, 404, 404],
    );
    await orang.put(jalur, { ...isi, name: "Jalan pagi" });
    const { data } = await orang.get(`${FIT}/habits`);
    assert.deepEqual([data.habits.map((h) => h.name), data.logs], [["Jalan pagi"], [{ habitId: id, date: hariIni(), value: 3500 }]]);
    assert.equal((await orang.hapus(jalur)).status, 200);
    assert.deepEqual((await orang.get(`${FIT}/habits`)).data.habits, []);
  });

  test("maksimal 30 kebiasaan aktif", async () => {
    const orang = await member();
    for (let i = 0; i < 30; i++) assert.equal((await orang.post(`${FIT}/habits`, { id: randomUUID(), name: `Ke-${i}` })).status, 201);
    assert.equal((await orang.post(`${FIT}/habits`, { id: randomUUID(), name: "Lebih" })).status, 400);
  });
});

describe("program 4 minggu", () => {
  test("membayar 5.000 LSQ sekali walau diklik dua kali", async () => {
    const orang = await pro(12_000);
    const request_id = randomUUID();
    const jawaban = await Promise.all([mulai(orang, { request_id }), mulai(orang, { request_id })]);
    assert.equal(jawaban.filter((j) => j.status === 201).length, 1, jawaban.map((j) => j.teks.slice(0, 80)).join(" | "));
    assert.equal((await mulai(orang, { request_id })).data.duplicate, true);
    assert.equal(await lsq(orang), 7000);
    const { program } = (await orang.get(FIT)).data;
    assert.deepEqual([program.id, program.diet_key, program.plan.jendela], [request_id, "jendela-16-8", { mulai: "12:00", puasa: 16, makan: 8 }]);
    const [minggu] = program.plan.minggu;
    assert.deepEqual(minggu.menu[0].makan.map((m) => m.jam), ["12.30", "18.00"]);
    assert.deepEqual(minggu.latihan[0].gerakan.map((g) => g.key), ["jalan-kaki"]);
    assert.equal((await orang.get("/api/member/meals")).data.target, program.plan.targetKalori);
  });

  test("program baru menggantikan yang lama, dan bisa dihentikan pemiliknya saja", async () => {
    const orang = await denganProgram(5000);
    const asing = await pro();
    const baru = (await mulai(orang)).data.program.id;
    assert.deepEqual(
      (await s.baris("SELECT id, status FROM fit_programs WHERE user_id = ? ORDER BY status", orang.id)).map((p) => [p.id, p.status]),
      [[baru, "aktif"], [orang.program, "berhenti"]],
    );
    assert.equal((await asing.post(`${FIT}/programs/${baru}/end`)).status, 404);
    assert.equal((await orang.post(`${FIT}/programs/${baru}/end`)).status, 200);
    assert.equal((await orang.get(FIT)).data.program, null);
  });

  test("selesai sendiri setelah 28 hari", async () => {
    const orang = await denganProgram();
    const mundur = (hari) => s.ubah("UPDATE fit_programs SET started_at = ? WHERE id = ?", `${hariIni(-hari)}T05:00:00.000Z`, orang.program);
    await mundur(27);
    assert.equal((await orang.get(FIT)).data.program.id, orang.program);
    await mundur(28);
    assert.equal((await orang.get(FIT)).data.program, null);
    assert.equal((await s.satu("SELECT status FROM fit_programs WHERE id = ?", orang.program)).status, "selesai");
  });

  test("LSQ kembali kalau AI gagal atau rencananya tidak layak", async () => {
    const orang = await pro(5000);
    jawab({}, 500);
    const rusak = await mulai(orang);
    jawab({ minggu: [] });
    const ngawur = await mulai(orang);
    assert.deepEqual([rusak.status, ngawur.status, ngawur.data.code], [503, 502, "ai_invalid"]);
    assert.ok(!/OpenRouter|rusak/.test(rusak.teks));
    assert.equal(await lsq(orang), 5000);
    assert.equal((await orang.get(FIT)).data.program, null);
  });

  test("yang tidak boleh ditolak sebelum LSQ dipotong", async () => {
    const [gratis, orang, miskin, tanpaProfil] = await Promise.all([member(), pro(5000), pro(4999), member(PRO)]);
    const hasil = await Promise.all([
      mulai(gratis),
      mulai(tanpaProfil),
      mulai(miskin),
      mulai(orang, { diet_key: "omad" }),
      mulai(orang, { diet_key: "karangan" }),
      mulai(orang, { jawaban: { ...SANGGUP, q1: "tidak" } }),
      mulai(orang, { jawaban: { q1: "ya" } }),
    ]);
    assert.deepEqual(hasil.map((j) => [j.status, j.data.code]), [
      [403, "pro_only"], [400, undefined], [402, "no_coins"], [400, "locked"], [400, undefined], [400, "quiz"], [400, undefined],
    ]);
    assert.equal(kiriman.length, 0);
    assert.deepEqual([await lsq(orang), await lsq(miskin)], [5000, 4999]);
  });
});

describe("coach harian", () => {
  test("menu hari ini gratis sekali, minta ulang membayar 300 LSQ", async () => {
    const orang = await denganProgram(600);
    jawab(MENU);
    const pertama = await minta(orang, "menu");
    assert.deepEqual([pertama.status, pertama.data.price], [201, 0]);
    assert.deepEqual(pertama.data.menu.result.makan.map((m) => m.jam), ["13.00"]);
    assert.equal((await minta(orang, "menu")).data.duplicate, true);
    assert.equal(await lsq(orang), 600);
    assert.equal((await minta(orang, "menu", { ulang: true })).data.price, 300);
    jawab({}, 500);
    const request_id = randomUUID();
    assert.equal((await minta(orang, "menu", { ulang: true, request_id })).status, 503);
    assert.equal(await lsq(orang), 300);
    jawab(MENU);
    assert.equal((await minta(orang, "menu", { ulang: true, request_id })).status, 201);
    assert.equal(await lsq(orang), 0);
    assert.equal((await minta(orang, "menu", { ulang: true })).status, 402);
  });

  test("evaluasi dibayar sekali per minggu dan memakai catatan sendiri", async () => {
    const orang = await denganProgram(3000);
    await orang.post("/api/member/meals", { request_id: randomUUID(), name: "Soto", kcal: 450, protein: 20, time: "13:00" });
    await orang.post("/api/member/meals", { request_id: randomUUID(), name: "Roti", kcal: 150, protein: 5, time: "06:00" });
    jawab({}, 500);
    assert.equal((await minta(orang, "coach/eval")).status, 503);
    assert.equal(await lsq(orang), 3000);
    jawab(NILAI);
    kiriman = [];
    const jawaban = await Promise.all([minta(orang, "coach/eval"), minta(orang, "coach/eval")]);
    assert.equal(jawaban.filter((j) => j.status === 201).length, 1);
    assert.ok(kiriman[0].includes(`${hariIni()}: 2 catatan makan, 600 kkal, 25 g protein, 1 di luar jendela`));
    const lagi = await minta(orang, "coach/eval");
    assert.deepEqual([lagi.data.duplicate, lagi.data.eval.result.skor], [true, 8]);
    assert.equal(await lsq(orang), 1500);
  });

  test("tanya coach gratis 3 kali sehari, lalu 300 LSQ", async () => {
    const orang = await pro(300);
    jawab({ jawaban: "Boleh" });
    const tanya = () => minta(orang, "coach/ask", { pertanyaan: "Boleh makan mi?" });
    for (const sisa of [2, 1, 0]) {
      const { data } = await tanya();
      assert.deepEqual([data.price, data.free_left, data.ask.result.jawaban], [0, sisa, "Boleh"]);
    }
    jawab({}, 500);
    assert.equal((await tanya()).status, 503);
    assert.equal(await lsq(orang), 300);
    jawab({ jawaban: "Boleh" });
    assert.equal((await tanya()).data.price, 300);
    assert.equal((await tanya()).status, 402);
    assert.equal((await minta(orang, "coach/ask", { pertanyaan: "a" })).status, 400);
    assert.equal((await minta(await member(), "coach/ask", { pertanyaan: "Halo coach" })).status, 403);
  });

  test("jam makan mengikuti shift kerja hari itu", async () => {
    const orang = await denganProgram();
    const shift = (isi) => orang.put(`${FIT}/kerja/hari`, isi);
    const kerja = { mode: "shift", shifts: [{ id: "pagi", label: "Pagi", mulai: "06:00", selesai: "14:00" }, { id: "rusak", mulai: "25:00", selesai: "1" }] };
    assert.deepEqual((await orang.put(`${FIT}/kerja`, kerja)).data.kerja.shifts.map((x) => x.id), ["pagi"]);
    assert.equal((await shift({ shift: "malam" })).status, 400);
    assert.equal((await shift({ shift: "pagi", date: hariIni(8) })).status, 400);
    assert.deepEqual((await shift({ shift: "pagi" })).data.kerja.hari, { [hariIni()]: "pagi" });
    jawab(MENU);
    assert.deepEqual((await minta(orang, "menu")).data.menu.result.makan.map((m) => m.jam), ["06.00", "13.00"]);
    assert.ok(kiriman.at(-1).includes("Jendela makan hari ini 05:00–13:00"));
    assert.deepEqual((await shift({ shift: null })).data.kerja.hari, {});
  });
});

describe("pengingat, gambar, dan hapus data", () => {
  test("pengingat jendela makan terkirim sekali saat buka dan sebelum tutup", async () => {
    const detik = Date.now() % 3_600_000;
    if (detik > 3_540_000) await new Promise((lanjut) => setTimeout(lanjut, 3_600_500 - detik));
    const jam = (geser) => `${String((new Date().getUTCHours() + 7 + geser + 24) % 24).padStart(2, "0")}:00`;
    const siapkan = async (geser, kerja) => {
      const orang = await denganProgram();
      await s.ubah("UPDATE fit_programs SET plan_json = json_set(plan_json, '$.jendela.mulai', ?) WHERE id = ?", jam(geser), orang.program);
      if (kerja) await orang.put(`${FIT}/kerja`, kerja);
      return orang;
    };
    const [buka, tutup, lain, mati] = await Promise.all([siapkan(0), siapkan(-7), siapkan(3), siapkan(0, { ingatkan: false })]);
    const tiapJam = new Date(Math.floor(Date.now() / 3_600_000) * 3_600_000);
    await Promise.all(Array.from({ length: 6 }, () => s.cron("* * * * *", tiapJam)));
    await s.cron("* * * * *", tiapJam);
    const judul = async (orang) => (await s.baris("SELECT title FROM notifications WHERE user_id = ? AND url = '/olahraga#makan'", orang.id)).map((n) => n.title);
    assert.deepEqual(await Promise.all([buka, tutup, lain, mati].map(judul)), [["🍽️ Jendela makanmu sudah buka"], ["⏳ Jendela makan tutup 1 jam lagi"], [], []]);
  });

  test("gambar gerakan hanya dibuat admin, lalu bisa dilihat siapa saja", async () => {
    const [admin, orang] = await Promise.all([s.admin(), member()]);
    const ALAMAT = "/api/admin/fit/gerakan-gambar";
    const isi = { key: "jalan-kaki", frame: 0 };
    s.palsu[CHAT] = { choices: [{ message: { images: [{ image_url: { url: FOTO } }] } }] };
    assert.equal((await orang.post(ALAMAT, isi)).status, 403);
    assert.equal((await admin.post(ALAMAT, { ...isi, frame: 4 })).status, 400);
    assert.equal((await s.pengunjung().get("/api/fit/gerakan/jalan-kaki/0")).status, 404);
    assert.equal((await admin.post(ALAMAT, isi)).data.bytes, 8);
    assert.equal((await admin.post(ALAMAT, { ...isi, skip_existing: true })).data.skipped, true);
    const gambar = await s.pengunjung().get("/api/fit/gerakan/jalan-kaki/0");
    assert.deepEqual([gambar.status, gambar.header.get("content-type")], [200, "image/png"]);
    assert.equal((await s.pengunjung().get("/api/fit/gerakan/karangan/0")).status, 404);
  });

  test("hapus data olahraga tidak menyentuh milik orang lain", async () => {
    const [orang, asing] = await Promise.all([denganProgram(), denganProgram()]);
    assert.equal((await orang.hapus(FIT)).status, 200);
    const isi = async (siapa) => (({ profile, weights, program }) => [Boolean(profile), weights.length, Boolean(program)])((await siapa.get(FIT)).data);
    assert.deepEqual([await isi(orang), await isi(asing)], [[false, 0, false], [true, 1, true]]);
    assert.equal((await s.pengunjung().get(FIT)).status, 401);
  });
});

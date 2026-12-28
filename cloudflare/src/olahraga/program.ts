import { type Env } from "../dasar/env";
import { wibDate } from "../dasar/hari-wib";
import { hariKe, PROGRAM_HARI, type Plan, PROGRAM_PRICE, gerakanAman, sanitizePlan } from "../../../src/lib/olahraga/program";
import { nowIso } from "../dasar/umum";
import {
  type FitProfile,
  type Metode,
  type Gerakan,
  KONDISI,
  AKTIVITAS,
  METODE_KEYS,
  type MetodeKey,
} from "../../../src/lib/olahraga/types";
import { hitung as hitungFit } from "../../../src/lib/olahraga/hitung";
import { isProUser } from "../langganan/hak";
import { json, parseJson } from "../dasar/http";
import { METODE_BY_KEY } from "../../../src/lib/olahraga/metode";
import { readFitProfile } from "./profil";
import { statusMetode, type JawabanSanggup, nilaiKuis } from "../../../src/lib/olahraga/rules";
import { checkAiParseRateLimit } from "../dasar/batas";
import { getOpenRouterKey, stripJsonFences, isAiQuotaError, notifyAiQuotaOnce, AI_QUOTA_MESSAGE } from "../ai/openrouter";
import { spendCoins, coinTableMissing, noCoins, refundCoins } from "../langganan/belanja-koin";
import { GERAKAN } from "../../../src/lib/olahraga/gerakan";
import { aturanBahasaAi, BAHASA_JSON } from "../ai/bahasa";
import { bahasaUser } from "../dasar/bahasa";
import { FIT_PROGRAM_MODELS } from "./ai";

type FitProgramRow = { id: string; diet_key: string; status: string; plan_json: string | null; started_at: string; quiz_json: string | null };

export const readActiveProgram = async (env: Env, userId: string, today: string) => {
  const row = await env.DB.prepare("SELECT id, diet_key, status, plan_json, started_at, quiz_json FROM fit_programs WHERE user_id = ? AND status = 'aktif' LIMIT 1")
    .bind(userId).first<FitProgramRow>();
  if (!row) return null;
  const start = wibDate(row.started_at);
  if (hariKe(start, today) > PROGRAM_HARI) {
    await env.DB.prepare("UPDATE fit_programs SET status = 'selesai', ended_at = ?, end_reason = 'selesai' WHERE id = ? AND user_id = ? AND status = 'aktif'")
      .bind(nowIso(), row.id, userId).run();
    return null;
  }
  let plan: unknown = null;
  try { plan = row.plan_json ? JSON.parse(row.plan_json) : null; } catch { plan = null; }
  return { id: row.id, diet_key: row.diet_key, start, plan };
};

const fitProgramPrompt = (p: FitProfile, m: Metode, h: ReturnType<typeof hitungFit>, catatan: string | null, jendela: Plan["jendela"], gerakan: Gerakan[]) => {
  const kondisi = KONDISI.filter((k) => p.conditions.includes(k.key)).map((k) => k.label);
  const akt = AKTIVITAS.find((a) => a.key === p.activity)?.label ?? p.activity;
  return `Kamu pelatih kebugaran & ahli gizi untuk orang Indonesia. Susun program 4 minggu yang AMAN, realistis, dan ramah pemula.

PROFIL (angka sudah dihitung, JANGAN diubah):
- ${p.sex === "l" ? "Laki-laki" : "Perempuan"}, ${h.umur} tahun, tinggi ${p.heightCm} cm, berat ${p.weightKg} kg${p.goalKg ? `, target ${p.goalKg} kg` : ""}, IMT ${h.imt ?? "-"} (${h.kategori ?? "-"})
- Aktivitas: ${akt}. Pengalaman: ${p.experience === "belum" ? "baru mulai" : p.experience === "pernah" ? "pernah, lalu berhenti" : "sudah rutin"}. Alat: ${p.equipment === "tanpa" ? "tanpa alat (di rumah)" : p.equipment === "dumbbell" ? "dumbbell/karet di rumah" : "akses gym"}.
- Kondisi kesehatan: ${kondisi.length ? kondisi.join("; ") : "tidak ada yang dicentang"}.
- Target kalori ${h.targetKalori} kkal/hari, protein ${h.proteinG.min}–${h.proteinG.max} g/hari.

METODE DIET: ${m.nama} — ${m.ringkas}
${m.caraKerja.join(" ")}
${jendela ? `Jendela makan: mulai ${jendela.mulai}, makan ${jendela.makan} jam, puasa ${jendela.puasa} jam. SEMUA jam makan di menu WAJIB di dalam jendela ini.` : ""}
${catatan ? `Catatan kecocokan: ${catatan}` : ""}

GERAKAN YANG BOLEH DIPAKAI (key | nama | kategori | satuan | dosis pemula set×jumlah). HANYA pakai key dari daftar ini:
${gerakan.map((g) => `${g.key} | ${g.nama} | ${g.kategori} | ${g.satuan} | ${g.bawaan.set}×${g.bawaan.jumlah}`).join("\n")}

ATURAN:
- Minggu 1 pakai dosis pemula; naik pelan (maks ±20% per minggu). 3–5 hari latihan per minggu, sisanya "Istirahat aktif" (boleh jalan santai atau gerakan [] kosong).
- Tiap hari latihan 3–7 gerakan: pemanasan ringan, inti, peregangan. Sesuaikan dengan kondisi kesehatan (tanpa lompatan kalau berat badan tinggi/lutut sakit).
- Menu: makanan lokal sederhana & terjangkau, porsi wajar mendekati target kalori, 2 contoh hari per minggu, 3–5 waktu makan per hari, jam format "HH.MM".
- Bahasa Indonesia santai, pakai "kamu". Tanpa klaim medis, tanpa janji angka kg, tanpa suplemen/obat.

Balas HANYA satu objek JSON valid:
{"ringkasan": string (≤ 300 karakter), "aturanMakan": [string, 3–6 butir], "minggu": [{"ke": 1-4, "fokus": string, "tips": [string, 2–3], "menu": [{"nama": string, "makan": [{"jam": "HH.MM", "isi": string}]}], "latihan": [{"hari": 1-7, "judul": string, "gerakan": [{"key": string, "set": number, "jumlah": number}]}]}]}
"minggu" berisi tepat 4 objek (ke 1–4), "latihan" tiap minggu berisi 7 hari.`;
};

export async function handleFitProgramStart(request: Request, env: Env, userId: string, today: string) {
  if (!(await isProUser(env, userId))) return json({ error: "Mengikuti program khusus PRO.", code: "pro_only" }, { status: 403 });
  const raw = await parseJson<Record<string, unknown>>(request);
  const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id.toLowerCase() : null;
  const m = typeof raw.diet_key === "string" && (METODE_KEYS as readonly string[]).includes(raw.diet_key) ? METODE_BY_KEY[raw.diet_key as MetodeKey] : null;
  if (!requestId || !m) return json({ error: "Data program tidak lengkap." }, { status: 400 });
  const done = await env.DB.prepare("SELECT id FROM fit_programs WHERE id = ? AND user_id = ?").bind(requestId, userId).first();
  if (done) return json({ ok: true, duplicate: true, program: await readActiveProgram(env, userId, today) });
  const fp = await readFitProfile(env, userId, today);
  if (!fp) return json({ error: "Isi profil tubuhmu dulu di tab Program." }, { status: 400 });
  const p = fp.profile;
  const st = statusMetode(m.key, p);
  if (!st.boleh) return json({ error: st.alasan[0] ?? "Metode ini tidak disarankan untukmu.", code: "locked" }, { status: 400 });
  const jawaban = raw.jawaban && typeof raw.jawaban === "object" && !Array.isArray(raw.jawaban) ? (raw.jawaban as Record<string, unknown>) : {};
  const jw: Record<string, JawabanSanggup | number | undefined> = {};
  for (const q of m.pertanyaan) {
    const v = jawaban[q.id];
    jw[q.id] = q.jenis === "sanggup" ? (v === "ya" || v === "mungkin" || v === "tidak" ? v : undefined) : Number.isInteger(v) ? (v as number) : undefined;
  }
  if (m.pertanyaan.some((q) => jw[q.id] === undefined)) return json({ error: "Jawab semua pertanyaan kecocokan dulu." }, { status: 400 });
  const kuis = nilaiKuis(m.pertanyaan, jw);
  if (kuis.hasil === "belum") return json({ error: "Dari jawabanmu, metode ini belum cocok. Coba metode lain.", code: "quiz" }, { status: 400 });
  let jendela: Plan["jendela"] = null;
  if (m.jendela) {
    const mulai = typeof raw.jendela_mulai === "string" && /^([01]\d|2[0-3]):00$/.test(raw.jendela_mulai) ? raw.jendela_mulai : "12:00";
    jendela = { mulai, puasa: m.jendela.puasa, makan: m.jendela.makan };
  }
  if (!(await checkAiParseRateLimit(env, userId))) return json({ error: "Terlalu sering. Coba lagi sebentar lagi." }, { status: 429 });
  const openRouter = await getOpenRouterKey(env);
  if (!openRouter) return json({ error: "AI belum aktif. LSQ-mu tidak dipotong.", code: "ai_unavailable" }, { status: 503 });

  const chargeKey = `fit_program:${userId}:${requestId}`;
  let spent: "ok" | "dup" | "kurang";
  try {
    spent = await spendCoins(env, { userId, amount: PROGRAM_PRICE, kind: "fit_program", idemKey: chargeKey, note: `Program Olahragaku · ${m.nama}` });
  } catch (e) {
    if (coinTableMissing(e)) return json({ error: "Leosiqra Coin belum aktif.", code: "no_coins", price: PROGRAM_PRICE }, { status: 402 });
    throw e;
  }
  if (spent === "dup") return json({ error: "Programmu sedang disusun. Tunggu sebentar lalu muat ulang.", code: "in_progress" }, { status: 409 });
  if (spent === "kurang") return noCoins(env, userId, PROGRAM_PRICE);
  const refund = () => refundCoins(env, userId, PROGRAM_PRICE, "fit_program", chargeKey, "Pengembalian program Olahragaku").catch((e) => console.error("Refund program gagal:", e));

  const h = hitungFit(p, new Date(Date.now() + 7 * 3600_000));
  const allowed = gerakanAman(GERAKAN, p);
  const allowedByKey = Object.fromEntries(allowed.map((g) => [g.key, g]));
  const prompt = fitProgramPrompt(p, m, h, kuis.hasil === "catatan" ? m.bilaMungkin : null, jendela, allowed) + aturanBahasaAi(bahasaUser(request), BAHASA_JSON);
  let plan: Plan | null = null;
  try {
    for (let attempt = 0; attempt < 2 && !plan; attempt++) {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${openRouter.key}`, "http-referer": env.APP_URL || "https://www.leosiqra.com", "x-title": env.APP_NAME || "Leosiqra" },
        body: JSON.stringify({
          models: FIT_PROGRAM_MODELS,
          route: "fallback",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.4,
          max_tokens: 9000,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(90_000),
      });
      if (!response.ok) throw new Error(`OpenRouter request gagal (${response.status}): ${(await response.text()).slice(0, 300)}`);
      const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const content = data.choices?.[0]?.message?.content?.trim() ?? "";
      try {
        plan = sanitizePlan(JSON.parse(stripJsonFences(content)), allowedByKey, { targetKalori: h.targetKalori, proteinG: h.proteinG, jendela });
      } catch {
        plan = null;
      }
      if (!plan) console.error("Olahragaku: rencana AI tidak layak (percobaan", attempt + 1, ")", content.slice(0, 200));
    }
  } catch (error) {
    await refund();
    if (isAiQuotaError(error)) {
      await notifyAiQuotaOnce(env);
      return json({ error: `${AI_QUOTA_MESSAGE} LSQ-mu sudah dikembalikan.`, code: "ai_quota" }, { status: 503 });
    }
    console.error("Olahragaku: AI gagal", error instanceof Error ? error.message : error);
    return json({ error: "AI sedang gangguan. LSQ-mu sudah dikembalikan — coba lagi sebentar lagi.", code: "ai_unavailable" }, { status: 503 });
  }
  if (!plan) {
    await refund();
    return json({ error: "Leo belum berhasil menyusun programmu. LSQ-mu sudah dikembalikan — coba lagi.", code: "ai_invalid" }, { status: 502 });
  }
  const now = nowIso();
  try {
    await env.DB.batch([
      env.DB.prepare("UPDATE fit_programs SET status = 'berhenti', ended_at = ?, end_reason = 'ganti' WHERE user_id = ? AND status = 'aktif'").bind(now, userId),
      env.DB.prepare(
        `INSERT INTO fit_programs (id, user_id, diet_key, workout_key, status, quiz_json, plan_json, ai, started_at, created_at)
         VALUES (?, ?, ?, NULL, 'aktif', ?, ?, 1, ?, ?)`
      ).bind(requestId, userId, m.key, JSON.stringify({ hasil: kuis.hasil, jawaban: jw }), JSON.stringify(plan), now, now),
      env.DB.prepare("UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.mealTarget', ?) WHERE id = ?")
        .bind(Math.min(6000, Math.max(800, plan.targetKalori)), userId),
    ]);
  } catch (e) {
    await refund();
    throw e;
  }
  return json({ ok: true, price: PROGRAM_PRICE, program: { id: requestId, diet_key: m.key, start: wibDate(now), plan } }, { status: 201 });
}

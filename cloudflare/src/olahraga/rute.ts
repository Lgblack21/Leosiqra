import { GERAKAN_BY_KEY } from "../../../src/lib/olahraga/gerakan";
import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { todayWIB, nowIso } from "../dasar/umum";
import { handleFitHabits } from "./kebiasaan";
import { isProUser } from "../langganan/hak";
import {
  readFitProfile,
  fitPrefill,
  fitDateOk,
  sanitizeFitProfile,
  upsertFitWeight,
  fitNum,
  deleteFitForUser,
  fitTableMissing,
} from "./profil";
import { shiftDateStr } from "../dasar/tanggal";
import { readActiveProgram, handleFitProgramStart } from "./program";
import { coinBalances } from "../langganan/saldo-koin";
import { readFitKerja, writeFitKerja } from "./kerja";
import {
  type FitCoachRow,
  parseCoach,
  FIT_EVAL_PRICE,
  FIT_ASK_PRICE,
  FIT_ASK_FREE,
  FIT_MENU_ULANG_PRICE,
  handleFitMenu,
  handleFitEval,
  handleFitAsk,
} from "./coach";
import { json, parseJson } from "../dasar/http";
import { PROGRAM_PRICE, sanitizeKerja, perkiraanLatihan } from "../../../src/lib/olahraga/program";

const FIT_FREE_DAYS = 7;

const sanitizeWorkoutItems = (raw: unknown) =>
  (Array.isArray(raw) ? raw : []).slice(0, 12).flatMap((x) => {
    const r = (x ?? {}) as Record<string, unknown>;
    const g = typeof r.key === "string" ? GERAKAN_BY_KEY[r.key] : undefined;
    if (!g) return [];
    const max = g.satuan === "menit" ? 240 : g.satuan === "detik" ? 600 : 200;
    const set = Math.round(Number(r.set));
    const jumlah = Math.round(Number(r.jumlah));
    if (!Number.isFinite(set) || set < 1 || set > 10 || !Number.isFinite(jumlah) || jumlah < 1 || jumlah > max) return [];
    return [{ key: g.key, set, jumlah }];
  });

export async function handleMemberFit(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const today = todayWIB();
  if (pathname === "/api/member/fit/habits" || pathname.startsWith("/api/member/fit/habits/")) {
    return handleFitHabits(request, env, pathname, userId, today);
  }
  try {
    if (pathname === "/api/member/fit" && request.method === "GET") {
      const pro = await isProUser(env, userId);
      const fp = await readFitProfile(env, userId, today);
      const since = shiftDateStr(today, pro ? -730 : -(FIT_FREE_DAYS - 1));
      const weights = (await env.DB.prepare(
        "SELECT date, kg, waist_cm FROM fit_weights WHERE user_id = ? AND date >= ? ORDER BY date DESC LIMIT 800"
      ).bind(userId, since).all<{ date: string; kg: number; waist_cm: number | null }>()).results ?? [];
      const workouts = ((await env.DB.prepare(
        "SELECT id, date, program_id, kind, minutes, kcal, items_json FROM fit_workouts WHERE user_id = ? AND date >= ? ORDER BY date DESC, created_at DESC LIMIT 300"
      ).bind(userId, shiftDateStr(today, pro ? -90 : -(FIT_FREE_DAYS - 1))).all<{ id: string; date: string; program_id: string | null; kind: string; minutes: number | null; kcal: number | null; items_json: string | null }>()).results ?? []).map(({ items_json, ...w }) => {
        let items: unknown = [];
        try { items = items_json ? JSON.parse(items_json) : []; } catch { items = []; }
        return { ...w, items };
      });
      const program = await readActiveProgram(env, userId, today);
      const coins = await coinBalances(env, userId).then((b) => b.balance).catch(() => null);
      const kerja = await readFitKerja(env, userId);
      const coach = ((await env.DB.prepare(
        "SELECT id, kind, week_start, input_json, result_json, created_at FROM fit_coach WHERE user_id = ? AND ((kind IN ('menu', 'ask') AND week_start = ?) OR (kind = 'eval' AND week_start >= ?)) ORDER BY created_at DESC LIMIT 40"
      ).bind(userId, today, shiftDateStr(today, -35)).all<FitCoachRow>()).results ?? []).map(parseCoach);
      return json({
        ready: true, pro, today, profile: fp?.profile ?? null, updated_at: fp?.updated_at ?? null, weights, workouts, program, coins, kerja, coach,
        program_price: PROGRAM_PRICE, prices: { eval: FIT_EVAL_PRICE, ask: FIT_ASK_PRICE, ask_free: FIT_ASK_FREE, menu_ulang: FIT_MENU_ULANG_PRICE },
        history_days: pro ? null : FIT_FREE_DAYS,
        prefill: fp ? null : await fitPrefill(env, userId),
      });
    }
    if (pathname === "/api/member/fit/kerja" && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const k = sanitizeKerja(raw.kerja ?? raw);
      await writeFitKerja(env, userId, k);
      return json({ ok: true, kerja: k });
    }
    if (pathname === "/api/member/fit/kerja/hari" && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const date = raw.date === undefined ? today : raw.date;
      if (!fitDateOk(date, shiftDateStr(today, 7)) || date < shiftDateStr(today, -7)) return json({ error: "Tanggal tidak valid." }, { status: 400 });
      const k = await readFitKerja(env, userId);
      if (raw.shift === null) delete k.hari[date];
      else if (typeof raw.shift === "string" && k.shifts.some((s) => s.id === raw.shift)) k.hari[date] = raw.shift;
      else return json({ error: "Shift tidak dikenal." }, { status: 400 });
      const clean = sanitizeKerja(k);
      await writeFitKerja(env, userId, clean);
      return json({ ok: true, kerja: clean });
    }
    if (pathname === "/api/member/fit/menu" && request.method === "POST") return await handleFitMenu(request, env, userId, today);
    if (pathname === "/api/member/fit/coach/eval" && request.method === "POST") return await handleFitEval(request, env, userId, today);
    if (pathname === "/api/member/fit/coach/ask" && request.method === "POST") return await handleFitAsk(request, env, userId, today);
    if (pathname === "/api/member/fit/programs" && request.method === "POST") {
      return await handleFitProgramStart(request, env, userId, today);
    }
    const pe = /^\/api\/member\/fit\/programs\/([0-9a-f-]{36})\/end$/i.exec(pathname);
    if (pe && request.method === "POST") {
      const res = await env.DB.prepare("UPDATE fit_programs SET status = 'berhenti', ended_at = ?, end_reason = 'berhenti' WHERE id = ? AND user_id = ? AND status = 'aktif'")
        .bind(nowIso(), pe[1].toLowerCase(), userId).run();
      if (!res.meta.changes) return json({ error: "Program aktif tidak ditemukan." }, { status: 404 });
      return json({ ok: true });
    }
    if (pathname === "/api/member/fit/workouts" && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const id = typeof raw.id === "string" && /^[0-9a-f-]{36}$/i.test(raw.id) ? raw.id.toLowerCase() : null;
      const date = raw.date === undefined ? today : raw.date;
      if (!id || !fitDateOk(date, today)) return json({ error: "Data latihan tidak valid." }, { status: 400 });
      const items = sanitizeWorkoutItems(raw.items);
      if (!items.length) return json({ error: "Pilih minimal satu gerakan." }, { status: 400 });
      let programId: string | null = null;
      if (typeof raw.program_id === "string") {
        const own = await env.DB.prepare("SELECT id FROM fit_programs WHERE id = ? AND user_id = ?").bind(raw.program_id.toLowerCase(), userId).first<{ id: string }>();
        programId = own?.id ?? null;
      }
      const last = await env.DB.prepare("SELECT kg FROM fit_weights WHERE user_id = ? ORDER BY date DESC LIMIT 1").bind(userId).first<{ kg: number }>();
      const est = perkiraanLatihan(items, GERAKAN_BY_KEY, last?.kg ?? 70);
      const res = await env.DB.prepare(
        `INSERT OR IGNORE INTO fit_workouts (id, user_id, date, program_id, kind, minutes, kcal, items_json, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`
      ).bind(id, userId, date, programId, programId ? "program" : "bebas", est.menit, est.kkal, JSON.stringify(items), nowIso()).run();
      return json({ ok: true, duplicate: !res.meta.changes, minutes: est.menit, kcal: est.kkal }, { status: res.meta.changes ? 201 : 200 });
    }
    const wd = /^\/api\/member\/fit\/workouts\/([0-9a-f-]{36})$/i.exec(pathname);
    if (wd && request.method === "DELETE") {
      const res = await env.DB.prepare("DELETE FROM fit_workouts WHERE id = ? AND user_id = ?").bind(wd[1].toLowerCase(), userId).run();
      if (!res.meta.changes) return json({ error: "Catatan latihan tidak ditemukan." }, { status: 404 });
      return json({ ok: true });
    }
    if (pathname === "/api/member/fit/profile" && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const p = sanitizeFitProfile(raw.profile ?? raw, today);
      if (!p) return json({ error: "Isi jenis kelamin, tahun lahir (umur 10–100), tinggi 100–250 cm, dan berat 25–400 kg." }, { status: 400 });
      const now = nowIso();
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO fit_profiles (user_id, sex, birth_year, height_cm, activity, goal_kg, conditions_json, equipment, experience, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET sex = excluded.sex, birth_year = excluded.birth_year, height_cm = excluded.height_cm,
             activity = excluded.activity, goal_kg = excluded.goal_kg, conditions_json = excluded.conditions_json,
             equipment = excluded.equipment, experience = excluded.experience, updated_at = excluded.updated_at`
        ).bind(userId, p.sex, p.birthYear, p.heightCm, p.activity, p.goalKg, JSON.stringify(p.conditions), p.equipment, p.experience, now),
        upsertFitWeight(env, userId, today, p.weightKg, p.waistCm),
      ]);
      return json({ ok: true, profile: p, updated_at: now });
    }
    if (pathname === "/api/member/fit/weights" && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const date = raw.date === undefined ? today : raw.date;
      if (!fitDateOk(date, today)) return json({ error: "Tanggal tidak valid (maks hari ini, paling lama 2 tahun lalu)." }, { status: 400 });
      const kg = fitNum(raw.kg, 25, 400);
      if (!kg) return json({ error: "Berat harus 25–400 kg." }, { status: 400 });
      const waist = raw.waist_cm === undefined || raw.waist_cm === null || raw.waist_cm === "" ? null : fitNum(raw.waist_cm, 40, 250);
      if (raw.waist_cm !== undefined && raw.waist_cm !== null && raw.waist_cm !== "" && waist === null) return json({ error: "Lingkar perut harus 40–250 cm." }, { status: 400 });
      await upsertFitWeight(env, userId, date, kg, waist).run();
      return json({ ok: true, date, kg, waist_cm: waist }, { status: 201 });
    }
    const m = /^\/api\/member\/fit\/weights\/(\d{4}-\d{2}-\d{2})$/.exec(pathname);
    if (m && request.method === "DELETE") {
      const res = await env.DB.prepare("DELETE FROM fit_weights WHERE user_id = ? AND date = ?").bind(userId, m[1]).run();
      if (!res.meta.changes) return json({ error: "Catatan timbangan tidak ditemukan." }, { status: 404 });
      return json({ ok: true });
    }
    if (pathname === "/api/member/fit" && request.method === "DELETE") {
      await deleteFitForUser(env, userId);
      return json({ ok: true });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (fitTableMissing(e)) {
      if (request.method === "GET") return json({ ready: false, profile: null, weights: [], workouts: [], program: null, prefill: await fitPrefill(env, userId) });
      return json({ error: "Olahragaku belum aktif (menunggu pembaruan database). Datamu disimpan di perangkat dulu.", code: "not_ready" }, { status: 503 });
    }
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}

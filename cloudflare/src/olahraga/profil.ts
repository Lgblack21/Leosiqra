import { KONDISI, AKTIVITAS, type FitProfile } from "../../../src/lib/olahraga/types";
import { shiftDateStr } from "../dasar/tanggal";
import { type Env } from "../dasar/env";
import { generateId, nowIso } from "../dasar/umum";

const FIT_TABLES = ["fit_habit_logs", "fit_habits", "fit_coach", "fit_workouts", "fit_programs", "fit_weights", "fit_profiles"] as const;
export const fitTableMissing = (e: unknown) => e instanceof Error && /no such table: fit_/i.test(e.message);
const FIT_KONDISI = KONDISI.map((k) => k.key) as readonly string[];
const FIT_AKTIVITAS = AKTIVITAS.map((a) => a.key) as readonly string[];

export const fitNum = (v: unknown, lo: number, hi: number, d = 1) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 10 ** d) / 10 ** d : null;
};

export const sanitizeFitProfile = (raw: unknown, today: string) => {
  const r = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const year = Number(today.slice(0, 4));
  const sex = r.sex === "l" || r.sex === "p" ? r.sex : null;
  const birthYear = Number.isInteger(r.birthYear) && (r.birthYear as number) >= year - 100 && (r.birthYear as number) <= year - 10 ? (r.birthYear as number) : null;
  const heightCm = fitNum(r.heightCm, 100, 250);
  const weightKg = fitNum(r.weightKg, 25, 400);
  if (!sex || !birthYear || !heightCm || !weightKg) return null;
  const activity = FIT_AKTIVITAS.includes(r.activity as string) ? (r.activity as string) : "duduk";
  const conditions = [...new Set((Array.isArray(r.conditions) ? r.conditions : []).filter((c): c is string => typeof c === "string" && FIT_KONDISI.includes(c)))];
  return {
    sex, birthYear, heightCm, weightKg,
    waistCm: fitNum(r.waistCm, 40, 250),
    activity,
    goalKg: fitNum(r.goalKg, 25, 400),
    conditions,
    equipment: r.equipment === "dumbbell" || r.equipment === "gym" ? r.equipment : "tanpa",
    experience: r.experience === "pernah" || r.experience === "rutin" ? r.experience : "belum",
  };
};

export const fitDateOk = (d: unknown, today: string): d is string =>
  typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d && d <= today && d >= shiftDateStr(today, -730);

export const upsertFitWeight = (env: Env, userId: string, date: string, kg: number, waist: number | null) =>
  env.DB.prepare(
    `INSERT INTO fit_weights (id, user_id, date, kg, waist_cm, created_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, date) DO UPDATE SET kg = excluded.kg, waist_cm = COALESCE(excluded.waist_cm, fit_weights.waist_cm)`
  ).bind(generateId(), userId, date, kg, waist, nowIso());

export const deleteFitForUser = async (env: Env, userId: string) => {
  for (const t of FIT_TABLES) await env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(userId).run().catch(() => undefined);
};

export const fitPrefill = async (env: Env, userId: string) => {
  const out: Record<string, unknown> = {};
  const prof = await env.DB.prepare("SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.healthProfile') END AS p FROM users WHERE id = ?")
    .bind(userId).first<{ p: string | null }>().catch(() => null);
  try {
    const p = prof?.p ? (JSON.parse(prof.p) as { birthYear?: unknown; sex?: unknown }) : null;
    if (p && Number.isInteger(p.birthYear)) out.birthYear = p.birthYear;
    if (p && (p.sex === "l" || p.sex === "p")) out.sex = p.sex;
  } catch {  }
  const gizi = await env.DB.prepare(
    "SELECT date, results_json FROM health_checks WHERE user_id = ? AND item_key = 'status-gizi' AND results_json IS NOT NULL ORDER BY date DESC, created_at DESC LIMIT 1"
  ).bind(userId).first<{ date: string; results_json: string }>().catch(() => null);
  try {
    const r = gizi ? (JSON.parse(gizi.results_json) as Record<string, unknown>) : null;
    if (r) {
      if (fitNum(r.bb, 25, 400)) out.weightKg = fitNum(r.bb, 25, 400);
      if (fitNum(r.tb, 100, 250)) out.heightCm = fitNum(r.tb, 100, 250);
      if (fitNum(r.lp, 40, 250)) out.waistCm = fitNum(r.lp, 40, 250);
      out.fromCheck = gizi!.date;
    }
  } catch {  }
  return out;
};

export const readFitProfile = async (env: Env, userId: string, today: string) => {
  const row = await env.DB.prepare(
    "SELECT sex, birth_year, height_cm, activity, goal_kg, conditions_json, equipment, experience, updated_at FROM fit_profiles WHERE user_id = ?"
  ).bind(userId).first<{ sex: string; birth_year: number; height_cm: number; activity: string; goal_kg: number | null; conditions_json: string; equipment: string; experience: string; updated_at: string }>();
  if (!row) return null;
  const last = await env.DB.prepare("SELECT kg, waist_cm FROM fit_weights WHERE user_id = ? ORDER BY date DESC LIMIT 1")
    .bind(userId).first<{ kg: number; waist_cm: number | null }>();
  let conditions: unknown = [];
  try { conditions = JSON.parse(row.conditions_json); } catch { conditions = []; }
  const profile = sanitizeFitProfile({
    sex: row.sex, birthYear: row.birth_year, heightCm: row.height_cm, weightKg: last?.kg, waistCm: last?.waist_cm,
    activity: row.activity, goalKg: row.goal_kg, conditions, equipment: row.equipment, experience: row.experience,
  }, today) as FitProfile | null;
  return profile ? { profile, updated_at: row.updated_at } : null;
};

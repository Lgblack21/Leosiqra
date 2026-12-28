import { type Env } from "../dasar/env";

const MEAL_TARGET_DEFAULT = 2000;

export const mealShift = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const readMealTarget = async (env: Env, userId: string) => {
  const row = await env.DB.prepare("SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.mealTarget') END AS t FROM users WHERE id = ?").bind(userId).first<{ t: number | null }>();
  const t = Number(row?.t);
  return Number.isFinite(t) && t >= 800 && t <= 6000 ? Math.round(t) : MEAL_TARGET_DEFAULT;
};

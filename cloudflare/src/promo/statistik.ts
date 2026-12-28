import { type Env } from "../dasar/env";
import { isPromoAuthorized } from "./izin";
import { json } from "../dasar/http";
import { nowIso } from "../dasar/umum";

export async function handlePromoStats(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const row = await env.DB.prepare(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS new1d,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS new7d,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS new30d,
       SUM(CASE WHEN plan = 'PRO' AND (expired_at IS NULL OR expired_at > ?) THEN 1 ELSE 0 END) AS pro
     FROM users
     WHERE role = 'user' AND lower(email) NOT LIKE ?`
  )
    .bind(iso(now - 86400000), iso(now - 7 * 86400000), iso(now - 30 * 86400000), iso(now), PROMO_DEMO_POLA)
    .first<{ total: number; new1d: number | null; new7d: number | null; new30d: number | null; pro: number | null }>();
  let signupSources30d: Array<{ source: string; medium: string; campaign: string; n: number }> | null = null;
  try {
    const rows = await env.DB.prepare(
      `SELECT COALESCE(s.source, 'langsung') AS source, COALESCE(s.medium, '-') AS medium,
              COALESCE(s.campaign, '-') AS campaign, COUNT(*) AS n
         FROM signup_sources s JOIN users u ON u.id = s.user_id
        WHERE u.role = 'user' AND lower(u.email) NOT LIKE ? AND s.created_at >= ?
        GROUP BY 1, 2, 3 ORDER BY n DESC LIMIT 30`
    )
      .bind(PROMO_DEMO_POLA, iso(now - 30 * 86400000))
      .all<{ source: string; medium: string; campaign: string; n: number }>();
    signupSources30d = rows.results ?? [];
  } catch {
    signupSources30d = null;
  }
  return json({
    members: {
      total: row?.total ?? 0,
      new1d: row?.new1d ?? 0,
      new7d: row?.new7d ?? 0,
      new30d: row?.new30d ?? 0,
      pro: row?.pro ?? 0,
    },
    signupSources30d,
    at: nowIso(),
  });
}

const PROMO_DEMO_POLA = "%+demo@gmail.com";

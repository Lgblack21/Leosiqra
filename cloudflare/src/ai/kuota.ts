import { type Tier } from "../dasar/paket";
import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { userTier, isProTier } from "../langganan/paket-user";
import { requireSession } from "../akun/akses";
import { json } from "../dasar/http";
import { STORY_AI_FREE, storyAiQuota, STORY_AI_PRICE } from "./jatah-cerita";

export const AI_LIMITS = {
  chat: { FREE: 5, BASIC: 15, PRO: 50, MAX: 100 },
  scan: { FREE: 3, BASIC: 10, PRO: 30, MAX: 60 },
  voice: { FREE: 5, BASIC: 15, PRO: 40, MAX: 80 },
  meal: { FREE: 1, BASIC: 3, PRO: 10, MAX: 20 },
} as const satisfies Record<string, Record<Tier, number>>;

type AiKind = keyof typeof AI_LIMITS;
const AI_KIND_LABEL: Record<AiKind, string> = { chat: "chat Leo", scan: "scan struk", voice: "catat lewat suara", meal: "analisis makanan" };

export const aiQuotaUsed = async (env: Env, userId: string) => {
  const day = todayWIB();
  const row = await env.DB.prepare(
    `SELECT ${(Object.keys(AI_LIMITS) as AiKind[]).map((k) => `CASE WHEN json_valid(metadata_json) AND json_extract(metadata_json, '$.aiq_${k}.day') = ? THEN json_extract(metadata_json, '$.aiq_${k}.n') END AS ${k}`).join(", ")} FROM users WHERE id = ?`
  ).bind(...(Object.keys(AI_LIMITS) as AiKind[]).map(() => day), userId).first<Record<AiKind, number | null>>();
  return Object.fromEntries((Object.keys(AI_LIMITS) as AiKind[]).map((k) => [k, Number(row?.[k]) || 0])) as Record<AiKind, number>;
};

export const takeAiQuota = async (env: Env, userId: string, kind: AiKind) => {
  const tier = await userTier(env, userId);
  const limit = AI_LIMITS[kind][tier];
  const day = todayWIB();
  const path = `$.aiq_${kind}`;
  const res = await env.DB.prepare(
    `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, ?,
        json_object('day', ?, 'n', CASE WHEN json_valid(metadata_json) AND json_extract(metadata_json, ? || '.day') = ? THEN COALESCE(json_extract(metadata_json, ? || '.n'), 0) + 1 ELSE 1 END))
      WHERE id = ? AND COALESCE(CASE WHEN json_valid(metadata_json) AND json_extract(metadata_json, ? || '.day') = ? THEN json_extract(metadata_json, ? || '.n') END, 0) < ?`
  ).bind(path, day, path, day, path, userId, path, day, path, limit).run();
  return { ok: Boolean(res.meta.changes), pro: isProTier(tier), tier, limit };
};

export const releaseAiQuota = (env: Env, userId: string, kind: AiKind) => {
  const path = `$.aiq_${kind}`;
  return env.DB.prepare(
    `UPDATE users SET metadata_json = json_set(metadata_json, ? || '.n', MAX(0, COALESCE(json_extract(metadata_json, ? || '.n'), 1) - 1))
      WHERE id = ? AND json_valid(metadata_json) AND json_extract(metadata_json, ? || '.day') = ?`
  ).bind(path, path, userId, path, todayWIB()).run().catch(() => undefined);
};

export const withAiQuota = async (request: Request, env: Env, kind: AiKind | "scan-if-image", run: () => Promise<Response>) => {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  let k: AiKind | null = kind === "scan-if-image" ? null : kind;
  if (kind === "scan-if-image") {
    const body = (await request.clone().json().catch(() => ({}))) as { imageBase64?: unknown };
    k = typeof body.imageBase64 === "string" && body.imageBase64.trim() ? "scan" : null;
  }
  if (!k) return run();
  const userId = auth.session.user.id;
  const q = await takeAiQuota(env, userId, k);
  if (!q.ok) {
    const label = AI_KIND_LABEL[k];
    return json({
      error: q.pro ? `Batas ${label} hari ini (${q.limit}×) sudah habis. Coba lagi besok ya.` : `Batas ${label}${q.tier === "FREE" ? " gratis" : ""} hari ini (${q.limit}×) sudah habis. PRO bisa ${AI_LIMITS[k].PRO}× per hari.`,
      code: "ai_limit", kind: k, limit: q.limit, pro: q.pro,
    }, { status: 429 });
  }
  let res: Response;
  try {
    res = await run();
  } catch (e) {
    await releaseAiQuota(env, userId, k);
    throw e;
  }
  if (!res.ok) {
    const billed = res.status === 422 && (await res.clone().json().then((b: { code?: unknown }) => b?.code !== "ai_unavailable").catch(() => false));
    if (!billed) await releaseAiQuota(env, userId, k);
  }
  return res;
};

export async function handleAiQuota(request: Request, env: Env) {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  const userId = auth.session.user.id;
  const tier = await userTier(env, userId);
  const used = await aiQuotaUsed(env, userId);
  let story: { used: number; limit: number } = { used: 0, limit: STORY_AI_FREE[tier] };
  try {
    const q = await storyAiQuota(env, userId, tier);
    story = { used: q.freePerDay - q.freeLeft, limit: q.freePerDay };
  } catch {  }
  return json({
    pro: isProTier(tier),
    tier,
    ...Object.fromEntries((Object.keys(AI_LIMITS) as AiKind[]).map((k) => [k, { used: used[k], limit: AI_LIMITS[k][tier], pro: AI_LIMITS[k].PRO }])),
    story: { ...story, period: "bulan", price: STORY_AI_PRICE },
  });
}

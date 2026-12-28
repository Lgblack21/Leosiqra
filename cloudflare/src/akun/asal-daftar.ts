import { type Env } from "../dasar/env";
import { nowIso } from "../dasar/umum";

export const computeTrialGrant = async (env: Env): Promise<{ status: "AKTIF" | "GUEST"; expiredAt: string | null }> => {
  const settings = await env.DB.prepare("SELECT free_plan_days FROM admin_settings WHERE id = 'global'")
    .first<{ free_plan_days: number | null }>();
  const trialDays = Number(settings?.free_plan_days ?? 0);
  if (!Number.isFinite(trialDays) || trialDays <= 0) {
    return { status: "GUEST", expiredAt: null };
  }
  return {
    status: "AKTIF",
    expiredAt: new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000).toISOString(),
  };
};

export type SignupSource = {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  landingPath: string | null;
  firstSeenAt: string | null;
};

const cleanSourceToken = (value: unknown) => {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().toLowerCase().slice(0, 200).replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
  return cleaned || null;
};

export const sanitizeSignupSource = (raw: unknown): SignupSource | null => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const path = typeof r.landingPath === "string" && /^\/[A-Za-z0-9/_.-]{0,99}$/.test(r.landingPath) ? r.landingPath : null;
  const seenMs = typeof r.firstSeenAt === "string" ? Date.parse(r.firstSeenAt) : NaN;
  const now = Date.now();
  const firstSeenAt = Number.isFinite(seenMs) && seenMs <= now + 86400000 && seenMs >= now - 31 * 86400000 ? new Date(seenMs).toISOString() : null;
  const out = { source: cleanSourceToken(r.source), medium: cleanSourceToken(r.medium), campaign: cleanSourceToken(r.campaign), landingPath: path, firstSeenAt };
  return out.source || out.medium || out.campaign ? out : null;
};

export const saveSignupSource = async (env: Env, userId: string, method: "email" | "google", src: SignupSource | null) => {
  try {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO signup_sources (user_id, method, source, medium, campaign, landing_path, first_seen_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(userId, method, src?.source ?? null, src?.medium ?? null, src?.campaign ?? null, src?.landingPath ?? null, src?.firstSeenAt ?? null, nowIso())
      .run();
  } catch (error) {
    console.error("Gagal menyimpan sumber pendaftaran:", error instanceof Error ? error.message : String(error));
  }
};

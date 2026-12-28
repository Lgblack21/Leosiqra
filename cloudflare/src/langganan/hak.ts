import { type Env } from "../dasar/env";
import { nowIso } from "../dasar/umum";

export const isProUser = async (env: Env, userId: string) => {
  const row = await env.DB.prepare("SELECT plan, expired_at FROM users WHERE id = ?").bind(userId).first<{ plan: string | null; expired_at: string | null }>();
  return row?.plan === "PRO" && (!row.expired_at || row.expired_at > nowIso());
};

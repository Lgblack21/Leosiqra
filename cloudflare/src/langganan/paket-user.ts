import { type Env } from "../dasar/env";
import { type Tier, paketSql, tierOf } from "../dasar/paket";

export const userTier = async (env: Env, userId: string): Promise<Tier> => {
  const row = await env.DB.prepare(`SELECT plan, expired_at, ${paketSql()} AS paket FROM users WHERE id = ?`).bind(userId).first<{ plan: string | null; expired_at: string | null; paket: string | null }>();
  return row ? tierOf(row.plan, row.expired_at, row.paket) : "FREE";
};

export const isProTier = (t: Tier) => t === "PRO" || t === "MAX";

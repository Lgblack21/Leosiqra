import { type Tier } from "../dasar/paket";
import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { coinBalances } from "../langganan/saldo-koin";

export const STORY_AI_FREE: Record<Tier, number> = { FREE: 0, BASIC: 3, PRO: 10, MAX: 20 };
export const STORY_AI_PRICE = 1000;

export const storyAiQuota = async (env: Env, userId: string, tier: Tier) => {
  const free = STORY_AI_FREE[tier];
  const row = await env.DB.prepare(
    "SELECT CASE WHEN json_valid(metadata_json) AND json_extract(metadata_json, '$.storyAi.day') = ? THEN json_extract(metadata_json, '$.storyAi.n') END AS n FROM users WHERE id = ?"
  ).bind(todayWIB().slice(0, 7), userId).first<{ n: number | null }>();
  let coins = 0;
  try { coins = (await coinBalances(env, userId)).balance; } catch {  }
  return { freeLeft: Math.max(0, free - (Number(row?.n) || 0)), freePerDay: free, price: STORY_AI_PRICE, coins };
};

import { type Env } from "./env";

export const rateLimiterMissing = (env: Env, name: string) => {
  if (env.APP_ENV !== "production") return true;
  console.error(`${name} tidak terpasang di produksi — permintaan ditolak (fail-closed).`);
  return false;
};

export const checkRateLimit = async (env: Env, keys: string[]): Promise<boolean> => {
  if (!env.LOGIN_RATE_LIMITER) return rateLimiterMissing(env, "LOGIN_RATE_LIMITER");
  for (const key of keys) {
    const { success } = await env.LOGIN_RATE_LIMITER.limit({ key });
    if (!success) return false;
  }
  return true;
};

export const checkAiParseRateLimit = async (env: Env, userId: string): Promise<boolean> => {
  if (!env.AI_PARSE_RATE_LIMITER) return rateLimiterMissing(env, "AI_PARSE_RATE_LIMITER");
  const { success } = await env.AI_PARSE_RATE_LIMITER.limit({ key: `ai-parse:user:${userId}` });
  return success;
};

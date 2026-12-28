import { type Env } from "../dasar/env";
import { rateLimiterMissing } from "../dasar/batas";

export const ITEM_CATEGORIES = ["Elektronik", "Kendaraan", "Rumah tangga", "Perabot", "Fashion", "Jam & perhiasan", "Hobi & olahraga", "Lainnya"] as const;
export const ITEM_MAX_PRICE = 1e13;
export const ITEM_PHOTO_MAX_BYTES = 2 * 1024 * 1024;

export const checkItemPhotoRateLimit = async (env: Env, userId: string): Promise<boolean> => {
  if (!env.AI_PARSE_RATE_LIMITER) return rateLimiterMissing(env, "AI_PARSE_RATE_LIMITER");
  const { success } = await env.AI_PARSE_RATE_LIMITER.limit({ key: `item-photo:user:${userId}` });
  return success;
};

export const itemsTableMissing = (error: unknown) => error instanceof Error && /no such table: items/.test(error.message);
export const listingsTableMissing = (error: unknown) => error instanceof Error && /no such table: listings/.test(error.message);

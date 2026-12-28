import { type Env } from "../dasar/env";
import { constantTimeEqual } from "../dasar/kripto";

export const isPromoAuthorized = (request: Request, env: Env) => {
  const given = request.headers.get("x-promo-secret") ?? "";
  return [env.PROMO_SECRET, env.PROMO_ROUTINE_SECRET].some(
    (secret) => Boolean(secret && secret.length >= 32 && constantTimeEqual(given, secret))
  );
};

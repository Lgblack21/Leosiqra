import { type Env } from "../dasar/env";

export async function ownsSharedWallet(env: Env, userId: string) {
  const owned = await env.DB.prepare("SELECT COUNT(*) AS n FROM sw_wallets WHERE owner_id = ?")
    .bind(userId)
    .first<{ n: number }>()
    .catch(() => null);
  return (owned?.n ?? 0) > 0;
}

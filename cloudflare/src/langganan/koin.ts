import { type Env } from "../dasar/env";
import { generateId, nowIso } from "../dasar/umum";

export const COIN_RULES = {
  signup: 100,
  refActiveReferrer: 500,
  refActiveReferee: 200,
  refPro: 1500,
  streak: 100,
  proMonthCost: 15000,
  withdrawMin: 50_000,
  idrPerCoin: 1,
  refWindowDays: 30,
  activeMinTx: 10,
  activeMinDays: 7,
  refActiveMonthlyCap: 20,
} as const;

export const LSQ = { name: "Leosiqra Coin", symbol: "LSQ", idrPerCoin: 1, maxPerEntry: 10_000_000 } as const;
export const fmtLsq = (n: number) => `${Math.round(n).toLocaleString("id-ID")} LSQ`;
class CoinAmountError extends Error {}

export const coinAmount = (amount: number) => {
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > LSQ.maxPerEntry) {
    throw new CoinAmountError(`Jumlah LSQ tidak valid: ${amount}`);
  }
  return amount;
};

export const creditCoins = (env: Env, userId: string, amount: number, kind: string, idemKey: string, note: string | null, cashable = 0) =>
  env.DB.prepare(
    "INSERT OR IGNORE INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(generateId(), userId, coinAmount(amount), kind, cashable, idemKey, note, nowIso())
    .run();

export const grantCoins = creditCoins;

export const rewardReferralPurchase = async (env: Env, friendId: string, amount: number) => {
  if (!(amount > 0)) return;
  const me = await env.DB.prepare("SELECT referred_by FROM referral_codes WHERE user_id = ?")
    .bind(friendId)
    .first<{ referred_by: string | null }>();
  if (!me?.referred_by) return;
  await grantCoins(env, me.referred_by, COIN_RULES.refPro, "ref_pro", `ref_pro:${friendId}`, "Teman berlangganan PRO");
};

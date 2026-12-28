import { type Env } from "../dasar/env";
import { coinAmount, creditCoins, fmtLsq } from "./koin";
import { generateId, nowIso } from "../dasar/umum";
import { coinBalances } from "./saldo-koin";
import { json } from "../dasar/http";

export const coinTableMissing = (error: unknown) => error instanceof Error && /no such table: (coin_|referral_)/.test(error.message);
type CoinSpend = { userId: string; amount: number; kind: string; idemKey: string; note: string | null };

export const spendCoinsStmt = (env: Env, s: CoinSpend) => {
  const amount = coinAmount(s.amount);
  return env.DB.prepare(
    `INSERT OR IGNORE INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, note, created_at)
     SELECT ?, ?, ?, ?, 0, ?, ?, ?
      WHERE (SELECT COALESCE(SUM(amount), 0) FROM coin_ledger WHERE user_id = ?) >= ?
        AND EXISTS (SELECT 1 FROM users WHERE id = ? AND COALESCE(status, '') <> 'NONAKTIF')`
  ).bind(generateId(), s.userId, -amount, s.kind, s.idemKey, s.note, nowIso(), s.userId, amount, s.userId);
};

export const spendCoins = async (env: Env, s: CoinSpend): Promise<"ok" | "dup" | "kurang"> => {
  const r = await spendCoinsStmt(env, s).run();
  if (r.meta.changes) return "ok";
  return (await env.DB.prepare("SELECT 1 AS x FROM coin_ledger WHERE idem_key = ?").bind(s.idemKey).first()) ? "dup" : "kurang";
};

export const refundCoins = (env: Env, userId: string, amount: number, kind: string, chargeIdem: string, note: string) =>
  creditCoins(env, userId, amount, `${kind}_refund`, `refund:${chargeIdem}`, note);

export const noCoins = async (env: Env, userId: string, price: number) => {
  const bal = await coinBalances(env, userId).catch(() => ({ balance: 0 }));
  return json({ error: `Saldo LSQ-mu belum cukup (butuh ${fmtLsq(price)}). Top up di Profil › Leosiqra Coin.`, code: "no_coins", price, balance: bal.balance }, { status: 402 });
};

import { type PaidTier, PAID_TIERS, TIER_LABEL, isPaidTier } from "../dasar/paket";
import { STORY_AI_PRICE } from "../ai/jatah-cerita";
import { MEAL_AI_PRICE } from "../makan/analisis";
import { PROGRAM_PRICE } from "../../../src/lib/olahraga/program";
import { FIT_EVAL_PRICE, FIT_ASK_PRICE, FIT_MENU_ULANG_PRICE } from "../olahraga/coach";
import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { settleCoins, ensureReferralCode } from "./referral";
import { coinBalances } from "./saldo-koin";
import { tierMonthlyPrices, readProPackages, tierRank, applyTierStmt } from "./harga";
import { json, parseJson } from "../dasar/http";
import { COIN_RULES, LSQ, fmtLsq } from "./koin";
import { generateId } from "../dasar/umum";
import { spendCoinsStmt } from "./belanja-koin";

const coinPriceList = (tiers: Record<PaidTier, number | null>) => [
  ...PAID_TIERS.filter((t) => tiers[t]).map((t) => ({ key: `redeem_${t.toLowerCase()}`, label: `Tukar paket ${TIER_LABEL[t]}`, price: tiers[t] as number, per: "bulan" })),
  { key: "story_ai", label: "Ilustrasi AI Cerita Hari Ini", price: STORY_AI_PRICE, per: "gambar" },
  { key: "meal_ai", label: "Analisis makanan (setelah jatah gratis)", price: MEAL_AI_PRICE, per: "analisis" },
  { key: "fit_program", label: "Program Olahragaku", price: PROGRAM_PRICE, per: "program" },
  { key: "fit_eval", label: "Evaluasi mingguan coach", price: FIT_EVAL_PRICE, per: "minggu" },
  { key: "fit_ask", label: "Tanya coach (setelah jatah gratis)", price: FIT_ASK_PRICE, per: "pertanyaan" },
  { key: "fit_menu", label: "Susun ulang menu harian", price: FIT_MENU_ULANG_PRICE, per: "menu" },
];

export async function handleMemberCoins(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;

  await settleCoins(env, userId);
  const code = await ensureReferralCode(env, userId);
  const [balances, me, account, friends, history, withdrawals, earned] = await Promise.all([
    coinBalances(env, userId),
    env.DB.prepare("SELECT referred_by FROM referral_codes WHERE user_id = ?").bind(userId).first<{ referred_by: string | null }>(),
    env.DB.prepare("SELECT julianday('now') - julianday(created_at) AS age FROM users WHERE id = ?").bind(userId).first<{ age: number | null }>(),
    env.DB.prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN EXISTS (SELECT 1 FROM coin_ledger l WHERE l.idem_key = 'ref_active:' || r.user_id) THEN 1 ELSE 0 END) AS active
         FROM referral_codes r WHERE r.referred_by = ?`
    ).bind(userId).first<{ total: number; active: number | null }>(),
    env.DB.prepare("SELECT id, amount, kind, note, created_at FROM coin_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT 50").bind(userId).all(),
    env.DB.prepare(
      "SELECT id, coins, amount_idr, method, status, admin_note, created_at, processed_at FROM coin_withdrawals WHERE user_id = ? ORDER BY created_at DESC LIMIT 10"
    ).bind(userId).all(),
    env.DB.prepare(
      `SELECT COALESCE(SUM(CASE WHEN amount > 0 AND kind NOT LIKE 'withdraw%' THEN amount ELSE 0 END), 0) AS earned,
              COALESCE(SUM(CASE WHEN kind = 'ref_pro' THEN amount ELSE 0 END), 0) AS fromPro
         FROM coin_ledger WHERE user_id = ?`
    ).bind(userId).first<{ earned: number; fromPro: number }>(),
  ]);

  const age = Number(account?.age);
  const tiers = tierMonthlyPrices(await readProPackages(env));
  return json({
    balance: balances.balance,
    cashable: balances.cashable,
    code,
    referred: Boolean(me?.referred_by),
    canApplyCode: !me?.referred_by && Number.isFinite(age) && age <= COIN_RULES.refWindowDays,
    friends: { total: Number(friends?.total) || 0, active: Number(friends?.active) || 0 },
    earned: Number(earned?.earned) || 0,
    fromReferralIdr: (Number(earned?.fromPro) || 0) * COIN_RULES.idrPerCoin,
    history: history.results ?? [],
    withdrawals: withdrawals.results ?? [],
    rules: { ...COIN_RULES, proMonthCost: tiers.PRO ?? COIN_RULES.proMonthCost },
    tier: authResult.session.user.tier ?? "FREE",
    redeem: PAID_TIERS.filter((t) => tiers[t]).map((t) => ({ tier: t, label: TIER_LABEL[t], price: tiers[t] })),
    currency: { name: LSQ.name, symbol: LSQ.symbol, idrPerCoin: LSQ.idrPerCoin },
    prices: coinPriceList(tiers),
  });
}

export async function handleRedeemCoinsForPro(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<{ months?: unknown; tier?: unknown; price?: unknown }>(request);
  const tier: PaidTier = isPaidTier(payload.tier) ? payload.tier : "PRO";
  const months = Math.round(Number(payload.months ?? 1));
  if (!Number.isInteger(months) || months < 1 || months > 12) return json({ error: "Pilih 1–12 bulan." }, { status: 400 });

  const user = await env.DB.prepare("SELECT status FROM users WHERE id = ?").bind(userId).first<{ status: string }>();
  if (!user || user.status === "NONAKTIF") return json({ error: "Akun tidak aktif." }, { status: 403 });

  const current = authResult.session.user.tier ?? "FREE";
  if (tierRank(current) > tierRank(tier)) {
    return json({ error: `Paket ${TIER_LABEL[current]}-mu masih aktif. Tukar ke ${TIER_LABEL[tier]} setelah masa aktifnya habis.` }, { status: 409 });
  }
  const prices = tierMonthlyPrices(await readProPackages(env));
  const monthly = prices[tier];
  if (!monthly) return json({ error: `Paket ${TIER_LABEL[tier]} belum tersedia.` }, { status: 400 });
  if (payload.price !== undefined && Number(payload.price) !== monthly) {
    return json({ error: "Harga paket baru saja berubah. Muat ulang halaman lalu coba lagi." }, { status: 409 });
  }
  const cost = monthly * months;
  const key = `redeem_pro:${generateId()}`;
  const [debit] = await env.DB.batch([
    spendCoinsStmt(env, { userId, amount: cost, kind: "redeem_pro", idemKey: key, note: `Tukar ${TIER_LABEL[tier]} ${months} bulan` }),
    applyTierStmt(env, { userId, tier, months, prices, guard: "EXISTS (SELECT 1 FROM coin_ledger WHERE idem_key = ?)", guardArgs: [key] }),
  ]);
  if (!debit.meta.changes) return json({ error: `Saldo LSQ belum cukup — butuh ${fmtLsq(cost)}.` }, { status: 409 });
  const after = await env.DB.prepare("SELECT expired_at FROM users WHERE id = ?").bind(userId).first<{ expired_at: string | null }>();
  return json({ ok: true, expiredAt: after?.expired_at ?? null, ...(await coinBalances(env, userId)) });
}

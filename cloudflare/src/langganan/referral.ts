import { type Env } from "../dasar/env";
import { nowIso } from "../dasar/umum";
import { COIN_RULES, grantCoins } from "./koin";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";

const REFERRAL_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const ensureReferralCode = async (env: Env, userId: string) => {
  for (let attempt = 0; attempt < 6; attempt++) {
    const existing = await env.DB.prepare("SELECT code FROM referral_codes WHERE user_id = ?").bind(userId).first<{ code: string }>();
    if (existing) return existing.code;
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    const code = Array.from(bytes, (b) => REFERRAL_ALPHABET[b % REFERRAL_ALPHABET.length]).join("");
    await env.DB.prepare("INSERT OR IGNORE INTO referral_codes (user_id, code, created_at) VALUES (?, ?, ?)")
      .bind(userId, code, nowIso())
      .run();
  }
  throw new Error("Gagal membuat kode referral.");
};

const isActiveReferee = async (env: Env, friendId: string, since: string) => {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS n, COUNT(DISTINCT substr(created_at, 1, 10)) AS d
       FROM transactions
      WHERE user_id = ? AND substr(created_at, 1, 10) >= substr(?, 1, 10)`
  )
    .bind(friendId, since)
    .first<{ n: number; d: number }>();
  return (Number(row?.n) || 0) >= COIN_RULES.activeMinTx && (Number(row?.d) || 0) >= COIN_RULES.activeMinDays;
};

const rewardActiveReferral = async (env: Env, friendId: string, referrerId: string) => {
  await grantCoins(env, friendId, COIN_RULES.refActiveReferee, "ref_active_referee", `ref_active_referee:${friendId}`, "Bonus aktif dari kode teman");
  const month = nowIso().slice(0, 7);
  const count = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM coin_ledger WHERE user_id = ? AND kind = 'ref_active' AND substr(created_at, 1, 7) = ?"
  )
    .bind(referrerId, month)
    .first<{ n: number }>();
  if ((Number(count?.n) || 0) >= COIN_RULES.refActiveMonthlyCap) return;
  await grantCoins(env, referrerId, COIN_RULES.refActiveReferrer, "ref_active", `ref_active:${friendId}`, "Teman aktif mencatat");
};

export const settleCoins = async (env: Env, userId: string) => {
  await grantCoins(env, userId, COIN_RULES.signup, "signup", `signup:${userId}`, "Hadiah selamat datang");

  const me = await env.DB.prepare("SELECT referred_by, referred_at FROM referral_codes WHERE user_id = ?")
    .bind(userId)
    .first<{ referred_by: string | null; referred_at: string | null }>();
  if (me?.referred_by && me.referred_at) {
    const done = await env.DB.prepare("SELECT 1 AS x FROM coin_ledger WHERE idem_key = ?").bind(`ref_active:${userId}`).first();
    if (!done && (await isActiveReferee(env, userId, me.referred_at))) await rewardActiveReferral(env, userId, me.referred_by);
  }

  const pending = await env.DB.prepare(
    `SELECT r.user_id, r.referred_at
       FROM referral_codes r
      WHERE r.referred_by = ?
        AND NOT EXISTS (SELECT 1 FROM coin_ledger l WHERE l.idem_key = 'ref_active:' || r.user_id)
      ORDER BY r.referred_at DESC
      LIMIT 30`
  )
    .bind(userId)
    .all<{ user_id: string; referred_at: string }>();
  for (const friend of pending.results ?? []) {
    if (await isActiveReferee(env, friend.user_id, friend.referred_at)) await rewardActiveReferral(env, friend.user_id, userId);
  }

  const streak = await env.DB.prepare(
    `SELECT COUNT(DISTINCT substr(created_at, 1, 10)) AS d
       FROM transactions
      WHERE user_id = ? AND substr(created_at, 1, 10) >= date('now', '-29 days')`
  )
    .bind(userId)
    .first<{ d: number }>();
  if ((Number(streak?.d) || 0) >= 30) {
    await grantCoins(env, userId, COIN_RULES.streak, "streak", `streak:${userId}:${nowIso().slice(0, 7)}`, "Mencatat 30 hari berturut-turut");
  }
};

const firstName = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0]?.slice(0, 20) || "Teman";

export async function handleCoinTeam(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const [upline, friends, second] = await Promise.all([
    env.DB.prepare("SELECT u.name FROM referral_codes r JOIN users u ON u.id = r.referred_by WHERE r.user_id = ?")
      .bind(userId)
      .first<{ name: string | null }>(),
    env.DB.prepare(
      `SELECT r.user_id, u.name, r.referred_at,
              EXISTS (SELECT 1 FROM coin_ledger l WHERE l.idem_key = 'ref_active:' || r.user_id) AS active,
              EXISTS (SELECT 1 FROM coin_ledger l WHERE l.idem_key = 'ref_pro:' || r.user_id) AS pro
         FROM referral_codes r JOIN users u ON u.id = r.user_id
        WHERE r.referred_by = ?
        ORDER BY r.referred_at DESC
        LIMIT 100`
    )
      .bind(userId)
      .all<{ user_id: string; name: string | null; referred_at: string; active: number; pro: number }>(),
    env.DB.prepare(
      "SELECT COUNT(*) AS n FROM referral_codes WHERE referred_by IN (SELECT user_id FROM referral_codes WHERE referred_by = ?)"
    )
      .bind(userId)
      .first<{ n: number }>(),
  ]);
  return json({
    upline: upline ? firstName(upline.name) : null,
    friends: (friends.results ?? []).map((f) => ({
      name: firstName(f.name),
      joinedAt: f.referred_at,
      status: f.pro ? "pro" : f.active ? "aktif" : "menunggu",
    })),
    secondLevel: Number(second?.n) || 0,
    rules: { refActiveReferrer: COIN_RULES.refActiveReferrer, refPro: COIN_RULES.refPro, activeMinTx: COIN_RULES.activeMinTx, activeMinDays: COIN_RULES.activeMinDays },
  });
}

export async function handleApplyReferralCode(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<{ code?: unknown }>(request);
  const code = String(payload.code ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) return json({ error: "Kode referral terdiri dari 6 huruf/angka." }, { status: 400 });

  await ensureReferralCode(env, userId);
  const owner = await env.DB.prepare("SELECT user_id, referred_by FROM referral_codes WHERE code = ?")
    .bind(code)
    .first<{ user_id: string; referred_by: string | null }>();
  if (!owner) return json({ error: "Kode tidak ditemukan. Cek lagi penulisannya." }, { status: 404 });
  if (owner.user_id === userId) return json({ error: "Tidak bisa memakai kode sendiri." }, { status: 400 });
  if (owner.referred_by === userId) return json({ error: "Kode ini milik teman yang kamu ajak." }, { status: 400 });

  const result = await env.DB.prepare(
    `UPDATE referral_codes SET referred_by = ?, referred_at = ?
      WHERE user_id = ? AND referred_by IS NULL
        AND EXISTS (SELECT 1 FROM users WHERE id = ? AND julianday('now') - julianday(created_at) <= ?)`
  )
    .bind(owner.user_id, nowIso(), userId, userId, COIN_RULES.refWindowDays)
    .run();
  if (!result.meta.changes) {
    const me = await env.DB.prepare("SELECT referred_by FROM referral_codes WHERE user_id = ?").bind(userId).first<{ referred_by: string | null }>();
    return json(
      { error: me?.referred_by ? "Kamu sudah memakai kode referral." : `Kode hanya bisa dipakai dalam ${COIN_RULES.refWindowDays} hari pertama akun.` },
      { status: 409 }
    );
  }
  return json({ ok: true });
}

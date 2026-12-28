import { type Env } from "../dasar/env";
import { type AppUser } from "../akun/sesi";
import {
  swLimitsFor,
  swCleanText,
  SW_LIMITS,
  swDisplayName,
  swActivity,
  type SwWalletAccess,
  swCurrentMonth,
  swForbidden,
  swNotifyMembers,
} from "./dasar";
import { json, parseJson } from "../dasar/http";
import { generateId, nowIso } from "../dasar/umum";
import { paketSql, tierOf } from "../dasar/paket";
import { isProTier } from "../langganan/paket-user";

export async function handleListSharedWallets(env: Env, user: AppUser) {
  const { results } = await env.DB.prepare(
    `SELECT w.id, w.name, w.currency, w.archived_at, m.role,
            (SELECT COUNT(*) FROM sw_members mm WHERE mm.wallet_id = w.id) AS member_count,
            COALESCE((SELECT SUM(CASE WHEN t.type = 'pemasukan' THEN t.amount ELSE -t.amount END)
                        FROM sw_transactions t WHERE t.wallet_id = w.id AND t.deleted_at IS NULL), 0) AS balance
       FROM sw_members m
       JOIN sw_wallets w ON w.id = m.wallet_id
      WHERE m.user_id = ?
      ORDER BY w.archived_at IS NOT NULL, w.created_at`
  )
    .bind(user.id)
    .all();
  const limits = swLimitsFor(user.tier);
  const owned = await env.DB.prepare("SELECT COUNT(*) AS n FROM sw_wallets WHERE owner_id = ? AND archived_at IS NULL")
    .bind(user.id)
    .first<{ n: number }>();
  return json({ items: results ?? [], limits: { ...limits, plan: user.plan, tier: user.tier ?? "FREE", ownedActive: owned?.n ?? 0 } });
}

export async function handleCreateSharedWallet(request: Request, env: Env, user: AppUser) {
  const payload = await parseJson<{ name?: unknown }>(request);
  const name = swCleanText(payload.name, 60);
  if (name.length < 2) return json({ error: "Nama dompet minimal 2 karakter." }, { status: 400 });

  const limits = swLimitsFor(user.tier);
  const owned = await env.DB.prepare("SELECT COUNT(*) AS n FROM sw_wallets WHERE owner_id = ? AND archived_at IS NULL")
    .bind(user.id)
    .first<{ n: number }>();
  if ((owned?.n ?? 0) >= limits.wallets) {
    return json(
      {
        error:
          user.tier && isProTier(user.tier)
            ? `Batas ${limits.wallets} dompet bersama aktif sudah tercapai. Arsipkan salah satu dulu.`
            : `Paketmu bisa membuat ${limits.wallets} dompet bersama. Upgrade ke PRO untuk sampai ${SW_LIMITS.PRO.wallets} dompet.`,
      },
      { status: 403 }
    );
  }

  const id = generateId();
  const now = nowIso();
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO sw_wallets (id, name, currency, owner_id, archived_at, created_at, updated_at) VALUES (?, ?, 'IDR', ?, NULL, ?, ?)"
    ).bind(id, name, user.id, now, now),
    env.DB.prepare("INSERT INTO sw_members (wallet_id, user_id, role, display_name, joined_at) VALUES (?, ?, 'owner', ?, ?)").bind(
      id,
      user.id,
      swDisplayName(user.name),
      now
    ),
    swActivity(env, id, user.id, "wallet_create", null),
  ]);
  return json({ ok: true, id }, { status: 201 });
}

export async function handleGetSharedWallet(env: Env, user: AppUser, wallet: SwWalletAccess) {
  const month = swCurrentMonth();
  const [totals, monthTotals, members, budgets, spent, activity] = await Promise.all([
    env.DB.prepare(
      `SELECT COALESCE(SUM(CASE WHEN type = 'pemasukan' THEN amount ELSE -amount END), 0) AS balance
         FROM sw_transactions WHERE wallet_id = ? AND deleted_at IS NULL`
    )
      .bind(wallet.id)
      .first<{ balance: number }>(),
    env.DB.prepare(
      `SELECT COALESCE(SUM(CASE WHEN type = 'pemasukan' THEN amount ELSE 0 END), 0) AS income,
              COALESCE(SUM(CASE WHEN type = 'pengeluaran' THEN amount ELSE 0 END), 0) AS expense
         FROM sw_transactions WHERE wallet_id = ? AND deleted_at IS NULL AND substr(date, 1, 7) = ?`
    )
      .bind(wallet.id, month)
      .first<{ income: number; expense: number }>(),
    env.DB.prepare(
      `SELECT user_id, display_name, role, joined_at FROM sw_members WHERE wallet_id = ?
        ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'editor' THEN 1 ELSE 2 END, joined_at`
    )
      .bind(wallet.id)
      .all(),
    env.DB.prepare("SELECT category, amount FROM sw_budgets WHERE wallet_id = ? ORDER BY category").bind(wallet.id).all<{ category: string; amount: number }>(),
    env.DB.prepare(
      `SELECT category, SUM(amount) AS spent FROM sw_transactions
        WHERE wallet_id = ? AND deleted_at IS NULL AND type = 'pengeluaran' AND substr(date, 1, 7) = ?
        GROUP BY category`
    )
      .bind(wallet.id, month)
      .all<{ category: string; spent: number }>(),
    env.DB.prepare(
      `SELECT a.action, a.target_id, a.created_at, COALESCE(m.display_name, 'Mantan anggota') AS actor_name
         FROM sw_activity a LEFT JOIN sw_members m ON m.wallet_id = a.wallet_id AND m.user_id = a.actor_id
        WHERE a.wallet_id = ? ORDER BY a.created_at DESC LIMIT 20`
    )
      .bind(wallet.id)
      .all(),
  ]);
  const spentBy = new Map((spent.results ?? []).map((r) => [r.category, r.spent]));
  let invites: unknown[] = [];
  if (wallet.role === "owner") {
    const r = await env.DB.prepare(
      `SELECT id, role, max_uses, used_count, expires_at, created_at FROM sw_invites
        WHERE wallet_id = ? AND revoked_at IS NULL AND expires_at > ? AND used_count < max_uses
        ORDER BY created_at DESC`
    )
      .bind(wallet.id, nowIso())
      .all();
    invites = r.results ?? [];
  }
  const owner = await env.DB.prepare(`SELECT plan, expired_at, ${paketSql()} AS paket FROM users WHERE id = ?`).bind(wallet.owner_id).first<{ plan: string; expired_at: string | null; paket: string | null }>();
  return json({
    wallet: { id: wallet.id, name: wallet.name, currency: wallet.currency, archived_at: wallet.archived_at, role: wallet.role, me: user.id },
    month,
    balance: totals?.balance ?? 0,
    income: monthTotals?.income ?? 0,
    expense: monthTotals?.expense ?? 0,
    members: members.results ?? [],
    memberLimit: swLimitsFor(tierOf(owner?.plan, owner?.expired_at, owner?.paket)).members,
    budgets: (budgets.results ?? []).map((b) => ({ ...b, spent: spentBy.get(b.category) ?? 0 })),
    invites,
    activity: activity.results ?? [],
  });
}

export async function handleUpdateSharedWallet(request: Request, env: Env, user: AppUser, wallet: SwWalletAccess) {
  if (wallet.role !== "owner") return swForbidden("Hanya pemilik dompet yang bisa mengubah pengaturan dompet.");
  const payload = await parseJson<{ name?: unknown; archived?: unknown }>(request);
  const now = nowIso();
  if (payload.name !== undefined) {
    const name = swCleanText(payload.name, 60);
    if (name.length < 2) return json({ error: "Nama dompet minimal 2 karakter." }, { status: 400 });
    await env.DB.batch([
      env.DB.prepare("UPDATE sw_wallets SET name = ?, updated_at = ? WHERE id = ?").bind(name, now, wallet.id),
      swActivity(env, wallet.id, user.id, "wallet_rename", null),
    ]);
  }
  if (typeof payload.archived === "boolean") {
    if (!payload.archived && wallet.archived_at) {
      const owned = await env.DB.prepare("SELECT COUNT(*) AS n FROM sw_wallets WHERE owner_id = ? AND archived_at IS NULL")
        .bind(user.id)
        .first<{ n: number }>();
      if ((owned?.n ?? 0) >= swLimitsFor(user.tier).wallets) {
        return json({ error: "Batas dompet bersama aktif untuk paketmu sudah tercapai." }, { status: 403 });
      }
    }
    await env.DB.batch([
      env.DB.prepare("UPDATE sw_wallets SET archived_at = ?, updated_at = ? WHERE id = ?").bind(payload.archived ? now : null, now, wallet.id),
      swActivity(env, wallet.id, user.id, payload.archived ? "wallet_archive" : "wallet_unarchive", null),
    ]);
  }
  await swNotifyMembers(env, wallet.id);
  return json({ ok: true });
}

export async function handleDeleteSharedWallet(env: Env, wallet: SwWalletAccess) {
  if (wallet.role !== "owner") return swForbidden("Hanya pemilik dompet yang bisa menghapus dompet.");
  const others = await env.DB.prepare("SELECT COUNT(*) AS n FROM sw_members WHERE wallet_id = ? AND role <> 'owner'")
    .bind(wallet.id)
    .first<{ n: number }>();
  if ((others?.n ?? 0) > 0) {
    return json({ error: "Dompet masih punya anggota lain. Keluarkan anggota dulu, atau arsipkan dompet." }, { status: 409 });
  }
  await env.DB.prepare("DELETE FROM sw_wallets WHERE id = ? AND owner_id = ?").bind(wallet.id, wallet.owner_id).run();
  return json({ ok: true });
}

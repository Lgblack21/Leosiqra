import { type Env } from "../dasar/env";
import { type AppUser } from "../akun/sesi";
import { type SwWalletAccess, swForbidden, swActivity, SW_ID_RE, type SwRole, swLimitsFor, swDisplayName, swNotifyMembers } from "./dasar";
import { parseJson, json, clientIpOf } from "../dasar/http";
import { nowIso, generateId } from "../dasar/umum";
import { toBase64Url, sha256Hex } from "../dasar/kripto";
import { checkRateLimit } from "../dasar/batas";
import { paketSql, tierOf } from "../dasar/paket";

const SW_INVITE_MAX_DAYS = 30;

export async function handleCreateSharedWalletInvite(request: Request, env: Env, user: AppUser, wallet: SwWalletAccess) {
  if (wallet.role !== "owner") return swForbidden("Hanya pemilik dompet yang bisa membuat undangan.");
  if (wallet.archived_at) return swForbidden("Dompet ini sudah diarsipkan.");
  const payload = await parseJson<{ role?: unknown; maxUses?: unknown; expiresDays?: unknown }>(request);
  const role = payload.role === "viewer" ? "viewer" : payload.role === "editor" ? "editor" : null;
  if (!role) return json({ error: "Peran undangan harus editor atau viewer." }, { status: 400 });
  const maxUses = Number(payload.maxUses ?? 1);
  if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 10) return json({ error: "Jumlah pemakaian undangan 1–10." }, { status: 400 });
  const days = Number(payload.expiresDays ?? 7);
  if (!Number.isInteger(days) || days < 1 || days > SW_INVITE_MAX_DAYS) {
    return json({ error: `Masa berlaku undangan 1–${SW_INVITE_MAX_DAYS} hari.` }, { status: 400 });
  }
  const active = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM sw_invites WHERE wallet_id = ? AND revoked_at IS NULL AND expires_at > ? AND used_count < max_uses"
  )
    .bind(wallet.id, nowIso())
    .first<{ n: number }>();
  if ((active?.n ?? 0) >= 10) return json({ error: "Maksimal 10 undangan aktif. Cabut undangan lama dulu." }, { status: 400 });

  const token = toBase64Url(crypto.getRandomValues(new Uint8Array(32)).buffer as ArrayBuffer);
  const id = generateId();
  const now = nowIso();
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO sw_invites (id, wallet_id, token_hash, role, max_uses, used_count, expires_at, revoked_at, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, NULL, ?, ?)`
    ).bind(id, wallet.id, await sha256Hex(token), role, maxUses, expiresAt, user.id, now),
    swActivity(env, wallet.id, user.id, "invite_create", id),
  ]);
  return json({ ok: true, id, token, role, maxUses, expiresAt }, { status: 201 });
}

export async function handleRevokeSharedWalletInvite(env: Env, user: AppUser, wallet: SwWalletAccess, inviteId: string) {
  if (wallet.role !== "owner") return swForbidden("Hanya pemilik dompet yang bisa mencabut undangan.");
  if (!SW_ID_RE.test(inviteId)) return json({ error: "Undangan tidak ditemukan." }, { status: 404 });
  const res = await env.DB.prepare("UPDATE sw_invites SET revoked_at = ? WHERE id = ? AND wallet_id = ? AND revoked_at IS NULL")
    .bind(nowIso(), inviteId, wallet.id)
    .run();
  if ((res.meta?.changes ?? 0) === 0) return json({ error: "Undangan tidak ditemukan." }, { status: 404 });
  await swActivity(env, wallet.id, user.id, "invite_revoke", inviteId).run();
  return json({ ok: true });
}

export async function handleJoinSharedWallet(request: Request, env: Env, user: AppUser) {
  if (!(await checkRateLimit(env, [`sw-join:user:${user.id}`, `sw-join:ip:${clientIpOf(request)}`]))) {
    return json({ error: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." }, { status: 429 });
  }
  const payload = await parseJson<{ token?: unknown }>(request);
  const token = typeof payload.token === "string" ? payload.token.trim() : "";
  const invalid = () => json({ error: "Undangan tidak valid, sudah dipakai, atau kedaluwarsa." }, { status: 404 });
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) return invalid();

  const now = nowIso();
  const invite = await env.DB.prepare(
    `SELECT i.id, i.wallet_id, i.role, w.archived_at, u.plan AS owner_plan, u.expired_at AS owner_expired, ${paketSql("u.")} AS owner_paket
       FROM sw_invites i
       JOIN sw_wallets w ON w.id = i.wallet_id
       JOIN users u ON u.id = w.owner_id
      WHERE i.token_hash = ? AND i.revoked_at IS NULL AND i.expires_at > ? AND i.used_count < i.max_uses`
  )
    .bind(await sha256Hex(token), now)
    .first<{ id: string; wallet_id: string; role: SwRole; archived_at: string | null; owner_plan: string; owner_expired: string | null; owner_paket: string | null }>();
  if (!invite || invite.archived_at) return invalid();

  const already = await env.DB.prepare("SELECT role FROM sw_members WHERE wallet_id = ? AND user_id = ?")
    .bind(invite.wallet_id, user.id)
    .first<{ role: SwRole }>();
  if (already) return json({ ok: true, walletId: invite.wallet_id, alreadyMember: true });

  const claim = await env.DB.prepare(
    "UPDATE sw_invites SET used_count = used_count + 1 WHERE id = ? AND revoked_at IS NULL AND expires_at > ? AND used_count < max_uses"
  )
    .bind(invite.id, now)
    .run();
  if ((claim.meta?.changes ?? 0) === 0) return invalid();

  const memberLimit = swLimitsFor(invite.owner_plan, tierOf(invite.owner_plan, invite.owner_expired, invite.owner_paket)).members;
  const inserted = await env.DB.prepare(
    `INSERT OR IGNORE INTO sw_members (wallet_id, user_id, role, display_name, joined_at)
     SELECT ?, ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM sw_members WHERE wallet_id = ?) < ?`
  )
    .bind(invite.wallet_id, user.id, invite.role, swDisplayName(user.name), now, invite.wallet_id, memberLimit)
    .run();
  if ((inserted.meta?.changes ?? 0) === 0) {
    await env.DB.prepare("UPDATE sw_invites SET used_count = used_count - 1 WHERE id = ? AND used_count > 0").bind(invite.id).run();
    return json({ error: `Dompet ini sudah penuh (maks ${memberLimit} anggota untuk paket pemiliknya).` }, { status: 409 });
  }
  await swActivity(env, invite.wallet_id, user.id, "member_join", user.id).run();
  await swNotifyMembers(env, invite.wallet_id);
  return json({ ok: true, walletId: invite.wallet_id }, { status: 201 });
}

import { type Env } from "../dasar/env";
import { type AppUser } from "../akun/sesi";
import { type SwWalletAccess, swForbidden, swLimitsFor, swActivity, swNotifyMembers } from "./dasar";
import { json, parseJson } from "../dasar/http";
import { nowIso } from "../dasar/umum";
import { paketSql, tierOf } from "../dasar/paket";

export async function handleUpdateSharedWalletMember(request: Request, env: Env, user: AppUser, wallet: SwWalletAccess, memberId: string) {
  if (wallet.role !== "owner") return swForbidden("Hanya pemilik dompet yang bisa mengubah peran anggota.");
  if (memberId === user.id) return json({ error: "Tidak bisa mengubah peran sendiri. Serahkan kepemilikan ke anggota lain." }, { status: 400 });
  const payload = await parseJson<{ role?: unknown }>(request);
  const role = payload.role;
  if (role !== "owner" && role !== "editor" && role !== "viewer") return json({ error: "Peran tidak valid." }, { status: 400 });
  const target = await env.DB.prepare("SELECT user_id FROM sw_members WHERE wallet_id = ? AND user_id = ?")
    .bind(wallet.id, memberId)
    .first<{ user_id: string }>();
  if (!target) return json({ error: "Anggota tidak ditemukan." }, { status: 404 });
  const now = nowIso();

  if (role === "owner") {
    if (!wallet.archived_at) {
      const t = await env.DB.prepare(
        `SELECT u.plan, u.expired_at, ${paketSql("u.")} AS paket, (SELECT COUNT(*) FROM sw_wallets w WHERE w.owner_id = u.id AND w.archived_at IS NULL) AS owned FROM users u WHERE u.id = ?`
      )
        .bind(memberId)
        .first<{ plan: string; expired_at: string | null; paket: string | null; owned: number }>();
      if (!t || t.owned >= swLimitsFor(t.plan, tierOf(t.plan, t.expired_at, t.paket)).wallets) {
        return json({ error: "Anggota ini sudah mencapai batas dompet bersama untuk paketnya." }, { status: 409 });
      }
    }
    const results = await env.DB.batch([
      env.DB.prepare("UPDATE sw_wallets SET owner_id = ?, updated_at = ? WHERE id = ? AND owner_id = ?").bind(memberId, now, wallet.id, user.id),
      env.DB.prepare(
        "UPDATE sw_members SET role = 'owner' WHERE wallet_id = ? AND user_id = ? AND (SELECT owner_id FROM sw_wallets WHERE id = ?) = ?"
      ).bind(wallet.id, memberId, wallet.id, memberId),
      env.DB.prepare(
        "UPDATE sw_members SET role = 'editor' WHERE wallet_id = ? AND user_id = ? AND (SELECT owner_id FROM sw_wallets WHERE id = ?) = ?"
      ).bind(wallet.id, user.id, wallet.id, memberId),
      swActivity(env, wallet.id, user.id, "owner_transfer", memberId),
    ]);
    if ((results[0].meta?.changes ?? 0) === 0) return json({ error: "Kepemilikan sudah berubah. Muat ulang halaman." }, { status: 409 });
  } else {
    await env.DB.batch([
      env.DB.prepare("UPDATE sw_members SET role = ? WHERE wallet_id = ? AND user_id = ? AND role <> 'owner'").bind(role, wallet.id, memberId),
      swActivity(env, wallet.id, user.id, "role_change", memberId),
    ]);
  }
  await swNotifyMembers(env, wallet.id);
  return json({ ok: true });
}

export async function handleRemoveSharedWalletMember(env: Env, user: AppUser, wallet: SwWalletAccess, memberId: string) {
  const self = memberId === user.id;
  if (self && wallet.role === "owner") {
    return json({ error: "Pemilik tidak bisa keluar. Serahkan kepemilikan ke anggota lain dulu." }, { status: 400 });
  }
  if (!self && wallet.role !== "owner") return swForbidden("Hanya pemilik dompet yang bisa mengeluarkan anggota.");
  const res = await env.DB.prepare("DELETE FROM sw_members WHERE wallet_id = ? AND user_id = ? AND role <> 'owner'")
    .bind(wallet.id, memberId)
    .run();
  if ((res.meta?.changes ?? 0) === 0) return json({ error: "Anggota tidak ditemukan." }, { status: 404 });
  await swActivity(env, wallet.id, user.id, self ? "member_leave" : "member_remove", memberId).run();
  await swNotifyMembers(env, wallet.id);
  return json({ ok: true });
}

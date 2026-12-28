import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { paketSql, type Tier, isPaidTier } from "../dasar/paket";
import { text, json, parseJson } from "../dasar/http";
import { nowIso } from "../dasar/umum";
import { describeUserAgent, isPermanentSession, isNonaktif, cabutFeedStmt } from "../akun/sesi";
import { ownsSharedWallet } from "../dompet-bersama/pemilik";
import { hapusAkunTuntas } from "../hapus-akun";
import { deleteRecoveryCodes } from "../akun/dua-langkah";
import { revokeAllMcpTokens } from "../mcp/cabut-token";
import { insertAdminLog } from "./log";
import { perangkatTableMissing } from "../akun/perangkat";

export async function handleAdminUsers(request: Request, env: Env) {
  const authResult = await requireSession(env, request, "admin");
  if (authResult.error) {
    return authResult.error;
  }

  const rows = await env.DB.prepare(
    `SELECT id, name, email, role, plan, ${paketSql()} AS paket, status, expired_at, photo_url, created_at, whatsapp,
            CASE WHEN COALESCE(two_factor_secret, '') <> '' THEN 1 ELSE 0 END AS has_2fa
       FROM users
      ORDER BY created_at DESC`
  ).all();

  return json({ items: rows.results });
}

async function adminVerifyData(env: Env, userId: string, email: string) {
  const safe = <T,>(p: Promise<T>, fallback: T) => p.catch(() => fallback);
  const [user, sessions, accounts, tx, logs] = await Promise.all([
    safe(
      env.DB.prepare(
        `SELECT username, created_at, CASE WHEN password_hash LIKE 'oauth$%' THEN 'google' ELSE 'sandi' END AS login_method
           FROM users WHERE id = ?`
      )
        .bind(userId)
        .first<{ username: string | null; created_at: string | null; login_method: string }>(),
      null
    ),
    safe(
      env.DB.prepare(
        `SELECT created_at, expires_at, last_seen_at, user_agent FROM sessions
          WHERE user_id = ? AND expires_at > ? ORDER BY COALESCE(last_seen_at, created_at) DESC LIMIT 10`
      )
        .bind(userId, nowIso())
        .all<{ created_at: string; expires_at: string; last_seen_at: string | null; user_agent: string | null }>()
        .then((r) => r.results ?? []),
      []
    ),
    safe(
      env.DB.prepare("SELECT name, type FROM accounts WHERE user_id = ? ORDER BY name LIMIT 30")
        .bind(userId)
        .all<{ name: string; type: string | null }>()
        .then((r) => r.results ?? []),
      []
    ),
    safe(
      env.DB.prepare("SELECT COUNT(*) AS n, MAX(created_at) AS terakhir FROM transactions WHERE user_id = ?")
        .bind(userId)
        .first<{ n: number; terakhir: string | null }>(),
      null
    ),
    safe(
      env.DB.prepare(
        "SELECT admin_email, action, note, timestamp FROM admin_logs WHERE target = ? ORDER BY timestamp DESC LIMIT 20"
      )
        .bind(email)
        .all<{ admin_email: string; action: string; note: string; timestamp: string }>()
        .then((r) => r.results ?? []),
      []
    ),
  ]);
  return {
    username: user?.username ?? null,
    terdaftar: user?.created_at ?? null,
    metodeMasuk: user?.login_method ?? null,
    perangkat: sessions.map((x) => ({
      label: describeUserAgent(x.user_agent),
      masuk: x.created_at,
      terakhirAktif: x.last_seen_at ?? x.created_at,
      permanen: isPermanentSession(x.created_at, x.expires_at),
    })),
    rekening: accounts.map((a) => ({ name: a.name, type: a.type })),
    transaksi: { jumlah: tx?.n ?? 0, terakhirDicatat: tx?.terakhir ?? null },
    riwayatAdmin: logs,
  };
}

export async function handleAdminUserById(request: Request, env: Env, userId: string) {
  const authResult = await requireSession(env, request, "admin");
  if (authResult.error) {
    return authResult.error;
  }

  const target = await env.DB.prepare("SELECT id, email, status FROM users WHERE id = ?")
    .bind(userId)
    .first<{ id: string; email: string; status: string }>();

  if (!target) {
    return json({ error: "User tidak ditemukan." }, { status: 404 });
  }

  if (request.method === "GET") {
    const item = await env.DB.prepare(
      `SELECT id, name, email, role, plan, ${paketSql()} AS paket, status, expired_at, photo_url, created_at, whatsapp,
              CASE WHEN COALESCE(two_factor_secret, '') <> '' THEN 1 ELSE 0 END AS has_2fa
         FROM users
        WHERE id = ?`
    )
      .bind(userId)
      .first();
    return json({ item, verifikasi: await adminVerifyData(env, userId, target.email) });
  }

  if (request.method === "DELETE") {
    if (target.id === authResult.session.user.id) {
      return json({ error: "Admin tidak bisa menghapus akun sendiri." }, { status: 400 });
    }

    if (await ownsSharedWallet(env, userId)) {
      return json(
        { error: "User ini masih pemilik dompet bersama. Minta user menyerahkan kepemilikan atau menghapus dompetnya dulu." },
        { status: 409 }
      );
    }

    await hapusAkunTuntas(env, userId, "admin", authResult.session.user.email);
    return json({ ok: true });
  }

  if (request.method !== "PATCH") {
    return text("Method not allowed", { status: 405 });
  }

  const payload = await parseJson<{
    plan?: "FREE" | "PRO";
    tier?: Tier;
    status?: "AKTIF" | "NONAKTIF" | "GUEST" | "PENDING";
    expiredAt?: string | null;
    resetTwoFactor?: boolean;
  }>(request);

  if (payload.resetTwoFactor === true) {
    if (target.id === authResult.session.user.id) {
      return json({ error: "Reset 2FA akun sendiri lewat halaman Profil." }, { status: 400 });
    }
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET two_factor_secret = NULL WHERE id = ?").bind(userId),
      env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId),
    ]);
    await deleteRecoveryCodes(env, userId);
    await revokeAllMcpTokens(env, userId);
    await insertAdminLog(
      env,
      authResult.session.user.email,
      "RESET_2FA",
      target.email,
      "Reset verifikasi 2 langkah & cabut semua sesi",
      "amber"
    );
    return json({ ok: true });
  }

  if (payload.tier !== undefined) {
    if (payload.tier !== "FREE" && !isPaidTier(payload.tier)) return json({ error: "Paket tidak valid." }, { status: 400 });
    payload.plan = payload.tier === "PRO" || payload.tier === "MAX" ? "PRO" : "FREE";
  }
  if (payload.plan !== undefined && !["FREE", "PRO"].includes(payload.plan)) {
    return json({ error: "Plan tidak valid." }, { status: 400 });
  }
  if (payload.status !== undefined && !["AKTIF", "NONAKTIF", "GUEST", "PENDING"].includes(payload.status)) {
    return json({ error: "Status tidak valid." }, { status: 400 });
  }
  if (isNonaktif(payload.status) && target.id === authResult.session.user.id) {
    return json({ error: "Admin tidak bisa menonaktifkan akun sendiri." }, { status: 400 });
  }
  if (payload.expiredAt && Number.isNaN(Date.parse(payload.expiredAt))) {
    return json({ error: "Tanggal kedaluwarsa tidak valid." }, { status: 400 });
  }

  const entries: Array<[string, string | null]> = [];
  if (payload.plan) {
    entries.push(["plan", payload.plan]);
  }
  if (payload.status) {
    entries.push(["status", payload.status]);
  }
  if (payload.expiredAt !== undefined) {
    entries.push(["expired_at", payload.expiredAt ?? null]);
  }

  if (entries.length === 0) {
    return json({ error: "Tidak ada perubahan." }, { status: 400 });
  }

  const assignments = entries.map(([field]) => `${field} = ?`);
  const values = entries.map(([, value]) => value);
  if (payload.plan) {
    assignments.push("metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.paket', ?)");
    values.push(payload.tier ?? payload.plan);
  }

  const cabutSesi = payload.status !== undefined && (isNonaktif(payload.status) || isNonaktif(target.status));
  await env.DB.batch([
    env.DB.prepare(`UPDATE users SET ${assignments.join(", ")} WHERE id = ?`).bind(...values, userId),
    ...(cabutSesi ? [env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId), cabutFeedStmt(env, userId)] : []),
  ]);
  if (cabutSesi) {
    await revokeAllMcpTokens(env, userId);
    await env.DB.batch([
      env.DB.prepare("UPDATE login_otps SET used_at = ? WHERE user_id = ? AND used_at IS NULL").bind(nowIso(), userId),
      env.DB.prepare("UPDATE login_approvals SET status = 'ditolak', decided_at = ? WHERE user_id = ? AND status IN ('menunggu', 'disetujui')").bind(nowIso(), userId),
    ]).catch((error) => {
      if (!perangkatTableMissing(error)) console.error("Batalkan login tertunda gagal:", error);
    });
  }

  await insertAdminLog(
    env,
    authResult.session.user.email,
    "UPDATE_USER",
    target.email,
    `Update user: ${entries.map(([field]) => field).join(", ")}${payload.plan ? ` (paket ${payload.tier ?? payload.plan})` : ""}${cabutSesi ? ` (status ${target.status} → ${payload.status}, semua sesi, token AI & tautan feed dicabut)` : ""}`,
    "indigo"
  );

  return json({ ok: true });
}

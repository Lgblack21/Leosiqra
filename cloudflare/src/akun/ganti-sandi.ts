import { type Env } from "../dasar/env";
import { requireSession } from "./akses";
import { parseJson, json } from "../dasar/http";
import { verifyPassword, hashPassword } from "./sandi";
import { revokeAllMcpTokens } from "../mcp/cabut-token";

export async function handleChangeMemberPassword(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<{ currentPassword?: string; newPassword?: string }>(request);
  if (!payload.newPassword) {
    return json({ error: "Password baru wajib diisi." }, { status: 400 });
  }
  if (payload.newPassword.length < 8) {
    return json({ error: "Password baru minimal 8 karakter." }, { status: 400 });
  }

  const user = await env.DB.prepare("SELECT id, password_hash, two_factor_secret FROM users WHERE id = ?")
    .bind(authResult.session.user.id)
    .first<{ id: string; password_hash: string; two_factor_secret: string | null }>();
  if (!user) {
    return json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  }

  const isOAuthAccount = user.password_hash.startsWith("oauth$");
  if (isOAuthAccount && user.two_factor_secret) {
    return json({ error: "Verifikasi 2 langkah sedang aktif. Buat kata sandi lewat Lupa Password di halaman masuk, atau matikan dulu verifikasi 2 langkahnya." }, { status: 403 });
  }
  if (!isOAuthAccount) {
    if (!payload.currentPassword) {
      return json({ error: "Password saat ini wajib diisi." }, { status: 400 });
    }
    const verification = await verifyPassword(env, payload.currentPassword, user.password_hash);
    if (!verification.ok) {
      return json({ error: "Password saat ini tidak sesuai." }, { status: 401 });
    }
  }

  await env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?")
    .bind(await hashPassword(env, payload.newPassword), user.id)
    .run();
  await revokeAllMcpTokens(env, user.id);
  const others = await env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND id <> ?")
    .bind(user.id, authResult.session.sessionId)
    .run();

  return json({ ok: true, loggedOutOthers: others.meta?.changes ?? 0 });
}

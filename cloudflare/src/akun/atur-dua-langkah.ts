import { type Env } from "../dasar/env";
import { requireSession } from "./akses";
import { parseJson, json, jsonWithCookies } from "../dasar/http";
import { checkRateLimit } from "../dasar/batas";
import {
  readSignedShortCookie,
  REAUTH_DONE_COOKIE,
  verifySecondFactor,
  deleteRecoveryCodes,
  clearShortCookie,
  TOTP_SETUP_TTL_MS,
  totpCocok,
  encryptTotpSecret,
  RECOVERY_CODE_COUNT,
  generateRecoveryCode,
  recoveryCodeHash,
  recoveryTableMissing,
} from "./dua-langkah";
import { verifyPassword } from "./sandi";
import { generateSecret, generateURI } from "otplib";
import { signSession } from "./sesi";
import { constantTimeEqual } from "../dasar/kripto";
import { nowIso, generateId } from "../dasar/umum";

export async function handleUpdateMemberTwoFactor(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }
  const { sessionId, user: sessionUser } = authResult.session;
  const payload = await parseJson<{
    aksi?: string; disable?: boolean; currentPassword?: string; setupToken?: string; code?: string; secret?: string;
  }>(request);
  if (!(await checkRateLimit(env, [`2fa:${payload.aksi === "aktifkan" ? "kode" : "ubah"}:${sessionUser.id}`]))) {
    return json({ error: "Terlalu banyak percobaan. Coba lagi dalam beberapa saat." }, { status: 429 });
  }
  const user = await env.DB.prepare("SELECT id, email, password_hash, two_factor_secret FROM users WHERE id = ?")
    .bind(sessionUser.id)
    .first<{ id: string; email: string; password_hash: string; two_factor_secret: string | null }>();
  if (!user) {
    return json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  }
  const googleOnly = user.password_hash.startsWith("oauth$");

  const konfirmasiUlang = async (): Promise<Response | null> => {
    if (googleOnly) {
      const done = await readSignedShortCookie(env, request, REAUTH_DONE_COOKIE, 2);
      return done && done[0] === user.id && done[1] === sessionId
        ? null
        : json({ error: "Konfirmasi dulu lewat akun Google-mu.", code: "butuh_google" }, { status: 403 });
    }
    if (!payload.currentPassword) return json({ error: "Kata sandi saat ini wajib diisi.", code: "butuh_sandi" }, { status: 400 });
    return (await verifyPassword(env, payload.currentPassword, user.password_hash)).ok
      ? null
      : json({ error: "Password saat ini tidak sesuai." }, { status: 401 });
  };

  if (payload.disable) {
    const gagal = await konfirmasiUlang();
    if (gagal) return gagal;
    if (googleOnly && user.two_factor_secret && !(await verifySecondFactor(env, user, payload.code))) {
      return json({ error: "Kode authenticator atau kode pemulihan tidak valid.", code: "kode_salah" }, { status: 401 });
    }
    await env.DB.prepare("UPDATE users SET two_factor_secret = NULL WHERE id = ?").bind(user.id).run();
    await deleteRecoveryCodes(env, user.id);
    return jsonWithCookies({ ok: true }, [clearShortCookie(REAUTH_DONE_COOKIE)]);
  }

  if (user.two_factor_secret && (payload.aksi === "mulai" || payload.aksi === "aktifkan")) {
    return json({ error: "Verifikasi 2 langkah sudah aktif. Matikan dulu kalau mau mengganti authenticator." }, { status: 409 });
  }

  if (payload.aksi === "mulai") {
    const gagal = await konfirmasiUlang();
    if (gagal) return gagal;
    const secret = generateSecret();
    const body = `${Date.now() + TOTP_SETUP_TTL_MS}.${secret}`;
    const setupToken = `${body}.${await signSession(env, `2fa-setup|${user.id}|${sessionId}|${body}`)}`;
    return jsonWithCookies(
      { ok: true, secret, uri: generateURI({ label: user.email, secret, issuer: "Leosiqra" }), setupToken },
      [clearShortCookie(REAUTH_DONE_COOKIE)],
      { headers: { "cache-control": "no-store" } }
    );
  }

  if (payload.aksi === "aktifkan") {
    const [exp, secret, sig] = String(payload.setupToken ?? "").split(".");
    const sah = exp && secret && sig && Number(exp) > Date.now() &&
      constantTimeEqual(sig, await signSession(env, `2fa-setup|${user.id}|${sessionId}|${exp}.${secret}`));
    if (!sah) return json({ error: "Waktu pemasangan habis. Ulangi dari awal.", code: "setup_habis" }, { status: 400 });
    if (!totpCocok(secret, String(payload.code ?? "").trim())) {
      return json({ error: "Kode OTP salah atau sudah kedaluwarsa.", code: "kode_salah" }, { status: 401 });
    }
    const stored = await encryptTotpSecret(env, user.id, secret);
    const aktifkan = env.DB.prepare("UPDATE users SET two_factor_secret = ? WHERE id = ? AND COALESCE(two_factor_secret, '') = ''").bind(stored, user.id);
    const milikIni = "EXISTS (SELECT 1 FROM users WHERE id = ? AND two_factor_secret = ?)";
    let recoveryCodes = Array.from({ length: RECOVERY_CODE_COUNT }, generateRecoveryCode);
    const now = nowIso();
    const kodeStmts = await Promise.all(recoveryCodes.map(async (code) =>
      env.DB.prepare(`INSERT INTO two_factor_recovery_codes (id, user_id, code_hash, created_at) SELECT ?, ?, ?, ? WHERE ${milikIni}`)
        .bind(generateId(), user.id, await recoveryCodeHash(env, user.id, code.replaceAll("-", "")), now, user.id, stored)
    ));
    let changes = 0;
    try {
      const [hasil] = await env.DB.batch([
        aktifkan,
        env.DB.prepare(`DELETE FROM two_factor_recovery_codes WHERE user_id = ? AND ${milikIni}`).bind(user.id, user.id, stored),
        ...kodeStmts,
      ]);
      changes = hasil.meta.changes;
    } catch (error) {
      if (!recoveryTableMissing(error)) throw error;
      recoveryCodes = [];
      changes = (await aktifkan.run()).meta.changes;
    }
    if (!changes) return json({ error: "Verifikasi 2 langkah sudah aktif." }, { status: 409 });
    return json({ ok: true, recoveryCodes }, { headers: { "cache-control": "no-store" } });
  }

  return json({ error: "Muat ulang Leosiqra dulu, lalu pasang verifikasi 2 langkah dari awal.", code: "muat_ulang" }, { status: 400 });
}

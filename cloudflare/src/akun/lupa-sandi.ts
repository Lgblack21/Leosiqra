import { type Env } from "../dasar/env";
import { type BahasaUser, pilihBahasa, bahasaUser } from "../dasar/bahasa";
import { sapaan } from "./perangkat";
import { aman as escapeHtml, kerangkaEmail, judulEmail, paragraf, tombol, catatanKecil } from "../../../src/lib/email/template";
import { json, parseJson, clientIpOf, ALLOWED_ORIGINS } from "../dasar/http";
import { checkRateLimit } from "../dasar/batas";
import { toBase64Url, sha256Hex } from "../dasar/kripto";
import { nowIso, generateId } from "../dasar/umum";
import { hashPassword } from "./sandi";
import { revokeAllMcpTokens } from "../mcp/cabut-token";

const PASSWORD_RESET_TTL_MINUTES = 30;
const PASSWORD_RESET_RESEND_COOLDOWN_SECONDS = 120;
export const PASSWORD_RESET_DEFAULT_ORIGIN = "https://www.leosiqra.com";

const sendPasswordResetEmail = async (env: Env, to: string, name: string, link: string, b: BahasaUser) => {
  const nama = sapaan(b, name);
  const safeName = escapeHtml(nama);
  const menit = PASSWORD_RESET_TTL_MINUTES;
  const judul = pilihBahasa(b, "Reset password Leosiqra", "Reset your Leosiqra password", "重置 Leosiqra 密码");
  const abaikan = pilihBahasa(
    b,
    "Tidak merasa meminta reset? Abaikan email ini — password kamu tidak berubah.",
    "Didn't ask for a reset? Ignore this email. Your password stays the same.",
    "没有申请重置？请忽略此邮件，您的密码不会改变。",
  );
  const intip = pilihBahasa(b, `Link berlaku ${menit} menit dan sekali pakai.`, `The link is valid for ${menit} minutes, one use only.`, `链接 ${menit} 分钟内有效，仅限一次。`);
  const html = kerangkaEmail({
    bahasa: b,
    judul,
    intip,
    banner: "kode",
    isi:
      judulEmail(judul) +
      paragraf(pilihBahasa(b, `Halo ${safeName},`, `Hi ${safeName},`, `您好，${safeName}：`)) +
      paragraf(
        pilihBahasa(
          b,
          `Kami menerima permintaan untuk mengatur ulang password akun Leosiqra kamu. Klik tombol di bawah untuk membuat password baru. Link ini berlaku ${menit} menit dan hanya bisa dipakai sekali.`,
          `We received a request to reset the password of your Leosiqra account. Click the button below to create a new password. This link is valid for ${menit} minutes and works only once.`,
          `我们收到了重置您 Leosiqra 账户密码的申请。请点击下方按钮设置新密码。此链接 ${menit} 分钟内有效，且只能使用一次。`,
        ),
      ) +
      tombol(pilihBahasa(b, "Buat password baru", "Create a new password", "设置新密码"), link) +
      catatanKecil(`${pilihBahasa(b, "Kalau tombol tidak bisa diklik, salin link ini ke browser:", "If the button doesn't work, copy this link into your browser:", "如果按钮无法点击，请将此链接复制到浏览器：")}<br><span style="word-break:break-all">${link}</span>`) +
      catatanKecil(abaikan),
  });
  const textBody = pilihBahasa(
    b,
    `Halo ${nama},\n\nKlik link berikut untuk membuat password baru (berlaku ${menit} menit, sekali pakai):\n${link}\n\n${abaikan}`,
    `Hi ${nama},\n\nOpen this link to create a new password (valid for ${menit} minutes, one use only):\n${link}\n\n${abaikan}`,
    `您好，${nama}：\n\n请打开以下链接设置新密码（${menit} 分钟内有效，仅限一次）：\n${link}\n\n${abaikan}`,
  );

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM || "Leosiqra <no-reply@leosiqra.com>",
      to: [to],
      subject: judul,
      html,
      text: textBody,
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
};

export async function handleForgotPassword(request: Request, env: Env) {
  const genericOk = json({
    ok: true,
    message: "Kalau email tersebut terdaftar, link reset password sudah kami kirim. Cek inbox dan folder spam.",
  });

  if (!env.RESEND_API_KEY) {
    return json(
      { error: "Reset password lewat email belum aktif. Silakan hubungi admin lewat WhatsApp." },
      { status: 503 }
    );
  }

  const payload = await parseJson<{ email?: string }>(request);
  const email = (payload.email ?? "").trim().toLowerCase();
  if (!email || !email.includes("@") || email.length > 254) {
    return json({ error: "Masukkan alamat email yang valid." }, { status: 400 });
  }

  if (
    !(await checkRateLimit(env, [
      `forgot:ip:${clientIpOf(request)}`,
      `forgot:email:${email}`,
    ]))
  ) {
    return json({ error: "Terlalu banyak percobaan. Coba lagi dalam beberapa saat." }, { status: 429 });
  }

  const user = await env.DB.prepare("SELECT id, name, email, role FROM users WHERE email = ?")
    .bind(email)
    .first<{ id: string; name: string; email: string; role: string }>();
  if (!user) {
    return genericOk;
  }

  const recent = await env.DB.prepare(
    "SELECT created_at FROM password_reset_tokens WHERE user_id = ? ORDER BY created_at DESC LIMIT 1"
  )
    .bind(user.id)
    .first<{ created_at: string }>();
  if (recent && Date.now() - new Date(recent.created_at).getTime() < PASSWORD_RESET_RESEND_COOLDOWN_SECONDS * 1000) {
    return genericOk;
  }

  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = toBase64Url(tokenBytes.buffer);
  const now = nowIso();
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000).toISOString();

  await env.DB.batch([
    env.DB.prepare("UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL")
      .bind(now, user.id),
    env.DB.prepare(
      `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, ip_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(generateId(), user.id, await sha256Hex(token), expiresAt, await sha256Hex(clientIpOf(request)), now),
  ]);

  const requestOrigin = new URL(request.url).origin;
  const linkOrigin =
    ALLOWED_ORIGINS.has(requestOrigin) && requestOrigin.startsWith("https://")
      ? requestOrigin
      : PASSWORD_RESET_DEFAULT_ORIGIN;
  const link = `${linkOrigin}/auth/reset-password?token=${encodeURIComponent(token)}`;

  try {
    await sendPasswordResetEmail(env, user.email, user.name, link, bahasaUser(request));
  } catch (error) {
    console.error("Gagal mengirim email reset password:", error);
  }

  return genericOk;
}

export async function handleResetPassword(request: Request, env: Env) {
  const payload = await parseJson<{ token?: string; password?: string }>(request);
  const token = (payload.token ?? "").trim();
  const password = payload.password ?? "";

  if (!token) {
    return json({ error: "Link reset tidak valid." }, { status: 400 });
  }
  if (password.length < 8) {
    return json({ error: "Password baru minimal 8 karakter." }, { status: 400 });
  }
  if (password.length > 200) {
    return json({ error: "Password terlalu panjang." }, { status: 400 });
  }

  if (!(await checkRateLimit(env, [`reset:ip:${clientIpOf(request)}`]))) {
    return json({ error: "Terlalu banyak percobaan. Coba lagi dalam beberapa saat." }, { status: 429 });
  }

  const tokenHash = await sha256Hex(token);
  const now = nowIso();
  const row = await env.DB.prepare(
    `SELECT user_id FROM password_reset_tokens
      WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`
  )
    .bind(tokenHash, now)
    .first<{ user_id: string }>();

  const invalid = json(
    { error: "Link reset tidak valid atau sudah kedaluwarsa. Silakan minta link baru." },
    { status: 400 }
  );
  if (!row) {
    return invalid;
  }

  const nonce = generateId();
  const claimed = "EXISTS (SELECT 1 FROM password_reset_tokens WHERE token_hash = ? AND consume_nonce = ?)";
  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE password_reset_tokens SET used_at = ?, consume_nonce = ?
        WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`
    ).bind(now, nonce, tokenHash, now),
    env.DB.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ? AND ${claimed}`)
      .bind(await hashPassword(env, password), now, row.user_id, tokenHash, nonce),
    env.DB.prepare(`DELETE FROM sessions WHERE user_id = ? AND ${claimed}`)
      .bind(row.user_id, tokenHash, nonce),
    env.DB.prepare(
      `UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL AND ${claimed}`
    ).bind(now, row.user_id, tokenHash, nonce),
  ]);

  if (!results[0]?.meta.changes) {
    return invalid;
  }
  await revokeAllMcpTokens(env, row.user_id);

  return json({ ok: true });
}

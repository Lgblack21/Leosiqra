import { type Env } from "../dasar/env";
import { signSession } from "./sesi";
import { getCookieValue } from "../dasar/http";
import { constantTimeEqual, toBase64Url, fromBase64Url } from "../dasar/kripto";
import { verifySync } from "otplib";
import { nowIso } from "../dasar/umum";

const GOOGLE_2FA_COOKIE = "oauth_2fa";
const GOOGLE_2FA_TTL_SECONDS = 300;

export const createGoogle2faCookie = async (env: Env, userId: string, next: string) => {
  const body = `${userId}|${Date.now() + GOOGLE_2FA_TTL_SECONDS * 1000}|${encodeURIComponent(next)}`;
  const sig = await signSession(env, `g2fa|${body}`);
  return `${GOOGLE_2FA_COOKIE}=${encodeURIComponent(`${body}.${sig}`)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${GOOGLE_2FA_TTL_SECONDS}`;
};

export const clearGoogle2faCookie = () => `${GOOGLE_2FA_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export const readGoogle2faCookie = async (env: Env, request: Request) => {
  const raw = getCookieValue(request, GOOGLE_2FA_COOKIE);
  if (!raw) return null;
  const value = decodeURIComponent(raw);
  const dot = value.lastIndexOf(".");
  if (dot < 0) return null;
  const body = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  if (!constantTimeEqual(sig, await signSession(env, `g2fa|${body}`))) return null;
  const [userId, exp, next] = body.split("|");
  if (!userId || !(Number(exp) > Date.now())) return null;
  return { userId, next: decodeURIComponent(next ?? "") };
};

const TOTP_ENC_PREFIX = "enc1.";
export const TOTP_SETUP_TTL_MS = 10 * 60 * 1000;
export const RECOVERY_CODE_COUNT = 8;

const totpCryptoKey = async (env: Env) => {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.SESSION_SECRET), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new TextEncoder().encode("leosiqra-totp"), info: new TextEncoder().encode("v1") },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
};

export const encryptTotpSecret = async (env: Env, userId: string, secret: string) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(userId) }, await totpCryptoKey(env), new TextEncoder().encode(secret)
  );
  return `${TOTP_ENC_PREFIX}${toBase64Url(iv.buffer)}.${toBase64Url(cipher)}`;
};

const readTotpSecret = async (env: Env, userId: string, stored: string) => {
  if (!stored.startsWith(TOTP_ENC_PREFIX)) return stored;
  const [iv, cipher] = stored.slice(TOTP_ENC_PREFIX.length).split(".");
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64Url(iv ?? ""), additionalData: new TextEncoder().encode(userId) }, await totpCryptoKey(env), fromBase64Url(cipher ?? "")
    );
    return new TextDecoder().decode(plain);
  } catch {
    console.error("Kunci 2FA tidak bisa didekripsi (SESSION_SECRET berubah?), user", userId);
    return null;
  }
};

export const totpCocok = (secret: string, token: string) => {
  try {
    return verifySync({ token, secret, strategy: "totp" }).valid;
  } catch {
    return false;
  }
};

export const recoveryTableMissing = (error: unknown) => error instanceof Error && /no such table: two_factor_recovery_codes/.test(error.message);
const RECOVERY_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export const generateRecoveryCode = () => {
  let out = "";
  while (out.length < 12) {
    for (const byte of crypto.getRandomValues(new Uint8Array(24))) {
      if (byte < 248 && out.length < 12) out += RECOVERY_ALPHABET[byte % 31];
    }
  }
  return `${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8)}`;
};

export const recoveryCodeHash = (env: Env, userId: string, normalized: string) => signSession(env, `pemulihan:${userId}:${normalized}`);

export async function deleteRecoveryCodes(env: Env, userId: string) {
  await env.DB.prepare("DELETE FROM two_factor_recovery_codes WHERE user_id = ?").bind(userId).run().catch((error) => {
    if (!recoveryTableMissing(error)) throw error;
  });
}

export async function verifySecondFactor(env: Env, user: { id: string; two_factor_secret?: string | null }, input: unknown) {
  if (!user.two_factor_secret || typeof input !== "string") return false;
  const value = input.toUpperCase().replace(/[\s-]/g, "");
  if (/^\d{6}$/.test(value)) {
    const secret = await readTotpSecret(env, user.id, user.two_factor_secret);
    return Boolean(secret && totpCocok(secret, value));
  }
  if (!/^[2-9A-HJKMNP-Z]{12}$/.test(value)) return false;
  try {
    const used = await env.DB.prepare(
      "UPDATE two_factor_recovery_codes SET used_at = ? WHERE user_id = ? AND code_hash = ? AND used_at IS NULL RETURNING id"
    )
      .bind(nowIso(), user.id, await recoveryCodeHash(env, user.id, value))
      .first<{ id: string }>();
    return Boolean(used);
  } catch (error) {
    if (recoveryTableMissing(error)) return false;
    throw error;
  }
}

export const REAUTH_START_COOKIE = "oauth_reauth";
export const REAUTH_DONE_COOKIE = "leosiqra_reauth";

export const signedShortCookie = async (env: Env, name: string, parts: string[]) => {
  const body = [...parts, String(Date.now() + GOOGLE_2FA_TTL_SECONDS * 1000)].join("|");
  return `${name}=${encodeURIComponent(`${body}.${await signSession(env, `${name}|${body}`)}`)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${GOOGLE_2FA_TTL_SECONDS}`;
};

export const clearShortCookie = (name: string) => `${name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export const readSignedShortCookie = async (env: Env, request: Request, name: string, count: number) => {
  const raw = getCookieValue(request, name);
  if (!raw) return null;
  let value = "";
  try { value = decodeURIComponent(raw); } catch { return null; }
  const dot = value.lastIndexOf(".");
  if (dot < 0) return null;
  const body = value.slice(0, dot);
  if (!constantTimeEqual(value.slice(dot + 1), await signSession(env, `${name}|${body}`))) return null;
  const parts = body.split("|");
  return parts.length === count + 1 && Number(parts[count]) > Date.now() ? parts.slice(0, count) : null;
};

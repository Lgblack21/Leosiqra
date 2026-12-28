import { type Env } from "../dasar/env";
import { toBase64Url, sha256Hex, fromBase64Url, constantTimeEqual } from "../dasar/kripto";

const PBKDF2_ITERATIONS = 100000;

const passwordKeyBytes = async (password: string, pepper: string | null) => {
  const raw = new TextEncoder().encode(password);
  if (!pepper) return raw;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pepper), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, raw));
};

const pbkdf2Bits = async (keyBytes: Uint8Array, salt: Uint8Array, iterations: number) => {
  const keyMaterial = await crypto.subtle.importKey("raw", new Uint8Array(keyBytes), { name: "PBKDF2" }, false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new Uint8Array(salt), iterations }, keyMaterial, 256);
};

export const hashPassword = async (env: Env, password: string) => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const pepper = env.PASSWORD_PEPPER || null;
  const derivedBits = await pbkdf2Bits(await passwordKeyBytes(password, pepper), salt, PBKDF2_ITERATIONS);
  return `${pepper ? "pbkdf2p" : "pbkdf2"}$${PBKDF2_ITERATIONS}$${toBase64Url(salt.buffer)}$${toBase64Url(derivedBits)}`;
};

const legacySha256Hash = async (password: string) => sha256Hex(`leosiqra::${password}`);

const verifyPbkdf2 = async (password: string, passwordHash: string, pepper: string | null) => {
  const [scheme, iterationsRaw, saltB64Url, expectedB64Url] = passwordHash.split("$");
  if ((scheme !== "pbkdf2" && scheme !== "pbkdf2p") || !iterationsRaw || !saltB64Url || !expectedB64Url) {
    return false;
  }
  if (scheme === "pbkdf2p" && !pepper) {
    console.error("Hash password ber-pepper ditemukan tapi PASSWORD_PEPPER tidak terpasang.");
    return false;
  }

  const iterations = Number(iterationsRaw);
  if (!Number.isFinite(iterations) || iterations <= 0 || iterations > PBKDF2_ITERATIONS) {
    return false;
  }

  const derivedBits = await pbkdf2Bits(await passwordKeyBytes(password, scheme === "pbkdf2p" ? pepper : null), fromBase64Url(saltB64Url), iterations);
  return constantTimeEqual(toBase64Url(derivedBits), expectedB64Url);
};

export const DUMMY_PASSWORD_HASH = "pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

export const verifyPassword = async (env: Env, password: string, passwordHash: string) => {
  const pepper = env.PASSWORD_PEPPER || null;
  if (passwordHash.startsWith("pbkdf2$") || passwordHash.startsWith("pbkdf2p$")) {
    const ok = await verifyPbkdf2(password, passwordHash, pepper);
    return { ok, needsRehash: ok && !!pepper && passwordHash.startsWith("pbkdf2$") };
  }

  const ok = constantTimeEqual(await legacySha256Hash(password), passwordHash);
  return { ok, needsRehash: ok };
};

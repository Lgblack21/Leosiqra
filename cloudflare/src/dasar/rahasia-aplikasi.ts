import { type Env } from "./env";
import { toBase64Url, fromBase64Url } from "./kripto";
import { nowIso } from "./umum";

const appSecretCryptoKey = async (env: Env) => {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.SESSION_SECRET), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new TextEncoder().encode("leosiqra-app-secrets"), info: new TextEncoder().encode("v1") },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
};

const encryptAppSecret = async (env: Env, plain: string) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await appSecretCryptoKey(env), new TextEncoder().encode(plain));
  return `v1.${toBase64Url(iv.buffer)}.${toBase64Url(cipher)}`;
};

export const decryptAppSecret = async (env: Env, stored: string) => {
  const [version, ivPart, cipherPart] = stored.split(".");
  if (version !== "v1" || !ivPart || !cipherPart) return null;
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64Url(ivPart) },
      await appSecretCryptoKey(env),
      fromBase64Url(cipherPart)
    );
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
};

export const readAppSecret = async (env: Env, id: string) => {
  const row = await env.DB.prepare("SELECT value_enc FROM app_secrets WHERE id = ?")
    .bind(id)
    .first<{ value_enc: string }>()
    .catch(() => null);
  return row ? decryptAppSecret(env, row.value_enc) : null;
};

export const saveAppSecret = async (env: Env, id: string, plain: string, oleh: string) => {
  await env.DB.prepare(
    `INSERT INTO app_secrets (id, value_enc, updated_by, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET value_enc = excluded.value_enc, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
  )
    .bind(id, await encryptAppSecret(env, plain), oleh, nowIso())
    .run();
};

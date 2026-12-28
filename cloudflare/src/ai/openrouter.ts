import { type Env } from "../dasar/env";
import { sendTelegramNotification } from "../notifikasi/telegram";
import { toBase64Url, fromBase64Url } from "../dasar/kripto";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { checkRateLimit } from "../dasar/batas";
import { verifyPassword } from "../akun/sandi";
import { insertAdminLog } from "../admin/log";
import { nowIso } from "../dasar/umum";

export const OPENROUTER_FALLBACK_MODELS = [
  "google/gemini-2.5-flash-lite",
  "google/gemini-2.5-flash",
  "deepseek/deepseek-v3.2",
];

export const AI_QUOTA_MESSAGE =
  "AI Leosiqra lagi istirahat sebentar karena kuota AI-nya habis. Tim kami sudah dikabari — coba lagi nanti ya, atau catat manual dulu.";

export const isAiQuotaError = (err: unknown) => /OpenRouter request gagal \(402\)/.test(err instanceof Error ? err.message : String(err));

export const notifyAiQuotaOnce = async (env: Env) => {
  try {
    const key = new Request("https://cache.internal.leosiqra.com/ai-quota-alert");
    if (await caches.default.match(key)) return;
    await caches.default.put(key, new Response("1", { headers: { "Cache-Control": "max-age=21600" } }));
  } catch {
  }
  await sendTelegramNotification(
    env,
    "⚠️ <b>Kredit OpenRouter habis</b>\nAI Leosiqra (chat, scan struk, voice) tidak bisa menjawab sampai kredit diisi.\nIsi di https://openrouter.ai/settings/credits"
  );
};

const OPENROUTER_KEY_SECRET_ID = "openrouter_api_key";
const OPENROUTER_MANAGEMENT_SECRET_ID = "openrouter_management_key";
const OPENROUTER_KEY_CACHE_MS = 60_000;
let openRouterKeyCache: { value: { key: string; source: "admin" | "cloudflare" } | null; at: number } | null = null;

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

const decryptAppSecret = async (env: Env, stored: string) => {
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

export const getOpenRouterKey = async (env: Env): Promise<{ key: string; source: "admin" | "cloudflare" } | null> => {
  if (openRouterKeyCache && Date.now() - openRouterKeyCache.at < OPENROUTER_KEY_CACHE_MS) return openRouterKeyCache.value;
  let value: { key: string; source: "admin" | "cloudflare" } | null = null;
  try {
    const row = await env.DB.prepare("SELECT value_enc FROM app_secrets WHERE id = ?")
      .bind(OPENROUTER_KEY_SECRET_ID)
      .first<{ value_enc: string }>();
    const fromAdmin = row ? await decryptAppSecret(env, row.value_enc) : null;
    if (fromAdmin) value = { key: fromAdmin, source: "admin" };
  } catch {
  }
  if (!value && env.OPENROUTER_API_KEY) value = { key: env.OPENROUTER_API_KEY, source: "cloudflare" };
  openRouterKeyCache = { value, at: Date.now() };
  return value;
};

const readAppSecret = async (env: Env, id: string) => {
  const row = await env.DB.prepare("SELECT value_enc FROM app_secrets WHERE id = ?")
    .bind(id)
    .first<{ value_enc: string }>()
    .catch(() => null);
  return row ? decryptAppSecret(env, row.value_enc) : null;
};

const maskApiKey = (key: string) => (key.length > 14 ? `${key.slice(0, 9)}…${key.slice(-4)}` : "••••");
type OpenRouterKeyInfo = { label: string | null; usage: number; limit: number | null; limitRemaining: number | null; isFreeTier: boolean };

const fetchOpenRouterKeyInfo = async (key: string): Promise<{ ok: true; info: OpenRouterKeyInfo } | { ok: false; status: number }> => {
  const response = await fetch("https://openrouter.ai/api/v1/key", { headers: { authorization: `Bearer ${key}` } });
  if (!response.ok) return { ok: false, status: response.status };
  const body = (await response.json()) as {
    data?: { label?: string; usage?: number; limit?: number | null; limit_remaining?: number | null; is_free_tier?: boolean };
  };
  const d = body.data ?? {};
  return {
    ok: true,
    info: {
      label: d.label ?? null,
      usage: Number(d.usage ?? 0),
      limit: d.limit ?? null,
      limitRemaining: d.limit_remaining ?? null,
      isFreeTier: Boolean(d.is_free_tier),
    },
  };
};

const fetchOpenRouterCredits = async (key: string): Promise<{ total: number; used: number } | null> => {
  const response = await fetch("https://openrouter.ai/api/v1/credits", { headers: { authorization: `Bearer ${key}` } });
  if (!response.ok) return null;
  const body = (await response.json()) as { data?: { total_credits?: number; total_usage?: number } };
  if (typeof body.data?.total_credits !== "number") return null;
  return { total: body.data.total_credits, used: Number(body.data.total_usage ?? 0) };
};

export async function handleAdminAiStatus(request: Request, env: Env) {
  const authResult = await requireSession(env, request, "admin");
  if (authResult.error) return authResult.error;

  const active = await getOpenRouterKey(env);
  const meta = await env.DB.prepare("SELECT updated_by, updated_at FROM app_secrets WHERE id = ?")
    .bind(OPENROUTER_KEY_SECRET_ID)
    .first<{ updated_by: string | null; updated_at: string }>()
    .catch(() => null);
  const managementKey = await readAppSecret(env, OPENROUTER_MANAGEMENT_SECRET_ID);

  const base = {
    source: active?.source ?? "none",
    keyHint: active ? maskApiKey(active.key) : null,
    updatedBy: active?.source === "admin" ? meta?.updated_by ?? null : null,
    updatedAt: active?.source === "admin" ? meta?.updated_at ?? null : null,
    hasCloudflareSecret: Boolean(env.OPENROUTER_API_KEY),
    models: { chat: env.OPENROUTER_CHAT_MODEL || OPENROUTER_FALLBACK_MODELS[0], parse: PARSE_TRANSACTION_MODELS[0] },
    managementKeyHint: managementKey ? maskApiKey(managementKey) : null,
  };
  const [keyInfo, credits] = await Promise.all([
    active ? fetchOpenRouterKeyInfo(active.key).catch(() => ({ ok: false as const, status: 0 })) : { ok: false as const, status: 0 },
    managementKey ? fetchOpenRouterCredits(managementKey).catch(() => null) : null,
  ]);
  return json({
    ...base,
    keyValid: keyInfo.ok,
    keyInfo: keyInfo.ok ? keyInfo.info : null,
    credits: credits ? { ...credits, remaining: Math.max(0, credits.total - credits.used) } : null,
  });
}

export async function handleAdminAiKey(request: Request, env: Env) {
  const authResult = await requireSession(env, request, "admin");
  if (authResult.error) return authResult.error;
  const admin = authResult.session.user;

  if (!(await checkRateLimit(env, [`ai-key:${admin.id}`]))) {
    return json({ error: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." }, { status: 429 });
  }

  const payload = await parseJson<{ apiKey?: string; password?: string; kind?: string }>(request);
  const isManagement = payload.kind === "management";
  const secretId = isManagement ? OPENROUTER_MANAGEMENT_SECRET_ID : OPENROUTER_KEY_SECRET_ID;
  const keyLabel = isManagement ? "Management key AI" : "API key AI";
  const user = await env.DB.prepare("SELECT password_hash FROM users WHERE id = ?")
    .bind(admin.id)
    .first<{ password_hash: string }>();
  if (!user) return json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  if (!user.password_hash.startsWith("oauth$")) {
    if (!payload.password) return json({ error: "Masukkan password admin untuk konfirmasi." }, { status: 400 });
    const verification = await verifyPassword(env, payload.password, user.password_hash);
    if (!verification.ok) return json({ error: "Password admin salah." }, { status: 401 });
  }

  if (request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM app_secrets WHERE id = ?").bind(secretId).run();
    openRouterKeyCache = null;
    await insertAdminLog(env, admin.email, `Hapus ${keyLabel}`, "OpenRouter", isManagement ? "Saldo tidak dipantau lagi" : "Kembali ke secret Cloudflare", "amber");
    return json({ ok: true });
  }

  const apiKey = String(payload.apiKey ?? "").trim();
  if (!/^sk-or-[A-Za-z0-9_-]{20,200}$/.test(apiKey)) {
    return json({ error: "Format API key tidak valid. Key OpenRouter diawali \"sk-or-\"." }, { status: 400 });
  }
  if (isManagement) {
    const credits = await fetchOpenRouterCredits(apiKey).catch(() => null);
    if (!credits) {
      return json({ error: "Key ditolak OpenRouter sebagai Management key. Buat di openrouter.ai/settings/management-keys." }, { status: 400 });
    }
  } else {
    const check = await fetchOpenRouterKeyInfo(apiKey).catch(() => ({ ok: false as const, status: 0 }));
    if (!("info" in check)) {
      return json(
        { error: check.status === 401 ? "Key ditolak OpenRouter — pastikan key-nya benar dan belum dihapus." : "Tidak bisa menghubungi OpenRouter untuk mengecek key. Coba lagi." },
        { status: 400 }
      );
    }
  }

  const now = nowIso();
  await env.DB.prepare(
    `INSERT INTO app_secrets (id, value_enc, updated_by, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET value_enc = excluded.value_enc, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
  )
    .bind(secretId, await encryptAppSecret(env, apiKey), admin.email, now)
    .run();
  openRouterKeyCache = null;
  await insertAdminLog(env, admin.email, `Ganti ${keyLabel}`, "OpenRouter", maskApiKey(apiKey), "indigo");
  return json({ ok: true, keyHint: maskApiKey(apiKey) });
}

export const PARSE_TRANSACTION_MODELS = ["google/gemini-2.5-flash-lite", "google/gemini-2.5-flash"];

export const stripJsonFences = (raw: string) =>
  raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();

export const aiFail = (body: Record<string, unknown>, status: number) => ({ ok: false as const, body, status });

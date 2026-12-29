import { type Tier, tierOf, readPaket } from "../dasar/paket";
import { type Env } from "../dasar/env";
import { toBase64Url, constantTimeEqual, sha256Hex } from "../dasar/kripto";
import { generateId, nowIso } from "../dasar/umum";
import { jsonWithCookies, getCookieValue } from "../dasar/http";
import { kabarkanAdminMasuk } from "../keamanan/situs";

export type AppUser = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "user";
  scope?: "input";
  plan: "FREE" | "PRO";
  tier?: Tier;
  status: "AKTIF" | "NONAKTIF" | "GUEST" | "PENDING";
  whatsapp?: string | null;
  twoFactorEnabled?: boolean;
  appsOpened?: { leosiqra?: string; inputCepat?: string };
  photoURL?: string | null;
  avatar?: AvatarPrefs | null;
  hasPassword?: boolean;
  onboarded?: boolean;
  expiredAt?: string | null;
  memberSince?: string | null;
};

export const signSession = async (env: Env, sessionId: string) => {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(sessionId));
  return toBase64Url(signature);
};

const legacySessionSignature = async (env: Env, sessionId: string) => {
  const payload = `${sessionId}.${env.SESSION_SECRET}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  return toBase64Url(digest);
};

export type SessionScope = "full" | "input";

const createSessionToken = async (env: Env, sessionId: string, scope: SessionScope = "full") =>
  scope === "input"
    ? `${sessionId}.i.${await signSession(env, `input:${sessionId}`)}`
    : `${sessionId}.${await signSession(env, sessionId)}`;

export const sessionCookie = (env: Env, token: string, maxAgeSeconds: number) =>
  `${env.SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;

export const roleCookie = (env: Env, role: AppUser["role"], maxAgeSeconds: number) =>
  `${env.SESSION_COOKIE_NAME}_role=${role}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;

export const clearSessionCookie = (env: Env) =>
  `${env.SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export const clearRoleCookie = (env: Env) =>
  `${env.SESSION_COOKIE_NAME}_role=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

const SESSION_TTL_SECONDS_WEB = 60 * 60 * 24 * 30;
const SESSION_TTL_SECONDS_PWA = 60 * 60 * 24 * 365 * 100;

export const createSession = async (
  env: Env,
  request: Request,
  user: AppUser,
  options: { permanent?: boolean; scope?: SessionScope } = {}
) => {
  const sessionId = generateId();
  const ttlSeconds = options.permanent ? SESSION_TTL_SECONDS_PWA : SESSION_TTL_SECONDS_WEB;
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  const ipAddress =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for") ??
    null;
  const userAgent = request.headers.get("user-agent");

  const schema = await env.DB.prepare("PRAGMA table_info(sessions)").all<{
    name: string;
    notnull: number;
    dflt_value: string | null;
  }>();
  const columns = new Set((schema.results ?? []).map((col) => col.name));

  const valuesByColumn: Record<string, string | null> = {
    id: sessionId,
    user_id: user.id,
    role: user.role,
    expires_at: expiresAt,
    ip_address: ipAddress,
    user_agent: userAgent,
    created_at: nowIso(),
    last_seen_at: nowIso(),
  };

  const insertColumns = Object.keys(valuesByColumn).filter((key) => columns.has(key));
  const placeholders = insertColumns.map(() => "?").join(", ");
  const sql = `INSERT INTO sessions (${insertColumns.join(", ")}) VALUES (${placeholders})`;
  const bindValues = insertColumns.map((key) => valuesByColumn[key] ?? null);

  await env.DB.prepare(sql).bind(...bindValues).run();
  if (user.role === "admin") kabarkanAdminMasuk(env, request, describeUserAgent(userAgent));

  return {
    sessionId,
    token: await createSessionToken(env, sessionId, options.scope),
    expiresAt,
    maxAgeSeconds: ttlSeconds,
  };
};

const AVATAR_FURS = ["kuning", "oranye", "coklat", "abu", "hitam", "putih"] as const;
const AVATAR_ACCS = ["none", "topi", "kupluk", "kacamata", "kacamata_hitam", "headphone", "pita", "bunga"] as const;
const AVATAR_BGS = ["krem", "peach", "kuning", "mint", "biru", "ungu", "pink", "navy"] as const;
export type AvatarPrefs = { mode: "leo" | "photo"; fur: string; acc: string; bg: string };

export const sanitizeAvatar = (raw: unknown): AvatarPrefs | null => {
  const a = raw as { mode?: unknown; fur?: unknown; acc?: unknown; bg?: unknown } | null;
  if (!a || typeof a !== "object") return null;
  if (a.mode !== "leo" && a.mode !== "photo") return null;
  if (typeof a.fur !== "string" || !(AVATAR_FURS as readonly string[]).includes(a.fur)) return null;
  if (typeof a.acc !== "string" || !(AVATAR_ACCS as readonly string[]).includes(a.acc)) return null;
  if (typeof a.bg !== "string" || !(AVATAR_BGS as readonly string[]).includes(a.bg)) return null;
  return { mode: a.mode, fur: a.fur, acc: a.acc, bg: a.bg };
};

const readAvatar = (metadataJson: string | null | undefined): AvatarPrefs | null => {
  if (!metadataJson) return null;
  try {
    const m = JSON.parse(metadataJson) as { prefs?: { avatar?: unknown } };
    return sanitizeAvatar(m.prefs?.avatar);
  } catch {
    return null;
  }
};

const readAppsOpened = (metadataJson: string | null | undefined) => {
  if (!metadataJson) return {};
  try {
    const m = JSON.parse(metadataJson) as Record<string, unknown>;
    const pick = (v: unknown) => (typeof v === "string" ? v : undefined);
    return { leosiqra: pick(m.appOpenedLeosiqra), inputCepat: pick(m.appOpenedInputCepat) };
  } catch {
    return {};
  }
};

export const isNonaktif = (status: string | null | undefined) => status === "NONAKTIF";
export const AKUN_NONAKTIF = "Akun ini dinonaktifkan. Hubungi admin Leosiqra kalau menurutmu ini keliru.";

export const akunNonaktifResponse = (cookies: string[] = []) =>
  jsonWithCookies({ error: AKUN_NONAKTIF, code: "akun_nonaktif" }, cookies, { status: 403 });

export const readSession = async (env: Env, request: Request) => {
  const token = getCookieValue(request, env.SESSION_COOKIE_NAME);
  if (!token) {
    return null;
  }

  const parts = token.split(".");
  const sessionId = parts[0];
  let scope: SessionScope = "full";
  if (parts.length === 3 && parts[1] === "i") {
    if (!sessionId || !parts[2] || !constantTimeEqual(parts[2], await signSession(env, `input:${sessionId}`))) {
      return null;
    }
    scope = "input";
  } else {
    const providedSignature = parts.length === 2 ? parts[1] : "";
    if (!sessionId || !providedSignature) {
      return null;
    }
    const expectedHmac = await signSession(env, sessionId);
    const legacySignature = await legacySessionSignature(env, sessionId);
    if (
      !constantTimeEqual(providedSignature, expectedHmac) &&
      !constantTimeEqual(providedSignature, legacySignature)
    ) {
      return null;
    }
  }

  type SessionJoinRow = {
    session_id: string;
    user_id: string;
    role: "admin" | "user";
    expires_at: string;
    name: string;
    email: string;
    plan: "FREE" | "PRO";
    status: "AKTIF" | "NONAKTIF" | "GUEST" | "PENDING";
    expired_at: string | null;
    whatsapp?: string | null;
    two_factor_secret?: string | null;
    photo_url?: string | null;
    password_hash?: string;
    currency_initialized?: number | null;
    metadata_json?: string | null;
    user_created_at?: string | null;
  };
  let result: SessionJoinRow | null = null;

  try {
    result = await env.DB.prepare(
      `SELECT s.id as session_id, s.user_id, s.role, s.expires_at,
              u.name, u.email, u.plan, u.status, u.expired_at, u.whatsapp, u.two_factor_secret, u.photo_url, u.password_hash, u.currency_initialized, u.metadata_json, u.created_at as user_created_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.id = ?`
    )
      .bind(sessionId)
      .first<SessionJoinRow>();
  } catch {
    result = await env.DB.prepare(
      `SELECT s.id as session_id, s.user_id, u.role as role, s.expires_at,
              u.name, u.email, u.plan, u.status, u.expired_at, u.whatsapp, u.two_factor_secret, u.photo_url, u.password_hash, u.currency_initialized, u.metadata_json, u.created_at as user_created_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.id = ?`
    )
      .bind(sessionId)
      .first<SessionJoinRow>();
  }

  if (!result || new Date(result.expires_at).getTime() <= Date.now()) {
    if (result?.session_id) {
      await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(result.session_id).run();
    }
    return null;
  }

  if (isNonaktif(result.status)) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(result.user_id),
      cabutFeedStmt(env, result.user_id),
    ]);
    return null;
  }

  if (result.status === "AKTIF" && result.expired_at && new Date(result.expired_at).getTime() <= Date.now()) {
    await env.DB.prepare("UPDATE users SET status = 'GUEST' WHERE id = ? AND status = 'AKTIF'").bind(result.user_id).run();
    result.status = "GUEST";
  }

  try {
    await env.DB.prepare("UPDATE sessions SET last_seen_at = CURRENT_TIMESTAMP WHERE id = ?")
      .bind(result.session_id)
      .run();
  } catch {
  }

  return {
    sessionId: result.session_id,
    scope,
    user: {
      id: result.user_id,
      role: scope === "input" ? "user" : result.role,
      ...(scope === "input" ? { scope } : {}),
      email: result.email,
      name: result.name,
      plan: result.plan,
      tier: tierOf(result.plan, result.expired_at, readPaket(result.metadata_json)),
      status: result.status,
      whatsapp: result.whatsapp,
      twoFactorEnabled: Boolean(result.two_factor_secret),
      appsOpened: readAppsOpened(result.metadata_json),
      photoURL: result.photo_url ?? null,
      avatar: readAvatar(result.metadata_json),
      hasPassword: !result.password_hash?.startsWith("oauth$"),
      onboarded: result.currency_initialized === 1,
      expiredAt: result.expired_at ?? null,
      memberSince: result.user_created_at ?? null,
    } satisfies AppUser,
  };
};

const SUPERADMIN_SHA256 = "c6ee72cca937feb029e8c045f82958839d4e5a8b205404944c5027edff0c600d";
export const isSuperadmin = async (email: string) => (await sha256Hex(email.toLowerCase())) === SUPERADMIN_SHA256;
const PERMANENT_SESSION_THRESHOLD_MS = 1000 * 60 * 60 * 24 * 365;

export const isPermanentSession = (createdAt: string, expiresAt: string) =>
  new Date(expiresAt).getTime() - new Date(createdAt).getTime() > PERMANENT_SESSION_THRESHOLD_MS;

const MAX_CONCURRENT_WEB_SESSIONS = 3;

export const enforceSessionCap = async (env: Env, userId: string) => {
  const { results } = await env.DB.prepare(
    `SELECT id, created_at, expires_at, last_seen_at FROM sessions WHERE user_id = ? AND expires_at > ?`
  )
    .bind(userId, new Date().toISOString())
    .all<{ id: string; created_at: string; expires_at: string; last_seen_at: string }>();

  const webSessions = (results ?? [])
    .filter((s) => !isPermanentSession(s.created_at, s.expires_at))
    .sort((a, b) => new Date(a.last_seen_at || a.created_at).getTime() - new Date(b.last_seen_at || b.created_at).getTime());

  const excess = webSessions.length - MAX_CONCURRENT_WEB_SESSIONS;
  if (excess <= 0) return;

  for (const session of webSessions.slice(0, excess)) {
    await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(session.id).run();
  }
};

export const describeUserAgent = (ua: string | null | undefined): string => {
  if (!ua) return "Perangkat tidak dikenal";
  const isIphone = /iphone/i.test(ua);
  const isIpad = /ipad/i.test(ua);
  const isAndroid = /android/i.test(ua);
  const isMac = /macintosh/i.test(ua);
  const isWindows = /windows/i.test(ua);
  const isLinux = /linux/i.test(ua) && !isAndroid;
  const os = isIphone ? "iPhone" : isIpad ? "iPad" : isAndroid ? "Android" : isMac ? "Mac" : isWindows ? "Windows" : isLinux ? "Linux" : "";

  const isEdge = /edg\//i.test(ua);
  const isChrome = /chrome\//i.test(ua) && !isEdge && !/opr\//i.test(ua);
  const isFirefox = /firefox\//i.test(ua);
  const isSafari = /safari\//i.test(ua) && !isChrome && !isEdge && !/crios\//i.test(ua) && !/fxios\//i.test(ua);
  const browser = isEdge ? "Edge" : isChrome ? "Chrome" : isFirefox ? "Firefox" : isSafari ? "Safari" : "Browser";

  return os ? `${browser} di ${os}` : browser;
};

export const cabutFeedStmt = (env: Env, userId: string) =>
  env.DB.prepare("UPDATE users SET metadata_json = json_remove(metadata_json, '$.feeds') WHERE id = ? AND json_valid(metadata_json)").bind(userId);

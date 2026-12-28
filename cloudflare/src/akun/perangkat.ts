import { type Env } from "../dasar/env";
import { signSession, type SessionScope, describeUserAgent, clearSessionCookie, clearRoleCookie } from "./sesi";
import { getCookieValue, json, jsonWithCookies } from "../dasar/http";
import { constantTimeEqual } from "../dasar/kripto";
import { generateId, nowIso } from "../dasar/umum";
import { sendNativePushToUser, sendWebPushToUser } from "../notifikasi/push";
import { type BahasaUser, pilihBahasa } from "../dasar/bahasa";
import { teksPerangkat } from "../../../src/lib/bahasa/polaInti";
import { emailKodeMasuk } from "../../../src/lib/email/template";

const DEVICE_COOKIE_MAX_AGE = 365 * 86400;
const deviceCookieName = (env: Env) => `${env.SESSION_COOKIE_NAME}_dev`;
const deviceSig = (env: Env, userId: string, id: string) => signSession(env, `device:${userId}:${id}`);

const isKnownDevice = async (env: Env, request: Request, userId: string) => {
  const t = getCookieValue(request, deviceCookieName(env));
  const dot = t ? t.lastIndexOf(".") : -1;
  if (!t || dot < 1) return false;
  const id = t.slice(0, dot);
  return /^[0-9a-f-]{36}$/i.test(id) && constantTimeEqual(t.slice(dot + 1), await deviceSig(env, userId, id));
};

const deviceCookie = async (env: Env, userId: string) => {
  const id = generateId();
  return `${deviceCookieName(env)}=${id}.${await deviceSig(env, userId, id)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DEVICE_COOKIE_MAX_AGE}`;
};

const APP_UA_RE = /LeosiqraApp\/(android|ios)/;
export const appPlatformOf = (request: Request) => APP_UA_RE.exec(request.headers.get("user-agent") ?? "")?.[1] ?? null;

export const perangkatTableMissing = (error: unknown) =>
  error instanceof Error && /no such table: (app_devices|login_otps|login_approvals)/.test(error.message);

export const APPROVAL_TTL_MS = 5 * 60 * 1000;
export const APPROVAL_MAX_PER_10_MIN = 3;
export const APP_UNLOCK_WINDOW_MS = 10 * 60 * 1000;
export const APP_PIN_MAX_FAILS = 5;
export const LOGIN_CODE_TTL_MS = 10 * 60 * 1000;
export const LOGIN_CODE_MAX_ATTEMPTS = 5;
export const LOGIN_CODE_RESEND_MS = 60 * 1000;
export const ADMIN_IZIN_TTL_MS = 30 * 60 * 1000;

type AppDeviceRow = {
  user_id: string;
  device_id: string | null;
  session_id: string | null;
  prev_session_id: string | null;
  platform: string | null;
  label: string | null;
  pin_hash: string | null;
  pin_fails: number;
  bio_hash: string | null;
  unlocked_until: string | null;
};

export const readAppDevice = async (env: Env, userId: string): Promise<AppDeviceRow | null | "no-table"> => {
  try {
    return await env.DB.prepare("SELECT * FROM app_devices WHERE user_id = ?").bind(userId).first<AppDeviceRow>();
  } catch (error) {
    if (perangkatTableMissing(error)) return "no-table";
    throw error;
  }
};

export const deviceIdOf = async (env: Env, request: Request, userId: string) => {
  const t = getCookieValue(request, deviceCookieName(env));
  const dot = t ? t.lastIndexOf(".") : -1;
  if (!t || dot < 1) return null;
  const id = t.slice(0, dot);
  return /^[0-9a-f-]{36}$/i.test(id) && constantTimeEqual(t.slice(dot + 1), await deviceSig(env, userId, id)) ? id : null;
};

export const newDeviceCookie = async (env: Env, userId: string) => {
  const id = generateId();
  return {
    id,
    cookie: `${deviceCookieName(env)}=${id}.${await deviceSig(env, userId, id)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DEVICE_COOKIE_MAX_AGE}`,
  };
};

const sessionIdFromCookie = (env: Env, request: Request) => getCookieValue(request, env.SESSION_COOKIE_NAME)?.split(".")[0] ?? null;

const liveAppSession = async (env: Env, row: AppDeviceRow | null) => {
  if (!row?.session_id) return null;
  const hit = await env.DB.prepare("SELECT id FROM sessions WHERE id = ? AND user_id = ? AND expires_at > ?")
    .bind(row.session_id, row.user_id, nowIso())
    .first<{ id: string }>();
  return hit ? hit.id : null;
};

export type LoginGate = null | { mode: "kode" } | { mode: "persetujuan"; target: "web" | "app" };

export async function loginGate(
  env: Env,
  request: Request,
  userId: string,
  opts: { hasTotp: boolean; scope: SessionScope; emailProven?: boolean }
): Promise<LoginGate> {
  if (opts.scope === "input") return null;
  if (env.AKUN_DEMO) {
    const demo = env.AKUN_DEMO.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
    const u = await env.DB.prepare("SELECT email FROM users WHERE id = ?").bind(userId).first<{ email: string }>();
    if (u && demo.includes(u.email.toLowerCase())) return null;
  }
  const deviceId = await deviceIdOf(env, request, userId);
  const isApp = Boolean(appPlatformOf(request));
  if (!isApp && (deviceId || opts.hasTotp)) return null;
  const row = await readAppDevice(env, userId);
  if (row === "no-table") return null;
  let gate: LoginGate;
  if (isApp) {
    if (!row || row.device_id === deviceId) return null;
    gate = (await liveAppSession(env, row)) ? { mode: "persetujuan", target: "app" } : { mode: "kode" };
  } else {
    gate = (await liveAppSession(env, row)) ? { mode: "persetujuan", target: "web" } : { mode: "kode" };
    if (gate.mode === "kode" && !env.RESEND_API_KEY) return null;
  }
  if (gate.mode === "kode" && opts.emailProven) return null;
  const izin = await env.DB.prepare(
    `UPDATE login_otps SET used_at = ? WHERE id = (
       SELECT id FROM login_otps WHERE user_id = ? AND purpose = 'izin_admin' AND used_at IS NULL AND expires_at > ?
        ORDER BY created_at DESC LIMIT 1) RETURNING id`
  )
    .bind(nowIso(), userId, nowIso())
    .first<{ id: string }>()
    .catch(() => null);
  return izin ? null : gate;
}

export async function bindAppDevice(env: Env, request: Request, userId: string, sessionId: string, deviceId: string | null) {
  const platform = appPlatformOf(request);
  if (!platform) return;
  const row = await readAppDevice(env, userId);
  if (row === "no-table") return;
  const now = nowIso();
  const label = describeUserAgent(request.headers.get("user-agent"));
  if (!row) {
    await env.DB.prepare(
      `INSERT INTO app_devices (user_id, device_id, session_id, platform, label, pin_fails, created_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?) ON CONFLICT(user_id) DO NOTHING`
    )
      .bind(userId, deviceId, sessionId, platform, label, now, now)
      .run();
    return;
  }
  const pindah = row.device_id !== deviceId;
  const lama = row.session_id && row.session_id !== sessionId ? row.session_id : null;
  await env.DB.batch([
    ...(lama ? [env.DB.prepare("DELETE FROM sessions WHERE id = ? AND user_id = ?").bind(lama, userId)] : []),
    env.DB.prepare(
      `UPDATE app_devices SET device_id = ?, session_id = ?, prev_session_id = COALESCE(?, prev_session_id), platform = ?, label = ?,
              pin_hash = CASE WHEN ? THEN NULL ELSE pin_hash END, bio_hash = CASE WHEN ? THEN NULL ELSE bio_hash END,
              pin_fails = CASE WHEN ? THEN 0 ELSE pin_fails END, unlocked_until = ?, last_seen_at = ?
        WHERE user_id = ?`
    ).bind(deviceId, sessionId, pindah ? lama : null, platform, label, pindah ? 1 : 0, pindah ? 1 : 0, pindah ? 1 : 0,
      new Date(Date.now() + APP_UNLOCK_WINDOW_MS).toISOString(), now, userId),
  ]);
  if (pindah && row.session_id) {
    const judul = "Akunmu masuk di HP lain";
    const isi = `${label}. Bukan kamu? Segera ganti kata sandi.`;
    await Promise.all([
      sendWebPushToUser(env, userId, judul, isi, "/app/keamanan").catch(() => undefined),
      lama ? sendNativePushToUser(env, userId, judul, isi, "/app", { masuk: true, sesi: lama }).catch(() => undefined) : undefined,
    ]);
    if (lama) {
      await env.DB.prepare("DELETE FROM native_push_tokens WHERE user_id = ? AND session_id = ?").bind(userId, lama).run().catch(() => undefined);
    }
  }
}

export async function appDeviceGate(env: Env, request: Request, session: { sessionId: string; user: { id: string } }): Promise<Response | null> {
  const row = await readAppDevice(env, session.user.id);
  if (row === "no-table") return null;
  const deviceId = await deviceIdOf(env, request, session.user.id);
  if (!row) {
    await bindAppDevice(env, request, session.user.id, session.sessionId, deviceId);
    return null;
  }
  if (row.session_id !== session.sessionId) {
    if (row.device_id && row.device_id === deviceId) {
      await env.DB.prepare("UPDATE app_devices SET session_id = ? WHERE user_id = ?").bind(session.sessionId, session.user.id).run();
    } else {
      await env.DB.prepare("DELETE FROM sessions WHERE id = ? AND user_id = ?").bind(session.sessionId, session.user.id).run();
      return deviceMovedResponse(env);
    }
  }
  const { pathname } = new URL(request.url);
  if ((row.pin_hash || row.bio_hash) && !pathname.startsWith("/api/member/app-lock")) {
    const until = row.unlocked_until ? Date.parse(row.unlocked_until) : 0;
    if (!(until > Date.now())) return json({ error: "Aplikasi terkunci. Masuk dulu.", code: "app_locked" }, { status: 423 });
    if (until - Date.now() < APP_UNLOCK_WINDOW_MS / 2) {
      await env.DB.prepare("UPDATE app_devices SET unlocked_until = ?, last_seen_at = ? WHERE user_id = ?")
        .bind(new Date(Date.now() + APP_UNLOCK_WINDOW_MS).toISOString(), nowIso(), session.user.id)
        .run();
    }
  }
  return null;
}

export const deviceMovedResponse = (env: Env) =>
  jsonWithCookies(
    { error: "Akunmu sedang dipakai di HP lain, jadi kamu dikeluarkan dari HP ini. Masuk lagi untuk memakai akun di sini.", code: "device_moved" },
    [clearSessionCookie(env), clearRoleCookie(env)],
    { status: 401 }
  );

export async function wasMovedSession(env: Env, request: Request) {
  if (!appPlatformOf(request)) return false;
  const sid = sessionIdFromCookie(env, request);
  if (!sid || !/^[0-9a-f-]{36}$/i.test(sid)) return false;
  const hit = await env.DB.prepare("SELECT 1 AS x FROM app_devices WHERE prev_session_id = ?").bind(sid).first().catch(() => null);
  return Boolean(hit);
}

export const sapaan = (b: BahasaUser, name: string) => name || pilihBahasa(b, "Sobat Leosiqra", "Leosiqra friend", "Leosiqra 用户");

export const sendLoginCodeEmail = async (env: Env, to: string, name: string, code: string, perangkatId: string, b: BahasaUser) => {
  const perangkat = b === "id" ? perangkatId : teksPerangkat(perangkatId, b === "en" ? 0 : 1);
  const { subject, html, text } = emailKodeMasuk({ bahasa: b, nama: sapaan(b, name), kode: code, perangkat, menit: LOGIN_CODE_TTL_MS / 60000 });
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.RESEND_FROM || "Leosiqra <no-reply@leosiqra.com>", to: [to], subject, html, text }),
  });
  if (!response.ok) throw new Error(`Resend ${response.status}: ${(await response.text()).slice(0, 300)}`);
};

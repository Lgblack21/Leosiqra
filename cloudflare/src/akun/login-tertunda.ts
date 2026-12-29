import { type Env } from "../dasar/env";
import {
  signSession,
  type SessionScope,
  describeUserAgent,
  type AppUser,
  isNonaktif,
  akunNonaktifResponse,
  createSession,
  enforceSessionCap,
  sessionCookie,
  roleCookie,
} from "./sesi";
import {
  LOGIN_CODE_TTL_MS,
  LOGIN_CODE_RESEND_MS,
  sendLoginCodeEmail,
  APPROVAL_MAX_PER_10_MIN,
  APPROVAL_TTL_MS,
  type LoginGate,
  deviceIdOf,
  newDeviceCookie,
  bindAppDevice,
  appPlatformOf,
  readAppDevice,
  LOGIN_CODE_MAX_ATTEMPTS,
} from "./perangkat";
import { getCookieValue, clientIpOf, jsonWithCookies, json, parseJson } from "../dasar/http";
import { constantTimeEqual, sha256Hex } from "../dasar/kripto";
import { nowIso, generateId } from "../dasar/umum";
import { bahasaUser } from "../dasar/bahasa";
import { sendNativePushToUser } from "../notifikasi/push";
import { requireSession } from "./akses";
import { checkRateLimit } from "../dasar/batas";
import { catatGagalMasuk, kabarkanAdminMasuk } from "../keamanan/situs";

const LOGIN_PENDING_COOKIE = "leosiqra_kode";

const maskEmail = (email: string) => {
  const [nama, domain] = email.split("@");
  if (!domain) return email;
  return `${nama.slice(0, 2)}${"*".repeat(Math.max(2, nama.length - 3))}${nama.slice(-1)}@${domain}`;
};

const loginCodeHash = (env: Env, userId: string, code: string) => signSession(env, `kode:${userId}:${code}`);
type LoginPending = { userId: string; scope: SessionScope; permanent: boolean; next: string; approvalId?: string };

const createLoginPendingCookie = async (env: Env, data: LoginPending) => {
  const body = [data.userId, Date.now() + LOGIN_CODE_TTL_MS, data.scope, data.permanent ? 1 : 0, encodeURIComponent(data.next), data.approvalId ?? ""].join("|");
  const sig = await signSession(env, `kode|${body}`);
  return `${LOGIN_PENDING_COOKIE}=${encodeURIComponent(`${body}.${sig}`)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${LOGIN_CODE_TTL_MS / 1000}`;
};

const clearLoginPendingCookie = () => `${LOGIN_PENDING_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

const readLoginPendingCookie = async (env: Env, request: Request) => {
  const raw = getCookieValue(request, LOGIN_PENDING_COOKIE);
  if (!raw) return null;
  const value = decodeURIComponent(raw);
  const dot = value.lastIndexOf(".");
  if (dot < 0) return null;
  const body = value.slice(0, dot);
  if (!constantTimeEqual(value.slice(dot + 1), await signSession(env, `kode|${body}`))) return null;
  const [userId, exp, scope, permanent, next, approvalId] = body.split("|");
  if (!userId || !(Number(exp) > Date.now())) return null;
  return {
    userId,
    scope: (scope === "input" ? "input" : "full") as SessionScope,
    permanent: permanent === "1",
    next: decodeURIComponent(next ?? ""),
    approvalId: approvalId || undefined,
  } satisfies LoginPending;
};

async function issueLoginCode(env: Env, request: Request, user: { id: string; email: string; name: string }) {
  if (!env.RESEND_API_KEY) return "Pengiriman kode email belum aktif. Hubungi admin lewat WhatsApp untuk dibantu masuk.";
  const recent = await env.DB.prepare(
    "SELECT created_at FROM login_otps WHERE user_id = ? AND purpose = 'perangkat_baru' ORDER BY created_at DESC LIMIT 1"
  )
    .bind(user.id)
    .first<{ created_at: string }>();
  if (recent && Date.now() - Date.parse(recent.created_at) < LOGIN_CODE_RESEND_MS) return null;
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
  const now = nowIso();
  await env.DB.batch([
    env.DB.prepare("UPDATE login_otps SET used_at = ? WHERE user_id = ? AND purpose = 'perangkat_baru' AND used_at IS NULL").bind(now, user.id),
    env.DB.prepare(
      "INSERT INTO login_otps (id, user_id, purpose, code_hash, attempts, expires_at, created_at) VALUES (?, ?, 'perangkat_baru', ?, 0, ?, ?)"
    ).bind(generateId(), user.id, await loginCodeHash(env, user.id, code), new Date(Date.now() + LOGIN_CODE_TTL_MS).toISOString(), now),
  ]);
  try {
    await sendLoginCodeEmail(env, user.email, user.name, code, describeUserAgent(request.headers.get("user-agent")), bahasaUser(request));
  } catch (error) {
    console.error("Gagal kirim kode verifikasi:", error instanceof Error ? error.message : error);
    return "Kode belum terkirim karena gangguan email. Coba kirim ulang sebentar lagi.";
  }
  return null;
}

const approvalLocation = (request: Request) => {
  const cf = (request as Request & { cf?: { city?: string; country?: string } }).cf;
  return [cf?.city, cf?.country].filter(Boolean).join(", ") || null;
};

async function createLoginApproval(env: Env, request: Request, userId: string, target: "web" | "app") {
  const sejak = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const jumlah = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_approvals WHERE user_id = ? AND created_at > ?")
    .bind(userId, sejak)
    .first<{ n: number }>();
  if ((jumlah?.n ?? 0) >= APPROVAL_MAX_PER_10_MIN) return null;
  const acak = () => 10 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90);
  const angka = acak();
  const set = new Set([angka]);
  while (set.size < 3) set.add(acak());
  const pilihan = [...set].sort(() => (crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? 1 : -1));
  const id = generateId();
  const now = nowIso();
  const label = describeUserAgent(request.headers.get("user-agent"));
  const lokasi = approvalLocation(request);
  await env.DB.batch([
    env.DB.prepare("UPDATE login_approvals SET status = 'ditolak', decided_at = ? WHERE user_id = ? AND status = 'menunggu'").bind(now, userId),
    env.DB.prepare(
      `INSERT INTO login_approvals (id, user_id, angka, pilihan, target, label, lokasi, ip_hash, status, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'menunggu', ?, ?)`
    ).bind(id, userId, angka, JSON.stringify(pilihan), target, label, lokasi, await sha256Hex(clientIpOf(request)),
      new Date(Date.now() + APPROVAL_TTL_MS).toISOString(), now),
  ]);
  const judul = target === "app" ? "Ada yang mau memakai akunmu di HP lain" : "Ada yang mau masuk ke akunmu";
  await sendNativePushToUser(env, userId, judul, `${label}${lokasi ? ` · ${lokasi}` : ""}. Buka Leosiqra untuk mengizinkan atau menolak.`, "/app", { masuk: true })
    .catch(() => undefined);
  return { id, angka };
}

export async function pendingLogin(
  env: Env,
  request: Request,
  user: { id: string; email: string; name: string; role?: string },
  gate: NonNullable<LoginGate>,
  pending: Omit<LoginPending, "userId" | "approvalId">
): Promise<{ error: string } | { cookie: string; body: Record<string, unknown> }> {
  if (user.role === "admin") kabarkanAdminMasuk(env, request, describeUserAgent(request.headers.get("user-agent")), true);
  if (gate.mode === "persetujuan") {
    const approval = await createLoginApproval(env, request, user.id, gate.target);
    if (approval) {
      return {
        cookie: await createLoginPendingCookie(env, { userId: user.id, ...pending, approvalId: approval.id }),
        body: { needsApproval: true, angka: approval.angka, target: gate.target, email: maskEmail(user.email), expiresInSec: APPROVAL_TTL_MS / 1000 },
      };
    }
  }
  const gagal = await issueLoginCode(env, request, user);
  if (gagal) return { error: gagal };
  return {
    cookie: await createLoginPendingCookie(env, { userId: user.id, ...pending }),
    body: { needsEmailCode: true, email: maskEmail(user.email) },
  };
}

type PendingUser = {
  id: string; name: string; email: string; role: "admin" | "user"; plan: "FREE" | "PRO";
  status: AppUser["status"]; whatsapp: string | null; two_factor_secret: string | null;
};

const readPendingUser = (env: Env, userId: string) =>
  env.DB.prepare("SELECT id, name, email, role, plan, status, whatsapp, two_factor_secret FROM users WHERE id = ?")
    .bind(userId)
    .first<PendingUser>();

async function finishPendingLogin(env: Env, request: Request, user: PendingUser, pending: LoginPending) {
  if (isNonaktif(user.status)) return akunNonaktifResponse([clearLoginPendingCookie()]);
  const session = await createSession(
    env,
    request,
    { id: user.id, email: user.email, name: user.name, role: user.role, plan: user.plan, status: user.status, whatsapp: user.whatsapp, twoFactorEnabled: Boolean(user.two_factor_secret) },
    { permanent: pending.permanent, scope: pending.scope }
  );
  const known = await deviceIdOf(env, request, user.id);
  const device = known ? null : await newDeviceCookie(env, user.id);
  if (pending.scope === "full") await bindAppDevice(env, request, user.id, session.sessionId, known ?? device?.id ?? null);
  await enforceSessionCap(env, user.id).catch(() => undefined);
  const destination = user.role === "admin" ? "/admin" : isAppNext(pending.next) ? pending.next : appPlatformOf(request) ? "/app" : "/dashboard";
  return jsonWithCookies({ ok: true, destination, user: { role: user.role } }, [
    clearLoginPendingCookie(),
    sessionCookie(env, session.token, session.maxAgeSeconds),
    roleCookie(env, user.role, session.maxAgeSeconds),
    ...(device ? [device.cookie] : []),
  ]);
}

export async function handleLoginApprovalStatus(request: Request, env: Env) {
  const pending = await readLoginPendingCookie(env, request);
  if (!pending) return json({ error: "Sesi masuk sudah kedaluwarsa. Ulangi masuk dari awal.", code: "kode_kedaluwarsa" }, { status: 401 });
  const user = await readPendingUser(env, pending.userId);
  if (!user) return json({ error: "Akun tidak ditemukan." }, { status: 401 });
  if (isNonaktif(user.status)) return akunNonaktifResponse([clearLoginPendingCookie()]);
  if (!pending.approvalId) return json({ mode: "kode", email: maskEmail(user.email) });
  const row = await env.DB.prepare("SELECT id, angka, status, target, expires_at FROM login_approvals WHERE id = ? AND user_id = ?")
    .bind(pending.approvalId, user.id)
    .first<{ id: string; angka: number; status: string; target: string; expires_at: string }>();
  if (!row) return json({ error: "Permintaan masuk tidak ditemukan. Ulangi masuk dari awal.", code: "kode_kedaluwarsa" }, { status: 401 });
  if (row.status === "ditolak") {
    return jsonWithCookies({ error: "Permintaan masuk ditolak dari HP aplikasi.", code: "ditolak" }, [clearLoginPendingCookie()], { status: 403 });
  }
  if (row.status === "disetujui") {
    const claimed = await env.DB.prepare("UPDATE login_approvals SET status = 'dipakai' WHERE id = ? AND status = 'disetujui' RETURNING id")
      .bind(row.id)
      .first<{ id: string }>();
    if (!claimed) return json({ error: "Permintaan ini sudah dipakai. Ulangi masuk dari awal.", code: "kode_kedaluwarsa" }, { status: 401 });
    return finishPendingLogin(env, request, user, pending);
  }
  if (row.status === "menunggu" && Date.parse(row.expires_at) > Date.now()) {
    return json({ mode: "persetujuan", status: "menunggu", angka: row.angka, target: row.target, email: maskEmail(user.email) });
  }
  return json({ error: "Waktu persetujuan habis. Pakai kode email atau ulangi masuk.", code: "persetujuan_habis", email: maskEmail(user.email) }, { status: 410 });
}

export async function handleMemberApprovals(request: Request, env: Env, approvalId: string | null) {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  const userId = auth.session.user.id;
  const row = await readAppDevice(env, userId);
  if (row === "no-table" || !row || !appPlatformOf(request) || row.session_id !== auth.session.sessionId) {
    return json({ error: "Persetujuan masuk hanya bisa dari HP aplikasi yang terikat ke akunmu.", code: "bukan_hp_utama" }, { status: 403 });
  }
  if (request.method === "GET" && !approvalId) {
    const { results } = await env.DB.prepare(
      `SELECT id, pilihan, target, label, lokasi, created_at, expires_at FROM login_approvals
        WHERE user_id = ? AND status = 'menunggu' AND expires_at > ? ORDER BY created_at DESC LIMIT 3`
    )
      .bind(userId, nowIso())
      .all<{ id: string; pilihan: string; target: string; label: string | null; lokasi: string | null; created_at: string; expires_at: string }>();
    return json({
      items: (results ?? []).map((r) => ({
        id: r.id, pilihan: JSON.parse(r.pilihan) as number[], target: r.target, label: r.label, lokasi: r.lokasi,
        createdAt: r.created_at, expiresAt: r.expires_at,
      })),
    });
  }
  if (request.method !== "POST" || !approvalId) return json({ error: "Method tidak didukung." }, { status: 405 });
  const payload = await parseJson<{ angka?: number; setuju?: boolean }>(request).catch(() => ({}) as { angka?: number; setuju?: boolean });
  const target = await env.DB.prepare("SELECT angka FROM login_approvals WHERE id = ? AND user_id = ? AND status = 'menunggu' AND expires_at > ?")
    .bind(approvalId, userId, nowIso())
    .first<{ angka: number }>();
  if (!target) return json({ error: "Permintaan ini sudah tidak berlaku." , code: "habis" }, { status: 410 });
  const cocok = payload.setuju === true && Number(payload.angka) === target.angka;
  await env.DB.prepare("UPDATE login_approvals SET status = ?, decided_at = ? WHERE id = ? AND user_id = ? AND status = 'menunggu'")
    .bind(cocok ? "disetujui" : "ditolak", nowIso(), approvalId, userId)
    .run();
  if (payload.setuju === true && !cocok) {
    return json({ ok: false, status: "ditolak", error: "Angkanya tidak cocok, jadi permintaan ditolak. Kalau itu memang kamu, ulangi masuk dari perangkat itu." });
  }
  return json({ ok: true, status: cocok ? "disetujui" : "ditolak" });
}

export async function handleLoginCode(request: Request, env: Env) {
  const pending = await readLoginPendingCookie(env, request);
  if (!pending) return json({ error: "Sesi masuk sudah kedaluwarsa. Ulangi masuk dari awal.", code: "kode_kedaluwarsa" }, { status: 401 });
  if (!(await checkRateLimit(env, [`kode:user:${pending.userId}`, `kode:ip:${clientIpOf(request)}`]))) {
    return json({ error: "Terlalu banyak percobaan. Coba lagi dalam beberapa saat." }, { status: 429 });
  }
  const payload = await parseJson<{ code?: string; resend?: boolean }>(request).catch(() => ({}) as { code?: string; resend?: boolean });
  const user = await readPendingUser(env, pending.userId);
  if (!user) return json({ error: "Akun tidak ditemukan." }, { status: 401 });
  if (isNonaktif(user.status)) return akunNonaktifResponse([clearLoginPendingCookie()]);

  if (payload.resend) {
    const gagal = await issueLoginCode(env, request, user);
    return gagal ? json({ error: gagal }, { status: 503 }) : json({ ok: true, email: maskEmail(user.email) });
  }
  const code = String(payload.code ?? "").replace(/\D/g, "");
  if (code.length !== 6) return json({ error: "Masukkan 6 angka kode dari email." }, { status: 400 });

  const row = await env.DB.prepare(
    `SELECT id, code_hash, attempts FROM login_otps
      WHERE user_id = ? AND purpose = 'perangkat_baru' AND used_at IS NULL AND expires_at > ?
      ORDER BY created_at DESC LIMIT 1`
  )
    .bind(user.id, nowIso())
    .first<{ id: string; code_hash: string; attempts: number }>();
  if (!row || row.attempts >= LOGIN_CODE_MAX_ATTEMPTS) {
    return json({ error: "Kode sudah tidak berlaku. Minta kode baru.", code: "kode_habis" }, { status: 401 });
  }
  if (!constantTimeEqual(row.code_hash, await loginCodeHash(env, user.id, code))) {
    await env.DB.prepare("UPDATE login_otps SET attempts = attempts + 1 WHERE id = ?").bind(row.id).run();
    catatGagalMasuk(env, request, user.email, user.role === "admin");
    const sisa = LOGIN_CODE_MAX_ATTEMPTS - row.attempts - 1;
    return json({ error: sisa > 0 ? `Kode salah. Sisa ${sisa} kali coba.` : "Kode salah terlalu sering. Minta kode baru." }, { status: 401 });
  }
  const claimed = await env.DB.prepare("UPDATE login_otps SET used_at = ? WHERE id = ? AND used_at IS NULL RETURNING id")
    .bind(nowIso(), row.id)
    .first<{ id: string }>();
  if (!claimed) return json({ error: "Kode sudah dipakai. Ulangi masuk dari awal." }, { status: 401 });
  if (pending.approvalId) {
    await env.DB.prepare("UPDATE login_approvals SET status = 'ditolak', decided_at = ? WHERE id = ? AND status = 'menunggu'")
      .bind(nowIso(), pending.approvalId).run().catch(() => undefined);
  }
  return finishPendingLogin(env, request, user, pending);
}

export const isAppNext = (value: string | null | undefined): value is string =>
  Boolean(value && (/^\/(app|input-cepat|olahragaku|izinkan-ai)(\/|\?|$)/.test(value) || value === "/dashboard?pengaturan=privasi"));

export const isInputNext = (value: string | null | undefined) => Boolean(value && /^\/input-cepat(\/|\?|$)/.test(value));

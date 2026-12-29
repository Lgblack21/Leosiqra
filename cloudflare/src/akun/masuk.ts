import { type Env } from "../dasar/env";
import { parseJson, json, clientIpOf, jsonWithCookies, getCookieValue } from "../dasar/http";
import { checkRateLimit } from "../dasar/batas";
import { catatGagalMasuk } from "../keamanan/situs";
import { generateId, nowIso } from "../dasar/umum";
import { computeTrialGrant, saveSignupSource, sanitizeSignupSource } from "./asal-daftar";
import { hashPassword, verifyPassword, DUMMY_PASSWORD_HASH } from "./sandi";
import { metadataDaftar } from "../izin";
import {
  type AppUser,
  createSession,
  sessionCookie,
  roleCookie,
  isNonaktif,
  akunNonaktifResponse,
  type SessionScope,
  enforceSessionCap,
  describeUserAgent,
  clearSessionCookie,
  clearRoleCookie,
} from "./sesi";
import { newDeviceCookie, bindAppDevice, loginGate, deviceIdOf } from "./perangkat";
import { verifySecondFactor } from "./dua-langkah";
import { pendingLogin } from "./login-tertunda";
import { sendWebPushToUser } from "../notifikasi/push";

export async function handleRegister(request: Request, env: Env) {
  const payload = await parseJson<{
    name?: string;
    email?: string;
    password?: string;
    whatsapp?: string;
    source?: unknown;
  }>(request);

  if (!payload.name || !payload.email || !payload.password) {
    return json({ error: "Nama, email, dan password wajib diisi." }, { status: 400 });
  }
  if (payload.password.length < 8) {
    return json({ error: "Password minimal 8 karakter." }, { status: 400 });
  }
  if (payload.password.length > 200) {
    return json({ error: "Password terlalu panjang." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(payload.email).trim())) {
    return json({ error: "Format email tidak valid." }, { status: 400 });
  }

  if (!(await checkRateLimit(env, [`register:ip:${clientIpOf(request)}`]))) {
    return json({ error: "Terlalu banyak percobaan. Coba lagi dalam beberapa saat." }, { status: 429 });
  }

  const existing = await env.DB.prepare("SELECT id, role, plan, status, password_hash FROM users WHERE email = ?")
    .bind(payload.email.toLowerCase())
    .first<{
      id: string;
      role: "admin" | "user";
      plan: "FREE" | "PRO";
      status: "AKTIF" | "NONAKTIF" | "GUEST" | "PENDING";
      password_hash: string;
    }>();

  if (existing) {
    if (existing.role === "admin") {
      return json({ error: "Email admin tidak bisa diregister ulang." }, { status: 409 });
    }

    if (existing.password_hash.startsWith("oauth$")) {
      return json(
        { error: "Email ini sudah terdaftar lewat Google. Silakan masuk dengan tombol \"Lanjutkan dengan Google\"." },
        { status: 409 }
      );
    }
    return json(
      { error: "Email sudah terdaftar. Silakan login, atau gunakan menu lupa password." },
      { status: 409 }
    );
  }

  const userId = generateId();
  const trial = await computeTrialGrant(env);
  await env.DB.prepare(
    `INSERT INTO users (
      id, name, email, password_hash, whatsapp, role, plan, status, expired_at, two_factor_secret, currency_initialized, metadata_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'user', 'FREE', ?, ?, ?, 0, ?, ?, ?)`
  )
    .bind(
      userId,
      payload.name,
      payload.email.toLowerCase(),
      await hashPassword(env, payload.password),
      payload.whatsapp ?? null,
      trial.status,
      trial.expiredAt,
      null,
      metadataDaftar(),
      nowIso(),
      nowIso()
    )
    .run();
  await saveSignupSource(env, userId, "email", sanitizeSignupSource(payload.source));

  const user: AppUser = {
    id: userId,
    email: payload.email.toLowerCase(),
    name: payload.name,
    role: "user",
    plan: "FREE",
    status: trial.status,
    whatsapp: payload.whatsapp ?? null,
    twoFactorEnabled: false,
  };

  const session = await createSession(env, request, user);
  const regDevice = await newDeviceCookie(env, userId);
  await bindAppDevice(env, request, userId, session.sessionId, regDevice.id).catch((error) =>
    console.error("Gagal mengikat HP aplikasi:", error)
  );

  return jsonWithCookies(
    {
      ok: true,
      user,
    },
    [
      sessionCookie(env, session.token, 60 * 60 * 24 * 30),
      roleCookie(env, user.role, 60 * 60 * 24 * 30),
      regDevice.cookie,
    ],
    { status: 201 }
  );
}

export async function handleLogin(request: Request, env: Env) {
  const payload = await parseJson<{
    email?: string;
    password?: string;
    twoFactorToken?: string;
    isPwa?: boolean;
    scope?: string;
  }>(request);

  if (!payload.email || !payload.password) {
    return json({ error: "Email/Username dan password wajib diisi." }, { status: 400 });
  }

  const identifier = payload.email.trim().toLowerCase();
  const isEmailIdentifier = identifier.includes("@");
  if (
    !(await checkRateLimit(env, [
      `login:ip:${clientIpOf(request)}`,
      `login:identifier:${identifier}`,
    ]))
  ) {
    catatGagalMasuk(env, request, identifier);
    return json({ error: "Terlalu banyak percobaan. Coba lagi dalam beberapa saat." }, { status: 429 });
  }

  const user = await env.DB.prepare(
    `SELECT id, name, email, password_hash, role, plan, status, whatsapp, two_factor_secret
       FROM users
      WHERE ${isEmailIdentifier ? "email" : "LOWER(username)"} = ?`
  )
    .bind(identifier)
    .first<{
      id: string;
      name: string;
      email: string;
      password_hash: string;
      role: "admin" | "user";
      plan: "FREE" | "PRO";
      status: "AKTIF" | "NONAKTIF" | "GUEST" | "PENDING";
      whatsapp?: string | null;
      two_factor_secret?: string | null;
    }>();

  const passwordVerification = user
    ? await verifyPassword(env, payload.password, user.password_hash)
    : await verifyPassword(env, payload.password, DUMMY_PASSWORD_HASH).then(() => ({ ok: false, needsRehash: false }));

  if (!user || !passwordVerification.ok) {
    catatGagalMasuk(env, request, identifier, user?.role === "admin");
    return json({ error: "Email/Username atau password tidak valid." }, { status: 401 });
  }
  if (isNonaktif(user.status)) return akunNonaktifResponse();

  if (passwordVerification.needsRehash) {
    await env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?")
      .bind(await hashPassword(env, payload.password), user.id)
      .run();
  }

  if (user.two_factor_secret && !payload.twoFactorToken) {
    return json({ needsTwoFactor: true }, { status: 202 });
  }

  if (
    user.two_factor_secret &&
    payload.twoFactorToken &&
    !(await verifySecondFactor(env, user, payload.twoFactorToken))
  ) {
    catatGagalMasuk(env, request, identifier, user.role === "admin");
    return json({ error: "Kode 2FA tidak valid." }, { status: 401 });
  }

  const loginScope: SessionScope = payload.scope === "input" ? "input" : "full";
  const gate = await loginGate(env, request, user.id, { hasTotp: Boolean(user.two_factor_secret), scope: loginScope });
  if (gate) {
    const tunda = await pendingLogin(env, request, user, gate, { scope: loginScope, permanent: payload.isPwa === true, next: "" });
    if ("error" in tunda) return json({ error: tunda.error }, { status: 503 });
    return jsonWithCookies(tunda.body, [tunda.cookie], { status: 202 });
  }

  const session = await createSession(
    env,
    request,
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      plan: user.plan,
      status: user.status,
      whatsapp: user.whatsapp,
      twoFactorEnabled: Boolean(user.two_factor_secret),
    },
    { permanent: payload.isPwa === true, scope: loginScope }
  );

  try {
    await enforceSessionCap(env, user.id);
  } catch (error) {
    console.error("Gagal enforce session cap:", error);
  }
  const knownDeviceId = await deviceIdOf(env, request, user.id).catch(() => null);
  const sameDevice = Boolean(knownDeviceId);
  const freshDevice = sameDevice ? null : await newDeviceCookie(env, user.id);
  if (loginScope === "full") {
    await bindAppDevice(env, request, user.id, session.sessionId, knownDeviceId ?? freshDevice?.id ?? null).catch((error) =>
      console.error("Gagal mengikat HP aplikasi:", error)
    );
  }
  if (!sameDevice) try {
    const deviceLabel = describeUserAgent(request.headers.get("user-agent"));
    const when = new Date().toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    });
    await sendWebPushToUser(
      env,
      user.id,
      "Login Baru Terdeteksi",
      `${deviceLabel} · ${when} WIB`,
      "/profile"
    );
  } catch (error) {
    console.error("Gagal kirim notifikasi login baru:", error);
  }

  return jsonWithCookies(
    {
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        plan: user.plan,
        status: user.status,
      },
    },
    [
      sessionCookie(env, session.token, session.maxAgeSeconds),
      roleCookie(env, user.role, session.maxAgeSeconds),
      ...(freshDevice ? [freshDevice.cookie] : []),
    ]
  );
}

export async function handleLogout(request: Request, env: Env) {
  const token = getCookieValue(request, env.SESSION_COOKIE_NAME);
  const sessionId = token?.split(".")[0];
  if (sessionId) {
    await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(sessionId).run();
  }
  return jsonWithCookies(
    { ok: true },
    [clearSessionCookie(env), clearRoleCookie(env)]
  );
}

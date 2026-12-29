import { type SignupSource, sanitizeSignupSource, computeTrialGrant, saveSignupSource } from "./asal-daftar";
import { type Env } from "../dasar/env";
import {
  readSession,
  isNonaktif,
  AKUN_NONAKTIF,
  type SessionScope,
  createSession,
  sessionCookie,
  roleCookie,
  akunNonaktifResponse,
} from "./sesi";
import { generateId, nowIso } from "../dasar/umum";
import {
  signedShortCookie,
  REAUTH_START_COOKIE,
  readSignedShortCookie,
  clearShortCookie,
  REAUTH_DONE_COOKIE,
  createGoogle2faCookie,
  readGoogle2faCookie,
  clearGoogle2faCookie,
  verifySecondFactor,
} from "./dua-langkah";
import { isAppNext, isInputNext, pendingLogin } from "./login-tertunda";
import { getCookieValue, json, clientIpOf, parseJson, jsonWithCookies } from "../dasar/http";
import { constantTimeEqual } from "../dasar/kripto";
import { metadataDaftar } from "../izin";
import { loginGate, appPlatformOf, deviceIdOf, newDeviceCookie, bindAppDevice } from "./perangkat";
import { checkRateLimit } from "../dasar/batas";
import { catatGagalMasuk } from "../keamanan/situs";

const googleRedirectUri = (url: URL) => `${url.origin}/api/auth/google/callback`;

const oauthStateCookie = (state: string) =>
  `oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;

const clearOauthStateCookie = () =>
  `oauth_state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

const oauthNextCookie = (next: string) =>
  `oauth_next=${encodeURIComponent(next)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;

const clearOauthNextCookie = () =>
  `oauth_next=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

const oauthSrcCookie = (src: SignupSource) =>
  `oauth_src=${encodeURIComponent(JSON.stringify(src))}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;

const clearOauthSrcCookie = () =>
  `oauth_src=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

const parseSignupSourceJson = (raw: string | null | undefined) => {
  if (!raw || raw.length > 1000) return null;
  try {
    return sanitizeSignupSource(JSON.parse(raw));
  } catch {
    return null;
  }
};

export async function handleGoogleStart(request: Request, env: Env) {
  const url = new URL(request.url);
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return Response.redirect(
      `${url.origin}/auth/login?error=${encodeURIComponent("Login Google belum dikonfigurasi.")}`,
      302
    );
  }

  const reauthAksi = url.searchParams.get("reauth");
  const reauthSession = reauthAksi === "mulai" || reauthAksi === "matikan" ? await readSession(env, request) : null;
  if (reauthAksi && reauthSession?.scope !== "full") {
    return Response.redirect(`${url.origin}/auth/login?error=${encodeURIComponent("Masuk dulu untuk mengatur verifikasi 2 langkah.")}`, 302);
  }

  const state = generateId();
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: googleRedirectUri(url),
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    prompt: "select_account",
  });

  const headers = new Headers({
    location: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  });
  headers.append("set-cookie", oauthStateCookie(state));
  if (reauthSession) {
    headers.append("set-cookie", await signedShortCookie(env, REAUTH_START_COOKIE, [state, reauthSession.sessionId, String(reauthAksi), url.searchParams.get("app") === "1" ? "1" : "0"]));
    return new Response(null, { status: 302, headers });
  }
  const next = url.searchParams.get("next");
  if (isAppNext(next)) {
    headers.append("set-cookie", oauthNextCookie(next));
  }
  const src = parseSignupSourceJson(url.searchParams.get("src"));
  headers.append("set-cookie", src ? oauthSrcCookie(src) : clearOauthSrcCookie());
  return new Response(null, { status: 302, headers });
}

export async function handleGoogleCallback(request: Request, env: Env) {
  const url = new URL(request.url);
  const reauthStart = await readSignedShortCookie(env, request, REAUTH_START_COOKIE, 4);
  const reauth = reauthStart && reauthStart[0] === url.searchParams.get("state")
    ? { sessionId: reauthStart[1], kembali: `${reauthStart[3] === "1" ? "/app/keamanan?" : "/dashboard?pengaturan=privasi&"}v2l=${reauthStart[2]}` }
    : null;
  const failRedirect = (message: string) => {
    const headers = new Headers({
      location: reauth
        ? `${url.origin}${reauth.kembali}&v2l_galat=${encodeURIComponent(message)}`
        : `${url.origin}/auth/login?error=${encodeURIComponent(message)}`,
    });
    if (reauth) headers.append("set-cookie", clearShortCookie(REAUTH_START_COOKIE));
    headers.append("set-cookie", clearOauthStateCookie());
    headers.append("set-cookie", clearOauthNextCookie());
    headers.append("set-cookie", clearOauthSrcCookie());
    return new Response(null, { status: 302, headers });
  };

  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return failRedirect("Login Google belum dikonfigurasi.");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = getCookieValue(request, "oauth_state");
  if (!code || !state || !cookieState || !constantTimeEqual(state, cookieState)) {
    return failRedirect("Sesi login Google tidak valid. Silakan coba lagi.");
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
      redirect_uri: googleRedirectUri(url),
    }).toString(),
  });
  if (!tokenResponse.ok) {
    return failRedirect("Gagal memverifikasi akun Google.");
  }
  const tokenData = (await tokenResponse.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return failRedirect("Token Google tidak ditemukan.");
  }

  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!profileResponse.ok) {
    return failRedirect("Gagal mengambil profil Google.");
  }
  const profile = (await profileResponse.json()) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };
  if (!profile.email || profile.email_verified !== true) {
    return failRedirect("Email Google belum terverifikasi.");
  }

  const email = profile.email.toLowerCase();
  if (reauth) {
    const session = await readSession(env, request);
    if (!session || session.sessionId !== reauth.sessionId) return failRedirect("Sesi sudah berakhir. Masuk lagi lalu ulangi.");
    if (session.user.email.toLowerCase() !== email) return failRedirect("Akun Google yang dipilih berbeda dari akun Leosiqra ini.");
    const headers = new Headers({ location: `${url.origin}${reauth.kembali}` });
    headers.append("set-cookie", clearOauthStateCookie());
    headers.append("set-cookie", clearShortCookie(REAUTH_START_COOKIE));
    headers.append("set-cookie", await signedShortCookie(env, REAUTH_DONE_COOKIE, [session.user.id, session.sessionId]));
    return new Response(null, { status: 302, headers });
  }
  let user = await env.DB.prepare(
    `SELECT id, name, email, role, plan, status, whatsapp, two_factor_secret, photo_url
       FROM users WHERE email = ?`
  )
    .bind(email)
    .first<{
      id: string;
      name: string;
      email: string;
      role: "admin" | "user";
      plan: "FREE" | "PRO";
      status: "AKTIF" | "NONAKTIF" | "GUEST" | "PENDING";
      whatsapp?: string | null;
      two_factor_secret?: string | null;
      photo_url?: string | null;
    }>();

  if (!user) {
    const userId = generateId();
    const displayName = profile.name?.trim() || email.split("@")[0];
    const trial = await computeTrialGrant(env);
    await env.DB.prepare(
      `INSERT INTO users (id, name, email, password_hash, photo_url, role, plan, status, expired_at, currency_initialized, metadata_json, created_at, updated_at)
       VALUES (?, ?, ?, 'oauth$google', ?, 'user', 'FREE', ?, ?, 0, ?, ?, ?)`
    )
      .bind(userId, displayName, email, profile.picture ?? null, trial.status, trial.expiredAt, metadataDaftar(), nowIso(), nowIso())
      .run();
    const rawSrc = getCookieValue(request, "oauth_src");
    let srcJson: string | null = null;
    try {
      srcJson = rawSrc ? decodeURIComponent(rawSrc) : null;
    } catch {
      srcJson = null;
    }
    await saveSignupSource(env, userId, "google", parseSignupSourceJson(srcJson));
    user = {
      id: userId,
      name: displayName,
      email,
      role: "user",
      plan: "FREE",
      status: trial.status,
      whatsapp: null,
      two_factor_secret: null,
      photo_url: profile.picture ?? null,
    };
  } else if (isNonaktif(user.status)) {
    return failRedirect(AKUN_NONAKTIF);
  } else if (profile.picture && !user.photo_url) {
    await env.DB.prepare("UPDATE users SET photo_url = ? WHERE id = ?")
      .bind(profile.picture, user.id)
      .run();
  }

  const cookieNext = getCookieValue(request, "oauth_next");

  if (user.two_factor_secret) {
    const next = user.role === "admin" ? "/admin" : isAppNext(cookieNext) ? cookieNext : "/dashboard";
    const headers = new Headers({ location: `${url.origin}/auth/login?google2fa=1` });
    headers.append("set-cookie", clearOauthStateCookie());
    headers.append("set-cookie", clearOauthNextCookie());
    headers.append("set-cookie", clearOauthSrcCookie());
    headers.append("set-cookie", await createGoogle2faCookie(env, user.id, next));
    return new Response(null, { status: 302, headers });
  }

  const googleScope: SessionScope = isInputNext(cookieNext) ? "input" : "full";
  const googleGate = await loginGate(env, request, user.id, { hasTotp: false, scope: googleScope, emailProven: true });
  if (googleGate) {
    const kode = await pendingLogin(env, request, user, googleGate, { scope: googleScope, permanent: false, next: cookieNext ?? "" });
    if ("error" in kode) return failRedirect(kode.error);
    const headers = new Headers({ location: `${url.origin}${appPlatformOf(request) ? "/masuk" : "/auth/login"}?kode=1` });
    headers.append("set-cookie", clearOauthStateCookie());
    headers.append("set-cookie", clearOauthNextCookie());
    headers.append("set-cookie", clearOauthSrcCookie());
    headers.append("set-cookie", kode.cookie);
    return new Response(null, { status: 302, headers });
  }

  const session = await createSession(env, request, {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    plan: user.plan,
    status: user.status,
    whatsapp: user.whatsapp,
    twoFactorEnabled: Boolean(user.two_factor_secret),
  }, { scope: googleScope });
  const googleDeviceId = await deviceIdOf(env, request, user.id).catch(() => null);
  const googleFreshDevice = googleDeviceId ? null : await newDeviceCookie(env, user.id);
  if (googleScope === "full") {
    await bindAppDevice(env, request, user.id, session.sessionId, googleDeviceId ?? googleFreshDevice?.id ?? null).catch((error) =>
      console.error("Gagal mengikat HP aplikasi:", error)
    );
  }

  const destination =
    user.role === "admin"
      ? "/admin"
      : isAppNext(cookieNext)
      ? cookieNext
      : "/dashboard";
  const headers = new Headers({ location: `${url.origin}${destination}` });
  headers.append("set-cookie", clearOauthStateCookie());
  headers.append("set-cookie", clearOauthNextCookie());
  headers.append("set-cookie", clearOauthSrcCookie());
  headers.append("set-cookie", sessionCookie(env, session.token, 60 * 60 * 24 * 30));
  headers.append("set-cookie", roleCookie(env, user.role, 60 * 60 * 24 * 30));
  if (googleFreshDevice) headers.append("set-cookie", googleFreshDevice.cookie);
  return new Response(null, { status: 302, headers });
}

export async function handleGoogle2fa(request: Request, env: Env) {
  const pending = await readGoogle2faCookie(env, request);
  if (!pending) {
    return json({ error: "Sesi login Google sudah habis. Silakan masuk dengan Google lagi." }, { status: 401 });
  }
  if (!(await checkRateLimit(env, [`login:ip:${clientIpOf(request)}`, `login:g2fa:${pending.userId}`]))) {
    return json({ error: "Terlalu banyak percobaan. Coba lagi dalam beberapa saat." }, { status: 429 });
  }
  const payload = await parseJson<{ twoFactorToken?: string; isPwa?: boolean }>(request);
  const user = await env.DB.prepare(
    `SELECT id, name, email, role, plan, status, whatsapp, two_factor_secret FROM users WHERE id = ?`
  )
    .bind(pending.userId)
    .first<{
      id: string; name: string; email: string; role: "admin" | "user"; plan: "FREE" | "PRO";
      status: "AKTIF" | "NONAKTIF" | "GUEST" | "PENDING"; whatsapp?: string | null; two_factor_secret?: string | null;
    }>();
  if (!user) return json({ error: "Akun tidak ditemukan." }, { status: 401 });
  if (isNonaktif(user.status)) return akunNonaktifResponse([clearGoogle2faCookie()]);
  if (user.two_factor_secret && !(await verifySecondFactor(env, user, payload.twoFactorToken))) {
    catatGagalMasuk(env, request, user.email, user.role === "admin");
    return json({ error: "Kode 2FA tidak valid." }, { status: 401 });
  }
  const g2faScope: SessionScope = isInputNext(pending.next) ? "input" : "full";
  const g2faGate = await loginGate(env, request, user.id, { hasTotp: true, scope: g2faScope, emailProven: true });
  if (g2faGate) {
    const tunda = await pendingLogin(env, request, user, g2faGate, { scope: g2faScope, permanent: payload.isPwa === true, next: pending.next });
    if ("error" in tunda) return json({ error: tunda.error }, { status: 503 });
    return jsonWithCookies(tunda.body, [clearGoogle2faCookie(), tunda.cookie], { status: 202 });
  }
  const session = await createSession(
    env,
    request,
    {
      id: user.id, email: user.email, name: user.name, role: user.role, plan: user.plan,
      status: user.status, whatsapp: user.whatsapp, twoFactorEnabled: Boolean(user.two_factor_secret),
    },
    { permanent: payload.isPwa === true, scope: g2faScope }
  );
  const g2faDeviceId = await deviceIdOf(env, request, user.id).catch(() => null);
  const g2faFreshDevice = g2faDeviceId ? null : await newDeviceCookie(env, user.id);
  if (g2faScope === "full") {
    await bindAppDevice(env, request, user.id, session.sessionId, g2faDeviceId ?? g2faFreshDevice?.id ?? null).catch((error) =>
      console.error("Gagal mengikat HP aplikasi:", error)
    );
  }
  const destination = user.role === "admin" ? "/admin" : isAppNext(pending.next) ? pending.next : "/dashboard";
  return jsonWithCookies(
    { ok: true, destination, user: { role: user.role } },
    [
      clearGoogle2faCookie(),
      sessionCookie(env, session.token, session.maxAgeSeconds),
      roleCookie(env, user.role, session.maxAgeSeconds),
      ...(g2faFreshDevice ? [g2faFreshDevice.cookie] : []),
    ]
  );
}

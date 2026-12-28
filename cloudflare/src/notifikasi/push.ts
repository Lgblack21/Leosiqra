import { type Env } from "../dasar/env";
import {
  type PushMessage,
  type VapidKeys,
  type PushSubscription as WebPushSubscription,
  buildPushPayload,
} from "@block65/webcrypto-web-push";
import { generateId, nowIso } from "../dasar/umum";
import { sqlBahasa, keBahasa, teksNotif } from "../dasar/bahasa";

type PushSubscriptionRow = {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

export const formatRupiahForPush = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);

export const formatCurrencyForPush = (n: number, currency: string) => {
  try {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency, minimumFractionDigits: 0 }).format(n);
  } catch {
    return formatRupiahForPush(n);
  }
};

const sendWebPushToSubscription = async (
  env: Env,
  sub: PushSubscriptionRow,
  message: PushMessage
): Promise<boolean> => {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return false;
  const vapid: VapidKeys = {
    subject: env.VAPID_SUBJECT || "mailto:admin@leosiqra.com",
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
  };
  const subscription: WebPushSubscription = {
    endpoint: sub.endpoint,
    expirationTime: null,
    keys: { p256dh: sub.p256dh, auth: sub.auth },
  };
  try {
    const payload = await buildPushPayload(message, subscription, vapid);
    const res = await fetch(sub.endpoint, payload as RequestInit);
    if (res.status === 404 || res.status === 410) {
      await env.DB.prepare("DELETE FROM push_subscriptions WHERE id = ?").bind(sub.id).run();
    }
    return res.ok;
  } catch (error) {
    console.error(`Gagal mengirim push ke subscription ${sub.id}:`, error);
    return false;
  }
};

const recordNotification = async (env: Env, userId: string, title: string, body: string, url: string) => {
  try {
    await env.DB.prepare("INSERT INTO notifications (id, user_id, title, body, url, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(generateId(), userId, title.slice(0, 140), body.slice(0, 500), url.startsWith("/") ? url.slice(0, 500) : null, nowIso())
      .run();
  } catch (error) {
    if (!/no such table:\s*notifications/i.test(error instanceof Error ? error.message : String(error))) {
      console.error("Gagal mencatat notifikasi:", error);
    }
  }
};

type FcmServiceAccount = { project_id: string; client_email: string; private_key: string };
let fcmAccessToken: { token: string; exp: number } | null = null;
export const NATIVE_PUSH_MAX_TOKENS = 5;

const b64urlBytes = (bytes: Uint8Array) => {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const b64urlText = (text: string) => b64urlBytes(new TextEncoder().encode(text));

const pemToPkcs8 = (pem: string) => {
  const b64 = pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

const readFcmServiceAccount = (env: Env): FcmServiceAccount | null => {
  if (!env.FCM_SERVICE_ACCOUNT) return null;
  try {
    const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT) as Partial<FcmServiceAccount>;
    return sa.project_id && sa.client_email && sa.private_key ? (sa as FcmServiceAccount) : null;
  } catch {
    console.error("FCM_SERVICE_ACCOUNT bukan JSON yang valid.");
    return null;
  }
};

const getFcmAccessToken = async (sa: FcmServiceAccount) => {
  const now = Math.floor(Date.now() / 1000);
  if (fcmAccessToken && fcmAccessToken.exp - 300 > now) return fcmAccessToken.token;
  const header = b64urlText(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64urlText(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );
  const key = await crypto.subtle.importKey("pkcs8", pemToPkcs8(sa.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${header}.${claims}`)));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claims}.${b64urlBytes(sig)}` }),
  });
  if (!res.ok) throw new Error(`Token OAuth FCM ditolak (${res.status}).`);
  const data = (await res.json()) as { access_token: string; expires_in?: number };
  fcmAccessToken = { token: data.access_token, exp: now + (data.expires_in ?? 3600) };
  return data.access_token;
};

export const isMissingNativePushTable = (error: unknown) => /no such table:\s*native_push_tokens/i.test(error instanceof Error ? error.message : String(error));

type PilihanPushAsli = { masuk?: boolean; sesi?: string };

export const sendNativePushToUser = async (env: Env, userId: string, title: string, body: string, url: string, { masuk, sesi }: PilihanPushAsli = {}) => {
  const sa = readFcmServiceAccount(env);
  if (!sa) return;
  let rows: { token: string; bahasa: string | null }[] = [];
  try {
    const { results } = await env.DB.prepare(
      sesi
        ? `SELECT t.token, ${sqlBahasa("t.user_id")} AS bahasa FROM native_push_tokens t
            WHERE t.user_id = ? AND t.session_id = ? ORDER BY t.updated_at DESC LIMIT ?`
        : `SELECT t.token, ${sqlBahasa("t.user_id")} AS bahasa FROM native_push_tokens t JOIN sessions s ON s.id = t.session_id
            WHERE t.user_id = ? AND s.user_id = t.user_id AND s.expires_at > ?
            ORDER BY t.updated_at DESC LIMIT ?`
    )
      .bind(userId, sesi ?? nowIso(), NATIVE_PUSH_MAX_TOKENS)
      .all<{ token: string; bahasa: string | null }>();
    rows = results ?? [];
  } catch (error) {
    if (!isMissingNativePushTable(error)) console.error("Gagal membaca token push native:", error);
    return;
  }
  if (!rows.length) return;
  let accessToken: string;
  try {
    accessToken = await getFcmAccessToken(sa);
  } catch (error) {
    console.error("Push native dilewati:", error);
    return;
  }
  const b = keBahasa(rows[0].bahasa);
  for (const { token } of rows) {
    try {
      const res = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/messages:send`, {
        method: "POST",
        headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
        body: JSON.stringify({
          message: {
            token,
            notification: { title: teksNotif(title, b), body: teksNotif(body, b) },
            data: { url: url.startsWith("/") ? url : "/app/notifikasi" },
            android: masuk ? { priority: "HIGH", ttl: "300s", notification: { channel_id: "masuk" } } : { priority: "HIGH" },
          },
        }),
      });
      if (res.ok) continue;
      const detail = await res.text();
      if (
        res.status === 404 ||
        /UNREGISTERED|registration-token-not-registered/.test(detail) ||
        (res.status === 400 && /registration token/i.test(detail))
      ) {
        await env.DB.prepare("DELETE FROM native_push_tokens WHERE token = ?").bind(token).run();
      } else {
        console.error(`FCM menolak push (${res.status}): ${detail.slice(0, 300)}`);
      }
    } catch (error) {
      console.error("Gagal mengirim push native:", error);
    }
  }
};

export const sendWebPushToUser = async (env: Env, userId: string, title: string, body: string, url: string) => {
  await recordNotification(env, userId, title, body, url);
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.user_id, p.endpoint, p.p256dh, p.auth, ${sqlBahasa("p.user_id")} AS bahasa FROM push_subscriptions p WHERE p.user_id = ?`
  )
    .bind(userId)
    .all<PushSubscriptionRow & { bahasa: string | null }>();
  const b = keBahasa(results?.[0]?.bahasa);
  const message: PushMessage = {
    data: { title: teksNotif(title, b), body: teksNotif(body, b), url },
    options: { urgency: "normal" },
  };
  for (const sub of results ?? []) {
    await sendWebPushToSubscription(env, sub, message);
  }
  await sendNativePushToUser(env, userId, title, body, url);
};

export const sendWebPushToAllUsers = async (
  env: Env,
  title: string,
  body: string,
  url: string
): Promise<{ sent: number; total: number }> => {
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.user_id, p.endpoint, p.p256dh, p.auth, ${sqlBahasa("p.user_id")} AS bahasa FROM push_subscriptions p`
  ).all<PushSubscriptionRow & { bahasa: string | null }>();
  const subs = results ?? [];

  let sent = 0;
  for (const sub of subs) {
    try {
      const b = keBahasa(sub.bahasa);
      const message: PushMessage = { data: { title: teksNotif(title, b), body: teksNotif(body, b), url }, options: { urgency: "normal" } };
      const ok = await sendWebPushToSubscription(env, sub, message);
      if (ok) sent++;
    } catch (error) {
      console.error(`Gagal broadcast push ke subscription ${sub.id}:`, error);
    }
  }
  return { sent, total: subs.length };
};

import { type Env } from "../dasar/env";
import { verifyPassword } from "./sandi";
import { requireSession, inputOnly } from "./akses";
import {
  appPlatformOf,
  readAppDevice,
  deviceMovedResponse,
  APP_UNLOCK_WINDOW_MS,
  APP_PIN_MAX_FAILS,
  ADMIN_IZIN_TTL_MS,
  perangkatTableMissing,
  sapaan,
} from "./perangkat";
import { json, parseJson, jsonWithCookies, clientIpOf } from "../dasar/http";
import { nowIso, generateId } from "../dasar/umum";
import { checkRateLimit } from "../dasar/batas";
import { constantTimeEqual, sha256Hex } from "../dasar/kripto";
import { clearSessionCookie, clearRoleCookie } from "./sesi";
import { sqlBahasa, keBahasa, pilihBahasa } from "../dasar/bahasa";
import { insertAdminLog } from "../admin/log";
import { sendWebPushToUser } from "../notifikasi/push";
import { aman as escapeHtml, kerangkaEmail, judulEmail, paragraf, kotakInfo } from "../../../src/lib/email/template";

const BIO_SECRET_RE = /^[A-Za-z0-9_-]{32,128}$/;
const KUNCI_AKTIF = "sandi";
const KUNCI_WAJIB_APK = true;

const sensorLabel = (username: string | null | undefined, email: string) => {
  const dasar = (username || email.split("@")[0] || "").toUpperCase();
  if (dasar.length <= 3) return `${dasar.slice(0, 1)}***`;
  return `${dasar.slice(0, 2)}${"*".repeat(Math.max(3, dasar.length - 3))}${dasar.slice(-1)}`;
};

export const identitasKunci = async (env: Env, userId: string) => {
  const u = await env.DB.prepare("SELECT name, email, username, password_hash FROM users WHERE id = ?")
    .bind(userId)
    .first<{ name: string; email: string; username: string | null; password_hash: string }>();
  return {
    nama: u?.name ?? "",
    label: u ? sensorLabel(u.username, u.email) : "",
    punyaSandi: Boolean(u && !u.password_hash.startsWith("oauth$")),
    hash: u?.password_hash ?? "",
  };
};

export const sandiCocok = async (env: Env, hash: string, password: unknown) =>
  typeof password === "string" && password.length > 0 && password.length <= 200 && Boolean(hash) && !hash.startsWith("oauth$") &&
  (await verifyPassword(env, password, hash)).ok;

export async function handleAppLock(request: Request, env: Env) {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  if (!appPlatformOf(request) || auth.session.scope === "input") {
    return json({ error: "Kunci aplikasi hanya tersedia di aplikasi Leosiqra (Android/iPhone)." }, { status: 400 });
  }
  const userId = auth.session.user.id;
  const row = await readAppDevice(env, userId);
  if (row === "no-table") return json({ error: "Kunci aplikasi belum aktif. Coba lagi nanti." }, { status: 503 });
  if (!row || row.session_id !== auth.session.sessionId) return deviceMovedResponse(env);
  const { pathname } = new URL(request.url);
  const sub = pathname.slice("/api/member/app-lock".length);
  const method = request.method;
  const aktif = Boolean(row.pin_hash);
  const terkunci = aktif && !((row.unlocked_until ? Date.parse(row.unlocked_until) : 0) > Date.now());
  const until = () => new Date(Date.now() + APP_UNLOCK_WINDOW_MS).toISOString();
  const id = await identitasKunci(env, userId);
  const status = (r: { aktif: boolean; bio: boolean }, kunci = false, adaPermintaan = false) =>
    json({ aktif: r.aktif, bio: r.bio, terkunci: kunci, hp: row.label, nama: id.nama, label: id.label, punyaSandi: id.punyaSandi, wajib: KUNCI_WAJIB_APK, adaPermintaan });

  if (sub === "" && method === "GET") {
    if (KUNCI_WAJIB_APK && !aktif && id.punyaSandi) {
      await env.DB.prepare("UPDATE app_devices SET pin_hash = ?, pin_fails = 0, unlocked_until = ? WHERE user_id = ?").bind(KUNCI_AKTIF, until(), userId).run();
      return status({ aktif: true, bio: Boolean(row.bio_hash) });
    }
    if (aktif && row.pin_hash !== KUNCI_AKTIF && !id.punyaSandi) {
      await env.DB.prepare("UPDATE app_devices SET pin_hash = NULL, bio_hash = NULL, pin_fails = 0 WHERE user_id = ?").bind(userId).run();
      return status({ aktif: false, bio: false });
    }
    if (aktif && !terkunci) {
      const sisa = (row.unlocked_until ? Date.parse(row.unlocked_until) : 0) - Date.now();
      if (sisa < APP_UNLOCK_WINDOW_MS / 2) {
        await env.DB.prepare("UPDATE app_devices SET unlocked_until = ?, last_seen_at = ? WHERE user_id = ?").bind(until(), nowIso(), userId).run();
      }
    }
    const menunggu = terkunci
      ? await env.DB.prepare("SELECT 1 AS x FROM login_approvals WHERE user_id = ? AND status = 'menunggu' AND expires_at > ? LIMIT 1").bind(userId, nowIso()).first()
      : null;
    return status({ aktif, bio: Boolean(row.bio_hash) }, terkunci, Boolean(menunggu));
  }

  if (sub === "/lock" && method === "POST") {
    await env.DB.prepare("UPDATE app_devices SET unlocked_until = ? WHERE user_id = ?").bind(nowIso(), userId).run();
    return json({ ok: true });
  }

  type Body = { password?: string; secret?: string };
  const body = await parseJson<Body>(request).catch(() => ({}) as Body);

  if (sub === "/unlock" && method === "POST") {
    if (!(await checkRateLimit(env, [`app-lock:${userId}`]))) {
      return json({ error: "Terlalu banyak percobaan. Tunggu sebentar." }, { status: 429 });
    }
    let ok = false;
    if (typeof body.secret === "string" && row.bio_hash) {
      ok = BIO_SECRET_RE.test(body.secret) && constantTimeEqual(row.bio_hash, await sha256Hex(`bio:${userId}:${body.secret}`));
    } else if (typeof body.password === "string") {
      ok = await sandiCocok(env, id.hash, body.password);
    } else {
      return json({ error: "Masukkan kata sandi." }, { status: 400 });
    }
    if (!ok) {
      const gagal = row.pin_fails + 1;
      if (gagal >= APP_PIN_MAX_FAILS) {
        await env.DB.batch([
          env.DB.prepare("UPDATE app_devices SET pin_hash = NULL, bio_hash = NULL, pin_fails = 0, session_id = NULL WHERE user_id = ?").bind(userId),
          env.DB.prepare("DELETE FROM sessions WHERE id = ? AND user_id = ?").bind(auth.session.sessionId, userId),
        ]);
        return jsonWithCookies(
          { error: "Demi keamanan kamu dikeluarkan dari HP ini. Masuk lagi dengan email & kata sandi.", code: "pin_blocked" },
          [clearSessionCookie(env), clearRoleCookie(env)],
          { status: 401 }
        );
      }
      await env.DB.prepare("UPDATE app_devices SET pin_fails = ? WHERE user_id = ?").bind(gagal, userId).run();
      return json({ error: body.secret ? "Masukkan kata sandi untuk melanjutkan." : "Kata sandi salah." }, { status: 401 });
    }
    await env.DB.prepare("UPDATE app_devices SET pin_fails = 0, unlocked_until = ?, last_seen_at = ? WHERE user_id = ?").bind(until(), nowIso(), userId).run();
    return json({ ok: true });
  }

  if (terkunci) return json({ error: "Aplikasi terkunci. Masuk dulu.", code: "app_locked" }, { status: 423 });

  if (sub === "/aktif" && (method === "POST" || method === "DELETE")) {
    if (!id.punyaSandi) {
      return json({ error: "Akunmu masuk dengan Google dan belum punya kata sandi. Buat kata sandi dulu di Keamanan akun.", code: "butuh_sandi" }, { status: 400 });
    }
    if (method === "DELETE" && KUNCI_WAJIB_APK) {
      return json({ error: "Di aplikasi Android/iPhone, kunci aplikasi selalu aktif demi keamanan akunmu.", code: "kunci_wajib" }, { status: 400 });
    }
    if (!(await checkRateLimit(env, [`app-lock:${userId}`]))) {
      return json({ error: "Terlalu banyak percobaan. Tunggu sebentar." }, { status: 429 });
    }
    if (!(await sandiCocok(env, id.hash, body.password))) return json({ error: "Kata sandi salah." }, { status: 401 });
    if (method === "POST") {
      await env.DB.prepare("UPDATE app_devices SET pin_hash = ?, pin_fails = 0, unlocked_until = ? WHERE user_id = ?").bind(KUNCI_AKTIF, until(), userId).run();
      return status({ aktif: true, bio: Boolean(row.bio_hash) });
    }
    await env.DB.prepare("UPDATE app_devices SET pin_hash = NULL, bio_hash = NULL, pin_fails = 0 WHERE user_id = ?").bind(userId).run();
    return status({ aktif: false, bio: false });
  }
  if (sub === "/bio" && method === "POST") {
    if (!aktif) return json({ error: "Nyalakan kunci aplikasi dulu." }, { status: 400 });
    if (typeof body.secret !== "string" || !BIO_SECRET_RE.test(body.secret)) return json({ error: "Data biometrik tidak valid." }, { status: 400 });
    await env.DB.prepare("UPDATE app_devices SET bio_hash = ? WHERE user_id = ?").bind(await sha256Hex(`bio:${userId}:${body.secret}`), userId).run();
    return status({ aktif, bio: true });
  }
  if (sub === "/bio" && method === "DELETE") {
    await env.DB.prepare("UPDATE app_devices SET bio_hash = NULL WHERE user_id = ?").bind(userId).run();
    return status({ aktif, bio: false });
  }
  return json({ error: "Not found" }, { status: 404 });
}

export async function handleKunciWeb(request: Request, env: Env) {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  if (auth.session.scope === "input") return inputOnly();
  const userId = auth.session.user.id;
  const id = await identitasKunci(env, userId);
  if (request.method === "GET") return json({ nama: id.nama, label: id.label, punyaSandi: id.punyaSandi });
  if (request.method !== "POST") return json({ error: "Method tidak didukung." }, { status: 405 });
  if (!(await checkRateLimit(env, [`app-lock:${userId}`, `app-lock:ip:${clientIpOf(request)}`]))) {
    return json({ error: "Terlalu banyak percobaan. Tunggu sebentar." }, { status: 429 });
  }
  const body = await parseJson<{ password?: string }>(request).catch(() => ({}) as { password?: string });
  if (!id.punyaSandi) return json({ error: "Akunmu belum punya kata sandi.", code: "butuh_sandi" }, { status: 400 });
  return (await sandiCocok(env, id.hash, body.password)) ? json({ ok: true }) : json({ error: "Kata sandi salah." }, { status: 401 });
}

const IZIN_CEK = ["wa_terdaftar", "email_terdaftar", "nama_rekening", "terakhir_mencatat", "tanggal_daftar"] as const;

export async function handleAdminIzinPerangkat(request: Request, env: Env, userId: string) {
  const auth = await requireSession(env, request, "admin");
  if (auth.error) return auth.error;
  const target = await env.DB.prepare(`SELECT id, email, name, ${sqlBahasa("users.id")} AS bahasa FROM users WHERE id = ?`).bind(userId).first<{ id: string; email: string; name: string; bahasa: string | null }>();
  if (!target) return json({ error: "User tidak ditemukan." }, { status: 404 });
  const body = await parseJson<{ cek?: unknown; catatan?: unknown }>(request).catch(() => ({}) as { cek?: unknown; catatan?: unknown });
  const cek = Array.isArray(body.cek) ? [...new Set(body.cek.filter((c): c is (typeof IZIN_CEK)[number] => (IZIN_CEK as readonly string[]).includes(String(c))))] : [];
  const catatan = typeof body.catatan === "string" ? body.catatan.replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 300) : "";
  if (cek.length < 3) return json({ error: "Centang minimal 3 pemeriksaan identitas yang cocok." }, { status: 400 });
  if (catatan.length < 10) return json({ error: "Tulis catatan singkat (min. 10 huruf): lewat apa member menghubungi & apa yang dicek." }, { status: 400 });
  const now = nowIso();
  try {
    await env.DB.batch([
      env.DB.prepare("UPDATE login_otps SET used_at = ? WHERE user_id = ? AND purpose = 'izin_admin' AND used_at IS NULL").bind(now, userId),
      env.DB.prepare(
        "INSERT INTO login_otps (id, user_id, purpose, code_hash, attempts, expires_at, created_by, note, created_at) VALUES (?, ?, 'izin_admin', NULL, 0, ?, ?, ?, ?)"
      ).bind(generateId(), userId, new Date(Date.now() + ADMIN_IZIN_TTL_MS).toISOString(), auth.session.user.email, `${cek.join(",")} · ${catatan}`, now),
    ]);
  } catch (error) {
    if (perangkatTableMissing(error)) return json({ error: "Fitur ini menunggu pembaruan database (migrasi 0056)." }, { status: 503 });
    throw error;
  }
  await insertAdminLog(env, auth.session.user.email, "IZIN_HP_BARU", target.email, `Izin masuk HP baru 30 menit. Cek: ${cek.join(", ")}. ${catatan}`, "amber").catch(() => undefined);
  await sendWebPushToUser(env, userId, "Admin membuka izin masuk di HP baru", "Berlaku 30 menit. Bukan kamu yang minta? Balas WA admin sekarang.", "/app/keamanan").catch(() => undefined);
  if (env.RESEND_API_KEY) {
    const b = keBahasa(target.bahasa);
    const nama = sapaan(b, target.name);
    const subject = pilihBahasa(
      b,
      "Admin Leosiqra mengizinkan akunmu masuk di HP baru",
      "A Leosiqra admin allowed your account to log in on a new phone",
      "Leosiqra 管理员已允许您的账户在新手机上登录",
    );
    const teks = pilihBahasa(
      b,
      `Halo ${nama},\n\nAtas permintaan yang kami terima, admin mengizinkan akunmu masuk di HP baru tanpa kode email selama 30 menit (sekali pakai).\n\nBukan kamu yang meminta? Segera hubungi admin lewat WhatsApp dan ganti kata sandi.`,
      `Hi ${nama},\n\nFollowing a request we received, an admin allowed your account to log in on a new phone without an email code for 30 minutes (one use only).\n\nDidn't ask for this? Contact the admin on WhatsApp right away and change your password.`,
      `您好，${nama}：\n\n根据我们收到的申请，管理员已允许您的账户在 30 分钟内无需邮件验证码即可在新手机上登录（仅限一次）。\n\n不是您申请的？请立即通过 WhatsApp 联系管理员并更改密码。`,
    );
    const [sapaIzin, isiIzin, bukanKamu] = teks.split("\n\n").map(escapeHtml);
    const html = kerangkaEmail({ bahasa: b, judul: subject, intip: bukanKamu, banner: "kode", isi: judulEmail(subject) + paragraf(sapaIzin) + paragraf(isiIzin) + kotakInfo(`<b>${bukanKamu}</b>`) });
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env.RESEND_FROM || "Leosiqra <no-reply@leosiqra.com>", to: [target.email], subject, html, text: teks }),
    }).catch(() => undefined);
  }
  return json({ ok: true, berlakuSampai: new Date(Date.now() + ADMIN_IZIN_TTL_MS).toISOString() });
}

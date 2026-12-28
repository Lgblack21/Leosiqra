import { type Env } from "../dasar/env";
import { isPromoAuthorized } from "./izin";
import { json, parseJson } from "../dasar/http";
import { constantTimeEqual } from "../dasar/kripto";
import { PROMO_HISTORY_KEY, type PromoHistoryItem } from "./riwayat";
import { PROMO_SLUG_RE, PROMO_RATINGS } from "./tetapan";
import { approvePromoArticle } from "./artikel";
import { setPromoQueueStatus } from "./antrean";
import { nowIso } from "../dasar/umum";

const PROMO_HOOK_URL = "https://membersite-leosiqra.leowendry.workers.dev/api/promo/telegram-hook";

const promoHookToken = async (env: Env) => {
  if (!env.PROMO_SECRET || env.PROMO_SECRET.length < 32) return "";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`tg-hook:${env.PROMO_SECRET}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

export async function ensurePromoWebhook(env: Env, force = false) {
  if (!env.TELEGRAM_BOT_TOKEN) return { ok: false, note: "TELEGRAM_BOT_TOKEN belum diatur" };
  const secretToken = await promoHookToken(env);
  if (!secretToken) return { ok: false, note: "PROMO_SECRET belum diatur / kurang dari 32 karakter" };
  const call = async (method: string, body?: unknown) =>
    (await (
      await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : undefined)
    ).json().catch(() => ({}))) as { ok?: boolean; description?: string; result?: { url?: string; pending_update_count?: number; last_error_message?: string; last_error_date?: number } };
  const info = (await call("getWebhookInfo")).result ?? {};
  const recentError = Boolean(info.last_error_message && info.last_error_date && Date.now() / 1000 - info.last_error_date < 3600);
  if (!force && info.url === PROMO_HOOK_URL && !recentError) return { ok: true, fixed: false, pending: info.pending_update_count ?? 0 };
  const set = await call("setWebhook", { url: PROMO_HOOK_URL, secret_token: secretToken, allowed_updates: ["callback_query", "message"] });
  return { ok: Boolean(set.ok), fixed: true, before: { url: info.url || null, error: info.last_error_message || null }, note: set.description };
}

export async function handlePromoWebhookStatus(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  return json(await ensurePromoWebhook(env, request.method === "POST"));
}

export async function handlePromoTelegramHook(request: Request, env: Env) {
  const expected = await promoHookToken(env);
  const given = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!expected || !constantTimeEqual(given, expected)) return json({ error: "Unauthorized" }, { status: 401 });
  const bucket = env.FILES_BUCKET;
  if (!bucket || !env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return json({ ok: true });

  const update = await parseJson<{
    callback_query?: {
      id: string;
      data?: string;
      from?: { id?: number };
      message?: { message_id?: number; chat?: { id?: number }; reply_markup?: { inline_keyboard?: { text: string; callback_data?: string }[][] } };
    };
    message?: {
      message_id?: number;
      text?: string;
      from?: { id?: number };
      chat?: { id?: number };
      reply_to_message?: { message_id?: number };
    };
  }>(request).catch(() => ({}) as Record<string, never>);
  const owner = String(env.TELEGRAM_CHAT_ID);
  const api = (method: string, body: unknown) =>
    fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  const load = async () => {
    const obj = await bucket.get(PROMO_HISTORY_KEY);
    return (obj ? JSON.parse(await obj.text()) : []) as PromoHistoryItem[];
  };
  const save = (items: PromoHistoryItem[]) =>
    bucket.put(PROMO_HISTORY_KEY, JSON.stringify(items.slice(-365)), {
      httpMetadata: { contentType: "application/json" },
    });

  const cb = update.callback_query;
  if (cb) {
    if (String(cb.from?.id ?? "") !== owner && String(cb.message?.chat?.id ?? "") !== owner) {
      await api("answerCallbackQuery", { callback_query_id: cb.id });
      return json({ ok: true });
    }
    const m = /^r:([A-Za-z0-9_-]{4,40}):([1-3])$/.exec(cb.data ?? "");
    const q = /^q:([A-Za-z0-9_-]{4,40}):([xp])$/.exec(cb.data ?? "");
    if (/^n:/.test(cb.data ?? "")) {
      await api("answerCallbackQuery", { callback_query_id: cb.id });
      return json({ ok: true });
    }
    const art = /^a:([a-z0-9-]{3,50}):([yn])$/.exec(cb.data ?? "");
    let reply = "Rating tidak dikenali.";
    let say = "";
    let kb = (cb.message?.reply_markup?.inline_keyboard ?? []).map((row) => row.map((b) => ({ ...b })));
    let touch = false;
    if (art && PROMO_SLUG_RE.test(art[1])) {
      const r = await approvePromoArticle(env, art[1], art[2] === "y");
      reply = r.text.slice(0, 190);
      say = r.text;
      if (r.label) {
        kb = kb.map((row) => (row.some((b) => b.callback_data?.startsWith("a:")) ? [{ text: r.label as string, callback_data: `n:${art[1]}` }] : row));
        touch = true;
      }
    } else if (q) {
      reply = await setPromoQueueStatus(env, q[1], q[2] === "x" ? "batal" : "sekarang");
      const label = reply.startsWith("⛔") ? "⛔ Posting dibatalkan" : reply.startsWith("🚀") ? "🚀 Akan diposting ±10 menit" : reply.startsWith("Sudah") ? "✅ Sudah terposting" : null;
      if (label) {
        kb = kb.map((row) => (row.some((b) => b.callback_data?.startsWith("q:")) ? [{ text: label, callback_data: `n:${q[1]}` }] : row));
        touch = true;
      }
    } else if (m) {
      const items = await load();
      const item = items.find((it) => it.id === m[1]);
      if (item) {
        item.rating = Number(m[2]);
        item.ratedAt = nowIso();
        await save(items);
        reply = `Tercatat: ${PROMO_RATINGS[item.rating - 1]}. Balas videonya kalau mau kasih catatan.`;
        say = `✅ Rating tersimpan: ${PROMO_RATINGS[item.rating - 1]}\nTim konten memakai ini untuk video besok. Mau kasih catatan? Balas video ini dengan teks.`;
        kb = kb.map((row) => row.map((b) => {
          const mm = /^r:[A-Za-z0-9_-]{4,40}:([1-3])$/.exec(b.callback_data ?? "");
          return mm ? { ...b, text: (mm[1] === m[2] ? "✅ " : "") + PROMO_RATINGS[Number(mm[1]) - 1] } : b;
        }));
        touch = true;
      } else {
        reply = "Video ini tidak ada di riwayat.";
      }
    }
    if (!say) say = reply;
    await api("answerCallbackQuery", { callback_query_id: cb.id, text: reply.slice(0, 190), show_alert: Boolean(q) });
    if (say && cb.message?.message_id) await api("sendMessage", { chat_id: owner, text: say, reply_to_message_id: cb.message.message_id }).catch(() => undefined);
    const msgId = cb.message?.message_id;
    if (touch && msgId && kb.length) await api("editMessageReplyMarkup", { chat_id: owner, message_id: msgId, reply_markup: { inline_keyboard: kb } }).catch(() => undefined);
    return json({ ok: true });
  }

  const msg = update.message;
  const replyTo = msg?.reply_to_message?.message_id;
  const text = (msg?.text ?? "").trim();
  if (msg && replyTo && text && String(msg.chat?.id ?? "") === owner && !text.startsWith("/")) {
    const items = await load();
    const item = items.find((it) => it.tgMessageId === replyTo);
    if (item) {
      item.note = [item.note, text.slice(0, 500)].filter(Boolean).join(" | ").slice(-1000);
      await save(items);
      await api("sendMessage", { chat_id: owner, text: "📝 Catatan disimpan, dipakai tim konten besok.", reply_to_message_id: msg.message_id });
    }
  }
  return json({ ok: true });
}

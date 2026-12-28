import { type Env } from "../dasar/env";
import { isPromoAuthorized } from "./izin";
import { json } from "../dasar/http";
import { promoTelegramEnabled, promoDiscordEnabled } from "../notifikasi/telegram";
import { promoDiscordForward } from "./discord";
import { PROMO_MAX_VIDEO_BYTES } from "./media";
import { PROMO_ID_RE, PROMO_RATINGS, PROMO_SLUG_RE } from "./tetapan";
import { promoPostingEnabled } from "./antrean";
import { PROMO_REPO_URL } from "./artikel";

export async function handlePromoTelegram(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const tgOn = promoTelegramEnabled(env);
  const dcOn = promoDiscordEnabled(env);
  if (!tgOn && !dcOn) return json({ error: "Telegram/Discord belum dikonfigurasi." }, { status: 503 });
  const form = await request.formData().catch(() => null);
  if (!form) return json({ error: "Form tidak valid." }, { status: 400 });
  let discord: { ok: boolean; channel?: string; error?: string } | null = null;
  if (dcOn) {
    discord = await promoDiscordForward(env, form).catch((err: unknown) => ({ ok: false, error: String(err instanceof Error ? err.message : err).slice(0, 200) }));
    if (!discord.ok) console.error("Discord forward gagal:", discord.error);
  }
  if (!tgOn) {
    return discord?.ok ? json({ ok: true, discord }) : json({ error: `Discord gagal: ${discord?.error ?? "?"}`, discord }, { status: 502 });
  }
  const text = String(form.get("text") ?? "").slice(0, 4000);
  const video = form.get("video");
  const image = form.get("image");
  const api = (method: string) => `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`;
  const telegramError = async (res: Response) => {
    const body = (await res.json().catch(() => ({}))) as { description?: string };
    return json({ error: `Telegram ${res.status}: ${body.description ?? "gagal"}` }, { status: 502 });
  };

  const id = String(form.get("id") ?? "");
  let messageId: number | undefined;

  if (video instanceof File) {
    if (video.size > PROMO_MAX_VIDEO_BYTES) return json({ error: "Video terlalu besar." }, { status: 413 });
    const out = new FormData();
    out.append("chat_id", String(env.TELEGRAM_CHAT_ID));
    out.append("supports_streaming", "true");
    if (PROMO_ID_RE.test(id)) {
      const rows = [PROMO_RATINGS.map((label, n) => ({ text: label, callback_data: `r:${id}:${n + 1}` }))];
      const on = promoPostingEnabled(env);
      if (form.get("schedule") === "1" && (on.ig || on.yt || on.fb || on.th)) {
        rows.push([
          { text: "⛔ Batal posting", callback_data: `q:${id}:x` },
          { text: "🚀 Posting sekarang", callback_data: `q:${id}:p` },
        ]);
      }
      out.append("reply_markup", JSON.stringify({ inline_keyboard: rows }));
    }
    for (const key of ["width", "height", "duration"]) {
      const v = form.get(key);
      if (typeof v === "string" && /^\d{1,5}$/.test(v)) out.append(key, v);
    }
    out.append("caption", String(form.get("caption") ?? "").slice(0, 1000));
    out.append("video", video, "leosiqra-promo.mp4");
    const thumb = form.get("thumbnail");
    if (thumb instanceof File && thumb.size < 2 * 1024 * 1024) out.append("thumbnail", thumb, "cover.jpg");
    const res = await fetch(api("sendVideo"), { method: "POST", body: out });
    if (!res.ok) return telegramError(res);
    const sent = (await res.json().catch(() => ({}))) as { result?: { message_id?: number } };
    messageId = sent.result?.message_id;
  }
  if (image instanceof File) {
    if (image.size > 10 * 1024 * 1024) return json({ error: "Gambar terlalu besar." }, { status: 413 });
    const out = new FormData();
    out.append("chat_id", env.TELEGRAM_CHAT_ID as string);
    out.append("caption", String(form.get("caption") ?? "").slice(0, 1000));
    out.append("photo", image, "gambar-promo.png");
    const res = await fetch(api("sendPhoto"), { method: "POST", body: out });
    if (!res.ok) return telegramError(res);
    const sent = (await res.json().catch(() => ({}))) as { result?: { message_id?: number } };
    messageId = messageId ?? sent.result?.message_id;
  }
  if (text) {
    const article = String(form.get("article") ?? "");
    const link = String(form.get("link") ?? "");
    let markup: unknown;
    if (PROMO_SLUG_RE.test(article)) {
      const rows: unknown[][] = [];
      if (link.startsWith(PROMO_REPO_URL + "/")) rows.push([{ text: "📖 Baca draf lengkap", url: link }]);
      rows.push([
        { text: "✅ Terbitkan", callback_data: `a:${article}:y` },
        { text: "❌ Tolak", callback_data: `a:${article}:n` },
      ]);
      markup = { inline_keyboard: rows };
    }
    const res = await fetch(api("sendMessage"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, parse_mode: "HTML", reply_markup: markup }),
    });
    if (!res.ok) return telegramError(res);
  }
  return json({ ok: true, messageId, discord });
}

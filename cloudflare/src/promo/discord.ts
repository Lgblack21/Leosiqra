import { type Env } from "../dasar/env";
import {
  discordChannels,
  type DiscordChannelKey,
  DISCORD_CHANNEL_KEYS,
  telegramHtmlToDiscord,
  discordPost,
  discordChunks,
} from "../notifikasi/telegram";
import { PROMO_SLUG_RE, PROMO_ID_RE, PROMO_RATINGS } from "./tetapan";
import { promoPostingEnabled } from "./antrean";
import { PROMO_REPO_URL } from "./artikel";

const DISCORD_MAX_FILE = 10 * 1024 * 1024 - 64 * 1024;
type DiscordButton = { type: 2; style: number; label?: string; custom_id?: string; url?: string; disabled?: boolean };
export type DiscordRow = { type: 1; components: DiscordButton[] };
export const discordButton = (label: string, custom_id: string, style = 2): DiscordButton => ({ type: 2, style, label: label.slice(0, 80), custom_id });
export const discordRow = (...components: DiscordButton[]): DiscordRow => ({ type: 1, components });

export async function promoDiscordForward(env: Env, form: FormData) {
  const ch = discordChannels(env);
  const text = String(form.get("text") ?? "").slice(0, 4000);
  const video = form.get("video");
  const image = form.get("image");
  const id = String(form.get("id") ?? "");
  const article = String(form.get("article") ?? "");
  const link = String(form.get("link") ?? "");
  const want = String(form.get("channel") ?? "") as DiscordChannelKey;
  const key: DiscordChannelKey = DISCORD_CHANNEL_KEYS.includes(want)
    ? want
    : video instanceof File
      ? "video"
      : image instanceof File
        ? "gambar"
        : PROMO_SLUG_RE.test(article)
          ? "artikel"
          : /^(⚠️|❌|🚨)/u.test(text.trim())
            ? "peringatan"
            : "laporan";
  const channelId = ch[key] ?? ch.laporan;
  if (!channelId) throw new Error("channel Discord belum diatur");

  const media = video instanceof File ? video : image instanceof File ? image : null;
  if (media) {
    const caption = telegramHtmlToDiscord(String(form.get("caption") ?? "")).slice(0, 1800);
    const rows: DiscordRow[] = [];
    if (PROMO_ID_RE.test(id)) {
      rows.push(discordRow(...PROMO_RATINGS.map((label, n) => discordButton(label, `r:${id}:${n + 1}`))));
      const second = [discordButton("📝 Catatan", `c:${id}`)];
      const on = promoPostingEnabled(env);
      if (video instanceof File && form.get("schedule") === "1" && (on.ig || on.yt || on.fb || on.th)) {
        second.push(discordButton("⛔ Batal posting", `q:${id}:x`, 4), discordButton("🚀 Posting sekarang", `q:${id}:p`, 3));
      }
      rows.push(discordRow(...second));
    }
    const name = video instanceof File ? "leosiqra-promo.mp4" : /\.(png|jpe?g|webp)$/i.test(media.name) ? media.name : "gambar-promo.png";
    if (media.size <= DISCORD_MAX_FILE) {
      await discordPost(env, channelId, { content: caption, components: rows }, { blob: media, name });
    } else {
      await discordPost(env, channelId, {
        content: `${caption}\n\n_(${video instanceof File ? "Video" : "Gambar"} ${(media.size / 1048576).toFixed(1)} MB, melewati batas unggah Discord 10 MB — file tetap ada di antrean posting.)_`.slice(0, 1990),
        components: rows,
      });
    }
  }
  if (text) {
    const parts = discordChunks(telegramHtmlToDiscord(text));
    for (let i = 0; i < parts.length; i++) {
      const last = i === parts.length - 1;
      const rows: DiscordRow[] = [];
      if (last && PROMO_SLUG_RE.test(article)) {
        if (link.startsWith(PROMO_REPO_URL + "/")) rows.push(discordRow({ type: 2, style: 5, label: "📖 Baca draf lengkap", url: link }));
        rows.push(discordRow(discordButton("✅ Terbitkan", `a:${article}:y`, 3), discordButton("❌ Tolak", `a:${article}:n`, 4)));
      }
      await discordPost(env, channelId, { content: parts[i], components: rows });
    }
  }
  return { ok: true, channel: key };
}

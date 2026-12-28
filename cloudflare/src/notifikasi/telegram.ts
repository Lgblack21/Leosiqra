import { type Env } from "../dasar/env";

export const sendTelegramNotification = async (env: Env, message: string) => {
  await discordNotify(env, "admin", telegramHtmlToDiscord(message));
  if (!promoTelegramEnabled(env)) return;
  try {
    await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: "HTML",
      }),
    });
  } catch (err) {
    console.error("Gagal mengirim notifikasi Telegram:", err);
  }
};

export const DISCORD_API = "https://discord.com/api/v10";
export const DISCORD_CHANNEL_KEYS = ["video", "gambar", "artikel", "dev", "deploy", "laporan", "peringatan", "admin"] as const;
export type DiscordChannelKey = (typeof DISCORD_CHANNEL_KEYS)[number];

export const discordChannels = (env: Env): Partial<Record<DiscordChannelKey, string>> => {
  try {
    const parsed = JSON.parse(env.DISCORD_CHANNELS ?? "{}") as Record<string, unknown>;
    const out: Partial<Record<DiscordChannelKey, string>> = {};
    for (const k of DISCORD_CHANNEL_KEYS) if (typeof parsed[k] === "string" && /^\d{5,25}$/.test(parsed[k] as string)) out[k] = parsed[k] as string;
    return out;
  } catch {
    return {};
  }
};

export const promoDiscordEnabled = (env: Env) => Boolean(env.DISCORD_BOT_TOKEN && discordChannels(env).laporan);
export const promoTelegramEnabled = (env: Env) => Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) && env.NOTIFY_TELEGRAM !== "0";

export const telegramHtmlToDiscord = (s: string) =>
  s
    .replace(/<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)")
    .replace(/<\/?(b|strong)>/gi, "**")
    .replace(/<\/?(i|em)>/gi, "*")
    .replace(/<\/?code>/gi, "`")
    .replace(/<\/?pre>/gi, "```")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

export const discordChunks = (text: string, max = 1900) => {
  const out: string[] = [];
  let rest = text;
  while (rest.length > max) {
    let cut = rest.lastIndexOf("\n", max);
    if (cut < max / 2) cut = max;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^\n/, "");
  }
  if (rest.trim()) out.push(rest);
  return out;
};

export const discordPost = async (env: Env, channelId: string, payload: Record<string, unknown>, file?: { blob: Blob; name: string }) => {
  const url = `${DISCORD_API}/channels/${channelId}/messages`;
  const auth = { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` };
  const body = { allowed_mentions: { parse: [] as string[] }, ...payload };
  let res: Response;
  if (file) {
    const fd = new FormData();
    fd.append("payload_json", JSON.stringify({ ...body, attachments: [{ id: 0, filename: file.name }] }));
    fd.append("files[0]", file.blob, file.name);
    res = await fetch(url, { method: "POST", headers: auth, body: fd });
  } else {
    res = await fetch(url, { method: "POST", headers: { ...auth, "content-type": "application/json" }, body: JSON.stringify(body) });
  }
  if (!res.ok) throw new Error(`Discord ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
  return (await res.json().catch(() => ({}))) as { id?: string };
};

export const discordNotify = async (env: Env, key: DiscordChannelKey, text: string) => {
  if (!promoDiscordEnabled(env)) return;
  const ch = discordChannels(env);
  const channelId = ch[key] ?? ch.laporan;
  if (!channelId) return;
  try {
    for (const part of discordChunks(text)) await discordPost(env, channelId, { content: part });
  } catch (err) {
    console.error("Gagal mengirim notifikasi Discord:", err);
  }
};

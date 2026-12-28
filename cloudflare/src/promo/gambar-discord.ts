import { type Env } from "../dasar/env";
import { DISCORD_API, discordPost, promoDiscordEnabled, discordChannels } from "../notifikasi/telegram";
import { type DiscordRow } from "./discord";
import { loadPromoQueue } from "./simpanan-antrean";
import { PROMO_REPO } from "./artikel";

const PROMO_GAMBAR_STATE_KEY = "promo/discord-gambar.json";
type PromoGambarState = { after?: string; owner?: string; lock?: number; hintAt?: number };

type DiscordMessage = {
  id: string;
  content?: string;
  author?: { id?: string; bot?: boolean };
  attachments?: { url?: string; content_type?: string; size?: number; filename?: string }[];
  embeds?: unknown[];
  type?: number;
};

const discordGet = async <T>(env: Env, path: string): Promise<T> => {
  const res = await fetch(`${DISCORD_API}${path}`, { headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` } });
  if (!res.ok) throw new Error(`Discord ${res.status}: ${(await res.text().catch(() => "")).slice(0, 160)}`);
  return (await res.json()) as T;
};

export const discordReply = (env: Env, channelId: string, messageId: string, content: string, components: DiscordRow[] = []) =>
  discordPost(env, channelId, { content: content.slice(0, 1990), components, message_reference: { message_id: messageId, fail_if_not_exists: false } });

const loadGambarState = async (env: Env) => {
  const obj = await env.FILES_BUCKET?.get(PROMO_GAMBAR_STATE_KEY);
  return (obj ? JSON.parse(await obj.text()) : {}) as PromoGambarState;
};

const saveGambarState = (env: Env, st: PromoGambarState) =>
  env.FILES_BUCKET?.put(PROMO_GAMBAR_STATE_KEY, JSON.stringify(st), { httpMetadata: { contentType: "application/json" } });

const DISCORD_CDN_RE = /^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\/attachments\//;

async function mulaiGambarDiscord(env: Env, msg: DiscordMessage, channelId: string) {
  const att = (msg.attachments ?? []).find((a) => /^image\/(png|jpe?g|webp)$/i.test(a.content_type ?? "") || /\.(png|jpe?g|webp)$/i.test(a.filename ?? ""));
  if (!att?.url || !DISCORD_CDN_RE.test(att.url)) {
    await discordReply(env, channelId, msg.id, "⚠️ Formatnya belum bisa: kirim gambar **PNG, JPG, atau WEBP** (maks 8 MB).");
    return;
  }
  if ((att.size ?? 0) > 8 * 1024 * 1024) {
    await discordReply(env, channelId, msg.id, "⚠️ Gambarnya lebih dari 8 MB. Kecilkan dulu lalu kirim ulang.");
    return;
  }
  const id = `g-${msg.id}`;
  if ((await loadPromoQueue(env)).some((x) => x.id === id)) return;
  if (!env.GITHUB_DISPATCH_TOKEN) {
    await discordReply(env, channelId, msg.id, "⚠️ GITHUB_DISPATCH_TOKEN belum dipasang di Worker, jadi gambar belum bisa diproses otomatis.");
    return;
  }
  const res = await fetch(`https://api.github.com/repos/${PROMO_REPO}/actions/workflows/gambar-promo.yml/dispatches`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.GITHUB_DISPATCH_TOKEN}`, accept: "application/vnd.github+json", "user-agent": "leosiqra-worker", "x-github-api-version": "2022-11-28", "content-type": "application/json" },
    body: JSON.stringify({ ref: "main", inputs: { id, url: att.url, channel: channelId, pesan: msg.id, arahan: String(msg.content ?? "").slice(0, 500) } }),
  }).catch(() => null);
  if (!res || res.status !== 204) {
    await discordReply(env, channelId, msg.id, `⚠️ Gagal memulai pemrosesan gambar (GitHub ${res?.status ?? "tidak terjangkau"}). Kirim ulang gambarnya sebentar lagi.`);
    return;
  }
  await discordReply(env, channelId, msg.id, "⏳ Gambar diterima. Sedang disiapkan untuk feed, dianalisis, dan dibuatkan caption (±1–2 menit).");
}

export async function pollDiscordGambar(env: Env) {
  if (!promoDiscordEnabled(env) || !env.FILES_BUCKET) return;
  const channelId = discordChannels(env).gambar;
  if (!channelId) return;
  const st = await loadGambarState(env);
  if (st.lock && Date.now() - st.lock < 2 * 60e3) return;
  if (!st.after) {
    const last = await discordGet<DiscordMessage[]>(env, `/channels/${channelId}/messages?limit=1`);
    st.after = last[0]?.id ?? "0";
    await saveGambarState(env, st);
    return;
  }
  const baru = await discordGet<DiscordMessage[]>(env, `/channels/${channelId}/messages?after=${st.after}&limit=20`);
  if (!baru.length) return;
  baru.sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
  if (!st.owner && env.DISCORD_GUILD_ID) st.owner = (await discordGet<{ owner_id?: string }>(env, `/guilds/${env.DISCORD_GUILD_ID}`)).owner_id;
  const boleh = new Set([st.owner, ...(env.DISCORD_OWNER_IDS ?? "").split(",").map((s) => s.trim())].filter(Boolean) as string[]);
  st.lock = Date.now();
  st.after = baru[baru.length - 1].id;
  await saveGambarState(env, st);
  try {
    for (const msg of baru) {
      if (msg.author?.bot || !boleh.has(msg.author?.id ?? "")) continue;
      const kosong = !msg.content && !(msg.attachments ?? []).length && !(msg.embeds ?? []).length && (msg.type ?? 0) === 0;
      if (kosong) {
        if (!st.hintAt || Date.now() - st.hintAt > 6 * 3600e3) {
          st.hintAt = Date.now();
          await discordReply(env, channelId, msg.id, "⚠️ Gambarnya tidak terbaca oleh bot. Nyalakan **Message Content Intent**: discord.com/developers → Leosiqra Developer → Bot → Privileged Gateway Intents, lalu kirim ulang gambarnya.").catch(() => null);
        }
        continue;
      }
      if (!(msg.attachments ?? []).length) continue;
      await mulaiGambarDiscord(env, msg, channelId);
    }
  } finally {
    st.lock = undefined;
    await saveGambarState(env, st);
  }
}

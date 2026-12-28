import { type Env } from "../dasar/env";
import { ensurePromoWebhook } from "./webhook-telegram";
import { promoPostingEnabled } from "./antrean";
import { akunThreads, stepThreads } from "../threads";
import { promoTelegram, promoTelegramOnly } from "./kabar-tim";
import { type PromoQueueItem, loadPromoQueue, type PromoPlatformState, savePromoQueue } from "./simpanan-antrean";
import { promoMediaUrl, promoImageUrl } from "./media";
import { stepInstagram } from "./instagram";
import { stepYoutube } from "./youtube";
import { stepFacebook } from "./facebook";
import { promoDiscordEnabled, promoTelegramEnabled } from "../notifikasi/telegram";
import { discordReply } from "./gambar-discord";
import { collectPromoMetrics } from "./metrik";

const PROMO_QUEUE_LOCK_KEY = "promo/queue.lock";

export async function processPromoQueue(env: Env) {
  const bucket = env.FILES_BUCKET;
  if (bucket) {
    const lock = await bucket.get(PROMO_QUEUE_LOCK_KEY);
    if (lock && Date.now() - Number(await lock.text()) < 5 * 60e3) return;
    await bucket.put(PROMO_QUEUE_LOCK_KEY, String(Date.now()));
  }
  try {
    await processPromoQueueInner(env);
  } finally {
    await bucket?.delete(PROMO_QUEUE_LOCK_KEY);
  }
}

async function processPromoQueueInner(env: Env) {
  await ensurePromoWebhook(env).catch((error) => console.error("webhook Telegram:", error));
  if (!env.FILES_BUCKET) return;
  const on = promoPostingEnabled(env);
  const threads = await akunThreads(env, (teks) => promoTelegram(env, teks)).catch((error) => {
    console.error("token Threads:", error);
    return null;
  });
  const stepTh = async (e: Env, item: PromoQueueItem) => {
    const st = (item.th ??= {});
    if (item.jenis !== "gambar") return stepThreads(threads, st, () => promoMediaUrl(e, item.id), item.caption);
    const url = () => promoImageUrl(e, item.id);
    await stepThreads(threads, st, url, item.caption, "IMAGE");
    for (let i = 0; i < 3 && !st.id && st.container; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      await stepThreads(threads, st, url, item.caption, "IMAGE");
    }
  };
  const items = await loadPromoQueue(env);
  let changed = false;
  for (const item of items) {
    if (item.status !== "terjadwal" || Date.parse(item.postAt) > Date.now()) continue;
    const gambar = item.jenis === "gambar";
    const ytOn = on.yt && !gambar;
    for (const [name, enabled, step] of [["ig", on.ig, stepInstagram], ["yt", ytOn, stepYoutube], ["fb", on.fb, stepFacebook], ["th", on.th, stepTh]] as const) {
      if (!enabled) continue;
      const st = (item[name] ??= {});
      if (st.id || (st.tries ?? 0) >= 3) continue;
      try {
        await step(env, item);
        st.error = undefined;
      } catch (error) {
        st.tries = (st.tries ?? 0) + 1;
        st.error = String(error instanceof Error ? error.message : error).slice(0, 200);
        if (name !== "yt" && name !== "th") st.container = undefined;
      }
      changed = true;
    }
    const states = [on.ig ? item.ig : null, ytOn ? item.yt : null, on.fb ? item.fb : null, on.th ? item.th : null].filter(Boolean) as PromoPlatformState[];
    const finished = states.every((s) => s.id || (s.tries ?? 0) >= 3);
    if (states.length && finished) {
      item.status = states.some((s) => s.id) ? "terposting" : "gagal";
      changed = true;
      const apa = gambar ? "Gambar" : "Video";
      const lines = [
        item.status === "terposting" ? `✅ ${apa} promo terposting: "${item.title}"` : `⚠️ Posting ${apa.toLowerCase()} "${item.title}" gagal`,
        on.ig ? `Instagram: ${item.ig?.url || item.ig?.error || "-"}` : "",
        ytOn ? `YouTube: ${item.yt?.url || item.yt?.error || "-"}` : "",
        on.fb ? `Facebook: ${item.fb?.url || item.fb?.error || "-"}` : "",
        on.th ? `Threads: ${item.th?.url || item.th?.error || "-"}` : "",
      ].filter(Boolean);
      if (gambar && item.discord && promoDiscordEnabled(env)) {
        await discordReply(env, item.discord.channel, item.discord.message, lines.join("\n")).catch((error) => console.error("balas Discord:", error));
        if (promoTelegramEnabled(env)) await promoTelegramOnly(env, lines.join("\n"));
      } else {
        await promoTelegram(env, lines.join("\n"));
      }
    }
  }
  const wibHour = new Date(Date.now() + 7 * 3600e3).getUTCHours();
  const wibMin = new Date().getUTCMinutes();
  if (wibHour === 7 && wibMin < 10) {
    await collectPromoMetrics(env, items);
    changed = true;
  }
  if (changed) await savePromoQueue(env, items);
}

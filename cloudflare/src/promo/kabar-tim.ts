import { type Env } from "../dasar/env";
import { promoTelegramEnabled, discordNotify } from "../notifikasi/telegram";

export const promoTelegramOnly = (env: Env, text: string) =>
  fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
  }).catch(() => null);

export const promoTelegram = async (env: Env, text: string) => {
  const tg = promoTelegramEnabled(env)
    ? fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
      }).catch(() => null)
    : Promise.resolve(null);
  const [res] = await Promise.all([tg, discordNotify(env, /^(⚠️|❌|🚨)/u.test(text.trim()) ? "peringatan" : "laporan", text)]);
  return res;
};

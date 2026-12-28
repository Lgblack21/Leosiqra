import { type Env } from "../dasar/env";
import { type PesanEmail, terimaEmail } from "../email-masuk";
import { izinKurang } from "../izin";
import { aiExtractTransaction, aiSaysNotTransaction } from "../ai/baca-transaksi";
import { sendWebPushToUser } from "../notifikasi/push";

const htmlToText = (html: string) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();

export const terimaEmailMasuk = (env: Env, pesan: PesanEmail) =>
  terimaEmail(env.DB, pesan, {
    htmlKeTeks: htmlToText,
    bacaAi: async (userId, teks) => {
      if (await izinKurang(env.DB, userId, ["ai"])) return { ok: false, bukanTransaksi: false };
      const ai = await aiExtractTransaction(env, userId, { text: teks });
      return ai.ok ? ai : { ok: false, bukanTransaksi: aiSaysNotTransaction(ai) };
    },
    kabari: async (userId, judul, isi, url) => {
      await sendWebPushToUser(env, userId, judul, isi, url).catch((error) => console.error("Kabar email masuk:", error instanceof Error ? error.message : error));
    },
  });

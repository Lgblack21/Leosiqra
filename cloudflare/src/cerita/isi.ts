import { type Env } from "../dasar/env";

export const STORY_TEXT_MAX = 500;
export const STORY_PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const storiesTableMissing = (e: unknown) => e instanceof Error && /no such table: stories/i.test(e.message);

export const storyDaySummary = async (env: Env, userId: string, date: string) => {
  const tx = await env.DB.prepare(
    `SELECT COALESCE(SUM(CASE WHEN type = 'pengeluaran' THEN COALESCE(amount_idr, amount) ELSE 0 END), 0) AS out_total,
            COALESCE(SUM(CASE WHEN type = 'pemasukan' THEN COALESCE(amount_idr, amount) ELSE 0 END), 0) AS in_total,
            COUNT(CASE WHEN type IN ('pengeluaran', 'pemasukan') THEN 1 END) AS n
       FROM transactions WHERE user_id = ? AND substr(date, 1, 10) = ?`
  ).bind(userId, date).first<{ out_total: number; in_total: number; n: number }>();
  let focusSec = 0;
  try {
    const f = await env.DB.prepare("SELECT COALESCE(SUM(focus_sec), 0) AS s FROM focus_sessions WHERE user_id = ? AND date = ?").bind(userId, date).first<{ s: number }>();
    focusSec = Number(f?.s) || 0;
  } catch {  }
  return { out: Math.round(Number(tx?.out_total) || 0), in: Math.round(Number(tx?.in_total) || 0), count: Number(tx?.n) || 0, focusSec };
};

export const STORY_STYLES: Record<string, string> = {
  anime: "gaya anime: garis bersih, mata ekspresif, warna cerah lembut, shading cel",
  kartun: "gaya kartun 3D yang lucu dan lembut, bentuk membulat, pencahayaan studio hangat",
  chibi: "gaya chibi imut: kepala besar, badan kecil, ekspresi menggemaskan, warna pastel",
  catair: "gaya lukisan cat air lembut, sapuan kuas tipis, warna pastel transparan",
};

const STORY_MOOD_WORD = ["", "sedih", "capek", "biasa saja", "senang", "luar biasa senang"];

export const storyImagePrompt = (text: string, mood: number | null, style: string, fromPhoto: boolean) =>
  [
    fromPhoto
      ? `Ubah FOTO yang dilampirkan menjadi SATU ilustrasi ${STORY_STYLES[style] ?? STORY_STYLES.anime}. Pertahankan komposisi, pose, pakaian, rambut, dan suasana foto; orang di foto tetap dikenali sebagai dirinya sendiri tapi digambar ulang sebagai ilustrasi.`
      : `Buat SATU ilustrasi buku harian ${STORY_STYLES[style] ?? STORY_STYLES.anime}, latar sederhana, tokoh orang biasa (bukan orang terkenal) atau benda/suasana dari cerita.`,
    "JANGAN tambahkan teks, huruf, angka, logo, watermark, atau tanda tangan. Aman untuk semua umur.",
    mood ? `Suasana hati hari ini: ${STORY_MOOD_WORD[mood]}.` : "",
    text ? `Cerita hari ini (Bahasa Indonesia), pakai untuk suasana/latar: """${text.slice(0, STORY_TEXT_MAX)}"""` : "",
  ].filter(Boolean).join("\n");

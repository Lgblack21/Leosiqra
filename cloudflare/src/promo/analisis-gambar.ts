import { type Env } from "../dasar/env";
import { getOpenRouterKey } from "../ai/openrouter";
import { FEATURES as PROMO_FEATURES, OFFER as PROMO_OFFER, HANDLES as PROMO_HANDLES } from "../../../promo/content.mjs";

type AnalisisGambar = { isi: string; teks: string; masalah: string[]; aman: boolean; judul: string; caption: string; hashtags: string[] };
const HASHTAG_RE = /^#[a-z0-9_]{2,40}$/;

export async function analisisGambarPromo(env: Env, imageUrl: string, arahan: string): Promise<AnalisisGambar> {
  const keyInfo = await getOpenRouterKey(env);
  if (!keyInfo) throw new Error("API key OpenRouter belum diatur");
  const fakta = PROMO_FEATURES.map((f) => `- ${f.name}: ${f.fact}`).join("\n");
  const system = [
    "Kamu tim konten Leosiqra, aplikasi pencatat keuangan pribadi berbahasa Indonesia. Kamu menerima satu gambar promo buatan pemilik.",
    "Tugas: (1) analisis gambar, (2) cek apakah aman diposting, (3) tulis caption Instagram/Facebook/Threads.",
    "",
    "FAKTA RESMI (satu-satunya klaim yang boleh ada, di gambar maupun caption):",
    fakta,
    `- Penawaran: ${PROMO_OFFER}`,
    `- Akun: Instagram ${PROMO_HANDLES.instagram}, YouTube ${PROMO_HANDLES.youtube}, situs ${PROMO_HANDLES.site}`,
    "",
    "Masukkan ke `masalah` (aman=false) kalau ada: tulisan di gambar yang salah ketik/rusak/tidak terbaca (termasuk nama 'Leosiqra' yang salah);",
    "klaim fitur, harga, angka, jumlah pengguna, testimoni, atau penghargaan yang TIDAK ada di fakta resmi; logo/nama merek lain",
    "(bank, e-wallet, toko, aplikasi lain, merek perangkat yang jelas); wajah orang terkenal; konten SARA/politik/dewasa/menyesatkan;",
    "janji hasil keuangan pasti. Logo Leosiqra yang bentuknya jelas beda dari huruf 'L' biru juga masalah. Gambar yang aman → masalah [].",
    "",
    "Caption: bahasa Indonesia santai dan sopan, 1–3 kalimat (maks 300 huruf), baris pertama hook spesifik yang bikin berhenti scroll,",
    "tutup dengan ajakan simpan/komentar. Terdengar seperti orang, bukan iklan: hindari 'Yuk', 'Kini', 'Solusi', 'Tingkatkan', 'Dengan Leosiqra, kamu bisa',",
    "tanda pisah panjang, dan tumpukan emoji (maks 2). Jangan tulis hashtag di caption, jangan tulis link. hashtags: 5–8, huruf kecil, termasuk #leosiqra.",
    "",
    'Jawab HANYA JSON: {"isi":"1 kalimat isi gambar","teks":"semua tulisan yang terbaca di gambar","masalah":["…"],"aman":true,"judul":"maks 60 huruf","caption":"…","hashtags":["#leosiqra","…"]}',
  ].join("\n");
  const user = `Arahan pemilik untuk gambar ini: ${arahan.trim() ? arahan.trim().slice(0, 500) : "(tidak ada)"}`;
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${keyInfo.key}`, "content-type": "application/json", "x-title": "Leosiqra Promo" },
    body: JSON.stringify({
      model: env.PROMO_VISION_MODEL || "anthropic/claude-haiku-5.5",
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        {
          role: "user",
          content: [
            { type: "text", text: user },
            { type: "image_url", image_url: { url: imageUrl } },
          ],
        },
      ],
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { choices?: { message?: { content?: string } }[]; error?: { message?: string } };
  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${String(data.error?.message ?? "").slice(0, 160)}`);
  const raw = String(data.choices?.[0]?.message?.content ?? "");
  let p: Partial<AnalisisGambar> & { hashtags?: unknown; masalah?: unknown };
  try {
    p = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new Error("jawaban analisis bukan JSON");
  }
  const masalah = (Array.isArray(p.masalah) ? p.masalah : []).map((m) => String(m).slice(0, 200)).filter(Boolean).slice(0, 8);
  const tags = [...new Set((Array.isArray(p.hashtags) ? p.hashtags : []).map((t) => String(t).trim().toLowerCase()).filter((t) => HASHTAG_RE.test(t)))];
  if (!tags.includes("#leosiqra")) tags.unshift("#leosiqra");
  const caption = String(p.caption ?? "").replace(/#[^\s]+/g, "").trim().slice(0, 600);
  if (!caption) masalah.push("AI tidak menghasilkan caption");
  return {
    isi: String(p.isi ?? "").slice(0, 300),
    teks: String(p.teks ?? "").slice(0, 600),
    masalah,
    aman: p.aman === true && masalah.length === 0,
    judul: String(p.judul ?? "").slice(0, 60) || "Gambar promo",
    caption,
    hashtags: tags.slice(0, 8),
  };
}

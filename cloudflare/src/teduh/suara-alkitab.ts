import { type Env } from "../dasar/env";
import { json } from "../dasar/http";
import { Buffer } from "node:buffer";

const TTS_DEFAULT_VOICE = "id-ID-Chirp3-HD-Charon";

const ttsUcapan = (t: string) =>
  t
    .replace(/\bALLAH\b|\bAllah\b/g, "Alah")
    .replace(/\b([A-Z])([A-Z]{2,})\b/g, (_, a: string, b: string) => a + b.toLowerCase())
    .replace(/\s+/g, " ")
    .trim();

export const ttsBulan = () => new Date(Date.now() - 8 * 3600_000).toISOString().slice(0, 7);

async function ttsReserve(bucket: R2Bucket, chars: number, limit: number) {
  const key = `alkitab-suara/kuota/${ttsBulan()}.json`;
  for (let i = 0; i < 6; i++) {
    const obj = await bucket.get(key);
    const used = obj ? Number(((await obj.json()) as { chars?: number }).chars) || 0 : 0;
    if (used + chars > limit) return false;
    const body = JSON.stringify({ chars: used + chars });
    const put = obj
      ? await bucket.put(key, body, { onlyIf: { etagMatches: obj.etag } })
      : await bucket.put(key, body, { httpMetadata: { contentType: "application/json" } });
    if (put) return true;
  }
  return false;
}

export const ttsVoice = (env: Env) =>
  /^[a-z]{2}-[A-Z]{2}-[A-Za-z0-9-]{3,40}$/.test(env.ALKITAB_TTS_VOICE ?? "") ? env.ALKITAB_TTS_VOICE! : TTS_DEFAULT_VOICE;

export const ttsKey = (voice: string, kitab: string, pasal: number, ayat: number) =>
  `alkitab-suara/v1/${voice}/${kitab.toLowerCase()}/${pasal}/${ayat}.mp3`;

export const TTS_GRATIS = 1_000_000;
export const TTS_SETELAN_KEY = "alkitab-suara/setelan.json";

export async function ttsLimit(env: Env, bucket: R2Bucket) {
  const obj = await bucket.get(TTS_SETELAN_KEY);
  const tower = obj ? Number(((await obj.json()) as { batas?: number }).batas) : NaN;
  const raw = Number.isFinite(tower) ? tower : Number(env.ALKITAB_TTS_MONTHLY_CHARS) || 900_000;
  return Math.max(0, Math.min(Math.floor(raw), TTS_GRATIS));
}

export async function ttsSynth(env: Env, bucket: R2Bucket, voice: string, key: string, rawText: string, limit: number) {
  const text = ttsUcapan(rawText);
  if (!text || text.length > 2000) return "lewati" as const;
  if (!(await ttsReserve(bucket, text.length, limit))) return "kuota" as const;
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(env.GOOGLE_TTS_API_KEY!)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: voice.slice(0, 5), name: voice },
      audioConfig: { audioEncoding: "MP3" },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    console.error("Google TTS:", res.status, (await res.text()).slice(0, 300));
    return "gagal" as const;
  }
  const out = (await res.json()) as { audioContent?: string };
  if (!out.audioContent) return "gagal" as const;
  const bytes = new Uint8Array(Buffer.from(out.audioContent, "base64"));
  await bucket.put(key, bytes, { httpMetadata: { contentType: "audio/mpeg" } });
  return bytes;
}

export async function alkitabSuara(
  env: Env,
  userId: string,
  kitab: string,
  pasal: number,
  ayat: number,
  loadPasal: () => Promise<{ ayat: { n: number; teks: string }[] }>,
) {
  const bucket = env.FILES_BUCKET;
  if (!env.GOOGLE_TTS_API_KEY || !bucket) return json({ error: "Suara belum aktif.", code: "tts_off" }, { status: 503 });
  const voice = ttsVoice(env);
  const key = ttsKey(voice, kitab, pasal, ayat);
  const audioHeaders = { "content-type": "audio/mpeg", "cache-control": "private, max-age=604800" };
  const stored = await bucket.get(key);
  if (stored) return new Response(stored.body, { headers: audioHeaders });

  const limiter = env.MCP_RATE_LIMITER ?? env.AI_PARSE_RATE_LIMITER;
  if (limiter) {
    const { success } = await limiter.limit({ key: `tts:user:${userId}` });
    if (!success) return json({ error: "Terlalu banyak permintaan. Coba lagi sebentar.", code: "tts_rate" }, { status: 429 });
  }
  const v = (await loadPasal()).ayat.find((x) => x.n === ayat);
  if (!v) return json({ error: "Ayat tidak ditemukan.", code: "tts_none" }, { status: 404 });
  const r = await ttsSynth(env, bucket, voice, key, v.teks, await ttsLimit(env, bucket));
  if (r === "kuota") return json({ error: "Kuota suara bulan ini habis.", code: "tts_kuota" }, { status: 429 });
  if (r === "lewati") return json({ error: "Ayat ini tidak bisa dibacakan.", code: "tts_long" }, { status: 422 });
  if (r === "gagal") return json({ error: "Suara sedang tidak tersedia.", code: "tts_upstream" }, { status: 503 });
  return new Response(r, { headers: audioHeaders });
}

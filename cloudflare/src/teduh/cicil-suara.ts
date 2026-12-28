import { type Env } from "../dasar/env";
import { ttsVoice, ttsLimit, ttsBulan, ttsKey, ttsSynth, TTS_SETELAN_KEY, TTS_GRATIS } from "./suara-alkitab";
import { apiIndonesia } from "./api-indonesia";
import { isPromoAuthorized } from "../promo/izin";
import { json } from "../dasar/http";
import { nowIso } from "../dasar/umum";

const TTS_BATCH = 10;
const TTS_CADANGAN = 100_000;

export async function pregenerateAlkitabSuara(env: Env) {
  const bucket = env.FILES_BUCKET;
  if (!env.GOOGLE_TTS_API_KEY || !env.APIINDONESIA_KEY || !bucket || env.ALKITAB_TB_OFF === "1") return;
  const voice = ttsVoice(env);
  const posKey = `alkitab-suara/v1/${voice}/progres.json`;
  const posObj = await bucket.get(posKey);
  const pos: { b: number; c: number; v: number; kitab?: string; selesai?: boolean } = posObj
    ? await posObj.json()
    : { b: 0, c: 1, v: 0 };
  if (pos.selesai) return;
  const limit = (await ttsLimit(env, bucket)) - TTS_CADANGAN;
  const kuota = await bucket.get(`alkitab-suara/kuota/${ttsBulan()}.json`);
  if (kuota && (Number(((await kuota.json()) as { chars?: number }).chars) || 0) >= limit - 200) return;
  const books = (((await apiIndonesia(env, "/alkitab/books")).data as { abbr: string; chapter_count: number; testament: string }[]) ?? [])
    .map((x, i) => ({ ...x, i }))
    .sort((a, b) => (a.testament === b.testament ? a.i - b.i : a.testament === "PB" ? -1 : 1));
  if (!books.length) return;
  let budget = TTS_BATCH;
  let ambil = 4;
  while (budget > 0 && ambil-- > 0) {
    const book = books[pos.b];
    if (!book) {
      pos.selesai = true;
      break;
    }
    const body = await apiIndonesia(env, `/alkitab/passage/${encodeURIComponent(book.abbr)}/${pos.c}`);
    const verses = ((body.data as { verses?: { verse_number: number; text: string }[] })?.verses ?? []).filter((x) => x.verse_number > pos.v);
    let berhenti = false;
    for (const x of verses) {
      if (budget <= 0) break;
      const key = ttsKey(voice, book.abbr, pos.c, x.verse_number);
      if (!(await bucket.head(key))) {
        budget--;
        const r = await ttsSynth(env, bucket, voice, key, String(x.text ?? ""), limit);
        if (r === "kuota" || r === "gagal") {
          berhenti = true;
          break;
        }
      }
      pos.v = x.verse_number;
    }
    if (berhenti) break;
    if (verses.length === 0 || pos.v >= verses[verses.length - 1].verse_number) {
      pos.v = 0;
      if (pos.c < book.chapter_count) pos.c++;
      else {
        pos.b++;
        pos.c = 1;
      }
    }
  }
  pos.kitab = books[pos.b]?.abbr;
  await bucket.put(posKey, JSON.stringify(pos), { httpMetadata: { contentType: "application/json" } });
}

export async function handlePromoSuaraAlkitab(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const bucket = env.FILES_BUCKET;
  if (!bucket) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  if (request.method === "PUT") {
    const body = (await request.json().catch(() => null)) as { batas?: unknown } | null;
    if (body?.batas === null) await bucket.delete(TTS_SETELAN_KEY);
    else {
      const n = Number(body?.batas);
      if (!Number.isInteger(n) || n < 0 || n > TTS_GRATIS) {
        return json({ error: `batas harus bilangan bulat 0–${TTS_GRATIS}.` }, { status: 400 });
      }
      await bucket.put(TTS_SETELAN_KEY, JSON.stringify({ batas: n, at: nowIso() }), { httpMetadata: { contentType: "application/json" } });
    }
  }
  const voice = ttsVoice(env);
  const bulan = ttsBulan();
  const [kuota, pos] = await Promise.all([bucket.get(`alkitab-suara/kuota/${bulan}.json`), bucket.get(`alkitab-suara/v1/${voice}/progres.json`)]);
  const terpakai = kuota ? Number(((await kuota.json()) as { chars?: number }).chars) || 0 : 0;
  const batas = await ttsLimit(env, bucket);
  return json({
    aktif: Boolean(env.GOOGLE_TTS_API_KEY) && env.ALKITAB_TB_OFF !== "1",
    suara: voice,
    bulan,
    terpakai,
    batas,
    batasCicilan: Math.max(0, batas - TTS_CADANGAN),
    gratis: TTS_GRATIS,
    progres: pos ? await pos.json() : { b: 0, c: 1, v: 0 },
    at: nowIso(),
  });
}

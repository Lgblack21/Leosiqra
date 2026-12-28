import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import { GERAKAN_BY_KEY } from "../../../src/lib/olahraga/gerakan";
import { generateStoryImage, StoryAiError } from "../ai/gambar";

const FIT_FRAMES = 4;
const fitImgKey = (key: string, frame: number) => `olahraga/gerakan/${key}/${frame}`;

export async function handleAdminFitImage(request: Request, env: Env) {
  const auth = await requireSession(env, request, "admin");
  if (auth.error) return auth.error;
  const raw = await parseJson<Record<string, unknown>>(request);
  const g = typeof raw.key === "string" ? GERAKAN_BY_KEY[raw.key] : undefined;
  const frame = Number(raw.frame);
  if (!g || !Number.isInteger(frame) || frame < 0 || frame >= FIT_FRAMES) return json({ error: "Gerakan/frame tidak valid." }, { status: 400 });
  if (!env.FILES_BUCKET) return json({ error: "R2 belum terpasang." }, { status: 503 });
  if (raw.skip_existing === true && (await env.FILES_BUCKET.head(fitImgKey(g.key, frame)))) return json({ ok: true, skipped: true });
  const fase = ["posisi awal", "mulai bergerak", "puncak gerakan", "kembali ke posisi awal"][frame];
  const langkah = g.cara[Math.min(frame, g.cara.length - 1)];
  const prompt = `Ilustrasi panduan olahraga gaya flat vector yang bersih dan ramah, rasio 1:1, latar polos krem lembut, TANPA teks/huruf/angka/logo.
Satu orang Indonesia dewasa bertubuh agak gemuk, pakaian olahraga sederhana warna hijau zamrud & putih, wajah ramah, digambar dari samping agak serong supaya postur jelas.
Gerakan: ${g.nama} (${g.otot})${g.duduk ? ", dilakukan sambil duduk di kursi" : ""}${g.alat === "dumbbell" ? ", memegang dumbbell kecil" : g.alat === "gym" ? ", memakai alat gym" : ""}.
Fase ${frame + 1} dari ${FIT_FRAMES}: ${fase} — ${langkah}
Konsisten: orang, pakaian, sudut kamera, dan latar SAMA di semua fase; hanya posisi tubuh yang berubah.`;
  try {
    const img = await generateStoryImage(env, prompt);
    await env.FILES_BUCKET.put(fitImgKey(g.key, frame), img.bytes, { httpMetadata: { contentType: img.type, cacheControl: "public, max-age=604800" } });
    return json({ ok: true, key: g.key, frame, bytes: img.bytes.length });
  } catch (e) {
    return json({ error: e instanceof StoryAiError ? e.message : "Gagal membuat ilustrasi." }, { status: 502 });
  }
}

export async function handleFitImage(env: Env, pathname: string) {
  const m = /^\/api\/fit\/gerakan\/([a-z0-9-]{1,60})\/([0-3])$/.exec(pathname);
  if (!m || !GERAKAN_BY_KEY[m[1]] || !env.FILES_BUCKET) return new Response("Not found", { status: 404 });
  const obj = await env.FILES_BUCKET.get(fitImgKey(m[1], Number(m[2])));
  if (!obj) return new Response("Not found", { status: 404, headers: { "cache-control": "public, max-age=300" } });
  return new Response(obj.body, {
    headers: { "content-type": obj.httpMetadata?.contentType ?? "image/png", "cache-control": "public, max-age=604800", "x-content-type-options": "nosniff" },
  });
}

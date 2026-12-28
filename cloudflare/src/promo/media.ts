import { type Env } from "../dasar/env";
import { isPromoAuthorized } from "./izin";
import { json } from "../dasar/http";
import { PROMO_ID_RE } from "./tetapan";
import { constantTimeEqual } from "../dasar/kripto";

export const PROMO_MAX_VIDEO_BYTES = 49 * 1024 * 1024;

const promoMediaSig = async (env: Env, id: string, exp: number) => {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`promo-media:${env.PROMO_SECRET ?? ""}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${exp}`));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

export const promoMediaUrl = async (env: Env, id: string) => {
  const exp = Math.floor(Date.now() / 1000) + 2 * 86400;
  const base = "https://membersite-leosiqra.leowendry.workers.dev";
  return `${base}/api/promo/media/${id}.mp4?exp=${exp}&sig=${await promoMediaSig(env, id, exp)}`;
};

export async function handlePromoUpload(request: Request, env: Env, url: URL) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const id = url.searchParams.get("id") ?? "";
  if (!PROMO_ID_RE.test(id)) return json({ error: "id tidak valid." }, { status: 400 });
  const size = Number(request.headers.get("content-length") ?? 0);
  if (!size || size > PROMO_MAX_VIDEO_BYTES) return json({ error: "Ukuran video tidak valid (maks 49 MB)." }, { status: 413 });
  if (!env.FILES_BUCKET) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  const body = await request.arrayBuffer();
  if (body.byteLength > PROMO_MAX_VIDEO_BYTES) return json({ error: "Video terlalu besar." }, { status: 413 });
  await env.FILES_BUCKET.put(`promo/videos/${id}.mp4`, body, { httpMetadata: { contentType: "video/mp4" } });
  return json({ ok: true, bytes: body.byteLength });
}

export async function handlePromoMedia(request: Request, env: Env, url: URL, id: string, jenis: "video" | "gambar" = "video") {
  const exp = Number(url.searchParams.get("exp") ?? 0);
  const sig = url.searchParams.get("sig") ?? "";
  if (!PROMO_ID_RE.test(id) || !exp || exp < Date.now() / 1000 || !env.PROMO_SECRET) return new Response("Not found", { status: 404 });
  if (!constantTimeEqual(sig, await promoMediaSig(env, id, exp))) return new Response("Not found", { status: 404 });
  const obj = await env.FILES_BUCKET?.get(jenis === "gambar" ? `promo/images/${id}.jpg` : `promo/videos/${id}.mp4`);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, { headers: { "content-type": jenis === "gambar" ? "image/jpeg" : "video/mp4", "content-length": String(obj.size), "cache-control": "private, max-age=3600" } });
}

export const promoImageUrl = async (env: Env, id: string) => {
  const exp = Math.floor(Date.now() / 1000) + 2 * 86400;
  return `https://membersite-leosiqra.leowendry.workers.dev/api/promo/media/${id}.jpg?exp=${exp}&sig=${await promoMediaSig(env, id, exp)}`;
};

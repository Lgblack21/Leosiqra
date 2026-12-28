import { type Env } from "../dasar/env";
import { isMetaBusinessToken } from "./instagram";
import { isPromoAuthorized } from "./izin";
import { json, parseJson } from "../dasar/http";
import { loadPromoQueue, savePromoQueue, type PromoQueueItem } from "./simpanan-antrean";
import { PROMO_ID_RE } from "./tetapan";
import { nowIso } from "../dasar/umum";

export const promoPostingEnabled = (env: Env) => ({
  ig: Boolean(env.IG_USER_ID && env.IG_ACCESS_TOKEN),
  yt: Boolean(env.YT_CLIENT_ID && env.YT_CLIENT_SECRET && env.YT_REFRESH_TOKEN),
  fb: Boolean(env.FB_PAGE_ID && isMetaBusinessToken(env.IG_ACCESS_TOKEN ?? "")),
  th: Boolean(env.THREADS_ACCESS_TOKEN),
});

export async function handlePromoQueue(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  if (!env.FILES_BUCKET) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  if (request.method === "GET") return json({ items: await loadPromoQueue(env), enabled: promoPostingEnabled(env) });
  const p = await parseJson<{ id?: string; title?: string; caption?: string; postAt?: string; ulang?: unknown }>(request);
  const id = String(p.id ?? "");
  if (!PROMO_ID_RE.test(id)) return json({ error: "id tidak valid." }, { status: 400 });
  if (!(await env.FILES_BUCKET.head(`promo/videos/${id}.mp4`))) return json({ error: "Video belum diunggah." }, { status: 400 });
  const postAt = p.postAt && !Number.isNaN(Date.parse(p.postAt)) ? new Date(p.postAt).toISOString() : defaultPromoPostAt();
  const items = await loadPromoQueue(env);
  if (p.ulang !== undefined) {
    const names = Array.isArray(p.ulang) ? [...new Set(p.ulang.map(String))] : [];
    if (!names.length || names.some((n) => n !== "ig" && n !== "fb" && n !== "yt" && n !== "th")) return json({ error: "ulang harus berisi ig/fb/yt/th." }, { status: 400 });
    const item = items.find((x) => x.id === id);
    if (!item) return json({ error: "Video ini tidak ada di antrean." }, { status: 404 });
    if (item.status === "terjadwal") return json({ error: "Video ini masih terjadwal." }, { status: 409 });
    const reset = (names as ("ig" | "fb" | "yt" | "th")[]).filter((n) => !item[n]?.id);
    if (!reset.length) return json({ error: "Semua platform yang diminta sudah terposting." }, { status: 409 });
    for (const n of reset) item[n] = {};
    item.status = "terjadwal";
    item.postAt = postAt;
    await savePromoQueue(env, items);
    return json({ ok: true, postAt, ulang: reset, enabled: promoPostingEnabled(env) });
  }
  const item: PromoQueueItem = {
    id,
    title: String(p.title ?? "").slice(0, 95),
    caption: String(p.caption ?? "").slice(0, 2100),
    postAt,
    status: "terjadwal",
    createdAt: nowIso(),
  };
  const i = items.findIndex((x) => x.id === id);
  if (i >= 0) items[i] = { ...items[i], ...item, ig: items[i].ig, yt: items[i].yt, fb: items[i].fb, th: items[i].th };
  else items.push(item);
  await savePromoQueue(env, items);
  return json({ ok: true, postAt, enabled: promoPostingEnabled(env) });
}

const defaultPromoPostAt = () => {
  const now = Date.now();
  const wib = new Date(now + 7 * 3600e3);
  const target = Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate(), 19 - 7, 0, 0);
  return new Date(target > now ? target : target + 86400e3).toISOString();
};

export const setPromoQueueStatus = async (env: Env, id: string, action: "batal" | "sekarang") => {
  const items = await loadPromoQueue(env);
  const item = items.find((x) => x.id === id);
  if (!item) return "Video ini tidak ada di antrean posting.";
  if (item.status === "terposting") return "Sudah terposting.";
  if (action === "batal") {
    item.status = "batal";
    await savePromoQueue(env, items);
    return "⛔ Posting dibatalkan.";
  }
  item.status = "terjadwal";
  item.postAt = nowIso();
  await savePromoQueue(env, items);
  return "🚀 Diposting dalam ±10 menit.";
};

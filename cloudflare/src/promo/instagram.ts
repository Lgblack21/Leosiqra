import { type Env } from "../dasar/env";
import { nowIso } from "../dasar/umum";
import { type PromoQueueItem } from "./simpanan-antrean";
import { promoImageUrl, promoMediaUrl } from "./media";

const PROMO_IG_TOKEN_KEY = "promo/ig-token.json";
const IG_API = "https://graph.instagram.com/v23.0";
const FB_GRAPH = "https://graph.facebook.com/v23.0";
export const isMetaBusinessToken = (token: string) => token.startsWith("EAA");

export const instagramToken = async (env: Env) => {
  if (isMetaBusinessToken(env.IG_ACCESS_TOKEN ?? "")) return env.IG_ACCESS_TOKEN ?? "";
  const obj = await env.FILES_BUCKET?.get(PROMO_IG_TOKEN_KEY);
  const saved = obj ? (JSON.parse(await obj.text()) as { token: string; refreshedAt: string }) : null;
  let token = saved?.token || env.IG_ACCESS_TOKEN || "";
  const age = saved ? Date.now() - Date.parse(saved.refreshedAt) : Infinity;
  if (token && age > 20 * 86400e3) {
    const res = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`);
    const data = (await res.json().catch(() => ({}))) as { access_token?: string };
    if (res.ok && data.access_token) {
      token = data.access_token;
      await env.FILES_BUCKET?.put(PROMO_IG_TOKEN_KEY, JSON.stringify({ token, refreshedAt: nowIso() }), { httpMetadata: { contentType: "application/json" } });
    }
  }
  return token;
};

export const igCall = async (path: string, token: string, params: Record<string, string> = {}, method: "GET" | "POST" = "GET") => {
  const qs = new URLSearchParams({ ...params, access_token: token });
  const api = isMetaBusinessToken(token) ? FB_GRAPH : IG_API;
  const res = await fetch(`${api}/${path}${method === "GET" ? `?${qs}` : ""}`, method === "POST" ? { method, body: qs } : undefined);
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: { message?: string } };
  if (!res.ok || data.error) throw new Error(`Meta ${res.status}: ${data.error?.message ?? "gagal"}`.slice(0, 200));
  return data;
};

export const stepInstagram = async (env: Env, item: PromoQueueItem) => {
  const st = (item.ig ??= {});
  if (st.id) return;
  const token = await instagramToken(env);
  if (item.jenis === "gambar") {
    if (!st.container) st.container = String((await igCall(`${env.IG_USER_ID}/media`, token, { image_url: await promoImageUrl(env, item.id), caption: item.caption }, "POST")).id);
    let code = "";
    for (let i = 0; i < 5 && code !== "FINISHED"; i++) {
      if (i) await new Promise((r) => setTimeout(r, 2000));
      const c = await igCall(st.container, token, { fields: "status_code,status" });
      code = String(c.status_code ?? "");
      if (code === "ERROR" || code === "EXPIRED") throw new Error(`Instagram memproses gambar gagal: ${String(c.status ?? code)}`);
    }
    if (code !== "FINISHED") return;
  } else if (!st.container) {
    const data = await igCall(`${env.IG_USER_ID}/media`, token, { media_type: "REELS", video_url: await promoMediaUrl(env, item.id), caption: item.caption, share_to_feed: "true" }, "POST");
    st.container = String(data.id);
    return;
  }
  const c = item.jenis === "gambar" ? { status_code: "FINISHED" } : await igCall(st.container, token, { fields: "status_code,status" });
  if (c.status_code === "ERROR" || c.status_code === "EXPIRED") throw new Error(`Instagram memproses video gagal: ${String(c.status ?? c.status_code)}`);
  if (c.status_code !== "FINISHED") return;
  const pub = await igCall(`${env.IG_USER_ID}/media_publish`, token, { creation_id: st.container }, "POST");
  st.id = String(pub.id);
  const info = await igCall(st.id, token, { fields: "permalink" }).catch(() => ({}) as Record<string, unknown>);
  st.url = String(info.permalink ?? "");
  st.doneAt = nowIso();
};

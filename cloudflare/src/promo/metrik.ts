import { type Env } from "../dasar/env";
import { type PromoQueueItem } from "./simpanan-antrean";
import { promoPostingEnabled } from "./antrean";
import { youtubeAccessToken } from "./youtube";
import { instagramToken, igCall } from "./instagram";
import { nowIso } from "../dasar/umum";
import { PROMO_HISTORY_KEY } from "./riwayat";

export const collectPromoMetrics = async (env: Env, items: PromoQueueItem[]) => {
  const recent = items.filter((x) => x.status === "terposting" && Date.now() - Date.parse(x.postAt) < 8 * 86400e3);
  const ytIds = recent.map((x) => x.yt?.id).filter(Boolean) as string[];
  const yt: Record<string, Record<string, number>> = {};
  if (ytIds.length && promoPostingEnabled(env).yt) {
    try {
      const token = await youtubeAccessToken(env);
      const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${ytIds.join(",")}`, { headers: { authorization: `Bearer ${token}` } });
      const data = (await res.json().catch(() => ({}))) as { items?: Array<{ id: string; statistics?: Record<string, string> }> };
      for (const v of data.items ?? []) yt[v.id] = { views: Number(v.statistics?.viewCount ?? 0), likes: Number(v.statistics?.likeCount ?? 0), comments: Number(v.statistics?.commentCount ?? 0) };
    } catch (error) {
      console.error("metrik YouTube:", error);
    }
  }
  const igToken = promoPostingEnabled(env).ig ? await instagramToken(env).catch(() => "") : "";
  for (const item of recent) {
    item.metrics ??= {};
    if (item.yt?.id && yt[item.yt.id]) item.metrics.yt = yt[item.yt.id];
    if (igToken && item.ig?.id) {
      try {
        const base = await igCall(item.ig.id, igToken, { fields: "like_count,comments_count" });
        const ins = await igCall(`${item.ig.id}/insights`, igToken, { metric: "views,reach,saved,shares" }).catch(() => ({ data: [] }) as Record<string, unknown>);
        const m: Record<string, number> = { likes: Number(base.like_count ?? 0), comments: Number(base.comments_count ?? 0) };
        for (const d of (ins.data as Array<{ name: string; values?: Array<{ value: number }> }>) ?? []) m[d.name] = Number(d.values?.[0]?.value ?? 0);
        item.metrics.ig = m;
      } catch (error) {
        console.error("metrik Instagram:", error);
      }
    }
    item.metrics.at = nowIso();
  }
  const obj = await env.FILES_BUCKET?.get(PROMO_HISTORY_KEY);
  if (obj) {
    const hist = JSON.parse(await obj.text()) as Array<Record<string, unknown>>;
    for (const item of recent) {
      const h = hist.find((x) => x.id === item.id);
      if (!h) continue;
      h.metrics = item.metrics;
      h.igUrl = item.ig?.url || undefined;
      h.ytUrl = item.yt?.url || undefined;
    }
    await env.FILES_BUCKET?.put(PROMO_HISTORY_KEY, JSON.stringify(hist.slice(-365)), { httpMetadata: { contentType: "application/json" } });
  }
};

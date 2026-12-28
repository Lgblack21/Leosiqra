import { type Env } from "../dasar/env";

const PROMO_QUEUE_KEY = "promo/queue.json";
export type PromoPlatformState = { id?: string; container?: string; url?: string; error?: string; tries?: number; doneAt?: string };

export type PromoQueueItem = {
  id: string;
  title: string;
  caption: string;
  postAt: string;
  status: "terjadwal" | "batal" | "terposting" | "gagal";
  createdAt: string;
  ig?: PromoPlatformState;
  yt?: PromoPlatformState;
  fb?: PromoPlatformState;
  th?: PromoPlatformState;
  metrics?: { ig?: Record<string, number>; yt?: Record<string, number>; at?: string };
  jenis?: "video" | "gambar";
  discord?: { channel: string; message: string };
};

export const loadPromoQueue = async (env: Env): Promise<PromoQueueItem[]> => {
  const obj = await env.FILES_BUCKET?.get(PROMO_QUEUE_KEY);
  return obj ? (JSON.parse(await obj.text()) as PromoQueueItem[]) : [];
};

export const savePromoQueue = (env: Env, items: PromoQueueItem[]) =>
  env.FILES_BUCKET?.put(PROMO_QUEUE_KEY, JSON.stringify(items.slice(-60)), { httpMetadata: { contentType: "application/json" } });

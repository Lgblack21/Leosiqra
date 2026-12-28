import { type Env } from "../dasar/env";
import { nowIso } from "../dasar/umum";

export const PROMO_REPO = "Lgblack21/Leosiqra";
export const PROMO_REPO_URL = `https://github.com/${PROMO_REPO}`;
const PROMO_ARTICLES_KEY = "promo/articles.json";
type PromoArticleState = { slug: string; status: "diproses" | "ditolak" | "gagal"; at: string };

export const loadPromoArticles = async (env: Env) => {
  const obj = await env.FILES_BUCKET?.get(PROMO_ARTICLES_KEY);
  return obj ? (JSON.parse(await obj.text()) as PromoArticleState[]) : [];
};

const savePromoArticles = (env: Env, items: PromoArticleState[]) =>
  env.FILES_BUCKET?.put(PROMO_ARTICLES_KEY, JSON.stringify(items.slice(-100)), { httpMetadata: { contentType: "application/json" } });

export const approvePromoArticle = async (env: Env, slug: string, approve: boolean) => {
  const items = await loadPromoArticles(env);
  const prev = items.find((x) => x.slug === slug);
  if (prev && prev.status === "diproses" && Date.now() - Date.parse(prev.at) < 30 * 60e3) return { text: "Artikel ini sudah disetujui dan sedang diproses.", label: null as string | null };
  if (prev && prev.status === "ditolak") return { text: "Artikel ini sudah ditolak sebelumnya.", label: null };
  if (!approve) {
    items.push({ slug, status: "ditolak", at: nowIso() });
    await savePromoArticles(env, items);
    return { text: `❌ Ditolak: ${slug}. Tidak diterbitkan, branch dibiarkan.`, label: "❌ Ditolak" };
  }
  if (!env.GITHUB_DISPATCH_TOKEN) return { text: "⚠️ GITHUB_DISPATCH_TOKEN belum dipasang di Worker, jadi belum bisa menerbitkan otomatis. Draf aman di branch GitHub.", label: null };
  const res = await fetch(`https://api.github.com/repos/${PROMO_REPO}/actions/workflows/publish-article.yml/dispatches`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.GITHUB_DISPATCH_TOKEN}`, accept: "application/vnd.github+json", "user-agent": "leosiqra-worker", "x-github-api-version": "2022-11-28", "content-type": "application/json" },
    body: JSON.stringify({ ref: "main", inputs: { slug } }),
  }).catch(() => null);
  if (!res || res.status !== 204) {
    return { text: `⚠️ Gagal memicu penerbitan (GitHub ${res?.status ?? "tidak terjangkau"}). Tekan tombol lagi sebentar lagi.`, label: null };
  }
  items.push({ slug, status: "diproses", at: nowIso() });
  await savePromoArticles(env, items);
  return { text: `🚀 Disetujui: ${slug}. Sedang divalidasi, di-build, dan di-deploy (±5 menit). Gua kabari di sini kalau sudah live.`, label: "🚀 Sedang diterbitkan…" };
};

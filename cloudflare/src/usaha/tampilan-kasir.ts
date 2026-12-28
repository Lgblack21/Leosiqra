import { shopText } from "./dasar";

export const KASIR_THEMES = ["ungu", "hijau", "biru", "oranye", "merah", "pink", "gelap", "emas"] as const;
export const KASIR_LAYOUTS = ["grid", "list", "compact"] as const;
export const KASIR_CARDS = ["soft", "outline", "solid"] as const;
type KasirStyle = { theme: string; layout: string; columns: number; card: string; showUnit: boolean; greeting: string; receiptFooter: string; categoryOrder: string[]; header: string; strukSide: string; size: string; showStats: boolean; showSearch: boolean; showRecent: boolean; mode: string; customHtml: string; browse: string; buyer: string; logoUrl: string; categoryImages: Record<string, string> };
export const KASIR_HTML_MAX = 60_000;
const KASIR_DEFAULT: KasirStyle = { theme: "ungu", layout: "grid", columns: 3, card: "soft", showUnit: true, greeting: "", receiptFooter: "", categoryOrder: [], header: "besar", strukSide: "kanan", size: "normal", showStats: true, showSearch: true, showRecent: true, mode: "bawaan", customHtml: "", browse: "katalog", buyer: "opsional", logoUrl: "", categoryImages: {} };
export const KASIR_IMAGES_MAX = 60;
const KASIR_DATA_IMAGE_MAX = 8000;
const KASIR_IMAGES_TOTAL_MAX = 150_000;
const DATA_IMAGE_RE = /^data:image\/(png|jpeg|webp|gif|svg\+xml)(;charset=[\w-]+)?(;base64)?,/i;

export const safeImageUrl = (v: unknown) => {
  if (typeof v === "string" && DATA_IMAGE_RE.test(v.trim())) {
    const d = v.trim();
    return d.length <= KASIR_DATA_IMAGE_MAX && !/[\u0000-\u001f]/.test(d) ? d : "";
  }
  if (typeof v !== "string" || !v.trim() || v.length > 500) return "";
  try { const u = new URL(v.trim()); return u.protocol === "https:" && !u.username && !u.password && !isBlockedImageHost(u.hostname) ? u.href : ""; } catch { return ""; }
};

const isBlockedImageHost = (host: string) => { const h = host.toLowerCase(); return h === "localhost" || /\.(local|internal|localhost)$/.test(h) || /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(":"); };

const sanitizeCategoryImages = (v: unknown, base: Record<string, string>) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return base;
  const out: Record<string, string> = {};
  let total = 0;
  for (const [k, url] of Object.entries(v as Record<string, unknown>).slice(0, KASIR_IMAGES_MAX)) {
    const key = shopText(k, 40);
    const u = safeImageUrl(url);
    if (!key || !u || total + u.length > KASIR_IMAGES_TOTAL_MAX) continue;
    out[key] = u;
    total += u.length;
  }
  return out;
};

export const sanitizeKasirStyle = (raw: unknown, base: KasirStyle = KASIR_DEFAULT): KasirStyle => {
  const r = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const pick = <T extends readonly string[]>(v: unknown, list: T, fb: string) => (typeof v === "string" && (list as readonly string[]).includes(v) ? v : fb);
  return {
    theme: pick(r.theme, KASIR_THEMES, base.theme),
    layout: pick(r.layout, KASIR_LAYOUTS, base.layout),
    columns: [2, 3, 4].includes(Number(r.columns)) ? Number(r.columns) : base.columns,
    card: pick(r.card, KASIR_CARDS, base.card),
    showUnit: typeof r.showUnit === "boolean" ? r.showUnit : base.showUnit,
    greeting: r.greeting !== undefined ? shopText(r.greeting, 80) : base.greeting,
    receiptFooter: r.receiptFooter !== undefined ? shopText(r.receiptFooter, 120) : base.receiptFooter,
    categoryOrder: Array.isArray(r.categoryOrder) ? [...new Set(r.categoryOrder.map((x) => shopText(x, 40)).filter(Boolean))].slice(0, 40) : base.categoryOrder,
    header: pick(r.header, ["besar", "ringkas"] as const, base.header),
    strukSide: pick(r.strukSide, ["kanan", "kiri"] as const, base.strukSide),
    size: pick(r.size, ["normal", "besar"] as const, base.size),
    showStats: typeof r.showStats === "boolean" ? r.showStats : base.showStats,
    showSearch: typeof r.showSearch === "boolean" ? r.showSearch : base.showSearch,
    showRecent: typeof r.showRecent === "boolean" ? r.showRecent : base.showRecent,
    mode: pick(r.mode, ["bawaan", "bebas"] as const, base.mode),
    browse: pick(r.browse, ["katalog", "gulir"] as const, base.browse),
    buyer: pick(r.buyer, ["opsional", "wajib"] as const, base.buyer ?? "opsional"),
    logoUrl: r.logoUrl !== undefined ? safeImageUrl(r.logoUrl) : base.logoUrl,
    categoryImages: r.categoryImages !== undefined ? sanitizeCategoryImages(r.categoryImages, base.categoryImages) : base.categoryImages,
    customHtml: typeof r.customHtml === "string" ? r.customHtml.replace(/\u0000/g, "").slice(0, KASIR_HTML_MAX) : base.customHtml,
  };
};

export const parseKasirStyle = (v: unknown): KasirStyle => { try { return sanitizeKasirStyle(typeof v === "string" ? JSON.parse(v) : null); } catch { return { ...KASIR_DEFAULT }; } };

export const isMissingColumn = (e: unknown) => e instanceof Error && /no such column/.test(e.message);
export const shopText = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");

export const shopMoney = (v: unknown) => {
  const n = Math.round(Number(typeof v === "string" ? v.trim().replace(/[.,]\d{1,2}$/, "").replace(/\D/g, "") : v));
  return Number.isFinite(n) && n >= 0 && n <= 1e10 ? n : null;
};

export const waNumber = (v: unknown) => (typeof v === "string" && /^\+?\d[\d\s-]{6,18}$/.test(v.trim()) ? v.replace(/[^\d+]/g, "") : null);
export const KAS_KURANG = "kas_kurang";
export const SALE_LINES_MAX = 60;
export type SaleLine = { name: string; price: number; qty: number; key?: string };

export const parsePayload = (raw: string | null | undefined): Record<string, unknown> => {
  try { const v = raw ? JSON.parse(raw) : null; return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {}; } catch { return {}; }
};

export const finiteNum = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
export const reqId = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);
export const rp = (n: number) => `Rp${Math.max(0, Math.round(n)).toLocaleString("id-ID")}`;
export const shopSaleBuyerBad = (buyer: string) => /\b(pin|password|kata sandi|otp|cvv)\b/i.test(buyer);

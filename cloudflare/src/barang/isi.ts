import { isRealDateStr } from "../dasar/masukan";
import { ITEM_MAX_PRICE, ITEM_CATEGORIES } from "./dasar";

const ITEM_VALUE_MODES = ["auto", "tetap", "manual"] as const;
const ITEM_STATUSES = ["aktif", "terjual", "hilang"] as const;

type ItemFields = Partial<{
  name: string;
  brand: string | null;
  variant: string | null;
  category: string;
  purchase_price: number;
  currency: string;
  purchase_date: string | null;
  warranty_until: string | null;
  value_mode: string;
  manual_value: number | null;
  note: string | null;
  status: string;
}>;

export const sanitizeItemFields = (raw: Record<string, unknown>, partial: boolean): { ok: true; fields: ItemFields } | { ok: false; error: string } => {
  const f: ItemFields = {};
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
  const dateOrNull = (v: unknown): string | null | undefined => {
    if (v === null || v === "") return null;
    return isRealDateStr(v) ? v : undefined;
  };
  const money = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= ITEM_MAX_PRICE ? Math.round(v * 100) / 100 : undefined);

  if (raw.name !== undefined || !partial) {
    const name = text(raw.name, 80);
    if (!name) return { ok: false, error: "Nama barang wajib diisi." };
    f.name = name;
  }
  for (const key of ["brand", "variant"] as const) if (raw[key] !== undefined) f[key] = text(raw[key], 60) || null;
  if (raw.note !== undefined) f.note = text(raw.note, 500) || null;
  if (raw.category !== undefined || !partial) {
    const c = raw.category === undefined ? "Lainnya" : typeof raw.category === "string" && (ITEM_CATEGORIES as readonly string[]).includes(raw.category) ? raw.category : undefined;
    if (!c) return { ok: false, error: "Kategori tidak dikenal." };
    f.category = c;
  }
  if (raw.purchase_price !== undefined || !partial) {
    const p = money(raw.purchase_price ?? 0);
    if (p === undefined) return { ok: false, error: "Harga beli tidak valid." };
    f.purchase_price = p;
  }
  if (raw.currency !== undefined) {
    if (typeof raw.currency !== "string" || !/^[A-Z]{3}$/.test(raw.currency)) return { ok: false, error: "Mata uang tidak valid." };
    f.currency = raw.currency;
  }
  for (const key of ["purchase_date", "warranty_until"] as const) {
    if (raw[key] === undefined) continue;
    const d = dateOrNull(raw[key]);
    if (d === undefined) return { ok: false, error: "Tanggal tidak valid." };
    f[key] = d;
  }
  if (raw.value_mode !== undefined) {
    if (typeof raw.value_mode !== "string" || !(ITEM_VALUE_MODES as readonly string[]).includes(raw.value_mode)) return { ok: false, error: "Cara hitung nilai tidak dikenal." };
    f.value_mode = raw.value_mode;
  }
  if (raw.manual_value !== undefined) {
    if (raw.manual_value === null) f.manual_value = null;
    else {
      const m = money(raw.manual_value);
      if (m === undefined) return { ok: false, error: "Nilai sekarang tidak valid." };
      f.manual_value = m;
    }
  }
  if (raw.status !== undefined) {
    if (typeof raw.status !== "string" || !(ITEM_STATUSES as readonly string[]).includes(raw.status)) return { ok: false, error: "Status tidak dikenal." };
    f.status = raw.status;
  }
  return { ok: true, fields: f };
};

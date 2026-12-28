import { isRealDateStr } from "../dasar/masukan";
import { todayWIB } from "../dasar/umum";

const COLLECTIBLE_CONDITIONS = ["Segel", "Mint", "Near Mint", "Bagus", "Bekas", "Rusak"] as const;

type CollectibleFields = Partial<{
  quantity: number; purchase_price: number; manual_value: number | null; variant: string | null; name: string;
  condition: string | null; grade: string | null; acquired_date: string | null; note: string | null;
}>;

export const sanitizeCollectibleFields = (raw: Record<string, unknown>): { ok: true; fields: CollectibleFields } | { ok: false; error: string } => {
  const f: CollectibleFields = {};
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
  const money = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e13 ? Math.round(v * 100) / 100 : undefined);
  if (raw.name !== undefined) {
    const n = text(raw.name, 80);
    if (!n) return { ok: false, error: "Nama koleksi wajib diisi." };
    f.name = n;
  }
  if (raw.quantity !== undefined) {
    if (typeof raw.quantity !== "number" || !Number.isInteger(raw.quantity) || raw.quantity < 1 || raw.quantity > 9999) return { ok: false, error: "Jumlah 1–9999." };
    f.quantity = raw.quantity;
  }
  if (raw.purchase_price !== undefined) {
    const m = money(raw.purchase_price);
    if (m === undefined) return { ok: false, error: "Harga beli tidak valid." };
    f.purchase_price = m;
  }
  if (raw.manual_value !== undefined) {
    if (raw.manual_value === null) f.manual_value = null;
    else {
      const m = money(raw.manual_value);
      if (m === undefined) return { ok: false, error: "Nilai tidak valid." };
      f.manual_value = m;
    }
  }
  if (raw.variant !== undefined) {
    if (raw.variant === null || raw.variant === "") f.variant = null;
    else if (typeof raw.variant === "string" && /^[a-z0-9-]{1,40}$/.test(raw.variant)) f.variant = raw.variant;
    else return { ok: false, error: "Cetakan tidak dikenal." };
  }
  if (raw.condition !== undefined) {
    if (raw.condition === null || raw.condition === "") f.condition = null;
    else if (typeof raw.condition === "string" && (COLLECTIBLE_CONDITIONS as readonly string[]).includes(raw.condition)) f.condition = raw.condition;
    else return { ok: false, error: "Kondisi tidak dikenal." };
  }
  if (raw.grade !== undefined) f.grade = text(raw.grade, 30) || null;
  if (raw.note !== undefined) f.note = text(raw.note, 500) || null;
  if (raw.acquired_date !== undefined) {
    if (raw.acquired_date === null || raw.acquired_date === "") f.acquired_date = null;
    else if (isRealDateStr(raw.acquired_date) && raw.acquired_date >= "1950-01-01" && raw.acquired_date <= todayWIB()) f.acquired_date = raw.acquired_date;
    else return { ok: false, error: "Tanggal didapat tidak valid." };
  }
  return { ok: true, fields: f };
};

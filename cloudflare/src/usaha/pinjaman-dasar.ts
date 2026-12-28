import { type Env } from "../dasar/env";
import { shopText, shopMoney } from "./dasar";

export const LOAN_NOT_READY = "Fitur pinjaman belum aktif (menunggu pembaruan database). Coba lagi nanti.";
export const LOAN_DATES_MAX = 400;
export const BORROWERS_MAX = 500;
export const loanTableMissing = (e: unknown) => e instanceof Error && /no such table: shop_(loans|borrowers)/i.test(e.message);
export const LOAN_PAID_SQL = "(SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = ? AND a.ref_id = ? AND a.type = 'angsuran')";

export const SAVINGS_SQL = `((SELECT COALESCE(SUM(s.amount), 0) FROM shop_entries s JOIN shop_loans sl ON sl.id = s.ref_id AND sl.owner_id = s.owner_id
     WHERE s.owner_id = ? AND s.type = 'simpanan_masuk' AND sl.borrower_id = ?)
  - (SELECT COALESCE(SUM(t.amount), 0) FROM shop_entries t WHERE t.owner_id = ? AND t.type IN ('simpanan_tarik', 'simpanan_pakai') AND t.ref_id = ?))`;

export const SAVINGS_LOCKED_SQL = `((SELECT COALESCE(SUM(s.amount), 0) FROM shop_entries s JOIN shop_loans sl ON sl.id = s.ref_id AND sl.owner_id = s.owner_id
     WHERE s.owner_id = ? AND s.type = 'simpanan_masuk' AND sl.borrower_id = ? AND sl.status = 'aktif'
       AND COALESCE(json_extract(s.payload_json, '$.policy'), 'bebas') <> 'bebas')
  - (SELECT COALESCE(SUM(p.amount), 0) FROM shop_entries p JOIN shop_loans pl ON pl.id = json_extract(p.payload_json, '$.loanId') AND pl.owner_id = p.owner_id
     WHERE p.owner_id = ? AND p.type = 'simpanan_pakai' AND pl.borrower_id = ? AND pl.status = 'aktif'))`;

export const SAVINGS_POLICIES = ["bebas", "lunas", "akhir"] as const;

export const addMonthsYmd = (d: string, n: number) => {
  const [y, m, dd] = d.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(dd, last))).toISOString().slice(0, 10);
};

export const parseDates = (v: string | null | undefined) => {
  try { const a = JSON.parse(v || "[]"); return Array.isArray(a) ? a.filter((d): d is string => typeof d === "string") : []; } catch { return []; }
};

let memberColsCache: { ok: boolean; at: number } | null = null;

export const memberReady = async (env: Env) => {
  if (memberColsCache && Date.now() - memberColsCache.at < 60_000) return memberColsCache.ok;
  let ok = true;
  try { await env.DB.prepare("SELECT member_no, address, photo_key, ktp_key, registered_at FROM shop_borrowers LIMIT 1").first(); }
  catch (e) { if (e instanceof Error && /no such column|no such table/i.test(e.message)) ok = false; else throw e; }
  memberColsCache = { ok, at: Date.now() };
  return ok;
};

export const MEMBER_NOT_READY = "Data anggota belum aktif (menunggu pembaruan database). Coba lagi nanti.";
export const MEMBER_PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const MEMBER_FILES = { foto: "photo_key", ktp: "ktp_key" } as const;
const COLLATERAL_KINDS = ["bpkb_motor", "bpkb_mobil", "sertifikat", "elektronik", "emas", "lainnya"] as const;
export const COLLATERAL_PHOTOS_MAX = 3;
export type Collateral = { jenis: string; ket: string; nilai: number | null; photos: string[]; returnedAt: string | null };
let collColCache: { ok: boolean; at: number } | null = null;

export const collateralReady = async (env: Env) => {
  if (collColCache && Date.now() - collColCache.at < 60_000) return collColCache.ok;
  let ok = true;
  try { await env.DB.prepare("SELECT collateral_json FROM shop_loans LIMIT 1").first(); }
  catch (e) { if (e instanceof Error && /no such column|no such table/i.test(e.message)) ok = false; else throw e; }
  collColCache = { ok, at: Date.now() };
  return ok;
};

export const parseCollateral = (v: unknown): Collateral | null => {
  if (typeof v !== "string" || !v) return null;
  try {
    const o = JSON.parse(v) as Record<string, unknown>;
    if (!o || typeof o !== "object") return null;
    return {
      jenis: (COLLATERAL_KINDS as readonly string[]).includes(o.jenis as string) ? (o.jenis as string) : "lainnya",
      ket: typeof o.ket === "string" ? o.ket : "",
      nilai: typeof o.nilai === "number" && o.nilai > 0 ? o.nilai : null,
      photos: Array.isArray(o.photos) ? o.photos.filter((x): x is string => typeof x === "string").slice(0, COLLATERAL_PHOTOS_MAX) : [],
      returnedAt: typeof o.returnedAt === "string" ? o.returnedAt : null,
    };
  } catch { return null; }
};

export const publicCollateral = (c: Collateral | null) => (c ? { jenis: c.jenis, ket: c.ket, nilai: c.nilai, photoCount: c.photos.length, returnedAt: c.returnedAt } : null);

export const sanitizeCollateralInput = (raw: unknown): Collateral | null => {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const ket = shopText(o.ket, 160);
  const jenis = (COLLATERAL_KINDS as readonly string[]).includes(o.jenis as string) ? (o.jenis as string) : "lainnya";
  const nilai = o.nilai === undefined || o.nilai === null || o.nilai === "" ? null : shopMoney(o.nilai);
  return { jenis, ket, nilai: nilai && nilai > 0 ? nilai : null, photos: [], returnedAt: null };
};

export type LoanRow = { id: string; borrower_id: string; principal: number; admin_fee: number; admin_mode: string; installment: number; count: number; total: number; frequency: string; disbursed_on: string; due_dates_json: string; account_id: string | null; status: string; note: string | null; created_at: string; closed_at: string | null };
type DendaSetting = { on: boolean; satuan: "rp" | "persen"; nilai: number; per: "hari" | "angsuran"; toleransi: number; maks: number };
const DENDA_OFF: DendaSetting = { on: false, satuan: "rp", nilai: 0, per: "hari", toleransi: 0, maks: 0 };
export const settingsTableMissing = (e: unknown) => e instanceof Error && /no such table: shop_loan_settings/i.test(e.message);

export const parseDenda = (raw: unknown): DendaSetting | null => {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const satuan = o.satuan === "persen" ? "persen" : "rp";
  const n = Number(o.nilai);
  const nilai = !Number.isFinite(n) || n < 0 ? 0 : satuan === "persen" ? Math.min(100, Math.round(n * 10) / 10) : Math.min(1e9, Math.round(n));
  const tol = Number(o.toleransi);
  const maks = Number(o.maks);
  return {
    on: o.on === true && nilai > 0, satuan, nilai, per: o.per === "angsuran" ? "angsuran" : "hari",
    toleransi: Number.isInteger(tol) && tol >= 0 && tol <= 60 ? tol : 0, maks: Number.isFinite(maks) && maks > 0 ? Math.min(1e9, Math.round(maks)) : 0,
  };
};

export const loanDenda = async (env: Env, ownerId: string, shopId: string): Promise<DendaSetting & { ready: boolean }> => {
  try {
    const row = await env.DB.prepare("SELECT denda_json FROM shop_loan_settings WHERE shop_id = ? AND owner_id = ?").bind(shopId, ownerId).first<{ denda_json: string | null }>();
    let v: unknown = null;
    try { v = JSON.parse(row?.denda_json || "null"); } catch { v = null; }
    return { ...(parseDenda(v) ?? DENDA_OFF), ready: true };
  } catch (e) {
    if (settingsTableMissing(e)) return { ...DENDA_OFF, ready: false };
    throw e;
  }
};

export const dendaInput = async (env: Env, ownerId: string, shopId: string, loanId: string, raw: unknown, date: string): Promise<{ amount: number; dues: string[] } | string | null> => {
  if (raw === undefined || raw === null || raw === "" || raw === 0) return null;
  const amount = shopMoney(raw);
  if (!amount || amount < 1 || amount > 1e9) return "Isi denda dengan angka.";
  const set = await loanDenda(env, ownerId, shopId);
  if (!set.on) return "Denda telat sedang tidak dinyalakan pemilik usaha.";
  const l = await env.DB.prepare(`SELECT installment, due_dates_json, ${LOAN_PAID_SQL} AS paid FROM shop_loans WHERE id = ? AND owner_id = ?`).bind(ownerId, loanId, loanId, ownerId).first<{ installment: number; due_dates_json: string; paid: number }>();
  const batas = new Date(Date.parse(`${date}T00:00:00Z`) - set.toleransi * 86400e3).toISOString().slice(0, 10);
  const dues = parseDates(l?.due_dates_json).slice(Math.floor(Number(l?.paid ?? 0) / Math.max(1, Number(l?.installment ?? 1)))).filter((d) => d < batas);
  if (!dues.length) return "Pinjaman ini tidak telat, jadi tidak kena denda.";
  return { amount, dues };
};

export const listDenda = async (env: Env, ownerId: string, shopId: string, from = "0000-00-00", to = "9999-12-31") =>
  (await env.DB.prepare(
    `SELECT id, ref_id, date, amount, by_name, created_at, json_extract(payload_json, '$.payId') AS pay_id, json_extract(payload_json, '$.dues') AS dues
       FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'pinjam_denda' AND date BETWEEN ? AND ? ORDER BY date DESC, created_at DESC LIMIT 2000`
  ).bind(ownerId, shopId, from, to).all()).results ?? [];

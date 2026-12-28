import { type Tier } from "../dasar/paket";
import { type Env } from "../dasar/env";
import { type ShopAccountRow } from "./kas";
import { SHOPS_MAX_PER_USER } from "./katalog";
import { getCookieValue } from "../dasar/http";
import { constantTimeEqual } from "../dasar/kripto";
import { signSession } from "../akun/sesi";
import { nowIso } from "../dasar/umum";

export const STAFF_USERNAME_RE = /^[a-z0-9_.]{2,15}-[a-z0-9_.]{2,15}$/;
export const STAFF_LIMIT: Record<Tier, number> = { FREE: 1, BASIC: 2, PRO: 5, MAX: 15 };
export const STAFF_SESSION_DAYS = 30;
const staffCookieName = (env: Env) => `${env.SESSION_COOKIE_NAME}_tim`;
export const staffTableMissing = (e: unknown) => e instanceof Error && /no such table: (shop_staff|staff_sessions)/.test(e.message);
export const STAFF_NOT_READY = "Fitur akun tim belum aktif (menunggu pembaruan database). Coba lagi nanti.";
export type StaffRow = { id: string; owner_id: string; username: string; name: string; password_hash: string; role: string; shop_ids: string; account_id: string | null; disabled_at: string | null; last_login_at: string | null; created_at: string; kas_json?: string | null; photo_key?: string | null; staff_no?: string | null; title?: string | null; updated_at?: string };
let staffColsCache: { ok: boolean; at: number } | null = null;

export const staffExtraReady = async (env: Env) => {
  if (staffColsCache && Date.now() - staffColsCache.at < 60_000) return staffColsCache.ok;
  let ok = true;
  try { await env.DB.prepare("SELECT kas_json, photo_key, staff_no, title FROM shop_staff LIMIT 1").first(); }
  catch (e) { if (e instanceof Error && /no such column|no such table/i.test(e.message)) ok = false; else throw e; }
  staffColsCache = { ok, at: Date.now() };
  return ok;
};

export const STAFF_ROLES = ["kasir", "petugas", "penagih"] as const;

export const staffKasMap = (row: { kas_json?: string | null }): Record<string, string> => {
  try { const v = row.kas_json ? JSON.parse(row.kas_json) : null; return v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([k, x]) => /^[0-9a-f-]{36}$/i.test(k) && typeof x === "string")) as Record<string, string> : {}; } catch { return {}; }
};

export const staffKas = (row: { kas_json?: string | null }, shopId: string, book: { accounts: ShopAccountRow[]; fallback: ShopAccountRow | null }) => {
  const want = staffKasMap(row)[shopId];
  return (want ? book.accounts.find((a) => a.id === want) : null) ?? book.fallback;
};

export const staffShopIds = (row: Pick<StaffRow, "shop_ids">): string[] => { try { const v = JSON.parse(row.shop_ids); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, SHOPS_MAX_PER_USER) : []; } catch { return []; } };

export const readStaff = async (env: Env, request: Request): Promise<{ staff: StaffRow; sessionId: string } | null> => {
  const token = getCookieValue(request, staffCookieName(env));
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const id = token.slice(0, dot);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !constantTimeEqual(token.slice(dot + 1), await signSession(env, `staff:${id}`))) return null;
  const row = await env.DB.prepare(
    `SELECT s.*
       FROM staff_sessions t JOIN shop_staff s ON s.id = t.staff_id
      WHERE t.id = ? AND t.revoked_at IS NULL AND t.expires_at > ? AND s.disabled_at IS NULL
        AND EXISTS (SELECT 1 FROM users u WHERE u.id = s.owner_id AND u.status <> 'NONAKTIF')`
  ).bind(id, nowIso()).first<StaffRow>();
  return row ? { staff: row, sessionId: id } : null;
};

export const staffCookie = (env: Env, token: string, maxAge: number) => `${staffCookieName(env)}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

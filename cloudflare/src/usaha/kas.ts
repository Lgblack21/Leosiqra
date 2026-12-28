import { type Env } from "../dasar/env";
import { bookTableMissing } from "./buku-pribadi";
import { nowIso } from "../dasar/umum";
import { json } from "../dasar/http";
import { KAS_KURANG } from "./dasar";

export const BOOK_NOT_READY = "Buku usaha belum aktif (menunggu pembaruan database). Coba lagi nanti.";
export const SHOP_ACCOUNT_KINDS = ["kas", "bank", "ewallet", "marketplace", "deposit"] as const;
export const SHOP_PAY_METHODS = ["tunai", "transfer", "qris", "cod", "lainnya"] as const;
export const SHOP_ACCOUNTS_MAX = 10;
export type ShopAccountRow = { id: string; shop_id: string; name: string; kind: string; balance: number; is_default: number; archived_at: string | null; created_at: string };

export const listShopAccounts = async (env: Env, ownerId: string, shopId: string) =>
  (await env.DB.prepare("SELECT id, shop_id, name, kind, balance, is_default, archived_at, created_at FROM shop_accounts WHERE owner_id = ? AND shop_id = ? ORDER BY is_default DESC, created_at ASC").bind(ownerId, shopId).all<ShopAccountRow>()).results ?? [];

export const shopBook = async (env: Env, ownerId: string, shopId: string) => {
  try {
    const accounts = (await listShopAccounts(env, ownerId, shopId)).filter((a) => !a.archived_at);
    return { on: accounts.length > 0, accounts, fallback: accounts.find((a) => a.is_default) ?? accounts[0] ?? null };
  } catch (e) {
    if (bookTableMissing(e)) return { on: false, accounts: [] as ShopAccountRow[], fallback: null };
    throw e;
  }
};

export type BookEntryType = "jual" | "biaya" | "setor" | "ambil" | "pindah" | "saldo_awal" | "bayar_piutang" | "pesanan" | "dp" | "bayar_utang" | "pinjam_cair" | "pinjam_admin" | "angsuran" | "pinjam_diskon" | "simpanan_masuk" | "simpanan_tarik" | "simpanan_pakai" | "pinjam_bunga" | "pinjam_denda" | "setor_tim" | "tutup_kas" | "retur";

type BookEntry = {
  id: string; key: string; type: BookEntryType; date: string; amount: number; fee?: number; net: number;
  accountId: string | null; toAccountId?: string | null; personalAccountId?: string | null; personalTxId?: string | null;
  channel?: string | null; channelType?: "langsung" | "marketplace" | null; payMethod?: string | null; status?: "selesai" | "menunggu";
  category?: string | null; buyer?: string | null; reseller?: boolean; note?: string | null; payload?: Record<string, unknown> | null;
  by?: { id: string; name: string } | null;
  refId?: string | null; dueDate?: string | null; party?: string | null;
};

export const bookInsert = (env: Env, ownerId: string, shopId: string, e: BookEntry, guard?: { sql: string; binds: unknown[] }) => {
  const extra: [string, unknown][] = [];
  if (e.refId !== undefined) extra.push(["ref_id", e.refId]);
  if (e.dueDate !== undefined) extra.push(["due_date", e.dueDate]);
  if (e.party !== undefined) extra.push(["party", e.party]);
  return env.DB.prepare(
    `INSERT OR IGNORE INTO shop_entries (id, owner_id, shop_id, entry_key, type, date, amount, fee, net, account_id, to_account_id, personal_account_id, personal_tx_id, channel, channel_type, pay_method, status, category, buyer, reseller, note, payload_json, by_staff_id, by_name, created_at${extra.map(([c]) => `, ${c}`).join("")})
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${extra.map(() => ", ?").join("")}${guard ? ` WHERE ${guard.sql}` : ""}`
  ).bind(
    e.id, ownerId, shopId, e.key, e.type, e.date, e.amount, e.fee ?? 0, e.net, e.accountId, e.toAccountId ?? null, e.personalAccountId ?? null, e.personalTxId ?? null,
    e.channel ?? null, e.channelType ?? null, e.payMethod ?? null, e.status ?? "selesai", e.category ?? null, e.buyer ?? null, e.reseller ? 1 : 0, e.note ?? null,
    e.payload ? JSON.stringify(e.payload) : null, e.by?.id ?? null, e.by?.name ?? null, nowIso(), ...extra.map(([, v]) => v), ...(guard?.binds ?? [])
  );
};

let bonColsCache: { ok: boolean; at: number } | null = null;

export const bonReady = async (env: Env) => {
  if (bonColsCache && Date.now() - bonColsCache.at < 60_000) return bonColsCache.ok;
  let ok = true;
  try { await env.DB.prepare("SELECT ref_id, due_date, party FROM shop_entries LIMIT 1").first(); }
  catch (e) { if (e instanceof Error && /no such column|no such table/i.test(e.message)) ok = false; else throw e; }
  bonColsCache = { ok, at: Date.now() };
  return ok;
};

export const BON_NOT_READY = "Bon pelanggan belum aktif (menunggu pembaruan database). Coba lagi nanti.";
export const BON_PAID_SQL = "(SELECT COALESCE(SUM(p.amount), 0) FROM shop_entries p WHERE p.owner_id = ? AND p.ref_id = ? AND p.type = 'bayar_piutang')";
export const ORDER_DP_SQL = "(SELECT COALESCE(SUM(d.amount), 0) FROM shop_entries d WHERE d.owner_id = ? AND d.ref_id = ? AND d.type = 'dp')";
export const ORDER_NOT_READY = "Pesanan belum aktif (menunggu pembaruan database). Coba lagi nanti.";
export const UTANG_PAID_SQL = "(SELECT COALESCE(SUM(u.amount), 0) FROM shop_entries u WHERE u.owner_id = ? AND u.ref_id = ? AND u.type = 'bayar_utang')";

export const cashEnough = (ownerId: string, accountId: string, amount: number) => ({
  sql: "NOT EXISTS (SELECT 1 FROM shop_accounts WHERE id = ? AND owner_id = ? AND kind = 'kas' AND balance < ?)",
  binds: [accountId, ownerId, amount],
});

export const kasShort = async (env: Env, ownerId: string, accountId: string, amount: number) => {
  const a = await env.DB.prepare("SELECT name, kind, balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(accountId, ownerId).first<{ name: string; kind: string; balance: number }>();
  return a?.kind === "kas" && Number(a.balance) < amount ? a.name : null;
};

export const kasDelta = (env: Env, ownerId: string, accountId: string, delta: number, entryId: string) =>
  env.DB.prepare("UPDATE shop_accounts SET balance = balance + ?, updated_at = ? WHERE id = ? AND owner_id = ? AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)").bind(delta, nowIso(), accountId, ownerId, entryId, ownerId);

export const publishShopBook = async (env: Env, ownerId: string, shopId: string) => {
  try {
    const durableId = env.REALTIME_ROOM.idFromName(`member:${ownerId}`);
    await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", { method: "POST", body: JSON.stringify({ event: "shop_book.changed", payload: { shopId, userId: ownerId } }) });
  } catch {  }
};

export const pickBookAccount = (raw: unknown, book: { accounts: ShopAccountRow[]; fallback: ShopAccountRow | null }) => {
  const want = typeof raw === "string" ? raw : "";
  return (want ? book.accounts.find((a) => a.id === want) : book.fallback) ?? null;
};

export const transferRejected = async (env: Env, ownerId: string, key: string, kas: { id: string; name: string }, need?: number) => {
  const dup = await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first();
  if (dup) return json({ error: "Sudah tercatat." }, { status: 409 });
  const now = await env.DB.prepare("SELECT balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(kas.id, ownerId).first<{ balance: number }>();
  if (need !== undefined && Number(now?.balance) >= need) return json({ error: "Datanya baru saja berubah. Tutup lalu buka lagi formnya." }, { status: 409 });
  return json(
    { error: `Saldo ${kas.name} cuma Rp${Math.max(0, Math.round(Number(now?.balance) || 0)).toLocaleString("id-ID")}. Kas tunai tidak bisa minus — kalau ada penjualan yang belum dicatat, catat dulu.`, code: KAS_KURANG },
    { status: 409 }
  );
};

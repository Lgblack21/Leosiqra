import { shiftDateStr } from "../dasar/tanggal";
import { type Env } from "../dasar/env";
import { recordBookExpense } from "./penjualan";
import { nowIso, todayWIB } from "../dasar/umum";
import { sendWebPushToUser, formatRupiahForPush } from "../notifikasi/push";
import { shopBook } from "./kas";

export const recurringTableMissing = (e: unknown) => e instanceof Error && /no such table: shop_recurring/i.test(e.message);
export const RECURRING_NOT_READY = "Biaya rutin belum aktif (menunggu pembaruan database). Coba lagi nanti.";
export const RECURRING_MAX = 30;

const monthDate = (y: number, m0: number, day: number) => {
  const last = new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m0, Math.min(day, last))).toISOString().slice(0, 10);
};

export const firstRecurring = (freq: string, day: number, from: string) => {
  const [y, m] = from.split("-").map(Number);
  if (freq === "mingguan") {
    const dow = new Date(`${from}T00:00:00Z`).getUTCDay() || 7;
    return shiftDateStr(from, (day - dow + 7) % 7);
  }
  const d = monthDate(y, m - 1, day);
  return d >= from ? d : monthDate(y, m, day);
};

export const nextRecurring = (freq: string, day: number, due: string) => {
  if (freq === "mingguan") return shiftDateStr(due, 7);
  const [y, m] = due.split("-").map(Number);
  return monthDate(y, m, day);
};

export type ShopRutinRow = { id: string; owner_id: string; shop_id: string; name: string; kind: string; amount: number; account_id: string | null; freq: string; day: number; mode: string; next_date: string; notified_for: string | null };

export const recordRecurring = async (env: Env, row: ShopRutinRow, shopName: string, opts: { amount: number; accountId: string; date: string }) => {
  const res = await recordBookExpense(env, row.owner_id, { id: row.shop_id, name: shopName }, { expenseKey: `rutin:${row.id}:${row.next_date}`, amount: opts.amount, item: row.name, kind: row.kind, accountId: opts.accountId, date: opts.date });
  if (!res.ok && "error" in res && res.error) return { ok: false as const, error: res.error };
  const adv = await env.DB.prepare("UPDATE shop_recurring SET next_date = ?, notified_for = NULL, updated_at = ? WHERE id = ? AND owner_id = ? AND next_date = ?").bind(nextRecurring(row.freq, row.day, row.next_date), nowIso(), row.id, row.owner_id, row.next_date).run();
  return { ok: true as const, fresh: res.ok && adv.meta.changes > 0 };
};

export const processShopRecurring = async (env: Env) => {
  const today = todayWIB();
  let rows: (ShopRutinRow & { shop_name: string })[];
  try {
    rows = (await env.DB.prepare(
      `SELECT r.id, r.owner_id, r.shop_id, r.name, r.kind, r.amount, r.account_id, r.freq, r.day, r.mode, r.next_date, r.notified_for, s.name AS shop_name
         FROM shop_recurring r JOIN shops s ON s.id = r.shop_id AND s.user_id = r.owner_id JOIN users us ON us.id = r.owner_id
        WHERE r.next_date <= ? AND COALESCE(us.status, '') <> 'NONAKTIF' AND (r.mode = 'otomatis' OR COALESCE(r.notified_for, '') <> r.next_date)
        ORDER BY r.next_date LIMIT 2000`
    ).bind(today).all<ShopRutinRow & { shop_name: string }>()).results ?? [];
  } catch (e) {
    if (recurringTableMissing(e)) return;
    throw e;
  }
  const claim = async (r: ShopRutinRow) =>
    (await env.DB.prepare("UPDATE shop_recurring SET notified_for = ? WHERE id = ? AND next_date = ? AND COALESCE(notified_for, '') <> ?").bind(r.next_date, r.id, r.next_date, r.next_date).run()).meta.changes > 0;
  for (const r of rows) {
    try {
      const url = `/usahaku?id=${encodeURIComponent(r.shop_id)}#biaya`;
      if (r.mode !== "otomatis") {
        if (await claim(r)) await sendWebPushToUser(env, r.owner_id, `🧾 Waktunya bayar ${r.name}`, `${formatRupiahForPush(r.amount)} untuk ${r.shop_name}. Sudah dibayar? Catat di Usahaku › Biaya.`, url);
        continue;
      }
      for (let n = 0; n < 12 && r.next_date <= today; n++) {
        const book = await shopBook(env, r.owner_id, r.shop_id);
        const kas = book.accounts.find((a) => a.id === r.account_id);
        const res = kas ? await recordRecurring(env, r, r.shop_name, { amount: r.amount, accountId: kas.id, date: r.next_date }) : { ok: false as const, error: "Kas yang dipilih sudah tidak ada." };
        if (!res.ok) {
          if (await claim(r)) await sendWebPushToUser(env, r.owner_id, `⚠️ ${r.name} belum tercatat`, `${res.error} Cek di Usahaku › Biaya.`, url);
          break;
        }
        if (res.fresh) await sendWebPushToUser(env, r.owner_id, `🧾 ${r.name} dicatat otomatis`, `${formatRupiahForPush(r.amount)} dari ${kas?.name ?? "kas"} · ${r.shop_name}.`, url);
        r.next_date = nextRecurring(r.freq, r.day, r.next_date);
        r.notified_for = null;
      }
    } catch (error) {
      console.error(`Biaya rutin usaha ${r.id} gagal:`, error);
    }
  }
};

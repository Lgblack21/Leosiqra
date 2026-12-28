import { type Env } from "../dasar/env";
import { parseJson, json } from "../dasar/http";
import { ITEM_MAX_PRICE, listingsTableMissing } from "./dasar";
import { isRealDateStr } from "../dasar/masukan";
import { todayWIB, nowIso, generateId } from "../dasar/umum";
import { quickTxBalanceStatements } from "../uang/catat";

export async function handleItemSell(request: Request, env: Env, userId: string, itemId: string) {
  const raw = await parseJson<Record<string, unknown>>(request);
  const price = typeof raw.price === "number" && Number.isFinite(raw.price) && raw.price > 0 && raw.price <= ITEM_MAX_PRICE ? Math.round(raw.price * 100) / 100 : null;
  if (!price) return json({ error: "Isi harga lakunya." }, { status: 400 });
  const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
  const record = raw.account_id !== null && raw.account_id !== undefined && raw.account_id !== "";
  const item = await env.DB.prepare("SELECT name, brand, status FROM items WHERE id = ? AND user_id = ?").bind(itemId, userId).first<{ name: string; brand: string | null; status: string }>();
  if (!item) return json({ error: "Barang tidak ditemukan." }, { status: 404 });
  if (item.status !== "aktif") return json({ error: "Barang ini sudah tidak aktif (terjual/hilang)." }, { status: 409 });
  const now = nowIso();
  const label = [item.brand, item.name].filter(Boolean).join(" ").slice(0, 120);
  if (!record) {
    const res = await env.DB.prepare("UPDATE items SET status = 'terjual', manual_value = ?, value_mode = 'manual', updated_at = ? WHERE id = ? AND user_id = ? AND status = 'aktif'").bind(price, now, itemId, userId).run();
    if (!res.meta.changes) return json({ error: "Barang ini baru saja berubah. Muat ulang lalu coba lagi." }, { status: 409 });
    await closeListingsForSoldItem(env, userId, itemId, price, date, now);
    return json({ ok: true, transactionId: null });
  }
  const account = typeof raw.account_id === "string"
    ? await env.DB.prepare("SELECT id, currency FROM accounts WHERE id = ? AND user_id = ?").bind(raw.account_id, userId).first<{ id: string; currency: string | null }>()
    : null;
  if (!account) return json({ error: "Rekening tidak ditemukan." }, { status: 404 });
  if ((account.currency || "IDR") !== "IDR") return json({ error: "Pilih rekening Rupiah untuk hasil jual ini." }, { status: 400 });
  const txId = generateId();
  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, date, display_date, note, status, related_id, related_type, created_at, updated_at)
       SELECT ?, ?, 'pemasukan', ?, ?, 'Pemasukan', 'Jual Barang', 'IDR', ?, ?, ?, ?, 'VERIFIED', ?, 'item', ?, ?
        WHERE EXISTS (SELECT 1 FROM items WHERE id = ? AND user_id = ? AND status = 'aktif')`
    ).bind(txId, userId, price, price, account.id, date, date, `Jual ${label}`, itemId, now, now, itemId, userId),
    ...quickTxBalanceStatements(env, userId, txId, account.id, "pemasukan", price),
    env.DB.prepare(
      `UPDATE items SET status = 'terjual', manual_value = ?, value_mode = 'manual', updated_at = ?
        WHERE id = ? AND user_id = ? AND EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)`
    ).bind(price, now, itemId, userId, txId, userId),
  ]);
  if (!results[0]?.meta.changes) return json({ error: "Barang ini baru saja berubah. Muat ulang lalu coba lagi." }, { status: 409 });
  await closeListingsForSoldItem(env, userId, itemId, price, date, now);
  try {
    const durableId = env.REALTIME_ROOM.idFromName(`member:${userId}`);
    await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", { method: "POST", body: JSON.stringify({ event: "transaction.created", payload: { id: txId, userId } }) });
  } catch {  }
  return json({ ok: true, transactionId: txId }, { status: 201 });
}

const closeListingsForSoldItem = async (env: Env, userId: string, itemId: string, price: number, date: string, now: string) => {
  try {
    await env.DB.prepare("UPDATE listings SET status = 'terjual', sold_price = ?, sold_at = ?, updated_at = ? WHERE item_id = ? AND user_id = ? AND status = 'dijual'")
      .bind(Math.round(price), date, now, itemId, userId).run();
  } catch (error) {
    if (!listingsTableMissing(error)) console.error("Tutup iklan barang terjual gagal:", error instanceof Error ? error.message : error);
  }
};

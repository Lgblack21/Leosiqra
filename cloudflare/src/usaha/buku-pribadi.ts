import { type Env } from "../dasar/env";

export const bookTableMissing = (e: unknown) => e instanceof Error && /no such table: shop_(accounts|entries)/i.test(e.message);

export const isShopBookPersonalTx = async (env: Env, userId: string, txId: string) => {
  const row = await env.DB.prepare("SELECT related_type, payload_json FROM transactions WHERE id = ? AND user_id = ?").bind(txId, userId).first<{ related_type: string | null; payload_json: string | null }>();
  if (!row || row.related_type !== "shop" || !row.payload_json) return false;
  let entryId = "";
  try { entryId = String((JSON.parse(row.payload_json) as { shopEntryId?: unknown }).shopEntryId ?? ""); } catch { return false; }
  if (!entryId) return false;
  try { return Boolean(await env.DB.prepare("SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entryId, userId).first()); } catch (e) { if (bookTableMissing(e)) return false; throw e; }
};

export const SHOP_BOOK_TX_LOCKED = "Ini setor modal / ambil uang dari Usahaku. Ubah atau hapus dari Usahaku › Kas supaya saldo usaha ikut menyesuaikan.";

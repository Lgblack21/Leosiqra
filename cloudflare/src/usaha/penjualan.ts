import { type Env } from "../dasar/env";
import { type SaleLine, shopMoney, shopText } from "./dasar";
import { type StockMoveInput, stockMoveStatements } from "./stok";
import { generateId, nowIso } from "../dasar/umum";
import { quickTxBalanceStatements } from "../uang/catat";
import { type ShopAccountRow, SHOP_PAY_METHODS, bookInsert, kasDelta, publishShopBook, cashEnough } from "./kas";
import { isRealDateStr } from "../dasar/masukan";
import { saleCost } from "./modal";

export const recordShopSale = async (env: Env, userId: string, shop: { id: string; name: string }, input: { saleKey: string; amount: number; qty: number; product: string; buyer: string; items?: SaleLine[]; accountId: string; date: string; source?: "website"; by?: { id: string; name: string }; stock?: StockMoveInput[]; book?: SaleBook; modal?: number | null }) => {
  if (input.book) return recordBookSale(env, userId, shop, { ...input, book: input.book });
  const txId = generateId();
  const now = nowIso();
  const note = `[${shop.name}] ${input.product ? `${input.product}${input.qty > 1 ? ` ×${input.qty}` : ""}` : "Penjualan"}${input.buyer ? ` · ${input.buyer}` : ""}${input.source === "website" ? " · via website" : ""}${input.by ? ` · oleh ${input.by.name}` : ""}`.slice(0, 200);
  const payload = { saleId: input.saleKey, product: input.product || null, qty: input.qty, ...(input.buyer ? { buyer: input.buyer } : {}), ...(input.items?.length ? { items: input.items } : {}), ...(input.source ? { source: input.source } : {}), ...(input.by ? { staffId: input.by.id, staffName: input.by.name } : {}) };
  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, date, display_date, note, status, related_id, related_type, payload_json, created_at, updated_at)
       SELECT ?, ?, 'pemasukan', ?, ?, 'Usaha & Freelance', 'Penjualan', 'IDR', ?, ?, ?, ?, 'VERIFIED', ?, 'shop', ?, ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND related_type = 'shop' AND json_valid(payload_json) AND json_extract(payload_json, '$.saleId') = ?)`
    ).bind(txId, userId, input.amount, input.amount, input.accountId, input.date, input.date, note, shop.id, JSON.stringify(payload), now, now, userId, input.saleKey),
    ...quickTxBalanceStatements(env, userId, txId, input.accountId, "pemasukan", input.amount),
    ...(input.stock ?? []).flatMap((m) => stockMoveStatements(env, userId, shop.id, m, input.date, txId)),
  ]);
  if (!results[0]?.meta.changes) return { ok: false as const };
  try {
    const durableId = env.REALTIME_ROOM.idFromName(`member:${userId}`);
    await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", { method: "POST", body: JSON.stringify({ event: "transaction.created", payload: { id: txId, userId } }) });
  } catch {  }
  return { ok: true as const, id: txId };
};

const SHOP_EXPENSE_KINDS = ["Bahan & Stok", "Kemasan", "Operasional", "Ongkir", "Iklan & Promosi", "Gaji", "Sewa", "Listrik & Air", "Beli hadiah", "Lainnya"] as const;
export const shopExpenseKind = (v: unknown) => (SHOP_EXPENSE_KINDS as readonly string[]).includes(v as string) ? (v as string) : "Lainnya";

export const recordShopExpense = async (env: Env, userId: string, shop: { id: string; name: string }, input: { expenseKey: string; amount: number; item: string; kind: string; accountId: string; date: string; by?: { id: string; name: string }; stock?: { materialId: string; qty: number } | null; bookAccountId?: string; tempo?: { party: string; due: string | null } }) => {
  if (input.bookAccountId || input.tempo) return recordBookExpense(env, userId, shop, { ...input, accountId: input.bookAccountId ?? "" });
  const txId = generateId();
  const now = nowIso();
  const note = `[${shop.name}] ${input.item || input.kind}${input.by ? ` · oleh ${input.by.name}` : ""}`.slice(0, 200);
  const payload = { expenseId: input.expenseKey, item: input.item || null, ...(input.by ? { staffId: input.by.id, staffName: input.by.name } : {}) };
  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, date, display_date, note, status, related_id, related_type, payload_json, created_at, updated_at)
       SELECT ?, ?, 'pengeluaran', ?, ?, 'Biaya Usaha', ?, 'IDR', ?, ?, ?, ?, 'VERIFIED', ?, 'shop', ?, ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND related_type = 'shop' AND json_valid(payload_json) AND json_extract(payload_json, '$.expenseId') = ?)`
    ).bind(txId, userId, input.amount, input.amount, input.kind, input.accountId, input.date, input.date, note, shop.id, JSON.stringify(payload), now, now, userId, input.expenseKey),
    ...quickTxBalanceStatements(env, userId, txId, input.accountId, "pengeluaran", input.amount),
    ...(input.stock ? stockMoveStatements(env, userId, shop.id, { materialId: input.stock.materialId, qty: input.stock.qty, kind: "beli", key: `exp:${input.expenseKey}`, cost: input.amount, note: input.item, byName: input.by?.name ?? null }, input.date, txId) : []),
  ]);
  if (!results[0]?.meta.changes) return { ok: false as const };
  try {
    const durableId = env.REALTIME_ROOM.idFromName(`member:${userId}`);
    await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", { method: "POST", body: JSON.stringify({ event: "transaction.created", payload: { id: txId, userId } }) });
  } catch {  }
  return { ok: true as const, id: txId };
};

export type SaleBook = { accountId: string | null; channel: string; channelType: "langsung" | "marketplace"; payMethod: string | null; fees: { label: string; amount: number }[]; reseller: boolean; bon?: { party: string; wa: string | null; due: string | null } };

const parseSaleFees = (raw: unknown, channel: string) => {
  const rows = (Array.isArray(raw) ? raw : []).slice(0, 12).map((f) => (f && typeof f === "object" ? (f as Record<string, unknown>) : {}));
  const fees: { label: string; amount: number }[] = [];
  for (const f of rows) {
    const amount = shopMoney(f.amount);
    if (!amount) continue;
    fees.push({ label: shopText(f.label, 60) || `Biaya admin ${channel}`.slice(0, 60), amount });
  }
  return fees;
};

export const parseSaleBook = (raw: Record<string, unknown>, book: { accounts: ShopAccountRow[]; fallback: ShopAccountRow | null }, amount: number): SaleBook | string => {
  const channelType = raw.channel_type === "marketplace" ? "marketplace" : "langsung";
  const channel = shopText(raw.channel, 24) || (channelType === "marketplace" ? "Marketplace" : "Offline");
  const fees = channelType === "marketplace" ? parseSaleFees(raw.fees, channel) : [];
  const fee = fees.reduce((a, f) => a + f.amount, 0);
  if (fee > amount) return "Total biaya lebih besar dari harga jual.";
  if (channelType === "langsung" && raw.bon && typeof raw.bon === "object") {
    const b = raw.bon as Record<string, unknown>;
    const party = shopText(b.party, 60);
    if (!party) return "Isi nama pelanggan untuk bon.";
    const wa = typeof b.wa === "string" && /^\+?\d[\d\s-]{6,18}$/.test(b.wa.trim()) ? b.wa.replace(/[^\d+]/g, "") : null;
    const due = isRealDateStr(b.due) && b.due >= "2000-01-01" && b.due <= "2100-12-31" ? b.due : null;
    return { accountId: null, channel, channelType, payMethod: "bon", fees: [], reseller: raw.reseller === true, bon: { party, wa, due } };
  }
  const settled = channelType === "langsung" || raw.settled === true;
  let accountId: string | null = null;
  if (settled) {
    const want = typeof raw.shop_account_id === "string" ? raw.shop_account_id : "";
    const acc = want ? book.accounts.find((a) => a.id === want) : book.fallback;
    if (!acc) return "Pilih kas usaha tujuan.";
    accountId = acc.id;
  }
  const payMethod = channelType === "langsung" ? ((SHOP_PAY_METHODS as readonly string[]).includes(raw.pay_method as string) ? (raw.pay_method as string) : "tunai") : null;
  return { accountId, channel, channelType, payMethod, fees, reseller: raw.reseller === true };
};

const recordBookSale = async (env: Env, ownerId: string, shop: { id: string; name: string }, input: { saleKey: string; amount: number; qty: number; product: string; buyer: string; items?: SaleLine[]; date: string; source?: "website"; by?: { id: string; name: string }; stock?: StockMoveInput[]; book: SaleBook; modal?: number | null }) => {
  const id = generateId();
  const fee = input.book.fees.reduce((a, f) => a + f.amount, 0);
  const net = input.amount - fee;
  const status = input.book.accountId ? "selesai" : "menunggu";
  const cost = await saleCost(env, ownerId, shop.id, input.items, input.modal);
  const bon = input.book.bon;
  const payload = { product: input.product || null, qty: input.qty, ...(cost.items?.length ? { items: cost.items } : {}), ...(cost.cogs !== null ? { cogs: cost.cogs, cogsSrc: cost.src } : {}), ...(input.book.fees.length ? { fees: input.book.fees } : {}), ...(input.source ? { source: input.source } : {}), ...(bon?.wa ? { wa: bon.wa } : {}) };
  const results = await env.DB.batch([
    bookInsert(env, ownerId, shop.id, {
      id, key: `sale:${input.saleKey}`, type: "jual", date: input.date, amount: input.amount, fee, net, accountId: input.book.accountId,
      channel: input.book.channel, channelType: input.book.channelType, payMethod: input.book.payMethod, status, buyer: bon ? bon.party : input.buyer || null,
      reseller: input.book.reseller, note: input.product || null, payload, by: input.by ?? null,
      ...(bon ? { party: bon.party, dueDate: bon.due } : {}),
    }),
    ...(input.book.accountId ? [kasDelta(env, ownerId, input.book.accountId, net, id)] : []),
    ...(input.stock ?? []).flatMap((m) => stockMoveStatements(env, ownerId, shop.id, m, input.date, id, "shop_entries")),
  ]);
  if (!results[0]?.meta.changes) return { ok: false as const };
  await publishShopBook(env, ownerId, shop.id);
  return { ok: true as const, id };
};

export const recordBookExpense = async (env: Env, ownerId: string, shop: { id: string; name: string }, input: { expenseKey: string; amount: number; item: string; kind: string; accountId: string; date: string; by?: { id: string; name: string }; stock?: { materialId: string; qty: number } | null; tempo?: { party: string; due: string | null } }) => {
  const id = generateId();
  if (input.tempo) {
    const t = input.tempo;
    const r = await env.DB.batch([
      bookInsert(env, ownerId, shop.id, { id, key: `exp:${input.expenseKey}`, type: "biaya", date: input.date, amount: input.amount, net: input.amount, accountId: null, payMethod: "tempo", status: "menunggu", category: input.kind, note: input.item || null, buyer: t.party, party: t.party, dueDate: t.due, payload: { item: input.item || null }, by: input.by ?? null }),
      ...(input.stock ? stockMoveStatements(env, ownerId, shop.id, { materialId: input.stock.materialId, qty: input.stock.qty, kind: "beli", key: `exp:${input.expenseKey}`, cost: input.amount, note: input.item, byName: input.by?.name ?? null }, input.date, id, "shop_entries") : []),
    ]);
    if (!r[0]?.meta.changes) return { ok: false as const };
    await publishShopBook(env, ownerId, shop.id);
    return { ok: true as const, id };
  }
  const results = await env.DB.batch([
    bookInsert(env, ownerId, shop.id, { id, key: `exp:${input.expenseKey}`, type: "biaya", date: input.date, amount: input.amount, net: input.amount, accountId: input.accountId, category: input.kind, note: input.item || null, payload: { item: input.item || null }, by: input.by ?? null }, cashEnough(ownerId, input.accountId, input.amount)),
    kasDelta(env, ownerId, input.accountId, -input.amount, id),
    ...(input.stock ? stockMoveStatements(env, ownerId, shop.id, { materialId: input.stock.materialId, qty: input.stock.qty, kind: "beli", key: `exp:${input.expenseKey}`, cost: input.amount, note: input.item, byName: input.by?.name ?? null }, input.date, id, "shop_entries") : []),
  ]);
  if (!results[0]?.meta.changes) {
    const dup = await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, `exp:${input.expenseKey}`).first();
    if (dup) return { ok: false as const };
    const kas = await env.DB.prepare("SELECT name, balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(input.accountId, ownerId).first<{ name: string; balance: number }>();
    return { ok: false as const, error: `Saldo ${kas?.name ?? "kas"} cuma Rp${Math.max(0, Math.round(Number(kas?.balance) || 0)).toLocaleString("id-ID")}. Kas tunai tidak bisa minus — catat dari kas lain, atau catat dulu penjualan yang belum tercatat.` };
  }
  await publishShopBook(env, ownerId, shop.id);
  return { ok: true as const, id };
};

export const parseShopExpense = (raw: Record<string, unknown>) => {
  const amount = typeof raw.amount === "number" && Number.isFinite(raw.amount) ? Math.round(raw.amount) : 0;
  if (amount < 1 || amount > 1e11) return "Isi nominal pengeluarannya.";
  const item = shopText(raw.item, 80);
  if (!item) return "Tulis untuk apa, mis. tepung 5 kg atau ongkir.";
  const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
  if (!requestId) return "Permintaan tidak valid. Muat ulang halaman.";
  return { amount, item, kind: shopExpenseKind(raw.kind), requestId };
};

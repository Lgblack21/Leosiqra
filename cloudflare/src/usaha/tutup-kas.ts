import { type Env } from "../dasar/env";
import { type ShopAccountRow, bookInsert, kasDelta, publishShopBook } from "./kas";
import { generateId, todayWIB } from "../dasar/umum";
import { json } from "../dasar/http";

export const cashState = async (env: Env, ownerId: string, kasId: string) => {
  const kas = await env.DB.prepare("SELECT balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(kasId, ownerId).first<{ balance: number }>();
  const last = await env.DB.prepare("SELECT id, amount, net, date, created_at, by_name, payload_json FROM shop_entries WHERE owner_id = ? AND account_id = ? AND type = 'tutup_kas' ORDER BY created_at DESC LIMIT 1").bind(ownerId, kasId).first<{ id: string; amount: number; net: number; date: string; created_at: string; by_name: string | null; payload_json: string | null }>();
  const nt = await env.DB.prepare("SELECT COALESCE(SUM(net), 0) AS n FROM shop_entries WHERE owner_id = ? AND account_id = ? AND type = 'jual' AND status = 'selesai' AND pay_method IN ('qris', 'transfer') AND created_at > ?").bind(ownerId, kasId, last?.created_at ?? "").first<{ n: number }>();
  return { balance: Math.round(Number(kas?.balance) || 0), nonTunai: Math.max(0, Math.round(Number(nt?.n) || 0)), last: last ?? null };
};

export const closeCash = async (env: Env, ownerId: string, shopId: string, input: { requestId: string; kas: ShopAccountRow; counted: number; nonTunai: number; dest: ShopAccountRow | null; jaga: string; by?: { id: string; name: string }; balance: number }) => {
  const { kas, counted, nonTunai, dest } = input;
  const expected = input.balance - nonTunai;
  const diff = counted - expected;
  const id = generateId();
  const moveId = generateId();
  const key = `tutup:${input.requestId}`;
  const date = todayWIB();
  const r = await env.DB.batch([
    bookInsert(env, ownerId, shopId, {
      id, key, type: "tutup_kas", date, amount: counted, net: diff, accountId: kas.id, by: input.by ?? null,
      note: diff === 0 ? "Tutup kasir · pas" : diff < 0 ? "Tutup kasir · uang kurang" : "Tutup kasir · uang lebih",
      payload: { counted, expected, nonTunai, ...(input.jaga ? { jaga: input.jaga } : {}) },
    }, { sql: "EXISTS (SELECT 1 FROM shop_accounts WHERE id = ? AND owner_id = ? AND archived_at IS NULL AND kind = 'kas' AND balance = ?)", binds: [kas.id, ownerId, input.balance] }),
    kasDelta(env, ownerId, kas.id, diff, id),
    ...(nonTunai > 0 && dest
      ? [
          bookInsert(env, ownerId, shopId, { id: moveId, key: `tutuppindah:${input.requestId}`, type: "pindah", date, amount: nonTunai, net: nonTunai, accountId: kas.id, toAccountId: dest.id, note: `QRIS/transfer: ${kas.name} → ${dest.name}`, payload: { tutupId: id }, by: input.by ?? null }, { sql: "EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)", binds: [id, ownerId] }),
          kasDelta(env, ownerId, kas.id, -nonTunai, moveId),
          kasDelta(env, ownerId, dest.id, nonTunai, moveId),
        ]
      : []),
  ]);
  if (!r[0]?.meta.changes) {
    const dup = await env.DB.prepare("SELECT net FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first<{ net: number }>();
    if (dup) return json({ error: "Tutup kasir ini sudah tersimpan." }, { status: 409 });
    return json({ error: "Baru saja ada catatan masuk di kas ini. Hitungannya dimuat ulang, cek lagi lalu simpan.", code: "saldo_berubah" }, { status: 409 });
  }
  await publishShopBook(env, ownerId, shopId);
  return json({ ok: true, id, expected, counted, diff, non_tunai: nonTunai }, { status: 201 });
};

import { type Env } from "../dasar/env";
import { json } from "../dasar/http";
import { generateId, nowIso } from "../dasar/umum";
import { LOAN_PAID_SQL, SAVINGS_SQL } from "./pinjaman-dasar";
import { bookInsert, kasDelta, publishShopBook } from "./kas";
import { rp } from "./dasar";

export async function recordLoanPayment(
  env: Env, ownerId: string, shopId: string, loan: { id: string; status: string; disbursed_on: string }, who: string,
  input: { requestId: string; amount: number; kasId: string; date: string; by?: { id: string; name: string }; settle?: { discount: number }; fromSavings?: { borrowerId: string }; denda?: { amount: number; dues: string[] } | null },
) {
  if (loan.status !== "aktif") return json({ error: "Pinjaman ini sudah lunas." }, { status: 409 });
  const id = generateId();
  const dendaId = generateId();
  const key = `angs:${input.requestId}`;
  const discount = input.settle ? Math.max(0, Math.round(input.settle.discount)) : 0;
  const guard = input.settle
    ? {
        sql: `EXISTS (SELECT 1 FROM shop_loans l WHERE l.id = ? AND l.owner_id = ? AND l.status = 'aktif' AND l.total - ${LOAN_PAID_SQL} = ? AND ? <= l.total - l.principal)`,
        binds: [loan.id, ownerId, ownerId, loan.id, input.amount + discount, discount],
      }
    : {
        sql: `EXISTS (SELECT 1 FROM shop_loans l WHERE l.id = ? AND l.owner_id = ? AND l.status = 'aktif' AND l.total - ${LOAN_PAID_SQL} >= ?)`,
        binds: [loan.id, ownerId, ownerId, loan.id, input.amount],
      };
  const paidNow = { sql: "EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)", binds: [id, ownerId] };
  const fs = input.fromSavings;
  if (fs) {
    guard.sql = `${guard.sql} AND ${SAVINGS_SQL} >= ?`;
    guard.binds = [...guard.binds, ownerId, fs.borrowerId, ownerId, fs.borrowerId, input.amount];
  }
  const r = await env.DB.batch([
    bookInsert(env, ownerId, shopId, {
      id, key, type: "angsuran", date: input.date, amount: input.amount, net: input.amount, accountId: fs ? null : input.kasId, refId: loan.id, party: who, buyer: who,
      note: fs ? `Angsuran dari simpanan · ${who}` : input.settle ? `Pelunasan · ${who}` : `Angsuran · ${who}`, by: input.by ?? null,
      ...(discount || fs ? { payload: { ...(discount ? { settleDiscount: discount } : {}), ...(fs ? { fromSavings: true } : {}) } } : {}),
    }, guard),
    ...(fs
      ? [bookInsert(env, ownerId, shopId, { id: generateId(), key: `angssav:${input.requestId}`, type: "simpanan_pakai", date: input.date, amount: input.amount, net: 0, accountId: null, refId: fs.borrowerId, party: who, buyer: who, note: `Simpanan dipakai bayar angsuran · ${who}`, payload: { loanId: loan.id, payId: id } }, paidNow)]
      : [kasDelta(env, ownerId, input.kasId, input.amount, id)]),
    ...(discount
      ? [
          env.DB.prepare(`UPDATE shop_loans SET total = total - ? WHERE id = ? AND owner_id = ? AND ${paidNow.sql}`).bind(discount, loan.id, ownerId, ...paidNow.binds),
          bookInsert(env, ownerId, shopId, { id: generateId(), key: `angsdisk:${input.requestId}`, type: "pinjam_diskon", date: input.date, amount: discount, net: 0, accountId: input.kasId, refId: loan.id, party: who, buyer: who, note: `Potongan pelunasan · ${who}`, payload: { payId: id } }, paidNow),
        ]
      : []),
    ...(input.denda && !fs
      ? [
          bookInsert(env, ownerId, shopId, { id: dendaId, key: `angsdenda:${input.requestId}`, type: "pinjam_denda", date: input.date, amount: input.denda.amount, net: input.denda.amount, accountId: input.kasId, refId: loan.id, party: who, buyer: who, note: `Denda telat · ${who}`, by: input.by ?? null, payload: { payId: id, dues: input.denda.dues } }, paidNow),
          kasDelta(env, ownerId, input.kasId, input.denda.amount, dendaId),
        ]
      : []),
    env.DB.prepare(`UPDATE shop_loans SET status = 'lunas', closed_at = ? WHERE id = ? AND owner_id = ? AND status = 'aktif' AND total <= ${LOAN_PAID_SQL}`).bind(nowIso(), loan.id, ownerId, ownerId, loan.id),
  ]);
  if (!r[0]?.meta.changes) {
    if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first()) return json({ error: "Sudah tercatat." }, { status: 409 });
    const left = await env.DB.prepare(`SELECT status, principal, total, total - ${LOAN_PAID_SQL} AS sisa FROM shop_loans WHERE id = ? AND owner_id = ?`).bind(ownerId, loan.id, loan.id, ownerId).first<{ status: string; principal: number; total: number; sisa: number }>();
    if (left?.status !== "aktif") return json({ error: "Pinjaman ini sudah lunas." }, { status: 409 });
    if (input.settle && discount > Number(left?.total) - Number(left?.principal)) return json({ error: `Potongan maksimal sebesar jasanya, ${rp(Number(left?.total) - Number(left?.principal))}.` }, { status: 409 });
    if (input.settle) return json({ error: `Sisa pinjaman sekarang ${rp(Number(left?.sisa) || 0)}. Muat ulang lalu coba lagi.` }, { status: 409 });
    if (fs) {
      const bal = Number((await env.DB.prepare(`SELECT ${SAVINGS_SQL} AS n`).bind(ownerId, fs.borrowerId, ownerId, fs.borrowerId).first<{ n: number }>())?.n) || 0;
      if (bal < input.amount) return json({ error: `Simpanan ${who} cuma ${rp(bal)}.` }, { status: 409 });
    }
    return json({ error: `Melebihi sisa pinjaman. Sisanya ${rp(Number(left?.sisa) || 0)}.` }, { status: 409 });
  }
  await publishShopBook(env, ownerId, shopId);
  return json({ ok: true, id, lunas: (r[r.length - 1]?.meta.changes ?? 0) > 0 }, { status: 201 });
}

import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import { resolveIdrAmount } from "./kurs";
import { nowIso, generateId } from "../dasar/umum";

const CARD_CYCLE_FIELDS: Array<[string, string, (v: number) => number | null]> = [
  ["statement_day", "statementDay", (v) => (Number.isFinite(v) ? Math.min(28, Math.max(1, Math.round(v))) : null)],
  ["due_day", "dueDay", (v) => (Number.isFinite(v) ? Math.min(28, Math.max(1, Math.round(v))) : null)],
  ["min_payment_percent", "minPaymentPercent", (v) => (Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : null)],
  ["min_payment_amount", "minPaymentAmount", (v) => (Number.isFinite(v) ? Math.max(0, v) : null)],
];

export const hasCardCycleFields = (payload: Record<string, unknown>) =>
  CARD_CYCLE_FIELDS.some(([key]) => payload[key] !== undefined);

export const applyCardCycleFields = (payload: Record<string, unknown>, target: Record<string, unknown>) => {
  for (const [key, prop, normalize] of CARD_CYCLE_FIELDS) {
    if (payload[key] === undefined) continue;
    const value = payload[key] === null || payload[key] === "" ? null : normalize(Number(payload[key]));
    if (value === null) delete target[prop];
    else target[prop] = value;
  }
};

export const CARD_NETWORKS = new Set(["visa", "mastercard", "jcb", "amex", "gpn"]);
export const CARD_REMINDER_OPTIONS = new Set([0, 1, 3, 5, 7]);

export const hasCardIdentityFields = (payload: Record<string, unknown>) =>
  payload.card_last4 !== undefined || payload.card_network !== undefined || payload.reminder_days !== undefined || payload.purpose !== undefined;

export const applyCardIdentityFields = (payload: Record<string, unknown>, target: Record<string, unknown>): string | null => {
  if (payload.card_last4 !== undefined) {
    const v = payload.card_last4 === null ? "" : String(payload.card_last4).trim();
    if (!v) delete target.cardLast4;
    else if (/^\d{4}$/.test(v)) target.cardLast4 = v;
    else return "4 digit terakhir kartu harus tepat 4 angka.";
  }
  if (payload.card_network !== undefined) {
    const v = payload.card_network === null ? "" : String(payload.card_network).trim().toLowerCase();
    if (!v) delete target.cardNetwork;
    else if (CARD_NETWORKS.has(v)) target.cardNetwork = v;
    else return "Jaringan kartu tidak dikenal.";
  }
  if (payload.reminder_days !== undefined) {
    if (payload.reminder_days === null || payload.reminder_days === "") delete target.reminderDays;
    else if (CARD_REMINDER_OPTIONS.has(Number(payload.reminder_days))) target.reminderDays = Number(payload.reminder_days);
    else return "Pilihan pengingat tidak dikenal.";
  }
  if (payload.purpose !== undefined) {
    const v = payload.purpose === null ? "" : String(payload.purpose).trim();
    if (!v) delete target.purpose;
    else if (v === "belanja" || v === "nabung") target.purpose = v;
    else return "Fungsi rekening tidak dikenal.";
  }
  return null;
};

export async function handlePayCreditCard(request: Request, env: Env, cardId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<Record<string, unknown>>(request);
  const fromId = typeof payload.from_account_id === "string" ? payload.from_account_id.trim() : "";
  const amount = Math.round(Number(payload.amount) * 100) / 100;
  const date = typeof payload.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(payload.date) && !Number.isNaN(Date.parse(`${payload.date}T00:00:00Z`)) ? payload.date : "";
  const ref = typeof payload.ref === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(payload.ref) ? payload.ref : "";
  if (!fromId || !cardId || fromId === cardId) return json({ error: "Pilih rekening sumber pembayaran." }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1e12) return json({ error: "Nominal pembayaran tidak valid." }, { status: 400 });
  if (!date) return json({ error: "Tanggal pembayaran tidak valid." }, { status: 400 });
  if (!ref) return json({ error: "Permintaan tidak lengkap. Muat ulang halaman lalu coba lagi." }, { status: 400 });

  const rows = await env.DB.prepare("SELECT id, name, type, currency FROM accounts WHERE user_id = ? AND id IN (?, ?)")
    .bind(userId, cardId, fromId)
    .all<{ id: string; name: string; type: string; currency: string | null }>();
  const card = rows.results.find((r) => r.id === cardId);
  const source = rows.results.find((r) => r.id === fromId);
  const isCredit = (type: string) => type === "Credit Card" || type === "kartu";
  if (!card || !isCredit(card.type)) return json({ error: "Kartu kredit tidak ditemukan." }, { status: 404 });
  if (!source) return json({ error: "Rekening sumber tidak ditemukan." }, { status: 404 });
  if (isCredit(source.type)) return json({ error: "Bayar tagihan dari rekening kas, bukan dari kartu kredit lain." }, { status: 400 });
  const currency = card.currency || "IDR";
  if ((source.currency || "IDR") !== currency) return json({ error: "Mata uang rekening sumber harus sama dengan mata uang kartu." }, { status: 400 });

  const refTaken = `CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.payRef') END = ?`;
  const already = await env.DB.prepare(`SELECT 1 AS ok FROM transactions WHERE user_id = ? AND ${refTaken} LIMIT 1`).bind(userId, ref).first();
  if (already) return json({ ok: true, duplicate: true });

  const amountIdr = await resolveIdrAmount(currency, amount, undefined);
  const now = nowIso();
  const iso = `${date}T00:00:00.000Z`;
  const displayDate = new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
  const note = `Bayar tagihan ${card.name}`;
  const meta = JSON.stringify({ payRef: ref, cardPayment: true });
  const outId = generateId();
  const inId = generateId();
  const insertRow = (id: string, accountId: string, targetId: string, side: "Keluar" | "Masuk", guard: string, guardArgs: unknown[]) =>
    env.DB.prepare(
      `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, target_account_id,
                                 date, display_date, note, status, payload_json, created_at, updated_at)
       SELECT ?, ?, 'transfer', ?, ?, 'Transfer', ?, ?, ?, ?, ?, ?, ?, 'VERIFIED', ?, ?, ?
        WHERE ${guard}`
    ).bind(id, userId, amount, amountIdr, `Transfer ${side}`, currency, accountId, targetId, iso, displayDate, `[Transfer ${side}] ${note}`, meta, now, now, ...guardArgs);
  const exists = "EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)";

  await env.DB.batch([
    insertRow(outId, fromId, cardId, "Keluar", `NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND ${refTaken})`, [userId, ref]),
    insertRow(inId, cardId, fromId, "Masuk", exists, [outId, userId]),
    env.DB.prepare(`UPDATE accounts SET balance = balance - ? WHERE id = ? AND user_id = ? AND ${exists}`).bind(amount, fromId, userId, outId, userId),
    env.DB.prepare(`UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ? AND ${exists}`).bind(amount, cardId, userId, inId, userId),
  ]);
  return json({ ok: true, id: outId }, { status: 201 });
}

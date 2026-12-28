import { CARD_REMINDER_OPTIONS } from "../uang/kartu";
import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { type CardCycleSettings, clampCycleDay, lastStatementDate, computeCardCycle } from "../../../src/lib/creditCycle";
import { sendWebPushToUser } from "../notifikasi/push";

const cardReminderDays = (reminderDays: unknown): Set<number> => {
  const n = Number(reminderDays);
  if (reminderDays === undefined || reminderDays === null || !CARD_REMINDER_OPTIONS.has(n)) return new Set([3, 1, 0]);
  if (n === 0) return new Set();
  return new Set([n, 1, 0]);
};

const formatMoneyForPush = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: currency || "IDR", maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency || ""} ${Math.round(amount).toLocaleString("id-ID")}`.trim();
  }
};

export const sendCreditCardDueReminders = async (env: Env) => {
  const today = todayWIB();
  const { results } = await env.DB.prepare(
    `SELECT id, user_id, name, currency, balance, payload_json
       FROM accounts
      WHERE type IN ('Credit Card', 'kartu') AND payload_json LIKE '%dueDay%'`
  ).all<{ id: string; user_id: string; name: string; currency: string | null; balance: number; payload_json: string | null }>();

  for (const card of results ?? []) {
    try {
      let settings: CardCycleSettings & { reminderDays?: unknown } = {};
      try {
        settings = JSON.parse(card.payload_json || "{}") as CardCycleSettings & { reminderDays?: unknown };
      } catch {
        continue;
      }
      const statementDay = clampCycleDay(settings.statementDay);
      if (!statementDay || !clampCycleDay(settings.dueDay)) continue;
      const used = Math.max(0, -(Number(card.balance) || 0));
      if (used <= 0) continue;

      const since = lastStatementDate(today, statementDay);
      const { results: txs } = await env.DB.prepare(
        `SELECT type, sub_category, amount, date FROM transactions
          WHERE account_id = ? AND user_id = ? AND type != 'debt' AND substr(date, 1, 10) > ?`
      )
        .bind(card.id, card.user_id, since)
        .all<{ type: string; sub_category: string | null; amount: number; date: string }>();
      const flows = (txs ?? []).map((t) => {
        const incoming =
          t.type === "pemasukan" || ((t.type === "transfer" || t.type === "topup") && (t.sub_category ?? "").includes("Masuk"));
        return { date: String(t.date).slice(0, 10), delta: incoming ? -(Number(t.amount) || 0) : Number(t.amount) || 0 };
      });

      const cycle = computeCardCycle(used, flows, settings, today);
      if (!cycle || cycle.amountDue <= 0 || !cardReminderDays(settings.reminderDays).has(cycle.daysUntilDue)) continue;

      const tanda = `${cycle.dueDate}/${cycle.daysUntilDue}`;
      const klaim = await env.DB.prepare(
        `UPDATE accounts SET payload_json = json_set(payload_json, '$.pengingatTagihan', ?)
          WHERE id = ? AND json_valid(payload_json) AND COALESCE(json_extract(payload_json, '$.pengingatTagihan'), '') <> ?`
      )
        .bind(tanda, card.id, tanda)
        .run();
      if (!klaim.meta.changes) continue;

      const currency = card.currency || "IDR";
      const when = cycle.daysUntilDue === 0 ? "hari ini" : cycle.daysUntilDue === 1 ? "besok" : `${cycle.daysUntilDue} hari lagi`;
      const [y, m, d] = cycle.dueDate.split("-").map(Number);
      const dueText = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
      await sendWebPushToUser(
        env,
        card.user_id,
        `Tagihan ${card.name} jatuh tempo ${when}`,
        `Tagihan ${formatMoneyForPush(cycle.amountDue, currency)} · minimum ${formatMoneyForPush(cycle.minPayment, currency)} · jatuh tempo ${dueText}.`,
        "/rekening"
      );
    } catch (error) {
      console.error("Gagal memproses pengingat kartu kredit", card.id, error);
    }
  }
};

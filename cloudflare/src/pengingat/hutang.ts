import { type DebtDue, sanitizeDebtDue } from "../uang/catat";
import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { shiftDateStr } from "../dasar/tanggal";
import { dayParts } from "./tanggal";
import { CRON_PER_USER_DEBTS } from "../usaha/pengingat";
import { formatRupiahForPush, sendWebPushToUser } from "../notifikasi/push";

const nextDebtDue = (due: DebtDue, today: string): string | null => {
  if ("date" in due) return due.date >= today ? due.date : null;
  const [y, m] = today.split("-").map(Number);
  const at = (yy: number, mm: number) => {
    const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    return `${yy}-${String(mm).padStart(2, "0")}-${String(Math.min(due.day, last)).padStart(2, "0")}`;
  };
  const thisMonth = at(y, m);
  return thisMonth >= today ? thisMonth : m === 12 ? at(y + 1, 1) : at(y, m + 1);
};

export const sendDebtDueReminders = async (env: Env) => {
  const today = todayWIB();
  const t3 = shiftDateStr(today, 3);
  const t1 = shiftDateStr(today, 1);
  const p3 = dayParts(t3);
  const p1 = dayParts(t1);
  const { results } = await env.DB.prepare(
    `SELECT * FROM (
       SELECT t.id, t.user_id, t.category, t.lender_name, t.amount, t.currency,
              json_extract(t.payload_json, '$.due') AS due,
              COALESCE(json_extract(t.payload_json, '$.dueRemindedFor'), '') AS reminded,
              COALESCE((SELECT SUM(p.amount) FROM transactions p WHERE p.user_id = t.user_id AND p.related_type = 'debt' AND p.related_id = t.id), 0) AS paid,
              ROW_NUMBER() OVER (PARTITION BY t.user_id ORDER BY t.id) AS rn
         FROM transactions t JOIN users u ON u.id = t.user_id
        WHERE t.type = 'debt' AND COALESCE(t.payment_status, '') <> 'lunas'
          AND json_valid(t.payload_json)
          AND (json_extract(t.payload_json, '$.due.date') IN (?, ?)
               OR json_extract(t.payload_json, '$.due.day') = ? OR (? = 1 AND json_extract(t.payload_json, '$.due.day') > ?)
               OR json_extract(t.payload_json, '$.due.day') = ? OR (? = 1 AND json_extract(t.payload_json, '$.due.day') > ?))
          AND COALESCE(u.status, '') <> 'NONAKTIF'
          AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.bills') END, 1) <> 0
     ) WHERE rn <= ? LIMIT 2000`
  )
    .bind(t3, t1, p3.day, p3.isLast, p3.day, p1.day, p1.isLast, p1.day, CRON_PER_USER_DEBTS)
    .all<{ id: string; user_id: string; category: string | null; lender_name: string | null; amount: number; currency: string | null; due: string; reminded: string; paid: number }>();
  for (const r of results ?? []) {
    try {
      let due: DebtDue | null | undefined;
      try {
        due = sanitizeDebtDue(JSON.parse(r.due));
      } catch {
        due = undefined;
      }
      if (!due) continue;
      const next = nextDebtDue(due, today);
      if (!next) continue;
      const stage = next === shiftDateStr(today, 3) ? "h3" : next === shiftDateStr(today, 1) ? "h1" : null;
      if (!stage) continue;
      const marker = `${next}|${stage}`;
      if (r.reminded === marker) continue;
      const remaining = Math.max(0, (Number(r.amount) || 0) - (Number(r.paid) || 0));
      if (remaining <= 0) continue;
      const claim = await env.DB.prepare(
        `UPDATE transactions SET payload_json = json_set(payload_json, '$.dueRemindedFor', ?)
          WHERE id = ? AND user_id = ? AND json_valid(payload_json)
            AND COALESCE(json_extract(payload_json, '$.dueRemindedFor'), '') <> ?`
      )
        .bind(marker, r.id, r.user_id, marker)
        .run();
      if (!claim.meta.changes) continue;
      const amount = !r.currency || r.currency === "IDR" ? formatRupiahForPush(remaining) : `${r.currency} ${remaining}`;
      const when = stage === "h1" ? "besok" : "3 hari lagi";
      const dateLabel = next.split("-").reverse().slice(0, 2).join("/");
      const piutang = r.category === "Piutang";
      const who = r.lender_name?.trim() || (piutang ? "peminjam" : "pemberi pinjaman");
      await sendWebPushToUser(
        env,
        r.user_id,
        piutang ? `💸 Piutang ${who} jatuh tempo ${when}` : `⏰ Hutang ke ${who} jatuh tempo ${when}`,
        piutang
          ? `Sisa ${amount} — waktunya ditagih (${dateLabel}).`
          : `Sisa ${amount}, jatuh tempo ${dateLabel}. Siapkan pembayarannya, lalu catat di Hutang & Piutang.`,
        "/kekayaan#hutang"
      );
    } catch (error) {
      console.error(`Pengingat jatuh tempo hutang ${r.id} gagal:`, error);
    }
  }
};

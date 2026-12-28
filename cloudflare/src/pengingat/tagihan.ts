import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { shiftDateStr } from "../dasar/tanggal";
import { formatRupiahForPush, sendWebPushToUser } from "../notifikasi/push";

export const sendBillReminders = async (env: Env) => {
  const today = todayWIB();
  const target = shiftDateStr(today, 3);
  const { results } = await env.DB.prepare(
    `SELECT * FROM (
       SELECT r.id, r.user_id, r.name, r.type, r.amount, r.account_id, substr(r.next_date, 1, 10) AS due, a.name AS account_name, a.currency,
              ROW_NUMBER() OVER (PARTITION BY r.user_id ORDER BY r.amount DESC, r.id) AS rn
         FROM recurring r JOIN users u ON u.id = r.user_id LEFT JOIN accounts a ON a.id = r.account_id AND a.user_id = r.user_id
        WHERE r.status = 'ACTIVE' AND r.amount > 0 AND r.type IN ('Pengeluaran', 'Tabungan')
          AND substr(r.next_date, 1, 10) = ?
          AND COALESCE(CASE WHEN json_valid(r.payload_json) THEN json_extract(r.payload_json, '$.remindedFor') END, '') <> ?
          AND COALESCE(u.status, '') <> 'NONAKTIF'
          AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.bills') END, 1) <> 0
     ) WHERE rn <= ? LIMIT 2000`
  )
    .bind(target, target, CRON_PER_USER_BILLS)
    .all<{ id: string; user_id: string; name: string; type: string; amount: number; account_name: string | null; currency: string | null; due: string }>();
  const dueLabel = target.split("-").reverse().slice(0, 2).join("/");
  for (const r of results ?? []) {
    try {
      const claim = await env.DB.prepare(
        `UPDATE recurring SET payload_json = json_set(CASE WHEN json_valid(payload_json) THEN payload_json ELSE '{}' END, '$.remindedFor', ?)
          WHERE id = ? AND user_id = ? AND COALESCE(CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.remindedFor') END, '') <> ?`
      )
        .bind(target, r.id, r.user_id, target)
        .run();
      if (!claim.meta.changes) continue;
      const amount = !r.currency || r.currency === "IDR" ? formatRupiahForPush(r.amount) : `${r.currency} ${r.amount}`;
      const saving = r.type === "Tabungan";
      await sendWebPushToUser(
        env,
        r.user_id,
        `📅 ${r.name} ${amount} — 3 hari lagi (${dueLabel})`,
        `${saving ? "Setoran tabungan" : "Tagihan"} ini tercatat otomatis${r.account_name ? ` dari ${r.account_name}` : ""}. Pastikan saldonya cukup.`,
        "/recurring"
      );
    } catch (error) {
      console.error(`Pengingat tagihan ${r.id} gagal:`, error);
    }
  }
};

const CRON_PER_USER_BILLS = 20;

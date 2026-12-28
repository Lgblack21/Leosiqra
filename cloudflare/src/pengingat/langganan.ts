import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { shiftDateStr } from "../dasar/tanggal";
import { dayParts } from "./tanggal";
import { subsTableMissing } from "../langganan/tagihan-rutin";
import { formatRupiahForPush, sendWebPushToUser } from "../notifikasi/push";

const CRON_PER_USER_SUBS = 30;

export const sendSubscriptionReminders = async (env: Env) => {
  const today = todayWIB();
  const tomorrow = shiftDateStr(today, 1);
  const trialDay = shiftDateStr(today, 2);
  const [ty, tm] = tomorrow.split("-").map(Number);
  const tp = dayParts(tomorrow);
  type Row = { id: string; user_id: string; name: string; amount: number; currency: string | null; kind: string; account_name: string | null; target: string };
  let rows: Row[];
  try {
    const res = await env.DB.prepare(
      `SELECT * FROM (
         SELECT s.id, s.user_id, s.name, s.amount, s.currency, a.name AS account_name,
                CASE WHEN s.status = 'coba' THEN 'trial' ELSE 'charge' END AS kind,
                CASE WHEN s.status = 'coba' THEN s.trial_end ELSE ? END AS target,
                ROW_NUMBER() OVER (PARTITION BY s.user_id ORDER BY s.amount DESC, s.id) AS rn
           FROM subscriptions s JOIN users u ON u.id = s.user_id
           LEFT JOIN accounts a ON a.id = s.account_id AND a.user_id = s.user_id
          WHERE COALESCE(u.status, '') <> 'NONAKTIF'
            AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.subscriptions') END, 1) <> 0
            AND (
              (s.status = 'coba' AND s.trial_end = ? AND COALESCE(s.trial_reminded_for, '') <> s.trial_end)
              OR (s.status = 'aktif' AND s.anchor_date <= ? AND COALESCE(s.charge_reminded_for, '') <> ?
                  AND (
                    (s.cycle = 'mingguan' AND CAST(julianday(?) - julianday(s.anchor_date) AS INTEGER) % 7 = 0)
                    OR (s.cycle IN ('bulanan', '3bulan', 'tahunan')
                        AND (CAST(strftime('%d', s.anchor_date) AS INTEGER) = ? OR (? = 1 AND CAST(strftime('%d', s.anchor_date) AS INTEGER) > ?))
                        AND (s.cycle = 'bulanan'
                             OR (s.cycle = '3bulan' AND ((? * 12 + ?) - (CAST(strftime('%Y', s.anchor_date) AS INTEGER) * 12 + CAST(strftime('%m', s.anchor_date) AS INTEGER))) % 3 = 0)
                             OR (s.cycle = 'tahunan' AND CAST(strftime('%m', s.anchor_date) AS INTEGER) = ?))))))
       ) WHERE rn <= ? LIMIT 3000`
    )
      .bind(tomorrow, trialDay, tomorrow, tomorrow, tomorrow, tp.day, tp.isLast, tp.day, ty, tm, tm, CRON_PER_USER_SUBS)
      .all<Row>();
    rows = res.results ?? [];
  } catch (error) {
    if (subsTableMissing(error)) return;
    throw error;
  }
  for (const r of rows) {
    try {
      const col = r.kind === "trial" ? "trial_reminded_for" : "charge_reminded_for";
      const claim = await env.DB.prepare(`UPDATE subscriptions SET ${col} = ? WHERE id = ? AND user_id = ? AND COALESCE(${col}, '') <> ?`)
        .bind(r.target, r.id, r.user_id, r.target)
        .run();
      if (!claim.meta.changes) continue;
      const amount = !r.currency || r.currency === "IDR" ? formatRupiahForPush(r.amount) : `${r.currency} ${r.amount}`;
      if (r.kind === "trial") {
        await sendWebPushToUser(env, r.user_id, `⏳ Masa coba ${r.name} habis lusa`, `Setelah itu mulai ditagih ${amount}. Batalkan sekarang kalau tidak mau lanjut.`, "/langganan");
      } else {
        await sendWebPushToUser(env, r.user_id, `💳 ${r.name} ${amount} ditagih besok`, `${r.account_name ? `Dari ${r.account_name}. ` : ""}Masih dipakai? Kalau tidak, batalkan sebelum tanggal tagih.`, "/langganan");
      }
    } catch (error) {
      console.error(`Pengingat langganan ${r.id} gagal:`, error);
    }
  }
};

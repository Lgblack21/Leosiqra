import { type Env } from "../dasar/env";
import { formatRupiahForPush, sendWebPushToUser } from "../notifikasi/push";
import { todayWIB } from "../dasar/umum";
import { shiftDateStr } from "../dasar/tanggal";
import { computeWeeklyInsights } from "./wawasan-mingguan";
import { buildMonthlyReport } from "./hitung-bulanan";

export const sendDailySummaryNotifications = async (env: Env) => {
  const now = new Date();
  const endOfWibDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 17, 0, 0));
  const startOfWibDay = new Date(endOfWibDay.getTime() - 24 * 60 * 60 * 1000);

  const { results } = await env.DB.prepare(
    `SELECT user_id, type, SUM(COALESCE(NULLIF(amount_idr, 0), amount)) as total
       FROM transactions
      WHERE date >= ? AND date < ? AND type IN ('pengeluaran', 'pemasukan')
      GROUP BY user_id, type`
  )
    .bind(startOfWibDay.toISOString(), endOfWibDay.toISOString())
    .all<{ user_id: string; type: string; total: number }>();

  const totalsByUser = new Map<string, { pengeluaran: number; pemasukan: number }>();
  for (const row of results ?? []) {
    const entry = totalsByUser.get(row.user_id) ?? { pengeluaran: 0, pemasukan: 0 };
    if (row.type === "pengeluaran") entry.pengeluaran = row.total || 0;
    else if (row.type === "pemasukan") entry.pemasukan = row.total || 0;
    totalsByUser.set(row.user_id, entry);
  }

  const penerima = [...totalsByUser].filter(([, totals]) => totals.pengeluaran > 0 || totals.pemasukan > 0).map(([userId]) => userId);
  if (!penerima.length) return;
  const hari = startOfWibDay.toISOString();
  const { results: diklaim } = await env.DB.prepare(
    `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.prefs.summarySent', ?1)
      WHERE id IN (SELECT value FROM json_each(?2))
        AND COALESCE(CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.prefs.notify.summary') END, 1) <> 0
        AND COALESCE(CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.prefs.summarySent') END, '') <> ?1
      RETURNING id`
  )
    .bind(hari, JSON.stringify(penerima))
    .all<{ id: string }>();
  const kirimKe = new Set((diklaim ?? []).map((r) => r.id));

  for (const [userId, totals] of totalsByUser) {
    if (!kirimKe.has(userId)) continue;
    try {
      let body = `Pengeluaran ${formatRupiahForPush(totals.pengeluaran)}`;
      if (totals.pemasukan > 0) {
        body += `, Pemasukan ${formatRupiahForPush(totals.pemasukan)}`;
      }
      await sendWebPushToUser(env, userId, "Ringkasan Kemarin", body, "/transactions/daily");
    } catch (error) {
      console.error(`Gagal mengirim ringkasan harian ke user ${userId}:`, error);
    }
  }
};

const INSIGHT_PUSH_MAX_PER_RUN = 300;

const insightPushCandidates = async (env: Env, flag: "weekly" | "monthly", sentKey: string, marker: string, since: string) => {
  const { results } = await env.DB.prepare(
    `SELECT u.id,
            CASE WHEN json_valid(u.metadata_json) AND json_type(u.metadata_json, '$.prefs.features') = 'array'
                 THEN EXISTS (SELECT 1 FROM json_each(u.metadata_json, '$.prefs.features') f WHERE f.value = 'stiker')
                 ELSE 1 END AS stiker
       FROM users u
      WHERE COALESCE(u.status, '') <> 'NONAKTIF'
        AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.${flag}') END, 1) <> 0
        AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.${sentKey}') END, '') <> ?
        AND EXISTS (SELECT 1 FROM transactions t WHERE t.user_id = u.id AND t.date >= ?)
      LIMIT ?`
  )
    .bind(marker, since, INSIGHT_PUSH_MAX_PER_RUN)
    .all<{ id: string; stiker: number }>();
  return results ?? [];
};

const claimInsightPush = async (env: Env, userId: string, sentKey: string, marker: string) => {
  const res = await env.DB.prepare(
    `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.prefs.${sentKey}', ?)
      WHERE id = ? AND COALESCE(CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.prefs.${sentKey}') END, '') <> ?`
  )
    .bind(marker, userId, marker)
    .run();
  return res.meta.changes > 0;
};

export const sendInsightPushes = async (env: Env) => {
  const today = todayWIB();
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  if (weekday === 1) {
    for (const { id: userId } of await insightPushCandidates(env, "weekly", "weeklySent", today, shiftDateStr(today, -8))) {
      try {
        if (!(await claimInsightPush(env, userId, "weeklySent", today))) continue;
        const { items } = await computeWeeklyInsights(env, userId);
        const top = items.find((i) => i.id !== "weekly-empty");
        if (!top) continue;
        await sendWebPushToUser(env, userId, `📊 ${top.title}`, top.body, top.cta.web);
      } catch (error) {
        console.error(`Gagal mengirim wawasan mingguan ke ${userId}:`, error);
      }
    }
  }
  if (today.endsWith("-01")) {
    const [y, m] = today.slice(0, 7).split("-").map(Number);
    const period = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
    const monthName = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" }).format(new Date(`${period}-01T00:00:00Z`));
    for (const { id: userId, stiker } of await insightPushCandidates(env, "monthly", "monthlySent", period, `${period}-01`)) {
      try {
        if (!(await claimInsightPush(env, userId, "monthlySent", period))) continue;
        const r = await buildMonthlyReport(env, userId, period);
        if (r.txCount === 0) continue;
        const top = r.topCategories[0];
        const net = r.income - r.expense;
        const body =
          `Masuk ${formatRupiahForPush(r.income)} · Keluar ${formatRupiahForPush(r.expense)}` +
          (top ? ` · Terbesar: ${top.category} (${formatRupiahForPush(top.total)})` : "") +
          (net >= 0 ? `. Sisa ${formatRupiahForPush(net)} 👍` : `. Minus ${formatRupiahForPush(-net)}.`);
        await sendWebPushToUser(
          env, userId, `🗓️ Rekap ${monthName}`,
          stiker ? `${body} Ketuk untuk jadikan stiker.` : body,
          stiker ? "/stiker?periode=bulan-lalu" : "/laporan"
        );
      } catch (error) {
        console.error(`Gagal mengirim wawasan bulanan ke ${userId}:`, error);
      }
    }
  }
};

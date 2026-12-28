import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { readUserPrefs } from "../akun/preferensi";
import { budgetPeriodBounds } from "../uang/periode-budget";
import { formatRupiahForPush, sendWebPushToUser } from "../notifikasi/push";

const BUDGET_ALERT_MAX_ROWS = 3000;

export const sendBudgetAlerts = async (env: Env) => {
  const { results } = await env.DB.prepare(
    `SELECT user_id, category, amount FROM (
       SELECT b.user_id, b.category, b.amount, ROW_NUMBER() OVER (PARTITION BY b.user_id ORDER BY b.amount DESC, b.id) AS rn
         FROM budgets b JOIN users u ON u.id = b.user_id
        WHERE b.type = 'pengeluaran' AND b.period = 'monthly' AND b.amount > 0
          AND COALESCE(u.status, '') <> 'NONAKTIF'
          AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.budget') END, 1) <> 0
     ) WHERE rn <= ? LIMIT ?`
  )
    .bind(CRON_PER_USER_BUDGETS, BUDGET_ALERT_MAX_ROWS)
    .all<{ user_id: string; category: string; amount: number }>();
  const byUser = new Map<string, { category: string; amount: number }[]>();
  for (const r of results ?? []) {
    if (!r.category) continue;
    const list = byUser.get(r.user_id) ?? [];
    list.push({ category: r.category, amount: Number(r.amount) || 0 });
    byUser.set(r.user_id, list);
  }
  const today = todayWIB();
  for (const [userId, budgets] of byUser) {
    try {
      const prefs = await readUserPrefs(env, userId);
      const period = budgetPeriodBounds(prefs.budgetStartDay, today);
      const { results: spentRows } = await env.DB.prepare(
        `SELECT category, SUM(COALESCE(NULLIF(amount_idr, 0), amount)) AS total
           FROM transactions
          WHERE user_id = ? AND type = 'pengeluaran' AND COALESCE(related_type, '') <> 'investasi'
            AND substr(date, 1, 10) >= ? AND substr(date, 1, 10) < ?
          GROUP BY category`
      )
        .bind(userId, period.from, period.to)
        .all<{ category: string; total: number }>();
      const spent = new Map((spentRows ?? []).map((r) => [r.category, Number(r.total) || 0]));
      const row = await env.DB.prepare(
        `SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.prefs.budgetAlert') END AS state FROM users WHERE id = ?`
      )
        .bind(userId)
        .first<{ state: string | null }>();
      const oldRaw = row?.state ?? null;
      let state: { p: string; s: Record<string, number> } = { p: period.from, s: {} };
      try {
        const parsed = oldRaw ? (JSON.parse(oldRaw) as { p?: unknown; s?: unknown }) : null;
        if (parsed && parsed.p === period.from && parsed.s && typeof parsed.s === "object") state = { p: period.from, s: { ...(parsed.s as Record<string, number>) } };
      } catch {  }
      const crossed: { category: string; level: 80 | 100; used: number; limit: number }[] = [];
      for (const b of budgets) {
        const used = spent.get(b.category) ?? 0;
        const pct = b.amount > 0 ? (used / b.amount) * 100 : 0;
        const level = pct >= 100 ? 100 : pct >= 80 ? 80 : 0;
        if (level && (Number(state.s[b.category]) || 0) < level) {
          crossed.push({ category: b.category, level, used, limit: b.amount });
          state.s[b.category] = level;
        }
      }
      if (!crossed.length) continue;
      const next = JSON.stringify(state);
      const claim = await env.DB.prepare(
        `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.prefs.budgetAlert', json(?))
          WHERE id = ? AND COALESCE(CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.prefs.budgetAlert') END, '') = ?`
      )
        .bind(next, userId, oldRaw ?? "")
        .run();
      if (!claim.meta.changes) continue;
      crossed.sort((a, b) => b.level - a.level || b.used / b.limit - a.used / a.limit);
      const top = crossed[0];
      const pctText = `${Math.round((top.used / top.limit) * 100)}%`;
      const title = top.level === 100 ? `🚨 Anggaran ${top.category} sudah habis` : `⚠️ Anggaran ${top.category} sudah ${pctText}`;
      const others = crossed.length > 1 ? ` · +${crossed.length - 1} kategori lain` : "";
      const body =
        top.level === 100
          ? `Terpakai ${formatRupiahForPush(top.used)} dari ${formatRupiahForPush(top.limit)} (${pctText}).${others}`
          : `Sisa ${formatRupiahForPush(Math.max(0, top.limit - top.used))} sampai ${period.last.split("-").reverse().slice(0, 2).join("/")}.${others}`;
      await sendWebPushToUser(env, userId, title, body, "/budget");
    } catch (error) {
      console.error(`Peringatan anggaran ${userId} gagal:`, error);
    }
  }
};

const CRON_PER_USER_BUDGETS = 50;

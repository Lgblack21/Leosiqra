import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { shiftDateStr } from "../dasar/tanggal";
import { healthTableMissing } from "./dasar";
import { sendWebPushToUser, formatRupiahForPush } from "../notifikasi/push";
import { isMissingColumn } from "../usaha/dasar";

const CRON_HEALTH_USERS = 25;

export const sendCheckReminders = async (env: Env) => {
  const today = todayWIB();
  const due = shiftDateStr(today, 7);
  const target = `${Number(due.slice(0, 4)) - 1}${due.slice(4)}`;
  const from = shiftDateStr(target, -7);
  let rows: { id: string; user_id: string; item_key: string }[] = [];
  try {
    rows = (await env.DB.prepare(
      `UPDATE health_checks SET reminded = 1
        WHERE reminded = 0 AND id IN (
          SELECT c.id FROM health_checks c JOIN users u ON u.id = c.user_id
           WHERE c.date BETWEEN ? AND ? AND c.reminded = 0 AND c.item_key NOT LIKE 'vaksin:%'
             AND NOT EXISTS (SELECT 1 FROM health_checks n WHERE n.user_id = c.user_id AND n.item_key = c.item_key AND n.date > c.date)
             AND COALESCE(u.status, '') <> 'NONAKTIF'
             AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.bills') END, 1) <> 0
             AND c.user_id IN (
               SELECT DISTINCT c2.user_id FROM health_checks c2 JOIN users u2 ON u2.id = c2.user_id
                WHERE c2.date BETWEEN ? AND ? AND c2.reminded = 0 AND c2.item_key NOT LIKE 'vaksin:%'
                  AND NOT EXISTS (SELECT 1 FROM health_checks n2 WHERE n2.user_id = c2.user_id AND n2.item_key = c2.item_key AND n2.date > c2.date)
                  AND COALESCE(u2.status, '') <> 'NONAKTIF'
                  AND COALESCE(CASE WHEN json_valid(u2.metadata_json) THEN json_extract(u2.metadata_json, '$.prefs.notify.bills') END, 1) <> 0
                ORDER BY c2.user_id LIMIT ${CRON_HEALTH_USERS})
           LIMIT 500)
        RETURNING id, user_id, item_key`
    ).bind(from, target, from, target).all<{ id: string; user_id: string; item_key: string }>()).results ?? [];
  } catch (e) {
    if (healthTableMissing(e)) return;
    throw e;
  }
  const byUser = new Map<string, string[]>();
  for (const r of rows) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r.item_key]);
  for (const [userId, keys] of byUser) {
    try {
      await sendWebPushToUser(
        env, userId,
        `🩺 Sudah hampir setahun sejak cek terakhirmu`,
        `${keys.length} cek kesehatan rutin jatuh tempo dalam seminggu ini. Ingat, ada Cek Kesehatan Gratis setahun sekali di puskesmas.`,
        "/sehat#cek"
      );
    } catch (error) {
      console.error(`Pengingat cek ${userId} gagal:`, error);
    }
  }
};

export const sendClaimFollowups = async (env: Env) => {
  const cutoff = shiftDateStr(todayWIB(), -14);
  let rows: { id: string; user_id: string; title: string }[] = [];
  try {
    rows = (await env.DB.prepare(
      `UPDATE health_claims SET followup_at = ?
        WHERE status = 'diajukan' AND submitted_at <= ? AND (followup_at IS NULL OR followup_at <= ?) AND id IN (
          SELECT c.id FROM health_claims c JOIN users u ON u.id = c.user_id
           WHERE c.status = 'diajukan' AND c.submitted_at <= ? AND (c.followup_at IS NULL OR c.followup_at <= ?)
             AND COALESCE(u.status, '') <> 'NONAKTIF'
             AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.bills') END, 1) <> 0
             AND c.user_id IN (
               SELECT DISTINCT c2.user_id FROM health_claims c2 JOIN users u2 ON u2.id = c2.user_id
                WHERE c2.status = 'diajukan' AND c2.submitted_at <= ? AND (c2.followup_at IS NULL OR c2.followup_at <= ?)
                  AND COALESCE(u2.status, '') <> 'NONAKTIF'
                  AND COALESCE(CASE WHEN json_valid(u2.metadata_json) THEN json_extract(u2.metadata_json, '$.prefs.notify.bills') END, 1) <> 0
                ORDER BY c2.user_id LIMIT ${CRON_HEALTH_USERS})
           LIMIT 500)
        RETURNING id, user_id, title`
    ).bind(todayWIB(), cutoff, cutoff, cutoff, cutoff, cutoff, cutoff).all<{ id: string; user_id: string; title: string }>()).results ?? [];
  } catch (e) {
    if (healthTableMissing(e) || isMissingColumn(e)) return;
    throw e;
  }
  const byUser = new Map<string, string[]>();
  for (const r of rows) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r.title]);
  for (const [userId, titles] of byUser) {
    try {
      await sendWebPushToUser(
        env, userId,
        titles.length === 1 ? `📋 Klaim "${titles[0].slice(0, 40)}" belum ada kabar` : `📋 ${titles.length} klaim asuransi belum ada kabar`,
        "Sudah 14 hari sejak diajukan. Coba hubungi call center asuransimu, lalu perbarui statusnya di Sehatku.",
        "/sehat#asuransi"
      );
    } catch (error) {
      console.error(`Pengingat klaim ${userId} gagal:`, error);
    }
  }
};

export const sendPremiumReminders = async (env: Env) => {
  const today = todayWIB();
  for (const [days, stage] of [[3, "h3"], [1, "h1"]] as const) {
    const target = shiftDateStr(today, days);
    const mark = `${target}|${stage}`;
    let rows: { id: string; user_id: string; insurer_name: string; product: string | null; premium: number | null }[] = [];
    try {
      rows = (await env.DB.prepare(
        `UPDATE health_policies SET reminded_for = ?
          WHERE COALESCE(reminded_for, '') <> ? AND id IN (
            SELECT p.id FROM health_policies p JOIN users u ON u.id = p.user_id
             WHERE p.next_due = ? AND COALESCE(p.reminded_for, '') <> ? AND COALESCE(u.status, '') <> 'NONAKTIF'
               AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.bills') END, 1) <> 0
               AND p.user_id IN (
                 SELECT DISTINCT p2.user_id FROM health_policies p2 JOIN users u2 ON u2.id = p2.user_id
                  WHERE p2.next_due = ? AND COALESCE(p2.reminded_for, '') <> ?
                    AND COALESCE(u2.status, '') <> 'NONAKTIF'
                    AND COALESCE(CASE WHEN json_valid(u2.metadata_json) THEN json_extract(u2.metadata_json, '$.prefs.notify.bills') END, 1) <> 0
                  ORDER BY p2.user_id LIMIT ${CRON_HEALTH_USERS})
             LIMIT 500)
          RETURNING id, user_id, insurer_name, product, premium`
      ).bind(mark, mark, target, mark, target, mark).all<{ id: string; user_id: string; insurer_name: string; product: string | null; premium: number | null }>()).results ?? [];
    } catch (e) {
      if (healthTableMissing(e)) return;
      throw e;
    }
    const byUser = new Map<string, typeof rows>();
    for (const r of rows) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r]);
    for (const [userId, list] of byUser) {
      const r = list[0];
      const when = days === 1 ? "besok" : "3 hari lagi";
      try {
        await sendWebPushToUser(
          env, userId,
          list.length === 1
            ? `🛡️ Premi ${r.insurer_name}${r.premium ? ` ${formatRupiahForPush(r.premium)}` : ""} — ${when}`
            : `🛡️ ${list.length} premi asuransi jatuh tempo ${when}`,
          list.length === 1
            ? `${r.product ? `${r.product}. ` : ""}Bayar tepat waktu supaya perlindunganmu tetap aktif. Catat di Sehatku › Asuransi.`
            : `${list.map((x) => x.insurer_name).join(", ").slice(0, 120)}. Bayar tepat waktu supaya perlindunganmu tetap aktif.`,
          "/sehat#asuransi"
        );
      } catch (error) {
        console.error(`Pengingat premi ${userId} gagal:`, error);
      }
    }
  }
};

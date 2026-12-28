import { type Env } from "../dasar/env";
import { sendWebPushToUser } from "../notifikasi/push";

const DAILY_REMINDER_MAX_PER_RUN = 200;

export const sendDailyReminders = async (env: Env) => {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const minute = wib.getUTCMinutes();
  const half = minute < 30 ? 0 : 30;
  if (minute - half >= 20) return;
  const slot = `${String(wib.getUTCHours()).padStart(2, "0")}:${half === 0 ? "00" : "30"}`;
  const today = wib.toISOString().slice(0, 10);
  const startOfWibDayIso = new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()) - 7 * 60 * 60 * 1000).toISOString();

  const { results } = await env.DB.prepare(
    `SELECT id FROM users
      WHERE json_valid(metadata_json)
        AND json_extract(metadata_json, '$.prefs.reminder.on') = 1
        AND json_extract(metadata_json, '$.prefs.reminder.time') = ?
        AND COALESCE(json_extract(metadata_json, '$.prefs.reminderSent'), '') <> ?
        AND COALESCE(status, '') <> 'NONAKTIF'
      LIMIT ?`
  )
    .bind(slot, today, DAILY_REMINDER_MAX_PER_RUN)
    .all<{ id: string }>();

  for (const { id: userId } of results ?? []) {
    try {
      const claim = await env.DB.prepare(
        `UPDATE users SET metadata_json = json_set(metadata_json, '$.prefs.reminderSent', ?)
          WHERE id = ? AND json_valid(metadata_json) AND COALESCE(json_extract(metadata_json, '$.prefs.reminderSent'), '') <> ?`
      )
        .bind(today, userId, today)
        .run();
      if (!claim.meta.changes) continue;
      const done = await env.DB.prepare("SELECT 1 AS x FROM transactions WHERE user_id = ? AND date >= ? LIMIT 1")
        .bind(userId, startOfWibDayIso)
        .first<{ x: number }>();
      if (done) continue;
      await sendWebPushToUser(env, userId, "Waktunya tutup hari", "Semenit bareng Leo: catat yang tadi, lalu istirahat.", "/input-cepat");
    } catch (error) {
      console.error(`Gagal mengirim pengingat harian ke user ${userId}:`, error);
    }
  }
};

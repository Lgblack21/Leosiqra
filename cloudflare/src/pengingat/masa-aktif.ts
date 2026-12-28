import { type Env } from "../dasar/env";
import { paketSql, tierOf, TIER_LABEL } from "../dasar/paket";
import { sendWebPushToUser } from "../notifikasi/push";

const PLAN_REMIND_MAX_PER_RUN = 500;

export const sendPlanExpiryReminders = async (env: Env) => {
  const DAY = 24 * 60 * 60 * 1000;
  const nowMs = Date.now();
  const { results } = await env.DB.prepare(
    `SELECT id, plan, expired_at, ${paketSql()} AS paket FROM users
      WHERE status = 'AKTIF' AND expired_at IS NOT NULL AND expired_at > ? AND expired_at <= ?
      LIMIT ?`
  )
    .bind(new Date(nowMs).toISOString(), new Date(nowMs + 3 * DAY + 60 * 60 * 1000).toISOString(), PLAN_REMIND_MAX_PER_RUN)
    .all<{ id: string; plan: string | null; expired_at: string; paket: string | null }>();
  for (const u of results ?? []) {
    try {
      const left = Date.parse(u.expired_at) - nowMs;
      if (!Number.isFinite(left) || left <= 0) continue;
      const stage = left <= 1.5 * DAY ? "h1" : "h3";
      const marker = `${u.expired_at}|${stage}`;
      const claim = await env.DB.prepare(
        `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.prefs.planRemind', ?)
          WHERE id = ? AND COALESCE(CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.prefs.planRemind') END, '') <> ?`
      )
        .bind(marker, u.id, marker)
        .run();
      if (!claim.meta.changes) continue;
      const tier = tierOf(u.plan, u.expired_at, u.paket);
      const paid = tier !== "FREE";
      const when = stage === "h1" ? "besok" : `${Math.max(2, Math.round(left / DAY))} hari lagi`;
      await sendWebPushToUser(
        env,
        u.id,
        paid ? `⏳ Paket ${TIER_LABEL[tier]} kamu habis ${when}` : `⏳ Masa coba gratis habis ${when}`,
        paid
          ? "Perpanjang atau tukar Leosiqra Coin (LSQ) supaya fiturnya tetap jalan."
          : "Pilih paket langganan atau tukar Leosiqra Coin (LSQ) supaya catatanmu tetap lengkap.",
        "/dashboard?pengaturan=paket"
      );
    } catch (error) {
      console.error(`Pengingat masa aktif ${u.id} gagal:`, error);
    }
  }
};

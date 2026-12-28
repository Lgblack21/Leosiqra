import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { shiftDateStr } from "../dasar/tanggal";
import { fitTableMissing } from "./profil";
import { type Plan, sanitizeKerja, jendelaHari } from "../../../src/lib/olahraga/program";
import { sendWebPushToUser } from "../notifikasi/push";

export const sendFitWindowReminders = async (env: Env) => {
  const today = todayWIB();
  const yesterday = shiftDateStr(today, -1);
  const jam = (new Date().getUTCHours() + 7) % 24;
  let rows: { user_id: string; plan_json: string; started_at: string; diet_key: string; k: string | null; r: string | null }[] = [];
  try {
    rows = (await env.DB.prepare(
      `SELECT p.user_id, p.plan_json, p.started_at, p.diet_key,
              CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.fitKerja') END AS k,
              CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.fitRemind') END AS r
         FROM fit_programs p JOIN users u ON u.id = p.user_id
        WHERE p.status = 'aktif' AND json_valid(p.plan_json) AND json_extract(p.plan_json, '$.jendela') IS NOT NULL
          AND COALESCE(u.status, '') <> 'NONAKTIF'
          AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.fitKerja.ingatkan') END, 1) <> 0
        LIMIT 500`
    ).all<{ user_id: string; plan_json: string; started_at: string; diet_key: string; k: string | null; r: string | null }>()).results ?? [];
  } catch (e) {
    if (fitTableMissing(e)) return;
    throw e;
  }
  let sent = 0;
  for (const row of rows) {
    if (sent >= 40) break;
    let plan: Plan | null = null;
    let kerja = sanitizeKerja(null);
    try { plan = JSON.parse(row.plan_json) as Plan; kerja = sanitizeKerja(row.k ? JSON.parse(row.k) : null); } catch { continue; }
    if (!plan?.jendela) continue;
    let hit: { date: string; stage: "buka" | "tutup"; tutup: string } | null = null;
    for (const d of [today, yesterday]) {
      const j = jendelaHari(plan, kerja, d);
      if (!j) continue;
      const buka = Number(j.mulai.slice(0, 2));
      const tutupAbs = buka + j.makan;
      const nowAbs = d === today ? jam : jam + 24;
      const tutup = `${String(tutupAbs % 24).padStart(2, "0")}.00`;
      if (nowAbs === buka) hit = { date: d, stage: "buka", tutup };
      else if (nowAbs === tutupAbs - 1) hit = { date: d, stage: "tutup", tutup };
      if (hit) break;
    }
    if (!hit) continue;
    const mark = `${hit.date}|${hit.stage}`;
    if (row.r === mark) continue;
    const claim = await env.DB.prepare(
      `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.fitRemind', ?)
        WHERE id = ? AND COALESCE(CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.fitRemind') END, '') <> ?`
    ).bind(mark, row.user_id, mark).run();
    if (!claim.meta.changes) continue;
    sent++;
    try {
      await sendWebPushToUser(
        env, row.user_id,
        hit.stage === "buka" ? "🍽️ Jendela makanmu sudah buka" : "⏳ Jendela makan tutup 1 jam lagi",
        hit.stage === "buka" ? `Waktunya makan sampai ${hit.tutup}. Mulai dengan protein & sayur supaya kenyang lebih lama.` : `Tutup jam ${hit.tutup}. Kalau masih lapar, makan sekarang — setelah itu cukup air putih.`,
        "/olahraga#makan"
      );
    } catch (error) {
      console.error(`Pengingat jendela ${row.user_id} gagal:`, error);
    }
  }
};

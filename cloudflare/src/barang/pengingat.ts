import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { shiftDateStr } from "../dasar/tanggal";
import { itemsTableMissing } from "./dasar";
import { sendWebPushToUser } from "../notifikasi/push";

const CRON_PER_USER_WARRANTY = 30;

export const sendWarrantyReminders = async (env: Env) => {
  const today = todayWIB();
  const d30 = shiftDateStr(today, 30);
  const d7 = shiftDateStr(today, 7);
  let rows: { id: string; user_id: string; name: string; brand: string | null; warranty_until: string }[];
  try {
    const res = await env.DB.prepare(
      `SELECT * FROM (
         SELECT i.id, i.user_id, i.name, i.brand, i.warranty_until,
                ROW_NUMBER() OVER (PARTITION BY i.user_id ORDER BY i.purchase_price DESC, i.id) AS rn
           FROM items i JOIN users u ON u.id = i.user_id
          WHERE i.status = 'aktif' AND i.warranty_until IN (?, ?)
            AND COALESCE(i.warranty_reminded_for, '') <> i.warranty_until || '|' || CASE WHEN i.warranty_until = ? THEN 'h30' ELSE 'h7' END
            AND COALESCE(u.status, '') <> 'NONAKTIF'
            AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.warranty') END, 1) <> 0
       ) WHERE rn <= ? LIMIT 2000`
    )
      .bind(d30, d7, d30, CRON_PER_USER_WARRANTY)
      .all<{ id: string; user_id: string; name: string; brand: string | null; warranty_until: string }>();
    rows = res.results ?? [];
  } catch (error) {
    if (itemsTableMissing(error)) return;
    throw error;
  }
  for (const r of rows) {
    try {
      const stage = r.warranty_until === d30 ? "h30" : "h7";
      const marker = `${r.warranty_until}|${stage}`;
      const claim = await env.DB.prepare(
        "UPDATE items SET warranty_reminded_for = ? WHERE id = ? AND user_id = ? AND COALESCE(warranty_reminded_for, '') <> ?"
      )
        .bind(marker, r.id, r.user_id, marker)
        .run();
      if (!claim.meta.changes) continue;
      const label = [r.brand, r.name].filter(Boolean).join(" ");
      const dateLabel = r.warranty_until.split("-").reverse().join("/");
      await sendWebPushToUser(
        env,
        r.user_id,
        `🛡️ Garansi ${label} habis ${stage === "h30" ? "30 hari" : "7 hari"} lagi`,
        `Berlaku sampai ${dateLabel}. Ada yang rusak atau perlu servis? Klaim sebelum lewat.`,
        "/kekayaan#barangku"
      );
    } catch (error) {
      console.error(`Pengingat garansi ${r.id} gagal:`, error);
    }
  }
};

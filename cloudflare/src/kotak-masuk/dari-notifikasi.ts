import { type Env } from "../dasar/env";
import { wibDate } from "../dasar/hari-wib";
import { rapikanKembar } from "./kembar";
import { generateId, nowIso } from "../dasar/umum";

export type NotifItem = { ref: string; aplikasi: string; jenis: "pengeluaran" | "pemasukan"; nominal: number; catatan: string | null; transfer: boolean; waktu: string };
export const NOTIF_MAX_ITEMS = 50;
const NOTIF_MAX_AGE_MS = 60 * 24 * 3600_000;

export const bacaNotifItem = (raw: unknown): NotifItem | null => {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const rapikan = (v: unknown, maks: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, maks) : "");
  const nominal = typeof r.nominal === "number" ? Math.round(r.nominal * 100) / 100 : NaN;
  const waktu = typeof r.waktu === "number" ? r.waktu : NaN;
  const aplikasi = rapikan(r.aplikasi, 40);
  if (typeof r.id !== "string" || !/^[0-9a-f-]{36}$/i.test(r.id) || !aplikasi) return null;
  if (r.jenis !== "pengeluaran" && r.jenis !== "pemasukan") return null;
  if (!(nominal > 0 && nominal < 1e12)) return null;
  if (!(waktu > Date.now() - NOTIF_MAX_AGE_MS)) return null;
  return {
    ref: r.id.toLowerCase(),
    aplikasi,
    jenis: r.jenis,
    nominal,
    catatan: rapikan(r.catatan, 60) || null,
    transfer: r.mungkinTransfer === true,
    waktu: new Date(Math.min(waktu, Date.now())).toISOString(),
  };
};

export const simpanNotifInbox = async (env: Env, userId: string, items: NotifItem[]) => {
  const riwayat = items.some((i) => i.catatan)
    ? ((
        await env.DB.prepare(
          "SELECT type, category, sub_category, note FROM transactions WHERE user_id = ? AND type IN ('pengeluaran', 'pemasukan') AND note <> '' ORDER BY date DESC, created_at DESC LIMIT 300"
        )
          .bind(userId)
          .all<{ type: string; category: string; sub_category: string | null; note: string }>()
      ).results ?? [])
    : [];
  const sama = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  await env.DB.batch(
    items.map((i) => {
      const lama = i.catatan ? riwayat.find((t) => t.type === i.jenis && sama(t.note, i.catatan!)) : undefined;
      const suggestion = {
        type: i.jenis,
        amount: i.nominal,
        category: lama?.category ?? null,
        sub_category: lama?.sub_category ?? null,
        note: i.catatan,
        confidence: "medium",
        date: wibDate(i.waktu),
        ...(i.transfer ? { mungkin_transfer: true } : {}),
      };
      return env.DB.prepare(
        `INSERT OR IGNORE INTO inbox_items (id, user_id, source, source_ref, status, title, sender, suggestion_json, received_at, created_at)
         VALUES (?, ?, 'notif', ?, 'BARU', ?, ?, ?, ?, ?)`
      ).bind(generateId(), userId, i.ref, i.catatan, i.aplikasi, JSON.stringify(suggestion), i.waktu, nowIso());
    })
  );
  await rapikanKembar(env.DB, userId, items.map((i) => i.waktu));
};

import { STORY_DATE_RE } from "../dasar/hari-wib";
import { isRealDateStr } from "../dasar/masukan";
import { type Env } from "../dasar/env";
import { nowIso } from "../dasar/umum";
import { quickTxBalanceStatements } from "../uang/catat";

export const HEALTH_NOT_READY = "Asuransi di Sehatku sedang disiapkan di server (menunggu pembaruan database). Coba lagi nanti.";
export const healthTableMissing = (e: unknown) => e instanceof Error && /no such table: health_(policies|claims|checks)/i.test(e.message);
export const HEALTH_CATEGORY = "Kesehatan";

export const CHECK_RESULT_FIELDS: Record<string, Record<string, [number, number]>> = {
  "tekanan-darah": { sis: [50, 300], dia: [30, 200] },
  "gula-darah": { gd: [20, 800] },
  "status-gizi": { bb: [2, 400], tb: [40, 250], lp: [30, 250] },
  "risiko-stroke-jantung-ginjal": { kol: [50, 1000] },
};

export const HEALTH_COST_SUBS = ["Obat", "Dokter", "Rumah Sakit", "Lab", "Asuransi", "Lainnya"] as const;
export const POLICY_KINDS = ["kesehatan", "jiwa", "kritis", "kantor", "lainnya"] as const;
export const POLICY_PERIODS: Record<string, number> = { bulanan: 1, triwulan: 3, semester: 6, tahunan: 12, sekali: 0 };
export const CLAIM_STATUSES = ["diajukan", "disetujui", "ditolak", "cair"] as const;
export const hText = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
export const hMoney = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e11 ? Math.round(v) : null);
export const hDate = (v: unknown) => (typeof v === "string" && STORY_DATE_RE.test(v) && isRealDateStr(v) && v >= "2000-01-01" && v <= "2100-12-31" ? v : null);

export const addMonthsAnchored = (date: string, months: number, day: number) => {
  const [y, m] = date.split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  const yy = Math.floor(total / 12);
  const mm = (total % 12) + 1;
  const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  return `${yy}-${String(mm).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
};

export const healthAccount = (env: Env, userId: string, id: unknown) =>
  typeof id === "string" && id
    ? env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR'").bind(id, userId).first<{ id: string }>()
    : Promise.resolve(null);

export const publishTx = async (env: Env, userId: string, txId: string) => {
  try {
    const durableId = env.REALTIME_ROOM.idFromName(`member:${userId}`);
    await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", { method: "POST", body: JSON.stringify({ event: "transaction.created", payload: { id: txId, userId } }) });
  } catch {  }
};

export const insertHealthTx = (env: Env, userId: string, p: { txId: string; type: "pengeluaran" | "pemasukan"; amount: number; category: string; sub: string; accountId: string; date: string; note: string; relatedId: string; relatedType: string; payload: Record<string, unknown>; guardSql: string; guardBinds: unknown[] }) => {
  const now = nowIso();
  return [
    env.DB.prepare(
      `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, date, display_date, note, status, related_id, related_type, payload_json, created_at, updated_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, 'IDR', ?, ?, ?, ?, 'VERIFIED', ?, ?, ?, ?, ? WHERE ${p.guardSql}`
    ).bind(p.txId, userId, p.type, p.amount, p.amount, p.category, p.sub, p.accountId, p.date, p.date, p.note.slice(0, 200), p.relatedId, p.relatedType, JSON.stringify(p.payload), now, now, ...p.guardBinds),
    ...quickTxBalanceStatements(env, userId, p.txId, p.accountId, p.type, p.amount),
  ];
};

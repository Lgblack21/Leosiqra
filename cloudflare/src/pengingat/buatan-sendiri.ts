import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { nowIso, generateId } from "../dasar/umum";
import { formatRupiahForPush, sendWebPushToUser } from "../notifikasi/push";

const REMINDER_REPEATS = ["none", "weekly", "monthly"] as const;
type ReminderRepeat = (typeof REMINDER_REPEATS)[number];
type ReminderRow = { id: string; user_id: string; title: string; amount: number | null; due_at: string; repeat: ReminderRepeat; anchor_day: number | null; active: number; last_sent_at: string | null; created_at: string; updated_at: string };
const REMINDERS_MAX = 50;
const REMINDERS_MAX_PER_RUN = 200;
const WIB_MS = 7 * 60 * 60 * 1000;
const reminderMissingTable = (error: unknown) => /no such table:\s*reminders/i.test(error instanceof Error ? error.message : String(error));
const sanitizeReminderTitle = (raw: unknown) => (typeof raw === "string" ? raw.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 80) : "");

const parseReminderAmount = (raw: unknown): number | null | undefined => {
  if (raw === undefined) return undefined;
  if (raw === null || raw === "" || raw === 0) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 && n <= 1e12 ? Math.round(n * 100) / 100 : undefined;
};

const REMINDER_MIN_MS = Date.UTC(2000, 0, 1);
const REMINDER_MAX_MS = Date.UTC(2101, 0, 1);

const parseReminderDue = (raw: unknown): string | null => {
  if (typeof raw !== "string" || raw.length > 40) return null;
  const ms = Date.parse(raw);
  return Number.isNaN(ms) || ms < REMINDER_MIN_MS || ms >= REMINDER_MAX_MS ? null : new Date(ms).toISOString();
};

const wibDayOf = (iso: string) => new Date(Date.parse(iso) + WIB_MS).getUTCDate();

const nextReminderDue = (dueIso: string, repeat: ReminderRepeat, anchorDay: number | null): string | null => {
  if (repeat === "weekly") return new Date(Date.parse(dueIso) + 7 * 86400000).toISOString();
  if (repeat !== "monthly") return null;
  const wib = new Date(Date.parse(dueIso) + WIB_MS);
  const day = anchorDay && anchorDay >= 1 && anchorDay <= 31 ? anchorDay : wib.getUTCDate();
  const y = wib.getUTCFullYear();
  const m = wib.getUTCMonth() + 1;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const next = Date.UTC(y, m, Math.min(day, last), wib.getUTCHours(), wib.getUTCMinutes());
  return new Date(next - WIB_MS).toISOString();
};

const reminderItem = (r: ReminderRow) => ({
  id: r.id,
  title: r.title,
  amount: r.amount ?? null,
  dueAt: r.due_at,
  repeat: r.repeat,
  active: r.active === 1,
  lastSentAt: r.last_sent_at,
});

export async function handleReminderRoutes(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const id = pathname.slice("/api/member/reminders".length).replace(/^\//, "");
  try {
    if (!id && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT * FROM reminders WHERE user_id = ? ORDER BY active DESC, due_at ASC LIMIT ?"
      )
        .bind(userId, REMINDERS_MAX)
        .all<ReminderRow>();
      return json({ items: (results ?? []).map(reminderItem) });
    }

    if (!id && request.method === "POST") {
      const p = await parseJson<{ title?: unknown; amount?: unknown; dueAt?: unknown; repeat?: unknown }>(request);
      const title = sanitizeReminderTitle(p.title);
      const amount = parseReminderAmount(p.amount);
      const dueAt = parseReminderDue(p.dueAt);
      const repeat = (p.repeat ?? "none") as ReminderRepeat;
      if (!title) return json({ error: "Nama pengingat wajib diisi." }, { status: 400 });
      if (amount === undefined && p.amount !== undefined) return json({ error: "Nominal tidak valid." }, { status: 400 });
      if (!dueAt) return json({ error: "Tanggal & waktu tidak valid." }, { status: 400 });
      if (Date.parse(dueAt) < Date.now() - 5 * 60000) return json({ error: "Waktu pengingat sudah lewat." }, { status: 400 });
      if (!(REMINDER_REPEATS as readonly unknown[]).includes(repeat)) return json({ error: "Pilihan ulang tidak valid." }, { status: 400 });
      const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM reminders WHERE user_id = ?").bind(userId).first<{ n: number }>();
      if ((count?.n ?? 0) >= REMINDERS_MAX) return json({ error: `Maksimal ${REMINDERS_MAX} pengingat.` }, { status: 400 });
      const now = nowIso();
      const newId = generateId();
      await env.DB.prepare(
        `INSERT INTO reminders (id, user_id, title, amount, due_at, repeat, anchor_day, active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      )
        .bind(newId, userId, title, amount ?? null, dueAt, repeat, repeat === "monthly" ? wibDayOf(dueAt) : null, now, now)
        .run();
      return json({ ok: true, id: newId }, { status: 201 });
    }

    if (id && (request.method === "PUT" || request.method === "DELETE")) {
      const current = await env.DB.prepare("SELECT * FROM reminders WHERE id = ? AND user_id = ?").bind(id, userId).first<ReminderRow>();
      if (!current) return json({ error: "Pengingat tidak ditemukan." }, { status: 404 });
      if (request.method === "DELETE") {
        await env.DB.prepare("DELETE FROM reminders WHERE id = ? AND user_id = ?").bind(id, userId).run();
        return json({ ok: true });
      }
      const p = await parseJson<{ title?: unknown; amount?: unknown; dueAt?: unknown; repeat?: unknown; active?: unknown }>(request);
      const title = p.title !== undefined ? sanitizeReminderTitle(p.title) : current.title;
      const amount = p.amount !== undefined ? parseReminderAmount(p.amount) : current.amount;
      const dueAt = p.dueAt !== undefined ? parseReminderDue(p.dueAt) : current.due_at;
      const repeat = (p.repeat !== undefined ? p.repeat : current.repeat) as ReminderRepeat;
      const active = p.active !== undefined ? p.active : current.active === 1;
      if (!title) return json({ error: "Nama pengingat wajib diisi." }, { status: 400 });
      if (amount === undefined) return json({ error: "Nominal tidak valid." }, { status: 400 });
      if (!dueAt) return json({ error: "Tanggal & waktu tidak valid." }, { status: 400 });
      if (!(REMINDER_REPEATS as readonly unknown[]).includes(repeat)) return json({ error: "Pilihan ulang tidak valid." }, { status: 400 });
      if (typeof active !== "boolean") return json({ error: "Status aktif tidak valid." }, { status: 400 });
      const turningOn = active && current.active !== 1;
      if (active && repeat === "none" && (turningOn ? Date.parse(dueAt) <= Date.now() : Date.parse(dueAt) < Date.now() - 5 * 60000)) {
        return json({ error: "Waktu pengingat sudah lewat — pilih waktu baru." }, { status: 400 });
      }
      const anchor = repeat === "monthly" ? (p.dueAt !== undefined || current.repeat !== "monthly" ? wibDayOf(dueAt) : current.anchor_day) : null;
      let finalDue = dueAt;
      if (turningOn && repeat !== "none") {
        while (Date.parse(finalDue) <= Date.now()) finalDue = nextReminderDue(finalDue, repeat, anchor) ?? finalDue;
      }
      await env.DB.prepare(
        `UPDATE reminders SET title = ?, amount = ?, due_at = ?, repeat = ?, anchor_day = ?, active = ?, updated_at = ?
          WHERE id = ? AND user_id = ?`
      )
        .bind(title, amount ?? null, finalDue, repeat, anchor, active ? 1 : 0, nowIso(), id, userId)
        .run();
      return json({ ok: true });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (reminderMissingTable(error)) {
      return json({ error: "Fitur pengingat belum aktif (pembaruan database belum dijalankan)." }, { status: 503 });
    }
    throw error;
  }
}

export const sendDueReminders = async (env: Env) => {
  const nowMs = Date.now();
  let rows: ReminderRow[];
  try {
    const { results } = await env.DB.prepare(
      "SELECT * FROM reminders WHERE active = 1 AND due_at >= '2000-01-01' AND due_at <= ? ORDER BY due_at LIMIT ?"
    )
      .bind(new Date(nowMs).toISOString(), REMINDERS_MAX_PER_RUN)
      .all<ReminderRow>();
    rows = results ?? [];
  } catch (error) {
    if (reminderMissingTable(error)) return;
    throw error;
  }
  for (const r of rows) {
    try {
      let next = nextReminderDue(r.due_at, r.repeat, r.anchor_day);
      while (next && Date.parse(next) <= nowMs) next = nextReminderDue(next, r.repeat, r.anchor_day);
      const claim = await env.DB.prepare(
        `UPDATE reminders SET due_at = ?, active = ?, last_sent_at = ?, updated_at = ?
          WHERE id = ? AND due_at = ? AND active = 1`
      )
        .bind(next ?? r.due_at, next ? 1 : 0, nowIso(), nowIso(), r.id, r.due_at)
        .run();
      if (!claim.meta.changes) continue;
      const optedOut = await env.DB.prepare(
        `SELECT 1 AS x FROM users WHERE id = ? AND json_valid(metadata_json) AND json_extract(metadata_json, '$.prefs.notify.reminders') = 0`
      )
        .bind(r.user_id)
        .first<{ x: number }>();
      if (optedOut) continue;
      const amount = r.amount && r.amount > 0 ? r.amount : null;
      const body = amount ? `${formatRupiahForPush(amount)} — ketuk untuk mencatat.` : "Ketuk untuk melihat pengingatmu.";
      const url = amount
        ? `/input-cepat?teks=${encodeURIComponent(`${r.title} ${Math.round(amount)}`)}`
        : "/dashboard?pengaturan=pengingat";
      await sendWebPushToUser(env, r.user_id, `⏰ ${r.title}`, body, url);
    } catch (error) {
      console.error(`Gagal mengirim pengingat ${r.id}:`, error);
    }
  }
};

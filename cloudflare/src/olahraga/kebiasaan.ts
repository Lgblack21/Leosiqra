import { type Env } from "../dasar/env";
import { shiftDateStr } from "../dasar/tanggal";
import { HABIT_MAX, sanitizeHabit, HABIT_LOG_BACK_DAYS, sanitizeHabitValue, type HabitKind } from "../../../src/lib/olahraga/kebiasaan";
import { json, parseJson } from "../dasar/http";
import { nowIso } from "../dasar/umum";
import { fitDateOk } from "./profil";

type FitHabitRow = { id: string; name: string; emoji: string; kind: string; target: number | null; unit: string | null; goal_days: number; sort: number };
const fitHabitOut = (r: FitHabitRow) => ({ id: r.id, name: r.name, emoji: r.emoji, kind: r.kind === "angka" ? "angka" : "cek", target: r.target, unit: r.unit, goalDays: r.goal_days, sort: r.sort });
const fitHabitsMissing = (e: unknown) => e instanceof Error && /no such table: fit_habit/i.test(e.message);

export async function handleFitHabits(request: Request, env: Env, pathname: string, userId: string, today: string) {
  try {
    if (pathname === "/api/member/fit/habits" && request.method === "GET") {
      const q = new URL(request.url).searchParams.get("month");
      const month = q && /^\d{4}-(0[1-9]|1[0-2])$/.test(q) && q <= today.slice(0, 7) && q >= shiftDateStr(today, -730).slice(0, 7) ? q : today.slice(0, 7);
      const [y, mo] = month.split("-").map(Number);
      const monthEnd = `${month}-${String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, "0")}`;
      const back = shiftDateStr(today, -120);
      const from = `${month}-01` < back ? `${month}-01` : back;
      const habits = ((await env.DB.prepare(
        "SELECT id, name, emoji, kind, target, unit, goal_days, sort FROM fit_habits WHERE user_id = ? AND archived_at IS NULL ORDER BY sort, created_at LIMIT ?"
      ).bind(userId, HABIT_MAX).all<FitHabitRow>()).results ?? []).map(fitHabitOut);
      const logs = ((await env.DB.prepare(
        "SELECT habit_id, date, value FROM fit_habit_logs WHERE user_id = ? AND date >= ? AND date <= ? LIMIT 6000"
      ).bind(userId, from, monthEnd > today ? monthEnd : today).all<{ habit_id: string; date: string; value: number }>()).results ?? [])
        .map((l) => ({ habitId: l.habit_id, date: l.date, value: l.value }));
      return json({ ready: true, today, month, habits, logs });
    }
    if (pathname === "/api/member/fit/habits" && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const id = typeof raw.id === "string" && /^[0-9a-f-]{36}$/i.test(raw.id) ? raw.id.toLowerCase() : null;
      const h = sanitizeHabit(raw);
      if (!id || !h) return json({ error: "Isi nama kebiasaan (dan target harian kalau pakai angka)." }, { status: 400 });
      const count = await env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(MAX(sort), 0) AS mx FROM fit_habits WHERE user_id = ? AND archived_at IS NULL").bind(userId).first<{ n: number; mx: number }>();
      if ((count?.n ?? 0) >= HABIT_MAX) return json({ error: `Maksimal ${HABIT_MAX} kebiasaan aktif.` }, { status: 400 });
      const res = await env.DB.prepare(
        "INSERT OR IGNORE INTO fit_habits (id, user_id, name, emoji, kind, target, unit, goal_days, sort, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(id, userId, h.name, h.emoji, h.kind, h.target, h.unit, h.goalDays, (count?.mx ?? 0) + 1, nowIso()).run();
      if (!res.meta.changes) {
        const own = await env.DB.prepare("SELECT id FROM fit_habits WHERE id = ? AND user_id = ?").bind(id, userId).first<{ id: string }>();
        if (!own) return json({ error: "Kebiasaan tidak valid." }, { status: 409 });
      }
      return json({ ok: true, duplicate: !res.meta.changes }, { status: res.meta.changes ? 201 : 200 });
    }
    const hl = /^\/api\/member\/fit\/habits\/([0-9a-f-]{36})\/log$/i.exec(pathname);
    if (hl && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const date = raw.date === undefined ? today : raw.date;
      if (!fitDateOk(date, today) || date < shiftDateStr(today, -HABIT_LOG_BACK_DAYS)) return json({ error: `Tanggal tidak valid (maks hari ini, paling lama ${HABIT_LOG_BACK_DAYS} hari lalu).` }, { status: 400 });
      const habit = await env.DB.prepare("SELECT kind FROM fit_habits WHERE id = ? AND user_id = ? AND archived_at IS NULL").bind(hl[1].toLowerCase(), userId).first<{ kind: string }>();
      if (!habit) return json({ error: "Kebiasaan tidak ditemukan." }, { status: 404 });
      const value = sanitizeHabitValue(habit.kind as HabitKind, raw.value);
      if (value === null) return json({ error: "Nilai tidak valid." }, { status: 400 });
      if (value === 0) {
        await env.DB.prepare("DELETE FROM fit_habit_logs WHERE user_id = ? AND habit_id = ? AND date = ?").bind(userId, hl[1].toLowerCase(), date).run();
      } else {
        await env.DB.prepare(
          `INSERT INTO fit_habit_logs (user_id, habit_id, date, value, updated_at) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(user_id, habit_id, date) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
        ).bind(userId, hl[1].toLowerCase(), date, value, nowIso()).run();
      }
      return json({ ok: true, date, value });
    }
    const hi = /^\/api\/member\/fit\/habits\/([0-9a-f-]{36})$/i.exec(pathname);
    if (hi && request.method === "PUT") {
      const h = sanitizeHabit(await parseJson<Record<string, unknown>>(request));
      if (!h) return json({ error: "Isi nama kebiasaan (dan target harian kalau pakai angka)." }, { status: 400 });
      const res = await env.DB.prepare(
        "UPDATE fit_habits SET name = ?, emoji = ?, kind = ?, target = ?, unit = ?, goal_days = ? WHERE id = ? AND user_id = ? AND archived_at IS NULL"
      ).bind(h.name, h.emoji, h.kind, h.target, h.unit, h.goalDays, hi[1].toLowerCase(), userId).run();
      if (!res.meta.changes) return json({ error: "Kebiasaan tidak ditemukan." }, { status: 404 });
      return json({ ok: true });
    }
    if (hi && request.method === "DELETE") {
      const res = await env.DB.prepare("UPDATE fit_habits SET archived_at = ? WHERE id = ? AND user_id = ? AND archived_at IS NULL")
        .bind(nowIso(), hi[1].toLowerCase(), userId).run();
      if (!res.meta.changes) return json({ error: "Kebiasaan tidak ditemukan." }, { status: 404 });
      return json({ ok: true });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (fitHabitsMissing(e)) {
      if (request.method === "GET") return json({ ready: false, today, habits: [], logs: [] });
      return json({ error: "Kebiasaan belum aktif (menunggu pembaruan database).", code: "not_ready" }, { status: 503 });
    }
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}

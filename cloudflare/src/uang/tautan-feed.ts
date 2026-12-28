import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, text } from "../dasar/http";
import { nowIso, todayWIB } from "../dasar/umum";
import { transactionExportRows } from "./ekspor";
import { csvCell } from "../dasar/masukan";
import { recurringRrule, recurringCalendarTitle } from "./jadwal-rutin";
import { type CardCycleSettings, clampCycleDay, dueDateFor, lastStatementDate } from "../../../src/lib/creditCycle";

const FEED_KINDS = ["sheets", "calendar"] as const;
type FeedKind = (typeof FEED_KINDS)[number];

const readFeedTokens = async (env: Env, userId: string) => {
  const row = await env.DB.prepare(
    `SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.feeds') END AS v
       FROM users WHERE id = ? AND COALESCE(status, '') <> 'NONAKTIF'`
  )
    .bind(userId)
    .first<{ v: string | null }>();
  try {
    const parsed = row?.v ? (JSON.parse(row.v) as Partial<Record<FeedKind, { token?: string; createdAt?: string }>>) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const feedUrl = (request: Request, kind: FeedKind, token: string) =>
  `${new URL(request.url).origin}/api/feed/${kind}/${token}.${kind === "sheets" ? "csv" : "ics"}`;

const timingSafeEqualStr = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

export async function handleMemberFeeds(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const current = await readFeedTokens(env, userId);

  if (pathname === "/api/member/feeds" && request.method === "GET") {
    return json({
      sheets: current.sheets?.token ? feedUrl(request, "sheets", current.sheets.token) : null,
      calendar: current.calendar?.token ? feedUrl(request, "calendar", current.calendar.token) : null,
    });
  }
  const kind = pathname.slice("/api/member/feeds/".length) as FeedKind;
  if (!(FEED_KINDS as readonly string[]).includes(kind)) return json({ error: "Not found" }, { status: 404 });

  if (request.method === "POST") {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const random = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const token = `${userId}.${random}`;
    await env.DB.prepare(
      `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, ?, json(?)) WHERE id = ?`
    )
      .bind(`$.feeds.${kind}`, JSON.stringify({ token, createdAt: nowIso() }), userId)
      .run();
    return json({ ok: true, url: feedUrl(request, kind, token) });
  }
  if (request.method === "DELETE") {
    await env.DB.prepare(
      `UPDATE users SET metadata_json = json_remove(metadata_json, ?) WHERE id = ? AND json_valid(metadata_json)`
    )
      .bind(`$.feeds.${kind}`, userId)
      .run();
    return json({ ok: true });
  }
  return json({ error: "Method not allowed" }, { status: 405 });
}

const icsText = (value: string) => value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsDate = (ymd: string) => ymd.slice(0, 10).replace(/-/g, "");

export async function handlePublicFeed(request: Request, env: Env, pathname: string) {
  const match = /^\/api\/feed\/(sheets|calendar)\/([0-9a-f-]{36})\.([A-Za-z0-9_-]{20,64})\.(csv|ics)$/i.exec(pathname);
  if (!match || (match[1] === "sheets") !== (match[4] === "csv")) return text("Not found", { status: 404 });
  const kind = match[1] as FeedKind;
  const userId = match[2];
  const token = `${userId}.${match[3]}`;
  const berlaku = async () => {
    const stored = (await readFeedTokens(env, userId))[kind]?.token;
    return Boolean(stored && timingSafeEqualStr(stored, token));
  };
  const tidakBerlaku = () => text("Tautan tidak berlaku. Buat tautan baru di Leosiqra → Aplikasi terhubung.", { status: 404 });
  if (!(await berlaku())) {
    await env.DB.prepare(
      `UPDATE users SET metadata_json = json_remove(metadata_json, '$.feeds')
        WHERE id = ? AND status = 'NONAKTIF' AND json_valid(metadata_json) AND json_extract(metadata_json, '$.feeds') IS NOT NULL`
    ).bind(userId).run();
    return tidakBerlaku();
  }

  const baseHeaders = { "cache-control": "private, max-age=300", "x-robots-tag": "noindex", "x-content-type-options": "nosniff" };

  if (kind === "sheets") {
    const rows = await transactionExportRows(env, userId);
    const lines = rows.map((row) => row.map(csvCell).join(","));
    if (!(await berlaku())) return tidakBerlaku();
    return new Response(lines.join("\r\n"), { headers: { ...baseHeaders, "content-type": "text/csv; charset=utf-8" } });
  }

  const stamp = nowIso().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const events: string[] = [];
  const recurring = await env.DB.prepare(
    `SELECT r.id, r.name, r.type, r.amount, r.interval, r.next_date, r.note, a.currency
       FROM recurring r LEFT JOIN accounts a ON a.id = r.account_id AND a.user_id = r.user_id
      WHERE r.user_id = ? AND r.status = 'ACTIVE' AND r.amount > 0 LIMIT 300`
  )
    .bind(userId)
    .all<{ id: string; name: string; type: string; amount: number; interval: string; next_date: string; note: string | null; currency: string | null }>();
  for (const r of recurring.results ?? []) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(String(r.next_date ?? ""))) continue;
    const { rule } = recurringRrule(r.interval);
    events.push(
      [
        "BEGIN:VEVENT",
        `UID:recurring-${r.id}@leosiqra`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${icsDate(r.next_date)}`,
        `RRULE:${rule}`,
        `SUMMARY:${icsText(recurringCalendarTitle(r))}`,
        `DESCRIPTION:${icsText(`Transaksi rutin Leosiqra (${r.type}, ${r.interval}).${r.note ? ` ${r.note}` : ""}`)}`,
        "END:VEVENT",
      ].join("\r\n")
    );
  }
  const cards = await env.DB.prepare(
    "SELECT id, name, payload_json FROM accounts WHERE user_id = ? AND type IN ('Credit Card', 'kartu') AND payload_json LIKE '%dueDay%'"
  )
    .bind(userId)
    .all<{ id: string; name: string; payload_json: string | null }>();
  const today = todayWIB();
  for (const card of cards.results ?? []) {
    let settings: CardCycleSettings = {};
    try {
      settings = JSON.parse(card.payload_json || "{}") as CardCycleSettings;
    } catch {
      continue;
    }
    const statementDay = clampCycleDay(settings.statementDay);
    const dueDay = clampCycleDay(settings.dueDay);
    if (!statementDay || !dueDay) continue;
    const due = dueDateFor(lastStatementDate(today, statementDay), dueDay);
    events.push(
      [
        "BEGIN:VEVENT",
        `UID:card-due-${card.id}@leosiqra`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${icsDate(due)}`,
        "RRULE:FREQ=MONTHLY",
        `SUMMARY:${icsText(`Jatuh tempo ${card.name}`)}`,
        `DESCRIPTION:${icsText("Bayar tagihan kartu kredit. Cek jumlahnya di Leosiqra → Kartu Saya.")}`,
        "BEGIN:VALARM",
        "TRIGGER:-P2D",
        "ACTION:DISPLAY",
        `DESCRIPTION:${icsText(`Jatuh tempo ${card.name} 2 hari lagi`)}`,
        "END:VALARM",
        "END:VEVENT",
      ].join("\r\n")
    );
  }
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Leosiqra//Kalender Keuangan//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Leosiqra",
    "X-WR-TIMEZONE:Asia/Jakarta",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
  if (!(await berlaku())) return tidakBerlaku();
  return new Response(body, { headers: { ...baseHeaders, "content-type": "text/calendar; charset=utf-8" } });
}

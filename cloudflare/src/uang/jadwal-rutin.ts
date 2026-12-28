import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { pickPayloadValue } from "../dasar/masukan";
import { formatCurrencyForPush } from "../notifikasi/push";
import { assertOwnAccounts } from "./catat";
import { generateId, nowIso } from "../dasar/umum";
import { toIsoIfDateLike } from "../dasar/tanggal-iso";

export async function handleListRecurring(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const rows = await env.DB.prepare(
    `SELECT *
       FROM recurring
      WHERE user_id = ?
      ORDER BY created_at DESC`
  )
    .bind(authResult.session.user.id)
    .all();
  return json({ items: rows.results });
}

const RECURRING_PAYLOAD_KEYS = ["target_amount", "targetAmount", "icon", "color", "target_date", "targetDate"];

const hasRecurringPayloadFields = (payload: Record<string, unknown>) =>
  RECURRING_PAYLOAD_KEYS.some((k) => payload[k] !== undefined);

const buildRecurringPayloadJson = (payload: Record<string, unknown>, existing: string | null = null): string | null => {
  let out: Record<string, unknown> = {};
  if (existing) {
    try {
      const parsed = JSON.parse(existing) as unknown;
      if (parsed && typeof parsed === "object") out = { ...(parsed as Record<string, unknown>) };
    } catch {
    }
  }
  const targetAmountRaw = pickPayloadValue(payload, "target_amount", "targetAmount");
  if (targetAmountRaw !== undefined) {
    const targetAmount = typeof targetAmountRaw === "number" ? targetAmountRaw : Number(targetAmountRaw);
    if (Number.isFinite(targetAmount) && targetAmount > 0) out.targetAmount = Math.round(targetAmount * 100) / 100;
    else delete out.targetAmount;
  }
  if (payload.icon !== undefined) {
    const icon = String(payload.icon ?? "").trim();
    if (icon && [...icon].length <= 8 && !/[<>"'&]/.test(icon)) out.icon = icon;
    else delete out.icon;
  }
  if (payload.color !== undefined) {
    const color = String(payload.color ?? "").trim();
    if (/^#[0-9a-f]{6}$/i.test(color)) out.color = color.toLowerCase();
    else delete out.color;
  }
  const targetDateRaw = pickPayloadValue(payload, "target_date", "targetDate");
  if (targetDateRaw !== undefined) {
    const targetDate = String(targetDateRaw ?? "").slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(targetDate) && !Number.isNaN(Date.parse(targetDate))) out.targetDate = targetDate;
    else delete out.targetDate;
  }
  return Object.keys(out).length ? JSON.stringify(out) : null;
};

const RECURRING_TYPES = new Set(["Pengeluaran", "Pemasukan", "Tabungan"]);
const RECURRING_INTERVALS = new Set(["Harian", "Mingguan", "Dua Mingguan", "Bulanan", "Dua Bulanan", "Tiga Bulanan", "Tahunan"]);

const RECURRING_RRULE: Record<string, { freq: string; every: number }> = {
  Harian: { freq: "DAILY", every: 1 },
  Mingguan: { freq: "WEEKLY", every: 1 },
  "Dua Mingguan": { freq: "WEEKLY", every: 2 },
  Bulanan: { freq: "MONTHLY", every: 1 },
  "Dua Bulanan": { freq: "MONTHLY", every: 2 },
  "Tiga Bulanan": { freq: "MONTHLY", every: 3 },
  Tahunan: { freq: "YEARLY", every: 1 },
};

const RECURRING_CALENDAR_LABEL: Record<string, { icon: string; sign: string }> = {
  Pemasukan: { icon: "💰", sign: "+" },
  Pengeluaran: { icon: "🧾", sign: "−" },
  Tabungan: { icon: "🐷", sign: "" },
};

export const recurringCalendarTitle = (r: { name: string; type: string; amount: number; currency: string | null }) => {
  const label = RECURRING_CALENDAR_LABEL[r.type] ?? RECURRING_CALENDAR_LABEL.Pengeluaran;
  return `${label.icon} ${r.name} · ${label.sign}${formatCurrencyForPush(Math.abs(Number(r.amount) || 0), (r.currency || "IDR").toUpperCase())}`;
};

export const recurringRrule = (interval: string) => {
  const r = RECURRING_RRULE[interval] ?? RECURRING_RRULE.Bulanan;
  return { ...r, rule: `FREQ=${r.freq}${r.every > 1 ? `;INTERVAL=${r.every}` : ""}` };
};

const RECURRING_STATUSES = new Set(["ACTIVE", "PAUSED"]);

const validateRecurringPayload = (payload: Record<string, unknown>, partial: boolean, existingType?: string): string | null => {
  const has = (...keys: string[]) => keys.some((k) => payload[k] !== undefined);
  if (!partial || has("amount")) {
    const amount = Number(payload.amount);
    const type = String(payload.type ?? existingType ?? "Pengeluaran");
    if (!Number.isFinite(amount) || amount < 0 || (amount === 0 && type !== "Tabungan")) return "Nominal harus lebih dari 0.";
  }
  if (partial && has("type") && payload.type !== "Tabungan" && existingType === "Tabungan" && !has("amount")) {
    return "Nominal wajib diisi saat mengubah jenis jadwal.";
  }
  if ((!partial || has("type")) && !RECURRING_TYPES.has(String(payload.type ?? "Pengeluaran"))) {
    return "Jenis jadwal harus Pengeluaran, Pemasukan, atau Tabungan.";
  }
  if ((!partial || has("interval", "interval_value")) &&
      !RECURRING_INTERVALS.has(String(pickPayloadValue(payload, "interval_value", "interval") ?? "Bulanan"))) {
    return "Interval tidak dikenal.";
  }
  if (has("status") && !RECURRING_STATUSES.has(String(payload.status))) return "Status tidak dikenal.";
  if ((!partial || has("name")) && !String(payload.name ?? "").trim()) return "Nama jadwal wajib diisi.";
  return null;
};

export async function handleCreateRecurring(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const payload = await parseJson<Record<string, unknown>>(request);
  const invalid = validateRecurringPayload(payload, false);
  if (invalid) return json({ error: invalid }, { status: 400 });
  const accountError = await assertOwnAccounts(env, authResult.session.user.id, [pickPayloadValue(payload, "account_id", "accountId")]);
  if (accountError) return accountError;
  const payloadJson = buildRecurringPayloadJson(payload);
  if (String(payload.type) === "Tabungan" && payloadJson?.includes('"targetAmount"')) {
    const dup = await env.DB.prepare(
      `SELECT 1 FROM recurring
        WHERE user_id = ? AND type = 'Tabungan' AND lower(category) = lower(?) AND payload_json LIKE '%"targetAmount"%' LIMIT 1`
    )
      .bind(authResult.session.user.id, String(payload.category ?? ""))
      .first();
    if (dup) return json({ error: "Sudah ada target dengan nama ini. Pakai nama lain." }, { status: 409 });
  }
  const id = generateId();
  await env.DB.prepare(
    `INSERT INTO recurring (id, user_id, name, type, category, account_id, amount, interval, next_date, note, status, payload_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      authResult.session.user.id,
      String(payload.name ?? ""),
      String(payload.type ?? "Pengeluaran"),
      String(payload.category ?? ""),
      String(pickPayloadValue(payload, "account_id", "accountId") ?? ""),
      Number(payload.amount ?? 0),
      String(pickPayloadValue(payload, "interval_value", "interval") ?? "Bulanan"),
      toIsoIfDateLike(pickPayloadValue(payload, "next_date", "nextDate")) ?? nowIso(),
      payload.note ?? null,
      payload.status ?? "ACTIVE",
      payloadJson,
      nowIso(),
      nowIso()
    )
    .run();
  return json({ ok: true, id }, { status: 201 });
}

export async function handleUpdateRecurring(request: Request, env: Env, recurringId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const payload = await parseJson<Record<string, unknown>>(request);
  const existing = await env.DB.prepare("SELECT type, payload_json FROM recurring WHERE id = ? AND user_id = ?")
    .bind(recurringId, authResult.session.user.id)
    .first<{ type: string; payload_json: string | null }>();
  if (!existing) return json({ error: "Recurring tidak ditemukan." }, { status: 404 });
  const invalid = validateRecurringPayload(payload, true, existing.type);
  if (invalid) return json({ error: invalid }, { status: 400 });
  const accountError = await assertOwnAccounts(env, authResult.session.user.id, [pickPayloadValue(payload, "account_id", "accountId")]);
  if (accountError) return accountError;
  const updates = new Map<string, unknown>();

  if (payload.name !== undefined) updates.set("name", payload.name);
  if (payload.type !== undefined) updates.set("type", payload.type);
  if (payload.category !== undefined) updates.set("category", payload.category);
  if (payload.account_id !== undefined || payload.accountId !== undefined) {
    updates.set("account_id", pickPayloadValue(payload, "account_id", "accountId"));
  }
  if (payload.amount !== undefined) updates.set("amount", payload.amount);
  if (payload.interval_value !== undefined || payload.interval !== undefined) {
    updates.set("interval", pickPayloadValue(payload, "interval_value", "interval"));
  }
  if (payload.next_date !== undefined || payload.nextDate !== undefined) {
    updates.set("next_date", toIsoIfDateLike(pickPayloadValue(payload, "next_date", "nextDate")));
  }
  if (payload.note !== undefined) updates.set("note", payload.note);
  if (payload.status !== undefined) updates.set("status", payload.status);
  if (hasRecurringPayloadFields(payload)) {
    updates.set("payload_json", buildRecurringPayloadJson(payload, existing.payload_json));
  }
  const nextPayload = String(updates.get("payload_json") ?? existing.payload_json ?? "");
  if (payload.category !== undefined && existing.type === "Tabungan" && nextPayload.includes('"targetAmount"')) {
    const dup = await env.DB.prepare(
      `SELECT 1 FROM recurring
        WHERE user_id = ? AND id != ? AND type = 'Tabungan' AND lower(category) = lower(?) AND payload_json LIKE '%"targetAmount"%' LIMIT 1`
    )
      .bind(authResult.session.user.id, recurringId, String(payload.category ?? ""))
      .first();
    if (dup) return json({ error: "Sudah ada target dengan nama ini. Pakai nama lain." }, { status: 409 });
  }

  if (updates.size === 0) {
    return json({ error: "Tidak ada field yang bisa diperbarui." }, { status: 400 });
  }

  const assignments = Array.from(updates.keys()).map((key) => `${key} = ?`).join(", ");
  const values = Array.from(updates.values());
  const result = await env.DB.prepare(
    `UPDATE recurring
        SET ${assignments}
      WHERE id = ? AND user_id = ?`
  )
    .bind(...values, recurringId, authResult.session.user.id)
    .run();
  if (!result.meta.changes) {
    return json({ error: "Recurring tidak ditemukan." }, { status: 404 });
  }
  return json({ ok: true });
}

export async function handleDeleteRecurring(request: Request, env: Env, recurringId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const result = await env.DB.prepare("DELETE FROM recurring WHERE id = ? AND user_id = ?")
    .bind(recurringId, authResult.session.user.id)
    .run();
  if (!result.meta.changes) {
    return json({ error: "Recurring tidak ditemukan." }, { status: 404 });
  }
  return json({ ok: true });
}

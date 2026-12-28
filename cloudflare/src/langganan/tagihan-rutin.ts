import { json, parseJson } from "../dasar/http";
import { LOGO_DOMAINS } from "../dasar/logo";
import { isRealDateStr } from "../dasar/masukan";
import { NON_ACCOUNT_IDS, assertOwnAccounts } from "../uang/catat";
import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { generateId, nowIso } from "../dasar/umum";

const SUB_CATEGORIES = ["Streaming", "Musik", "Cloud", "AI", "Produktivitas", "Game", "Internet & TV", "Pulsa & data", "Tagihan rumah", "Belanja & antar", "Belajar", "Lainnya"] as const;
const SUB_CYCLES = ["mingguan", "bulanan", "3bulan", "tahunan"] as const;
const SUB_STATUSES = ["aktif", "coba", "batal"] as const;
const SUBS_MAX_PER_USER = 200;
export const subsTableMissing = (error: unknown) => error instanceof Error && /no such table: subscriptions/.test(error.message);
const SUB_COLUMNS = "id, name, service_key, domain, category, amount, currency, cycle, anchor_date, account_id, status, trial_end, note, created_at, updated_at";

type SubFields = Partial<{
  name: string; service_key: string | null; domain: string | null; category: string; amount: number; currency: string;
  cycle: string; anchor_date: string; account_id: string | null; status: string; trial_end: string | null; note: string | null;
}>;

const sanitizeSubFields = (raw: Record<string, unknown>, partial: boolean): { ok: true; fields: SubFields } | { ok: false; error: string } => {
  const f: SubFields = {};
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
  const oneOf = <T extends readonly string[]>(list: T, v: unknown) => (typeof v === "string" && (list as readonly string[]).includes(v) ? v : undefined);
  if (raw.name !== undefined || !partial) {
    const name = text(raw.name, 60);
    if (!name) return { ok: false, error: "Nama langganan wajib diisi." };
    f.name = name;
  }
  if (raw.service_key !== undefined) {
    if (raw.service_key === null || raw.service_key === "") f.service_key = null;
    else if (typeof raw.service_key === "string" && /^[a-z0-9-]{1,40}$/.test(raw.service_key)) f.service_key = raw.service_key;
    else return { ok: false, error: "Layanan tidak dikenal." };
  }
  if (raw.domain !== undefined) {
    if (raw.domain === null || raw.domain === "") f.domain = null;
    else if (typeof raw.domain === "string" && LOGO_DOMAINS.has(raw.domain)) f.domain = raw.domain;
    else return { ok: false, error: "Logo layanan tidak dikenal." };
  }
  if (raw.category !== undefined || !partial) {
    const c = raw.category === undefined ? "Lainnya" : oneOf(SUB_CATEGORIES, raw.category);
    if (!c) return { ok: false, error: "Kategori tidak dikenal." };
    f.category = c;
  }
  if (raw.amount !== undefined || !partial) {
    const a = raw.amount ?? 0;
    if (typeof a !== "number" || !Number.isFinite(a) || a < 0 || a > 1e13) return { ok: false, error: "Harga tidak valid." };
    f.amount = Math.round(a * 100) / 100;
  }
  if (raw.currency !== undefined) {
    if (typeof raw.currency !== "string" || !/^[A-Z]{3}$/.test(raw.currency)) return { ok: false, error: "Mata uang tidak valid." };
    f.currency = raw.currency;
  }
  if (raw.cycle !== undefined || !partial) {
    const c = raw.cycle === undefined ? "bulanan" : oneOf(SUB_CYCLES, raw.cycle);
    if (!c) return { ok: false, error: "Siklus tidak dikenal." };
    f.cycle = c;
  }
  if (raw.anchor_date !== undefined || !partial) {
    if (!isRealDateStr(raw.anchor_date) || raw.anchor_date < "2000-01-01" || raw.anchor_date > "2100-12-31") return { ok: false, error: "Tanggal tagih tidak valid." };
    f.anchor_date = raw.anchor_date;
  }
  if (raw.trial_end !== undefined) {
    if (raw.trial_end === null || raw.trial_end === "") f.trial_end = null;
    else if (isRealDateStr(raw.trial_end) && raw.trial_end >= "2000-01-01" && raw.trial_end <= "2100-12-31") f.trial_end = raw.trial_end;
    else return { ok: false, error: "Tanggal masa coba tidak valid." };
  }
  if (raw.status !== undefined) {
    const st = oneOf(SUB_STATUSES, raw.status);
    if (!st) return { ok: false, error: "Status tidak dikenal." };
    f.status = st;
  }
  if (raw.account_id !== undefined) f.account_id = typeof raw.account_id === "string" && raw.account_id && !NON_ACCOUNT_IDS.has(raw.account_id) ? raw.account_id : null;
  if (raw.note !== undefined) f.note = text(raw.note, 300) || null;
  return { ok: true, fields: f };
};

export async function handleSubscriptionRoutes(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  try {
    if (pathname === "/api/member/subscriptions") {
      if (request.method === "GET") {
        const rows = await env.DB.prepare(`SELECT ${SUB_COLUMNS} FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`)
          .bind(userId, SUBS_MAX_PER_USER)
          .all();
        return json({ items: rows.results ?? [] });
      }
      if (request.method === "POST") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const parsed = sanitizeSubFields(raw, false);
        if (!parsed.ok) return json({ error: parsed.error }, { status: 400 });
        const f = parsed.fields;
        if (f.account_id) {
          const bad = await assertOwnAccounts(env, userId, [f.account_id]);
          if (bad) return bad;
        }
        const id = generateId();
        const now = nowIso();
        const result = await env.DB.prepare(
          `INSERT INTO subscriptions (id, user_id, name, service_key, domain, category, amount, currency, cycle, anchor_date, account_id, status, trial_end, note, created_at, updated_at)
           SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            WHERE (SELECT COUNT(*) FROM subscriptions WHERE user_id = ?) < ?`
        )
          .bind(
            id, userId, f.name!, f.service_key ?? null, f.domain ?? null, f.category!, f.amount ?? 0, f.currency ?? "IDR", f.cycle!, f.anchor_date!,
            f.account_id ?? null, f.status ?? "aktif", f.trial_end ?? null, f.note ?? null, now, now, userId, SUBS_MAX_PER_USER
          )
          .run();
        if (!result.meta.changes) return json({ error: `Maksimal ${SUBS_MAX_PER_USER} langganan.` }, { status: 409 });
        return json({ ok: true, id }, { status: 201 });
      }
      return json({ error: "Method not allowed" }, { status: 405 });
    }

    const id = pathname.slice("/api/member/subscriptions/".length);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Not found" }, { status: 404 });
    if (request.method === "PUT") {
      const parsed = sanitizeSubFields(await parseJson<Record<string, unknown>>(request), true);
      if (!parsed.ok) return json({ error: parsed.error }, { status: 400 });
      const entries = Object.entries(parsed.fields);
      if (!entries.length) return json({ error: "Tidak ada yang diubah." }, { status: 400 });
      if (parsed.fields.account_id) {
        const bad = await assertOwnAccounts(env, userId, [parsed.fields.account_id]);
        if (bad) return bad;
      }
      const resetCharge = parsed.fields.anchor_date !== undefined || parsed.fields.cycle !== undefined;
      const resetTrial = parsed.fields.trial_end !== undefined;
      const res = await env.DB.prepare(
        `UPDATE subscriptions SET ${entries.map(([k]) => `${k} = ?`).join(", ")}${resetCharge ? ", charge_reminded_for = NULL" : ""}${resetTrial ? ", trial_reminded_for = NULL" : ""}, updated_at = ?
          WHERE id = ? AND user_id = ?`
      )
        .bind(...entries.map(([, v]) => v), nowIso(), id, userId)
        .run();
      if (!res.meta.changes) return json({ error: "Langganan tidak ditemukan." }, { status: 404 });
      return json({ ok: true });
    }
    if (request.method === "DELETE") {
      const res = await env.DB.prepare("DELETE FROM subscriptions WHERE id = ? AND user_id = ?").bind(id, userId).run();
      if (!res.meta.changes) return json({ error: "Langganan tidak ditemukan." }, { status: 404 });
      return json({ ok: true });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (subsTableMissing(error)) {
      console.error("Langgananku: tabel subscriptions belum ada (migrasi 0024 belum diterapkan)");
      return json({ error: "Fitur Langgananku belum aktif. Coba lagi nanti." }, { status: 503 });
    }
    if (error instanceof Error && error.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw error;
  }
}

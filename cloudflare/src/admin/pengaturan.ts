import { type Env } from "../dasar/env";
import { json, parseJson } from "../dasar/http";
import { rapikanPengelola } from "../../../src/lib/legal/pengelola";
import { requireSession } from "../akun/akses";
import { isSuperadmin } from "../akun/sesi";
import { generateId } from "../dasar/umum";

export const sanitizeMaintenanceHtml = (unsafeHtml?: string | null) => {
  if (!unsafeHtml) {
    return "";
  }

  return unsafeHtml
    .replaceAll(/<!--[\s\S]*?-->/g, "")
    .replaceAll(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replaceAll(/<(iframe|object|embed|link|meta|base|form)[\s\S]*?>[\s\S]*?<\/\1>/gi, "")
    .replaceAll(/<(iframe|object|embed|link|meta|base|form)[^>]*\/?>/gi, "")
    .replaceAll(/\son\w+="[^"]*"/gi, "")
    .replaceAll(/\son\w+='[^']*'/gi, "")
    .replaceAll(/\s(srcdoc|formaction|xlink:href|href|src|poster|action)\s*=\s*"(javascript:|data:text\/html)[^"]*"/gi, "")
    .replaceAll(/\s(srcdoc|formaction|xlink:href|href|src|poster|action)\s*=\s*'(javascript:|data:text\/html)[^']*'/gi, "")
    .replaceAll(/\sstyle\s*=\s*"[^"]*(expression|url\s*\(\s*javascript:)[^"]*"/gi, "")
    .replaceAll(/\sstyle\s*=\s*'[^']*(expression|url\s*\(\s*javascript:)[^']*'/gi, "")
    .replaceAll(/[\s/]on\w+\s*=\s*[^\s>"']+/gi, " ")
    .replaceAll(/\s(srcdoc|formaction|xlink:href|href|src|poster|action)\s*=\s*(javascript:|data:text\/html)[^\s>]*/gi, "");
};

export const getMaintenanceSettings = async (env: Env) =>
  env.DB.prepare(
    `SELECT
      id,
      maintenance_is_active,
      maintenance_type,
      maintenance_code,
      maintenance_image_url,
      whatsapp,
      developer_name,
      developer_photo_url,
      developer_quote
     FROM admin_settings
     WHERE id = 'global'
     LIMIT 1`
  ).first<{
    id: string;
    maintenance_is_active: number;
    maintenance_type: string | null;
    maintenance_code: string | null;
    maintenance_image_url: string | null;
    whatsapp: string | null;
    developer_name: string | null;
    developer_photo_url: string | null;
    developer_quote: string | null;
  }>();

export async function handlePengelola(env: Env) {
  const r = await env.DB.prepare("SELECT value_json FROM admin_settings WHERE id = 'global'").first<{ value_json: string | null }>();
  let isi: unknown = null;
  try {
    isi = (JSON.parse(r?.value_json ?? "{}") as { pengelola?: unknown } | null)?.pengelola ?? null;
  } catch {
    isi = null;
  }
  return json({ item: rapikanPengelola(isi) }, { headers: { "cache-control": "public, max-age=300" } });
}

export async function handleAdminSettings(request: Request, env: Env) {
  const authResult = await requireSession(env, request, "admin");
  if (authResult.error) {
    return authResult.error;
  }

  if (request.method === "GET" && new URL(request.url).searchParams.get("ringkas") === "1") {
    return json({ item: await env.DB.prepare("SELECT free_plan_days FROM admin_settings WHERE id = 'global'").first() });
  }

  if (request.method === "GET") {
    const settings = await env.DB.prepare("SELECT * FROM admin_settings WHERE id = 'global'").first<
      Record<string, unknown>
    >();
    let proPackages: unknown[] = [];
    let pengelola = rapikanPengelola(null);
    const rawJson = settings?.value_json;
    if (typeof rawJson === "string" && rawJson) {
      try {
        const parsed = JSON.parse(rawJson) as { proPackages?: unknown[]; pengelola?: unknown };
        pengelola = rapikanPengelola(parsed.pengelola);
        if (Array.isArray(parsed.proPackages)) proPackages = parsed.proPackages;
      } catch {
      }
    }
    const superadmin = await isSuperadmin(authResult.session.user.email);
    return json({ item: settings ? { ...settings, pro_packages: proPackages, pengelola, is_superadmin: superadmin } : settings });
  }

  const payload = await parseJson<Record<string, unknown>>(request);
  const fields = Object.keys(payload);
  if (fields.length === 0) {
    return json({ error: "Payload tidak boleh kosong." }, { status: 400 });
  }

  const allowed = new Set([
    "billing_email",
    "whatsapp",
    "pro_price",
    "bank_name",
    "bank_account_name",
    "bank_number",
    "qris_text",
    "qris_url",
    "free_plan_days",
    "maintenance_is_active",
    "maintenance_type",
    "maintenance_code",
    "maintenance_image_url",
    "market_user_covered",
    "market_fx_update",
    "market_crypto_update",
    "market_stock_update",
    "market_last_update",
    "developer_name",
    "developer_photo_url",
    "developer_quote",
  ]);

  const developerFields = ["developer_name", "developer_photo_url", "developer_quote"];
  if (
    fields.some((key) => developerFields.includes(key)) &&
    !(await isSuperadmin(authResult.session.user.email))
  ) {
    return json({ error: "Hanya superadmin yang bisa mengubah profil developer." }, { status: 403 });
  }

  const sanitizedEntries = fields
    .filter((key) => allowed.has(key))
    .map((key) => {
      if (key === "maintenance_code") return [key, sanitizeMaintenanceHtml(String(payload[key] ?? ""))];
      if (key === "maintenance_is_active") return [key, payload[key] ? 1 : 0];
      return [key, payload[key]];
    });

  const isiJson: Record<string, unknown> = {};
  if (payload.pro_packages !== undefined) {
    isiJson.proPackages = payload.pro_packages;
  }
  if (payload.pengelola !== undefined) {
    if (!(await isSuperadmin(authResult.session.user.email))) {
      return json({ error: "Hanya superadmin yang bisa mengubah identitas pengelola." }, { status: 403 });
    }
    isiJson.pengelola = rapikanPengelola(payload.pengelola);
  }
  if (Object.keys(isiJson).length) {
    const lama = await env.DB.prepare("SELECT value_json FROM admin_settings WHERE id = 'global'").first<{ value_json: string | null }>();
    let isiLama: Record<string, unknown> = {};
    try {
      isiLama = (JSON.parse(lama?.value_json ?? "{}") as Record<string, unknown> | null) ?? {};
    } catch {
    }
    sanitizedEntries.push(["value_json", JSON.stringify({ ...isiLama, ...isiJson })]);
  }

  if (sanitizedEntries.length === 0) {
    return json({ error: "Tidak ada field yang bisa diperbarui." }, { status: 400 });
  }

  const assignments = sanitizedEntries.map(([key]) => `${key} = ?`).join(", ");
  const values = sanitizedEntries.map(([, value]) => value);

  const saved = await env.DB.prepare(`UPDATE admin_settings SET ${assignments} WHERE id = 'global'`)
    .bind(...values)
    .run();
  if (!saved.meta.changes) return json({ error: "Pengaturan tidak tersimpan." }, { status: 500 });

  const settingsLogTimestamp = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO admin_logs (id, admin_email, action, target, note, color, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(
      generateId(),
      authResult.session.user.email,
      "settings.update",
      "admin_settings",
      "Admin settings updated from Cloudflare Worker",
      "slate",
      settingsLogTimestamp,
      settingsLogTimestamp
    )
    .run();

  return json({ ok: true });
}

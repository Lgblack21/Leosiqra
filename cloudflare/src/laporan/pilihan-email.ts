import { type Env } from "../dasar/env";
import { toBase64Url, constantTimeEqual } from "../dasar/kripto";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import { bahasaUser, pilihBahasa } from "../dasar/bahasa";
import { aman as escapeHtml } from "../../../src/lib/email/template";

export const MONTHLY_REPORT_META_PATH = "$.monthlyReportEmail";

export const monthlyReportUnsubscribeSignature = async (env: Env, userId: string) => {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`monthly-report-unsub:${env.SESSION_SECRET}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return toBase64Url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(userId)));
};

const setMonthlyReportPreference = (env: Env, userId: string, enabled: boolean) =>
  env.DB.prepare(
    `UPDATE users
        SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, ?, ?)
      WHERE id = ?`
  )
    .bind(MONTHLY_REPORT_META_PATH, enabled ? 1 : 0, userId)
    .run();

export async function handleMonthlyReportPreference(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  if (request.method === "PUT") {
    const payload = await parseJson<{ enabled?: unknown }>(request);
    if (typeof payload.enabled !== "boolean") return json({ error: "Nilai enabled harus true/false." }, { status: 400 });
    if (payload.enabled && !env.RESEND_API_KEY) return json({ error: "Pengiriman email belum aktif. Coba lagi nanti." }, { status: 503 });
    await setMonthlyReportPreference(env, userId, payload.enabled);
    return json({ ok: true, enabled: payload.enabled });
  }
  const row = await env.DB.prepare(
    `SELECT CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, ?) END AS v FROM users WHERE id = ?`
  )
    .bind(MONTHLY_REPORT_META_PATH, userId)
    .first<{ v: number | null }>();
  return json({ enabled: Number(row?.v) === 1, available: Boolean(env.RESEND_API_KEY) });
}

export async function handleMonthlyReportUnsubscribe(request: Request, env: Env, url: URL) {
  const b = bahasaUser(request);
  const t = (id: string, en: string, zh: string) => pilihBahasa(b, id, en, zh);
  const userId = url.searchParams.get("u") ?? "";
  const sig = url.searchParams.get("s") ?? "";
  const page = (title: string, body: string, status = 200) =>
    new Response(
      `<!doctype html><html lang="${b}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>` +
        `<body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a"><div style="max-width:440px;margin:40px auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;text-align:center">` +
        `<h1 style="font-size:18px;margin:0 0 12px">${title}</h1>${body}</div></body></html>`,
      { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY" } }
    );
  const valid = userId.length > 0 && userId.length <= 64 && sig.length > 0 && constantTimeEqual(sig, await monthlyReportUnsubscribeSignature(env, userId));
  if (!valid) return page(t("Link tidak valid", "Invalid link", "链接无效"), `<p style="font-size:14px;color:#64748b">${t("Matikan laporan bulanan lewat menu Profil di aplikasi Leosiqra.", "Turn off the monthly report from the Profile menu in the Leosiqra app.", "请在 Leosiqra 应用的个人资料中关闭每月报告。")}</p>`, 400);
  if (request.method === "POST") {
    await setMonthlyReportPreference(env, userId, false);
    return page(t("Berhasil berhenti", "Unsubscribed", "已退订"), `<p style="font-size:14px;color:#64748b">${t("Kamu tidak akan menerima laporan bulanan via email lagi. Bisa dinyalakan kembali kapan saja di Profil.", "You will no longer receive the monthly email report. You can turn it back on anytime in Profile.", "您将不再收到每月邮件报告。可随时在个人资料中重新开启。")}</p>`);
  }
  const action = `/api/email/unsubscribe?u=${encodeURIComponent(userId)}&s=${encodeURIComponent(sig)}`;
  return page(
    t("Berhenti laporan bulanan?", "Stop the monthly report?", "停止每月报告？"),
    `<p style="font-size:14px;color:#64748b;margin:0 0 20px">${t("Kamu tidak akan menerima ringkasan keuangan bulanan via email lagi.", "You will no longer receive the monthly financial summary by email.", "您将不再通过邮件收到每月财务汇总。")}</p>` +
      `<form method="post" action="${escapeHtml(action)}"><button type="submit" style="background:#4f46e5;color:#fff;border:0;border-radius:10px;padding:12px 20px;font-weight:bold;font-size:14px;cursor:pointer">${t("Ya, berhenti", "Yes, stop", "是的，停止")}</button></form>`
  );
}

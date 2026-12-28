import { type Env } from "../dasar/env";
import { requireSession } from "./akses";
import { paketSql } from "../dasar/paket";
import { json, parseJson } from "../dasar/http";
import { sendTelegramNotification } from "../notifikasi/telegram";
import { aman as escapeHtml } from "../../../src/lib/email/template";
import { samarkanEmail } from "../dasar/umum";
import { toIsoIfDateLike } from "../dasar/tanggal-iso";

export const enforceUsernameUniqueIndex = async (
  env: Env
): Promise<{ ok: true } | { ok: false; duplicates: { username: string; count: number }[] }> => {
  const { results } = await env.DB.prepare(
    `SELECT LOWER(username) as username, COUNT(*) as count
       FROM users
      WHERE username IS NOT NULL AND username != ''
      GROUP BY LOWER(username)
     HAVING COUNT(*) > 1`
  ).all<{ username: string; count: number }>();

  if ((results ?? []).length > 0) {
    return { ok: false, duplicates: results as { username: string; count: number }[] };
  }

  await env.DB.prepare(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_unique ON users(LOWER(username)) WHERE username IS NOT NULL AND username != ''`
  ).run();
  return { ok: true };
};

export async function handleGetMemberProfile(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const item = await env.DB.prepare(
    `SELECT id, name, email, username, whatsapp, address, photo_url, role, plan, ${paketSql()} AS paket, status, expired_at, created_at,
            total_wealth, total_income, total_expenses, total_savings, total_investment,
            credit_card_bills, other_debts, currency_initialized,
            -- status saja; kunci rahasia 2FA tidak pernah dikirim ke browser
            CASE WHEN COALESCE(two_factor_secret, '') <> '' THEN 1 ELSE 0 END AS two_factor_enabled
       FROM users
      WHERE id = ?`
  )
    .bind(authResult.session.user.id)
    .first<Record<string, unknown>>();

  return json({ item: item ? { ...item, tier: authResult.session.user.tier ?? "FREE" } : item });
}

export async function handleRequestAccess(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const result = await env.DB.prepare(
    "UPDATE users SET status = 'PENDING' WHERE id = ? AND status = 'GUEST'"
  )
    .bind(authResult.session.user.id)
    .run();

  if (!result.meta.changes) {
    return json({ error: "Permintaan hanya bisa dikirim saat status akun GUEST." }, { status: 409 });
  }

  await sendTelegramNotification(
    env,
    `🔔 <b>Permintaan Akses Baru</b>\n` +
      `Nama: ${escapeHtml(authResult.session.user.name ?? "-")}\n` +
      `Email: ${escapeHtml(samarkanEmail(authResult.session.user.email))}\n\n` +
      `Verifikasi di Admin &gt; Kelola Pelanggan.`
  );

  return json({ ok: true, status: "PENDING" });
}

export async function handleUpdateMemberProfile(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<Record<string, unknown>>(request);
  const allowed = new Map<string, string>([
    ["name", "name"],
    ["whatsapp", "whatsapp"],
    ["photoURL", "photo_url"],
    ["photo_url", "photo_url"],
    ["username", "username"],
    ["phone", "whatsapp"],
    ["address", "address"],
    ["totalWealth", "total_wealth"],
    ["total_wealth", "total_wealth"],
    ["totalIncome", "total_income"],
    ["total_income", "total_income"],
    ["totalExpenses", "total_expenses"],
    ["total_expenses", "total_expenses"],
    ["totalSavings", "total_savings"],
    ["total_savings", "total_savings"],
    ["totalInvestment", "total_investment"],
    ["total_investment", "total_investment"],
    ["creditCardBills", "credit_card_bills"],
    ["credit_card_bills", "credit_card_bills"],
    ["otherDebts", "other_debts"],
    ["other_debts", "other_debts"],
    ["currencyInitialized", "currency_initialized"],
    ["currency_initialized", "currency_initialized"],
  ]);

  if (payload.username !== undefined) {
    const normalizedUsername = String(payload.username ?? "").trim().toLowerCase();
    if (normalizedUsername) {
      if (!/^[a-z0-9_.]{3,20}$/.test(normalizedUsername)) {
        return json(
          { error: "Username 3-20 karakter, hanya huruf kecil/angka/underscore/titik (tanpa spasi)." },
          { status: 400 }
        );
      }
      const existing = await env.DB.prepare("SELECT id FROM users WHERE LOWER(username) = ? AND id != ?")
        .bind(normalizedUsername, authResult.session.user.id)
        .first();
      if (existing) {
        return json({ error: "Username sudah dipakai user lain, coba yang lain." }, { status: 409 });
      }
    }
    payload.username = normalizedUsername;
  }

  const assignments: string[] = [];
  const values: unknown[] = [];

  for (const [key, rawValue] of Object.entries(payload)) {
    const field = allowed.get(key);
    if (!field) continue;

    if (
      rawValue &&
      typeof rawValue === "object" &&
      "__op" in (rawValue as Record<string, unknown>) &&
      (rawValue as Record<string, unknown>).__op === "increment"
    ) {
      const incrementValue = Number((rawValue as Record<string, unknown>).value ?? 0);
      assignments.push(`${field} = COALESCE(${field}, 0) + ?`);
      values.push(incrementValue);
      continue;
    }

    const nextValue =
      field.endsWith("_at") || field === "expired_at"
        ? toIsoIfDateLike(rawValue)
        : rawValue;
    assignments.push(`${field} = ?`);
    values.push(nextValue ?? null);
  }

  if (assignments.length === 0) {
    return json({ error: "Tidak ada field yang bisa diperbarui." }, { status: 400 });
  }

  await env.DB.prepare(`UPDATE users SET ${assignments.join(", ")} WHERE id = ?`)
    .bind(...values, authResult.session.user.id)
    .run();

  return json({ ok: true });
}

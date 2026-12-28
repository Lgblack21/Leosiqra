import { type Env } from "../dasar/env";
import {
  type SwWalletAccess,
  swCurrentMonth,
  swParseAmount,
  swCleanText,
  SW_ROLE_RANK,
  swForbidden,
  swActivity,
  swNotifyMembers,
  SW_ID_RE,
} from "./dasar";
import { json, parseJson } from "../dasar/http";
import { todayWIB, generateId, nowIso } from "../dasar/umum";
import { type AppUser } from "../akun/sesi";

const SW_CLIENT_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

const swIsValidDay = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

export async function handleListSharedWalletTransactions(env: Env, url: URL, wallet: SwWalletAccess) {
  const monthParam = url.searchParams.get("month") ?? swCurrentMonth();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam)) return json({ error: "Format bulan harus YYYY-MM." }, { status: 400 });
  const { results } = await env.DB.prepare(
    `SELECT t.id, t.type, t.amount, t.category, t.note, t.date, t.created_by, t.created_at, t.updated_at,
            COALESCE(m.display_name, 'Mantan anggota') AS created_by_name
       FROM sw_transactions t
       LEFT JOIN sw_members m ON m.wallet_id = t.wallet_id AND m.user_id = t.created_by
      WHERE t.wallet_id = ? AND t.deleted_at IS NULL AND substr(t.date, 1, 7) = ?
      ORDER BY t.date DESC, t.created_at DESC
      LIMIT 500`
  )
    .bind(wallet.id, monthParam)
    .all();
  return json({ items: results ?? [], month: monthParam });
}

type SwTxInput = { type?: unknown; amount?: unknown; category?: unknown; note?: unknown; date?: unknown; clientRequestId?: unknown };

const swValidateTx = (payload: SwTxInput, partial: boolean) => {
  const out: { type?: string; amount?: number; category?: string; note?: string | null; date?: string } = {};
  if (!partial || payload.type !== undefined) {
    if (payload.type !== "pemasukan" && payload.type !== "pengeluaran") return { error: "Jenis transaksi harus pemasukan atau pengeluaran." };
    out.type = payload.type;
  }
  if (!partial || payload.amount !== undefined) {
    const amount = swParseAmount(payload.amount);
    if (amount === null) return { error: "Nominal harus bilangan bulat rupiah lebih dari 0." };
    out.amount = amount;
  }
  if (!partial || payload.category !== undefined) {
    const category = swCleanText(payload.category, 40);
    if (!category) return { error: "Kategori wajib diisi." };
    out.category = category;
  }
  if (payload.note !== undefined) out.note = swCleanText(payload.note, 200) || null;
  if (!partial || payload.date !== undefined) {
    const date = payload.date === undefined || payload.date === "" ? todayWIB() : String(payload.date);
    if (!swIsValidDay(date)) return { error: "Tanggal tidak valid." };
    out.date = date;
  }
  return { value: out };
};

export async function handleCreateSharedWalletTransaction(request: Request, env: Env, user: AppUser, wallet: SwWalletAccess) {
  if (SW_ROLE_RANK[wallet.role] < SW_ROLE_RANK.editor) return swForbidden("Peran Pengamat hanya bisa melihat, tidak bisa mencatat.");
  if (wallet.archived_at) return swForbidden("Dompet ini sudah diarsipkan.");
  const payload = await parseJson<SwTxInput>(request);
  const clientRequestId = typeof payload.clientRequestId === "string" ? payload.clientRequestId : "";
  if (!SW_CLIENT_ID_RE.test(clientRequestId)) return json({ error: "clientRequestId tidak valid." }, { status: 400 });
  const checked = swValidateTx(payload, false);
  if ("error" in checked) return json({ error: checked.error }, { status: 400 });
  const tx = checked.value;

  const id = generateId();
  const now = nowIso();
  const result = await env.DB.prepare(
    `INSERT OR IGNORE INTO sw_transactions
       (id, wallet_id, type, amount, category, note, date, paid_by, created_by, client_request_id, deleted_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`
  )
    .bind(id, wallet.id, tx.type, tx.amount, tx.category, tx.note ?? null, tx.date, user.id, user.id, clientRequestId, now, now)
    .run();
  if ((result.meta?.changes ?? 0) === 0) {
    const existing = await env.DB.prepare("SELECT id FROM sw_transactions WHERE wallet_id = ? AND client_request_id = ?")
      .bind(wallet.id, clientRequestId)
      .first<{ id: string }>();
    return json({ ok: true, id: existing?.id ?? null, duplicate: true });
  }
  await swActivity(env, wallet.id, user.id, "tx_create", id).run();
  await swNotifyMembers(env, wallet.id);
  return json({ ok: true, id }, { status: 201 });
}

const swLoadEditableTx = async (env: Env, user: AppUser, wallet: SwWalletAccess, txId: string) => {
  if (SW_ROLE_RANK[wallet.role] < SW_ROLE_RANK.editor) return { error: swForbidden("Peran Pengamat hanya bisa melihat.") };
  if (wallet.archived_at) return { error: swForbidden("Dompet ini sudah diarsipkan.") };
  if (!SW_ID_RE.test(txId)) return { error: json({ error: "Transaksi tidak ditemukan." }, { status: 404 }) };
  const row = await env.DB.prepare("SELECT id, created_by FROM sw_transactions WHERE id = ? AND wallet_id = ? AND deleted_at IS NULL")
    .bind(txId, wallet.id)
    .first<{ id: string; created_by: string | null }>();
  if (!row) return { error: json({ error: "Transaksi tidak ditemukan." }, { status: 404 }) };
  if (wallet.role !== "owner" && row.created_by !== user.id) {
    return { error: swForbidden("Kamu hanya bisa mengubah transaksi yang kamu catat sendiri.") };
  }
  return { row };
};

export async function handleUpdateSharedWalletTransaction(request: Request, env: Env, user: AppUser, wallet: SwWalletAccess, txId: string) {
  const loaded = await swLoadEditableTx(env, user, wallet, txId);
  if (loaded.error) return loaded.error;
  const checked = swValidateTx(await parseJson<SwTxInput>(request), true);
  if ("error" in checked) return json({ error: checked.error }, { status: 400 });
  const tx = checked.value;
  const columns = (["type", "amount", "category", "note", "date"] as const).filter((k) => tx[k] !== undefined);
  if (columns.length === 0) return json({ error: "Tidak ada perubahan." }, { status: 400 });
  const assignments = columns.map((k) => `${k} = ?`).join(", ");
  await env.DB.batch([
    env.DB.prepare(`UPDATE sw_transactions SET ${assignments}, updated_at = ? WHERE id = ? AND wallet_id = ? AND deleted_at IS NULL`).bind(
      ...columns.map((k) => tx[k] ?? null),
      nowIso(),
      txId,
      wallet.id
    ),
    swActivity(env, wallet.id, user.id, "tx_update", txId),
  ]);
  await swNotifyMembers(env, wallet.id);
  return json({ ok: true });
}

export async function handleDeleteSharedWalletTransaction(env: Env, user: AppUser, wallet: SwWalletAccess, txId: string) {
  const loaded = await swLoadEditableTx(env, user, wallet, txId);
  if (loaded.error) return loaded.error;
  const now = nowIso();
  await env.DB.batch([
    env.DB.prepare("UPDATE sw_transactions SET deleted_at = ?, updated_at = ? WHERE id = ? AND wallet_id = ? AND deleted_at IS NULL").bind(
      now,
      now,
      txId,
      wallet.id
    ),
    swActivity(env, wallet.id, user.id, "tx_delete", txId),
  ]);
  await swNotifyMembers(env, wallet.id);
  return json({ ok: true });
}

export async function handleSetSharedWalletBudget(request: Request, env: Env, user: AppUser, wallet: SwWalletAccess) {
  if (SW_ROLE_RANK[wallet.role] < SW_ROLE_RANK.editor) return swForbidden("Peran Pengamat hanya bisa melihat.");
  if (wallet.archived_at) return swForbidden("Dompet ini sudah diarsipkan.");
  const payload = await parseJson<{ category?: unknown; amount?: unknown }>(request);
  const category = swCleanText(payload.category, 40);
  if (!category) return json({ error: "Kategori wajib diisi." }, { status: 400 });
  const now = nowIso();
  if (payload.amount === 0 || payload.amount === null || payload.amount === "0") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sw_budgets WHERE wallet_id = ? AND category = ?").bind(wallet.id, category),
      swActivity(env, wallet.id, user.id, "budget_delete", null),
    ]);
  } else {
    const amount = swParseAmount(payload.amount);
    if (amount === null) return json({ error: "Budget harus bilangan bulat rupiah lebih dari 0." }, { status: 400 });
    const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM sw_budgets WHERE wallet_id = ? AND category <> ?")
      .bind(wallet.id, category)
      .first<{ n: number }>();
    if ((count?.n ?? 0) >= 30) return json({ error: "Maksimal 30 kategori budget per dompet." }, { status: 400 });
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO sw_budgets (wallet_id, category, amount, updated_by, updated_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (wallet_id, category) DO UPDATE SET amount = excluded.amount, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
      ).bind(wallet.id, category, amount, user.id, now),
      swActivity(env, wallet.id, user.id, "budget_set", null),
    ]);
  }
  await swNotifyMembers(env, wallet.id);
  return json({ ok: true });
}

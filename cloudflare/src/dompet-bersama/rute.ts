import { json } from "../dasar/http";
import { type Env } from "../dasar/env";
import { type SwWalletAccess, SW_ID_RE } from "./dasar";
import { requireSession } from "../akun/akses";
import {
  handleListSharedWallets,
  handleCreateSharedWallet,
  handleGetSharedWallet,
  handleUpdateSharedWallet,
  handleDeleteSharedWallet,
} from "./dompet";
import { handleJoinSharedWallet, handleCreateSharedWalletInvite, handleRevokeSharedWalletInvite } from "./undangan";
import {
  handleListSharedWalletTransactions,
  handleCreateSharedWalletTransaction,
  handleUpdateSharedWalletTransaction,
  handleDeleteSharedWalletTransaction,
  handleSetSharedWalletBudget,
} from "./transaksi";
import { handleUpdateSharedWalletMember, handleRemoveSharedWalletMember } from "./anggota";

const swNotFound = () => json({ error: "Dompet bersama tidak ditemukan." }, { status: 404 });

const requireWalletRole = async (env: Env, userId: string, walletId: string): Promise<SwWalletAccess | null> => {
  if (!SW_ID_RE.test(walletId)) return null;
  return env.DB.prepare(
    `SELECT w.id, w.name, w.currency, w.owner_id, w.archived_at, m.role
       FROM sw_wallets w
       JOIN sw_members m ON m.wallet_id = w.id
      WHERE w.id = ? AND m.user_id = ?`
  )
    .bind(walletId, userId)
    .first<SwWalletAccess>();
};

export const SW_BASE = "/api/member/shared-wallets";

export async function handleSharedWallets(request: Request, env: Env, url: URL) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const user = authResult.session.user;
  const method = request.method;
  try {
    const rest = url.pathname.slice(SW_BASE.length).replace(/^\//, "");
    const parts = rest ? rest.split("/") : [];

    if (parts.length === 0) {
      if (method === "GET") return await handleListSharedWallets(env, user);
      if (method === "POST") return await handleCreateSharedWallet(request, env, user);
      return json({ error: "Method not allowed" }, { status: 405 });
    }
    if (parts.length === 1 && parts[0] === "join") {
      if (method === "POST") return await handleJoinSharedWallet(request, env, user);
      return json({ error: "Method not allowed" }, { status: 405 });
    }

    const wallet = await requireWalletRole(env, user.id, parts[0]);
    if (!wallet) return swNotFound();
    const [, sub, subId] = parts;

    if (!sub && parts.length === 1) {
      if (method === "GET") return await handleGetSharedWallet(env, user, wallet);
      if (method === "PATCH") return await handleUpdateSharedWallet(request, env, user, wallet);
      if (method === "DELETE") return await handleDeleteSharedWallet(env, wallet);
    }
    if (sub === "transactions" && parts.length === 2) {
      if (method === "GET") return await handleListSharedWalletTransactions(env, url, wallet);
      if (method === "POST") return await handleCreateSharedWalletTransaction(request, env, user, wallet);
    }
    if (sub === "transactions" && parts.length === 3) {
      if (method === "PATCH") return await handleUpdateSharedWalletTransaction(request, env, user, wallet, subId);
      if (method === "DELETE") return await handleDeleteSharedWalletTransaction(env, user, wallet, subId);
    }
    if (sub === "budgets" && parts.length === 2 && method === "PUT") return await handleSetSharedWalletBudget(request, env, user, wallet);
    if (sub === "invites" && parts.length === 2 && method === "POST") return await handleCreateSharedWalletInvite(request, env, user, wallet);
    if (sub === "invites" && parts.length === 3 && method === "DELETE") return await handleRevokeSharedWalletInvite(env, user, wallet, subId);
    if (sub === "members" && parts.length === 3) {
      if (method === "PATCH") return await handleUpdateSharedWalletMember(request, env, user, wallet, subId);
      if (method === "DELETE") return await handleRemoveSharedWalletMember(env, user, wallet, subId);
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (error instanceof Error && /no such table: sw_/.test(error.message)) {
      console.error("Dompet bersama: tabel sw_* belum ada (migrasi 0009 belum diterapkan)");
      return json({ error: "Fitur Dompet Bersama belum aktif. Coba lagi nanti." }, { status: 503 });
    }
    if (error instanceof Error && error.message === "Payload JSON tidak valid.") {
      return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    }
    throw error;
  }
}

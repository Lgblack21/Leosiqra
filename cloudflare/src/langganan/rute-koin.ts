import { type Env } from "../dasar/env";
import { handleAdminCoins, handleAdminCoinWithdrawals, handleAdminCoinWithdrawalById } from "../admin/koin";
import { handleMemberCoins, handleRedeemCoinsForPro } from "./koin-member";
import { handleCoinTeam, handleApplyReferralCode } from "./referral";
import { json } from "../dasar/http";
import { coinTableMissing } from "./belanja-koin";

export async function handleCoinRoutes(request: Request, env: Env, pathname: string) {
  try {
    const method = request.method;
    if (pathname.startsWith("/api/admin/coins/")) return await handleAdminCoins(request, env, pathname, new URL(request.url));
    if (pathname === "/api/member/coins" && method === "GET") return await handleMemberCoins(request, env);
    if (pathname === "/api/member/coins/team" && method === "GET") return await handleCoinTeam(request, env);
    if (pathname === "/api/member/coins/apply-code" && method === "POST") return await handleApplyReferralCode(request, env);
    if (pathname === "/api/member/coins/redeem-pro" && method === "POST") return await handleRedeemCoinsForPro(request, env);
    if (pathname === "/api/member/coins/withdraw" && method === "POST") return json({ error: "Leosiqra Coin (LSQ) tidak bisa dicairkan. LSQ bisa dipakai untuk PRO & fitur AI." }, { status: 410 });
    if (pathname === "/api/admin/coin-withdrawals" && method === "GET") return await handleAdminCoinWithdrawals(request, env);
    if (pathname.startsWith("/api/admin/coin-withdrawals/") && method === "PATCH") {
      return await handleAdminCoinWithdrawalById(request, env, pathname.slice("/api/admin/coin-withdrawals/".length));
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (coinTableMissing(error)) {
      console.error("Koin: tabel coin_/referral_ belum ada (migrasi 0017 belum diterapkan)");
      return json({ error: "Leosiqra Coin & referral belum aktif. Coba lagi nanti." }, { status: 503 });
    }
    if (error instanceof Error && error.message === "Payload JSON tidak valid.") {
      return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    }
    throw error;
  }
}

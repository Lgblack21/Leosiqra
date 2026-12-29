import { type Env } from "./dasar/env";
import { isMcpPublicOAuthPath, MCP_PUBLIC_CORS, handleMcpProtectedResourceMetadata, handleMcpAuthServerMetadata } from "./mcp/oauth-klien";
import { ALLOWED_ORIGINS, json, parseJson, text } from "./dasar/http";
import { nowIso } from "./dasar/umum";
import { handleRegister, handleLogin, handleLogout } from "./akun/masuk";
import { handleMonthlyReportUnsubscribe, handleMonthlyReportPreference } from "./laporan/pilihan-email";
import { handleForgotPassword, handleResetPassword } from "./akun/lupa-sandi";
import { handleLoginCode, handleLoginApprovalStatus, handleMemberApprovals } from "./akun/login-tertunda";
import { handlePengelola, handleAdminSettings } from "./admin/pengaturan";
import { izinUntukRute } from "../../src/lib/persetujuan";
import { requireSession } from "./akun/akses";
import { izinKurang, jawabanButuhIzin } from "./izin";
import { handleIzin, handleRiwayatPrivasi } from "./akun/privasi";
import { handleKunciWeb, handleAppLock, handleAdminIzinPerangkat } from "./akun/kunci-aplikasi";
import { handleMe } from "./akun/saya";
import { handleListSessions, handleDeleteSession } from "./akun/daftar-sesi";
import { handleGoogleStart, handleGoogleCallback, handleGoogle2fa } from "./akun/google";
import {
  handleListTransactions,
  handleCreateTransaction,
  handleQuickTransaction,
  handleUpdateTransaction,
  handleDeleteTransaction,
} from "./uang/transaksi";
import { handleSplitDebt, handlePayDebt } from "./uang/hutang";
import { handleCreateTransfer } from "./uang/transfer";
import { handleImportTransactions, handleImportRoutes } from "./uang/impor";
import { handleExportTransactionsCsv } from "./uang/ekspor";
import { handleNotificationRoutes } from "./notifikasi/riwayat";
import { handleReminderRoutes } from "./pengingat/buatan-sendiri";
import {
  handleListAccounts,
  handleCreateAccount,
  handleReorderAccounts,
  handleAdjustAccountToActual,
  handleAdjustAccountBalance,
  handleUpdateAccount,
  handleDeleteAccount,
} from "./uang/rekening";
import { handleKabar } from "./investasi/kabar";
import { handleScanCreditCard } from "./ai/pindai-kartu";
import { handlePayCreditCard } from "./uang/kartu";
import { handleListBudgets, handleCreateBudget, handleUpdateBudget, handleDeleteBudget } from "./uang/budget";
import { handleListInsights } from "./laporan/wawasan-bulanan";
import { handleWeeklyInsights } from "./laporan/wawasan-mingguan";
import { handleCreateFeedback, handleListMyFeedback, handleAdminListFeedback, handleAdminUpdateFeedback } from "./notifikasi/saran";
import { handleMcp } from "./mcp/server";
import { handleMcpOAuthPublic } from "./mcp/oauth-rute";
import { MCP_MEMBER_BASE, handleMemberMcp } from "./mcp/rute-member";
import { SW_BASE, handleSharedWallets } from "./dompet-bersama/rute";
import { handlePublicFeed, handleMemberFeeds } from "./uang/tautan-feed";
import { handleLogo } from "./dasar/ambil-logo";
import { handleCoinGeckoProxy } from "./investasi/coingecko";
import { handlePromoScript, handlePromoDraft } from "./promo/naskah";
import { handlePromoHistory } from "./promo/riwayat";
import { handlePromoMarketData, handleMarketList } from "./investasi/pasar";
import { handlePromoTelegram } from "./promo/telegram";
import { handlePromoGambar } from "./promo/gambar";
import { butuhPin, handlePintuPin, jagaPin } from "./keamanan/pintu-pin";
import { handlePromoDiscordInteractions } from "./promo/tombol-discord";
import { handlePromoTelegramHook, handlePromoWebhookStatus } from "./promo/webhook-telegram";
import { isPromoAuthorized } from "./promo/izin";
import { loadPromoArticles } from "./promo/artikel";
import { handlePromoUpload, handlePromoMedia } from "./promo/media";
import { handlePromoQueue } from "./promo/antrean";
import { handlePromoMetaCheck } from "./promo/cek-meta";
import { handlePromoSuaraAlkitab } from "./teduh/cicil-suara";
import { handlePromoStats } from "./promo/statistik";
import { handleAdminAiStatus, handleAdminAiKey } from "./ai/openrouter";
import { handleAlarmGithub } from "./keamanan/github";
import { handleAdminAlarm } from "./keamanan/sambungan";
import { handleAppOpened } from "./akun/aplikasi-dibuka";
import { handleCompleteOnboarding } from "./akun/setup-awal";
import { handleCloudinarySignature, handleUploadBukti, handleSignedUpload } from "./dasar/upload";
import { handleGamification } from "./laporan/tantangan";
import { handleListSavingsGoals } from "./tabungan/target";
import { handleStockPrice, handleStockSearch } from "./investasi/saham";
import {
  handleListInvestments,
  handleCreateInvestment,
  handleInvestmentEntry,
  handleInvestmentRebook,
  handleUpdateInvestment,
  handleDeleteInvestment,
} from "./investasi/catatan";
import { handleInvestmentPrices } from "./investasi/nilai";
import { handleInvestmentSell } from "./investasi/jual";
import { handleDepositCairkan } from "./investasi/deposito";
import { handleGetMemberProfile, handleRequestAccess, handleUpdateMemberProfile, enforceUsernameUniqueIndex } from "./akun/profil";
import { handleChangeMemberPassword } from "./akun/ganti-sandi";
import { handleUpdateMemberTwoFactor } from "./akun/atur-dua-langkah";
import { handleResetMemberData, handleDeleteOwnAccount } from "./akun/tutup-akun";
import { handleCategoryTemplateSync } from "./uang/template-kategori";
import {
  handleListCategories,
  handleCreateCategory,
  handleRenameCategoryGroup,
  handleReorderCategories,
  handleUpdateCategory,
  handleDeleteCategory,
} from "./uang/kategori";
import { handleListCurrencies, handleCreateCurrency, handleDeleteCurrency } from "./uang/mata-uang";
import { handleListRecurring, handleCreateRecurring, handleUpdateRecurring, handleDeleteRecurring } from "./uang/jadwal-rutin";
import { handleListSavings, handleCreateSaving, handleDeleteSaving } from "./tabungan/setoran";
import {
  handleVapidPublicKey,
  handleCreatePushSubscription,
  handleDeletePushSubscription,
  handleNativePushToken,
} from "./notifikasi/rute-push";
import { handleEmailData } from "./laporan/kirim-data";
import { handleMemberInbox } from "./kotak-masuk/rute";
import { handleMemberFocus } from "./fokus/sesi";
import { handleApiIndonesia } from "./teduh/rute";
import { handleMemberTeduh } from "./teduh/murattal";
import { handleMemberPlaces } from "./peta/rute";
import { handleMemberTax } from "./pajak/setelan";
import { handleMemberCanvas } from "./kanvas/rute";
import { handleFitImage, handleAdminFitImage } from "./olahraga/gambar";
import { handleMemberFit } from "./olahraga/rute";
import { withMealCharge, handleMealAnalyze } from "./makan/analisis";
import { handleMemberHealth } from "./kesehatan/rute";
import { handleMemberMeals } from "./makan/rute";
import { handleMemberStories } from "./cerita/rute";
import { handleAttachmentRoutes } from "./uang/lampiran-struk";
import { handleListingRoutes } from "./barang/iklan";
import { handleStaffRoutes, handleMemberStaff } from "./usaha/tim";
import { handleShopHookProducts, handleShopHook } from "./usaha/webhook";
import { handleShopRoutes } from "./usaha/rute";
import { handleItemRoutes } from "./barang/rute";
import { handleCollectibleRoutes } from "./koleksi/rute";
import { handleSubscriptionRoutes } from "./langganan/tagihan-rutin";
import { handleCoinRoutes } from "./langganan/rute-koin";
import { handleUserPreferences } from "./akun/rute-preferensi";
import { handleCreateMemberPayment, handleMemberPaymentInfo } from "./langganan/pembayaran";
import { handleGetAiChatHistory, handlePutAiChatHistory, handleDeleteAiChatHistory } from "./ai/riwayat";
import { handleAiQuota, withAiQuota } from "./ai/kuota";
import { handleAiChat } from "./ai/chat";
import { handleTranscribe } from "./ai/suara";
import { handleParseTransaction } from "./ai/baca-transaksi";
import { handleAdminUsers, handleAdminUserById } from "./admin/pengguna";
import { handleAdminPayments, handleAdminPaymentProof, handleAdminCancelPayment, handleAdminPaymentById } from "./admin/pembayaran";
import { handleAdminLogs } from "./admin/riwayat";
import { sendDailySummaryNotifications } from "./laporan/push-wawasan";
import { processDueRecurringTransactions } from "./uang/jadwal-jalan";
import { backfillIndonesianBankLogos } from "./uang/logo-bank";
import { sendWebPushToAllUsers } from "./notifikasi/push";
import { handleRealtime } from "./dasar/realtime";
import { rewriteAuthRscPath, buildDottedRscCandidates } from "./dasar/aset-rsc";

export async function routeRequest(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      if (isMcpPublicOAuthPath(url.pathname)) return new Response(null, { status: 204, headers: MCP_PUBLIC_CORS });
      const origin = request.headers.get("origin");
      const headers: Record<string, string> = {
        "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
        "access-control-allow-headers": "content-type, x-leosiqra-pin",
        vary: "Origin",
      };
      if (origin && ALLOWED_ORIGINS.has(origin)) {
        headers["access-control-allow-origin"] = origin;
      }
      return new Response(null, { headers });
    }

    try {
      if ((request.method === "GET" || request.method === "HEAD") && url.protocol === "http:") {
        url.protocol = "https:";
        return Response.redirect(url.toString(), 301);
      }

      if ((request.method === "GET" || request.method === "HEAD") && url.hostname === "leosiqra.com") {
        url.hostname = "www.leosiqra.com";
        return Response.redirect(url.toString(), 301);
      }

      if (
        (request.method === "GET" || request.method === "HEAD") &&
        url.pathname.length > 1 &&
        url.pathname.endsWith("/") &&
        !url.pathname.startsWith("/_next/")
      ) {
        const normalized = `${url.origin}${url.pathname.slice(0, -1)}${url.search}`;
        return Response.redirect(normalized, 308);
      }

      if (
        (request.method === "GET" || request.method === "HEAD") &&
        url.pathname.endsWith(".html") &&
        !url.pathname.startsWith("/_next/")
      ) {
        const clean = url.pathname === "/index.html" ? "/" : url.pathname.slice(0, -".html".length);
        return Response.redirect(`${url.origin}${clean}${url.search}`, 308);
      }

      if ((request.method === "GET" || request.method === "HEAD") && url.pathname === "/login") {
        return Response.redirect(`${url.origin}/auth/login`, 308);
      }

      if ((request.method === "GET" || request.method === "HEAD") && url.pathname === "/register") {
        return Response.redirect(`${url.origin}/auth/register`, 308);
      }

      if (url.pathname === "/health") {
        return json({
          ok: true,
          app: env.APP_NAME,
          env: env.APP_ENV,
          now: nowIso(),
        });
      }

      if (url.pathname === "/api/auth/register" && request.method === "POST") {
        return await handleRegister(request, env);
      }

      if (url.pathname === "/api/email/unsubscribe" && (request.method === "GET" || request.method === "POST")) {
        return await handleMonthlyReportUnsubscribe(request, env, url);
      }

      if (url.pathname === "/api/auth/password/forgot" && request.method === "POST") {
        return await handleForgotPassword(request, env);
      }

      if (url.pathname === "/api/auth/password/reset" && request.method === "POST") {
        return await handleResetPassword(request, env);
      }

      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        return await handleLogin(request, env);
      }

      if (url.pathname === "/api/auth/kode" && request.method === "POST") {
        return await handleLoginCode(request, env);
      }

      if (url.pathname === "/api/public/pengelola" && request.method === "GET") {
        return await handlePengelola(env);
      }

      if (url.pathname.startsWith("/api/member/")) {
        const perlu = izinUntukRute(request.method, url.pathname);
        if (perlu.length) {
          const auth = await requireSession(env, request);
          if (auth.error) return auth.error;
          const kurang = await izinKurang(env.DB, auth.session.user.id, perlu);
          if (kurang) return json(jawabanButuhIzin(kurang), { status: 403 });
        }
      }

      if (url.pathname === "/api/member/izin") {
        return await handleIzin(request, env);
      }

      if (url.pathname === "/api/member/privasi/riwayat") {
        return await handleRiwayatPrivasi(request, env, url);
      }

      if (url.pathname === "/api/auth/persetujuan" && request.method === "GET") {
        return await handleLoginApprovalStatus(request, env);
      }

      if (url.pathname === "/api/member/persetujuan" || url.pathname.startsWith("/api/member/persetujuan/")) {
        const approvalId = url.pathname.slice("/api/member/persetujuan/".length) || null;
        return await handleMemberApprovals(request, env, approvalId);
      }

      if (url.pathname === "/api/member/kunci-web") {
        return await handleKunciWeb(request, env);
      }

      if (url.pathname === "/api/member/app-lock" || url.pathname.startsWith("/api/member/app-lock/")) {
        return await handleAppLock(request, env);
      }

      if (url.pathname === "/api/auth/me" && request.method === "GET") {
        return await handleMe(request, env);
      }

      if (url.pathname === "/api/auth/logout" && request.method === "POST") {
        return await handleLogout(request, env);
      }

      if (url.pathname === "/api/member/sessions" && request.method === "GET") {
        return await handleListSessions(request, env);
      }

      if (url.pathname.startsWith("/api/member/sessions/") && request.method === "DELETE") {
        const sessionId = url.pathname.slice("/api/member/sessions/".length);
        return await handleDeleteSession(request, env, sessionId);
      }

      if (url.pathname === "/api/auth/google" && request.method === "GET") {
        return await handleGoogleStart(request, env);
      }

      if (url.pathname === "/api/auth/google/callback" && request.method === "GET") {
        return await handleGoogleCallback(request, env);
      }

      if (url.pathname === "/api/auth/google/2fa" && request.method === "POST") {
        return await handleGoogle2fa(request, env);
      }

      if (url.pathname === "/api/member/transactions" && request.method === "GET") {
        return await handleListTransactions(request, env);
      }

      if (url.pathname === "/api/member/transactions" && request.method === "POST") {
        return await handleCreateTransaction(request, env);
      }

      if (url.pathname === "/api/member/debts/split" && request.method === "POST") {
        return await handleSplitDebt(request, env);
      }

      if (url.pathname.startsWith("/api/member/debts/") && url.pathname.endsWith("/pay") && request.method === "POST") {
        const debtId = url.pathname.slice("/api/member/debts/".length, -"/pay".length);
        return await handlePayDebt(request, env, debtId);
      }

      if (url.pathname === "/api/member/transfer" && request.method === "POST") {
        return await handleCreateTransfer(request, env);
      }

      if (url.pathname === "/api/member/quick-transaction" && request.method === "POST") {
        return await handleQuickTransaction(request, env);
      }

      if (url.pathname === "/api/member/transactions/import" && request.method === "POST") {
        return await handleImportTransactions(request, env);
      }

      if (url.pathname === "/api/member/transactions/export.csv" && request.method === "GET") {
        return await handleExportTransactionsCsv(request, env);
      }

      if (url.pathname === "/api/member/imports" || url.pathname.startsWith("/api/member/imports/")) {
        return await handleImportRoutes(request, env, url.pathname);
      }

      if (url.pathname === "/api/member/notifications" || url.pathname.startsWith("/api/member/notifications/")) {
        return await handleNotificationRoutes(request, env, url.pathname);
      }

      if (url.pathname === "/api/member/reminders" || url.pathname.startsWith("/api/member/reminders/")) {
        return await handleReminderRoutes(request, env, url.pathname);
      }

      if (url.pathname.startsWith("/api/member/transactions/")) {
        const transactionId = url.pathname.slice("/api/member/transactions/".length);
        if (request.method === "PUT") {
          return await handleUpdateTransaction(request, env, transactionId);
        }
        if (request.method === "DELETE") {
          return await handleDeleteTransaction(request, env, transactionId);
        }
      }

      if (url.pathname === "/api/member/accounts" && request.method === "GET") {
        return await handleListAccounts(request, env);
      }

      if (url.pathname === "/api/member/accounts" && request.method === "POST") {
        return await handleCreateAccount(request, env);
      }

      if (url.pathname === "/api/member/kabar" && request.method === "GET") {
        return await handleKabar(request, env);
      }

      if (url.pathname === "/api/member/cards/scan" && request.method === "POST") {
        return await handleScanCreditCard(request, env);
      }

      if (url.pathname === "/api/member/accounts/reorder" && request.method === "PUT") {
        return await handleReorderAccounts(request, env);
      }

      if (url.pathname.startsWith("/api/member/accounts/")) {
        const accountPath = url.pathname.slice("/api/member/accounts/".length);
        if (accountPath.endsWith("/pay") && request.method === "POST") {
          return await handlePayCreditCard(request, env, accountPath.slice(0, -"/pay".length));
        }
        if (accountPath.endsWith("/adjust") && request.method === "POST") {
          return await handleAdjustAccountToActual(request, env, accountPath.slice(0, -"/adjust".length));
        }
        if (accountPath.endsWith("/balance") && request.method === "POST") {
          const accountId = accountPath.slice(0, -"/balance".length);
          return await handleAdjustAccountBalance(request, env, accountId);
        }
        if (request.method === "PUT") {
          return await handleUpdateAccount(request, env, accountPath);
        }
        if (request.method === "DELETE") {
          return await handleDeleteAccount(request, env, accountPath);
        }
      }

      if (url.pathname === "/api/member/budgets" && request.method === "GET") {
        return await handleListBudgets(request, env);
      }

      if (url.pathname === "/api/member/budgets" && request.method === "POST") {
        return await handleCreateBudget(request, env);
      }

      if (url.pathname.startsWith("/api/member/budgets/")) {
        const budgetId = url.pathname.slice("/api/member/budgets/".length);
        if (request.method === "PUT") {
          return await handleUpdateBudget(request, env, budgetId);
        }
        if (request.method === "DELETE") {
          return await handleDeleteBudget(request, env, budgetId);
        }
      }

      if (url.pathname === "/api/member/insights" && request.method === "GET") {
        return await handleListInsights(request, env);
      }

      if (url.pathname === "/api/member/insights/weekly" && request.method === "GET") {
        return await handleWeeklyInsights(request, env);
      }

      if (url.pathname === "/api/member/feedback" && request.method === "POST") {
        return await handleCreateFeedback(request, env);
      }
      if (url.pathname === "/api/member/feedback" && request.method === "GET") {
        return await handleListMyFeedback(request, env);
      }
      if (url.pathname === "/mcp") {
        return await handleMcp(request, env);
      }
      if (request.method === "GET" || request.method === "HEAD") {
        if (url.pathname === "/.well-known/oauth-protected-resource" || url.pathname === "/.well-known/oauth-protected-resource/mcp") {
          return handleMcpProtectedResourceMetadata(url);
        }
        if (url.pathname === "/.well-known/oauth-authorization-server" || url.pathname === "/.well-known/oauth-authorization-server/mcp") {
          return handleMcpAuthServerMetadata(url);
        }
      }
      if (url.pathname.startsWith("/oauth/")) {
        const oauthResponse = await handleMcpOAuthPublic(request, env, url);
        if (oauthResponse) return oauthResponse;
      }

      if (url.pathname === MCP_MEMBER_BASE || url.pathname.startsWith(`${MCP_MEMBER_BASE}/`)) {
        return await handleMemberMcp(request, env, url);
      }

      if (url.pathname === SW_BASE || url.pathname.startsWith(`${SW_BASE}/`)) {
        return await handleSharedWallets(request, env, url);
      }
      if (url.pathname.startsWith("/api/feed/") && request.method === "GET") {
        return await handlePublicFeed(request, env, url.pathname);
      }
      if (url.pathname === "/api/logo" && request.method === "GET") {
        return await handleLogo(request, env, url);
      }
      if (url.pathname.startsWith("/api/market/coingecko/") && request.method === "GET") {
        return await handleCoinGeckoProxy(request, env, url.pathname.slice("/api/market/coingecko/".length));
      }
      if (url.pathname === "/api/promo/script" && request.method === "POST") {
        return await handlePromoScript(request, env);
      }
      if (url.pathname === "/api/promo/history" && (request.method === "GET" || request.method === "PUT")) {
        return await handlePromoHistory(request, env);
      }
      if (url.pathname === "/api/promo/market-data" && request.method === "POST") {
        return await handlePromoMarketData(request, env);
      }
      if (url.pathname === "/api/promo/telegram" && request.method === "POST") {
        return await handlePromoTelegram(request, env);
      }
      if (url.pathname === "/api/promo/gambar" && request.method === "POST") {
        return await handlePromoGambar(request, env);
      }
      if (url.pathname === "/api/promo/discord-interactions" && request.method === "POST") {
        return await handlePromoDiscordInteractions(request, env);
      }
      if (url.pathname === "/api/promo/telegram-hook" && request.method === "POST") {
        return await handlePromoTelegramHook(request, env);
      }
      if (url.pathname === "/api/promo/telegram-webhook" && (request.method === "GET" || request.method === "POST")) {
        return await handlePromoWebhookStatus(request, env);
      }
      if (url.pathname === "/api/promo/articles" && request.method === "GET") {
        return isPromoAuthorized(request, env) ? json({ items: await loadPromoArticles(env) }) : json({ error: "Unauthorized" }, { status: 401 });
      }
      if (url.pathname === "/api/promo/upload" && request.method === "PUT") {
        return await handlePromoUpload(request, env, url);
      }
      if (url.pathname === "/api/promo/queue" && (request.method === "GET" || request.method === "POST")) {
        return await handlePromoQueue(request, env);
      }
      if (url.pathname === "/api/promo/meta-check" && request.method === "GET") {
        return await handlePromoMetaCheck(request, env);
      }
      if (url.pathname.startsWith("/api/promo/media/") && url.pathname.endsWith(".mp4") && (request.method === "GET" || request.method === "HEAD")) {
        return await handlePromoMedia(request, env, url, url.pathname.slice("/api/promo/media/".length, -".mp4".length));
      }
      if (url.pathname.startsWith("/api/promo/media/") && url.pathname.endsWith(".jpg") && (request.method === "GET" || request.method === "HEAD")) {
        return await handlePromoMedia(request, env, url, url.pathname.slice("/api/promo/media/".length, -".jpg".length), "gambar");
      }
      if (url.pathname === "/api/promo/suara-alkitab" && (request.method === "GET" || request.method === "PUT")) {
        return await handlePromoSuaraAlkitab(request, env);
      }
      if (url.pathname === "/api/promo/stats" && request.method === "GET") {
        return await handlePromoStats(request, env);
      }
      if (url.pathname === "/api/promo/draft" && (request.method === "GET" || request.method === "PUT")) {
        return await handlePromoDraft(request, env, url);
      }
      if (url.pathname === "/api/keamanan/github" && request.method === "POST") {
        return await handleAlarmGithub(request, env);
      }
      if (url.pathname === "/api/admin/pin" && (request.method === "GET" || request.method === "POST")) {
        return await handlePintuPin(request, env);
      }
      if (butuhPin(url, request.method)) {
        const terkunci = await jagaPin(request, env);
        if (terkunci) return terkunci;
      }
      if (url.pathname === "/api/admin/alarm" && (request.method === "GET" || request.method === "POST")) {
        return await handleAdminAlarm(request, env);
      }
      if (url.pathname === "/api/admin/ai-status" && request.method === "GET") {
        return await handleAdminAiStatus(request, env);
      }
      if (url.pathname === "/api/admin/ai-key" && (request.method === "PUT" || request.method === "DELETE")) {
        return await handleAdminAiKey(request, env);
      }
      if (url.pathname === "/api/admin/feedback" && request.method === "GET") {
        return await handleAdminListFeedback(request, env);
      }
      if (url.pathname.startsWith("/api/admin/feedback/") && request.method === "PATCH") {
        return await handleAdminUpdateFeedback(request, env, url.pathname.slice("/api/admin/feedback/".length));
      }

      if (url.pathname === "/api/member/app-opened" && request.method === "POST") {
        return await handleAppOpened(request, env);
      }

      if (url.pathname === "/api/member/onboarding" && request.method === "POST") {
        return await handleCompleteOnboarding(request, env);
      }

      if (url.pathname === "/api/member/uploads/cloudinary-signature" && request.method === "POST") {
        return await handleCloudinarySignature(request, env);
      }

      if (url.pathname === "/api/member/gamification" && request.method === "GET") {
        return await handleGamification(request, env);
      }

      if (url.pathname === "/api/member/savings-goals" && request.method === "GET") {
        return await handleListSavingsGoals(request, env);
      }

      if (url.pathname === "/api/member/stock-price" && request.method === "GET") {
        return await handleStockPrice(request, env);
      }

      if (url.pathname === "/api/member/stock-search" && request.method === "GET") {
        return await handleStockSearch(request, env);
      }

      if (url.pathname === "/api/member/investments" && request.method === "GET") {
        return await handleListInvestments(request, env);
      }

      if (url.pathname === "/api/member/investments" && request.method === "POST") {
        return await handleCreateInvestment(request, env);
      }

      if (url.pathname === "/api/member/investments/refresh-prices" && request.method === "POST") {
        return await handleInvestmentPrices(request, env, "refresh");
      }
      if (url.pathname === "/api/member/investments/gold-buyback" && request.method === "PUT") {
        return await handleInvestmentPrices(request, env, "buyback");
      }

      if ((url.pathname === "/api/member/market/funds" || url.pathname === "/api/member/market/bonds") && request.method === "GET") {
        return await handleMarketList(request, env, url.pathname.endsWith("funds") ? "funds" : "bonds");
      }
      if (url.pathname === "/api/member/investments/entry" && request.method === "POST") {
        return await handleInvestmentEntry(request, env);
      }

      {
        const m = /^\/api\/member\/investments\/([^/]+)\/(sell|cairkan|rebook)$/.exec(url.pathname);
        if (m && m[2] === "sell" && request.method === "POST") return await handleInvestmentSell(request, env, m[1]);
        if (m && m[2] === "cairkan" && request.method === "POST") return await handleDepositCairkan(request, env, m[1]);
        if (m && m[2] === "rebook" && request.method === "PUT") return await handleInvestmentRebook(request, env, m[1]);
      }

      if (url.pathname.startsWith("/api/member/investments/")) {
        const investmentId = url.pathname.slice("/api/member/investments/".length);
        if (request.method === "PUT") {
          return await handleUpdateInvestment(request, env, investmentId);
        }
        if (request.method === "DELETE") {
          return await handleDeleteInvestment(request, env, investmentId);
        }
      }

      if (url.pathname === "/api/member/profile" && request.method === "GET") {
        return await handleGetMemberProfile(request, env);
      }

      if (url.pathname === "/api/member/request-access" && request.method === "POST") {
        return await handleRequestAccess(request, env);
      }

      if (url.pathname === "/api/member/profile" && request.method === "PATCH") {
        return await handleUpdateMemberProfile(request, env);
      }

      if (url.pathname === "/api/member/password" && request.method === "PATCH") {
        return await handleChangeMemberPassword(request, env);
      }

      if (url.pathname === "/api/member/2fa" && request.method === "PATCH") {
        return await handleUpdateMemberTwoFactor(request, env);
      }

      if (url.pathname === "/api/member/reset-data" && request.method === "POST") {
        return await handleResetMemberData(request, env);
      }

      if (url.pathname === "/api/member/account/delete" && request.method === "POST") {
        return await handleDeleteOwnAccount(request, env);
      }

      if (url.pathname === "/api/member/categories/template" && request.method === "POST") {
        return await handleCategoryTemplateSync(request, env);
      }

      if (url.pathname === "/api/member/categories" && request.method === "GET") {
        return await handleListCategories(request, env);
      }

      if (url.pathname === "/api/member/categories" && request.method === "POST") {
        return await handleCreateCategory(request, env);
      }

      if (url.pathname === "/api/member/categories/rename" && request.method === "POST") {
        return await handleRenameCategoryGroup(request, env);
      }

      if (url.pathname === "/api/member/categories/reorder" && request.method === "PUT") {
        return await handleReorderCategories(request, env);
      }

      if (url.pathname.startsWith("/api/member/categories/")) {
        const categoryId = url.pathname.slice("/api/member/categories/".length);
        if (request.method === "PUT") {
          return await handleUpdateCategory(request, env, categoryId);
        }
        if (request.method === "DELETE") {
          return await handleDeleteCategory(request, env, categoryId);
        }
      }

      if (url.pathname === "/api/member/currencies" && request.method === "GET") {
        return await handleListCurrencies(request, env);
      }

      if (url.pathname === "/api/member/currencies" && request.method === "POST") {
        return await handleCreateCurrency(request, env);
      }

      if (url.pathname.startsWith("/api/member/currencies/")) {
        const currencyId = url.pathname.slice("/api/member/currencies/".length);
        if (request.method === "DELETE") {
          return await handleDeleteCurrency(request, env, currencyId);
        }
      }

      if (url.pathname === "/api/member/recurring" && request.method === "GET") {
        return await handleListRecurring(request, env);
      }

      if (url.pathname === "/api/member/recurring" && request.method === "POST") {
        return await handleCreateRecurring(request, env);
      }

      if (url.pathname.startsWith("/api/member/recurring/")) {
        const recurringId = url.pathname.slice("/api/member/recurring/".length);
        if (request.method === "PUT") {
          return await handleUpdateRecurring(request, env, recurringId);
        }
        if (request.method === "DELETE") {
          return await handleDeleteRecurring(request, env, recurringId);
        }
      }

      if (url.pathname === "/api/member/savings" && request.method === "GET") {
        return await handleListSavings(request, env);
      }

      if (url.pathname === "/api/member/savings" && request.method === "POST") {
        return await handleCreateSaving(request, env);
      }

      if (url.pathname.startsWith("/api/member/savings/")) {
        const savingId = url.pathname.slice("/api/member/savings/".length);
        if (request.method === "DELETE") {
          return await handleDeleteSaving(request, env, savingId);
        }
      }

      if (url.pathname === "/api/vapid-public-key" && request.method === "GET") {
        return await handleVapidPublicKey(env);
      }

      if (url.pathname === "/api/member/email-data" && request.method === "POST") {
        return await handleEmailData(request, env);
      }

      if (url.pathname === "/api/member/email-report" && (request.method === "GET" || request.method === "PUT")) {
        return await handleMonthlyReportPreference(request, env);
      }

      if (url.pathname === "/api/member/inbox" || url.pathname.startsWith("/api/member/inbox/")) {
        return await handleMemberInbox(request, env, url.pathname);
      }

      if (url.pathname === "/api/member/focus" || url.pathname.startsWith("/api/member/focus/")) {
        return await handleMemberFocus(request, env, url.pathname);
      }

      if (
        url.pathname === "/api/member/libur" ||
        url.pathname.startsWith("/api/member/teduh/sholat") ||
        url.pathname.startsWith("/api/member/teduh/alkitab/")
      ) {
        return await handleApiIndonesia(request, env, url);
      }
      if (url.pathname.startsWith("/api/member/teduh/")) {
        return await handleMemberTeduh(request, env, url);
      }

      if (url.pathname === "/api/member/places" || url.pathname.startsWith("/api/member/places/")) {
        return await handleMemberPlaces(request, env, url);
      }

      if (url.pathname.startsWith("/api/member/tax/")) {
        return await handleMemberTax(request, env, url);
      }

      if (url.pathname === "/api/member/canvas" || url.pathname.startsWith("/api/member/canvas/")) {
        return await handleMemberCanvas(request, env, url.pathname);
      }

      if (url.pathname.startsWith("/api/fit/gerakan/") && request.method === "GET") {
        return await handleFitImage(env, url.pathname);
      }
      if (url.pathname === "/api/admin/fit/gerakan-gambar" && request.method === "POST") {
        return await handleAdminFitImage(request, env);
      }
      if (url.pathname === "/api/member/fit" || url.pathname.startsWith("/api/member/fit/")) {
        return await handleMemberFit(request, env, url.pathname);
      }

      if (url.pathname === "/api/member/meals/analyze" && request.method === "POST") {
        return await withMealCharge(request, env, () => handleMealAnalyze(request, env));
      }
      if (url.pathname.startsWith("/api/member/health/")) {
        return await handleMemberHealth(request, env, url);
      }
      if (url.pathname === "/api/member/meals" || url.pathname.startsWith("/api/member/meals/")) {
        return await handleMemberMeals(request, env, url);
      }

      if (url.pathname === "/api/member/stories" || url.pathname.startsWith("/api/member/stories/")) {
        return await handleMemberStories(request, env, url);
      }

      if (url.pathname === "/api/member/feeds" || url.pathname.startsWith("/api/member/feeds/")) {
        return await handleMemberFeeds(request, env, url.pathname);
      }

      if (url.pathname === "/api/member/attachments" || url.pathname.startsWith("/api/member/attachments/")) {
        return await handleAttachmentRoutes(request, env, url.pathname);
      }

      if (url.pathname === "/api/member/listings" || url.pathname.startsWith("/api/member/listings/")) {
        return await handleListingRoutes(request, env, url.pathname);
      }

      if (url.pathname.startsWith("/api/staff/")) {
        return await handleStaffRoutes(request, env, url.pathname);
      }
      if (url.pathname === "/api/member/staff" || url.pathname.startsWith("/api/member/staff/")) {
        return await handleMemberStaff(request, env, url.pathname);
      }

      if (url.pathname.startsWith("/api/hooks/shop/") && request.method === "POST") {
        const rest = url.pathname.slice("/api/hooks/shop/".length);
        if (rest.endsWith("/products")) return await handleShopHookProducts(request, env, rest.slice(0, -"/products".length));
        return await handleShopHook(request, env, rest);
      }

      if (url.pathname === "/api/member/shops" || url.pathname.startsWith("/api/member/shops/")) {
        return await handleShopRoutes(request, env, url.pathname);
      }

      if (url.pathname === "/api/member/items" || url.pathname.startsWith("/api/member/items/")) {
        return await handleItemRoutes(request, env, url.pathname);
      }

      if (url.pathname === "/api/member/collectibles" || url.pathname.startsWith("/api/member/collectibles/")) {
        return await handleCollectibleRoutes(request, env, url.pathname, url);
      }

      if (url.pathname === "/api/member/subscriptions" || url.pathname.startsWith("/api/member/subscriptions/")) {
        return await handleSubscriptionRoutes(request, env, url.pathname);
      }

      if (url.pathname === "/api/member/coins" || url.pathname.startsWith("/api/member/coins/") || url.pathname === "/api/admin/coin-withdrawals" || url.pathname.startsWith("/api/admin/coin-withdrawals/") || url.pathname.startsWith("/api/admin/coins/")) {
        return await handleCoinRoutes(request, env, url.pathname);
      }

      if (url.pathname === "/api/member/preferences" && (request.method === "GET" || request.method === "PUT")) {
        return await handleUserPreferences(request, env);
      }

      if (url.pathname === "/api/member/push-subscription" && request.method === "POST") {
        return await handleCreatePushSubscription(request, env);
      }

      if (url.pathname === "/api/member/push-subscription" && request.method === "DELETE") {
        return await handleDeletePushSubscription(request, env);
      }

      if (url.pathname === "/api/member/native-push-token" && (request.method === "POST" || request.method === "DELETE")) {
        return await handleNativePushToken(request, env);
      }

      if (url.pathname === "/api/member/payments" && request.method === "POST") {
        return await handleCreateMemberPayment(request, env);
      }

      if (url.pathname === "/api/member/payments" && request.method === "GET") {
        const auth = await requireSession(env, request);
        if (auth.error) return auth.error;
        const rows = await env.DB.prepare("SELECT id, amount, package_json, status, created_at, approved_at FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 20").bind(auth.session.user.id).all();
        return json({ items: rows.results ?? [] });
      }

      if (url.pathname === "/api/member/payment-info" && request.method === "GET") {
        return await handleMemberPaymentInfo(request, env);
      }

      if (url.pathname === "/api/member/ai/chat/history" && request.method === "GET") {
        return await handleGetAiChatHistory(request, env);
      }

      if (url.pathname === "/api/member/ai/chat/history" && request.method === "PUT") {
        return await handlePutAiChatHistory(request, env);
      }

      if (url.pathname === "/api/member/ai/chat/history" && request.method === "DELETE") {
        return await handleDeleteAiChatHistory(request, env);
      }

      if (url.pathname === "/api/member/ai/quota" && request.method === "GET") {
        return await handleAiQuota(request, env);
      }

      if (url.pathname === "/api/member/ai/chat" && request.method === "POST") {
        return await withAiQuota(request, env, "chat", () => handleAiChat(request, env));
      }

      if (url.pathname === "/api/member/ai/transcribe" && request.method === "POST") {
        return await withAiQuota(request, env, "voice", () => handleTranscribe(request, env));
      }

      if (url.pathname === "/api/member/ai/parse-transaction" && request.method === "POST") {
        return await withAiQuota(request, env, "scan-if-image", () => handleParseTransaction(request, env));
      }

      if (url.pathname === "/api/member/uploads/bukti-bayar" && request.method === "POST") {
        return await handleUploadBukti(request, env);
      }

      if (url.pathname === "/api/member/uploads/sign" && request.method === "POST") {
        return await handleSignedUpload(request, env);
      }

      if (url.pathname === "/api/admin/settings" && (request.method === "GET" || request.method === "PUT")) {
        return await handleAdminSettings(request, env);
      }

      if (url.pathname === "/api/admin/users" && request.method === "GET") {
        return await handleAdminUsers(request, env);
      }

      if (url.pathname.startsWith("/api/admin/users/") && url.pathname.endsWith("/izin-perangkat") && request.method === "POST") {
        const userId = url.pathname.slice("/api/admin/users/".length, -"/izin-perangkat".length);
        return await handleAdminIzinPerangkat(request, env, userId);
      }

      if (url.pathname.startsWith("/api/admin/users/")) {
        const userId = url.pathname.slice("/api/admin/users/".length);
        if (request.method === "GET" || request.method === "PATCH" || request.method === "DELETE") {
          return await handleAdminUserById(request, env, userId);
        }
      }

      if (url.pathname === "/api/admin/payments" && request.method === "GET") {
        return await handleAdminPayments(request, env);
      }

      if (url.pathname.startsWith("/api/admin/payments/")) {
        const paymentId = url.pathname.slice("/api/admin/payments/".length);
        if (request.method === "GET" && paymentId.endsWith("/bukti")) {
          return await handleAdminPaymentProof(request, env, decodeURIComponent(paymentId.slice(0, -"/bukti".length)));
        }
        if (request.method === "POST" && paymentId.endsWith("/batalkan")) {
          return await handleAdminCancelPayment(request, env, paymentId.slice(0, -"/batalkan".length));
        }
        if (request.method === "PATCH") {
          return await handleAdminPaymentById(request, env, paymentId);
        }
      }

      if (
        url.pathname === "/api/admin/logs" &&
        (request.method === "GET" || request.method === "POST")
      ) {
        return await handleAdminLogs(request, env);
      }

      if (url.pathname === "/api/admin/debug/run-notifications" && request.method === "POST") {
        const authResult = await requireSession(env, request, "admin");
        if (authResult.error) return authResult.error;
        const job = url.searchParams.get("job");
        if (job === "daily") {
          await sendDailySummaryNotifications(env);
        } else if (job === "recurring") {
          await processDueRecurringTransactions(env);
        } else {
          return json({ error: "Pakai ?job=daily atau ?job=recurring." }, { status: 400 });
        }
        return json({ ok: true, job });
      }

      if (url.pathname === "/api/admin/debug/backfill-bank-logos" && request.method === "POST") {
        const authResult = await requireSession(env, request, "admin");
        if (authResult.error) return authResult.error;
        const result = await backfillIndonesianBankLogos(env);
        return json({ ok: true, ...result });
      }

      if (url.pathname === "/api/admin/debug/broadcast-notification" && request.method === "POST") {
        const authResult = await requireSession(env, request, "admin");
        if (authResult.error) return authResult.error;
        const payload = await parseJson<{ title?: string; body?: string; url?: string }>(request);
        const title = typeof payload.title === "string" ? payload.title.trim() : "";
        const body = typeof payload.body === "string" ? payload.body.trim() : "";
        const targetUrl = typeof payload.url === "string" && payload.url.trim() ? payload.url.trim() : "/rekening";
        if (!title || !body) {
          return json({ error: "title dan body wajib diisi." }, { status: 400 });
        }
        const result = await sendWebPushToAllUsers(env, title, body, targetUrl);
        return json({ ok: true, ...result });
      }

      if (url.pathname === "/api/admin/debug/enforce-username-unique" && request.method === "POST") {
        const authResult = await requireSession(env, request, "admin");
        if (authResult.error) return authResult.error;
        const result = await enforceUsernameUniqueIndex(env);
        if (!result.ok) {
          const list = result.duplicates.map((d) => `"${d.username}" (${d.count}x)`).join(", ");
          return json(
            { ok: false, error: `Ada username yang bentrok, ganti salah satunya dulu: ${list}`, duplicates: result.duplicates },
            { status: 409 }
          );
        }
        return json({ ok: true });
      }

      if (url.pathname === "/api/realtime" && request.method === "GET") {
        return await handleRealtime(new Request("https://realtime.internal/sse", request), env);
      }

      if (request.method === "GET" || request.method === "HEAD") {
        const compatPath = rewriteAuthRscPath(url.pathname);
        if (compatPath) {
          const compatUrl = new URL(request.url);
          compatUrl.pathname = compatPath;
          const authAsset = await env.ASSETS.fetch(new Request(compatUrl.toString(), request));
          if (authAsset.status !== 404) {
            return authAsset;
          }
        }

        for (const namespace of ["membership", "admin"] as const) {
          const candidates = buildDottedRscCandidates(url.pathname, namespace);
          for (const candidate of candidates) {
            const candidateUrl = new URL(request.url);
            candidateUrl.pathname = candidate;
            const assetResponse = await env.ASSETS.fetch(new Request(candidateUrl.toString(), request));
            if (assetResponse.status !== 404) {
              return assetResponse;
            }
          }
        }
        return await env.ASSETS.fetch(request);
      }

      return text("Not found", { status: 404 });
    } catch (error) {
      console.error("Unhandled worker error", error);
      if (error instanceof Error && /lsq_overdraft/.test(error.message)) return json({ error: "Saldo LSQ tidak cukup." }, { status: 409 });
      return json({ error: "Terjadi kesalahan pada server." }, { status: 500 });
    }
}

import { type Env } from "./dasar/env";
import { requireSession } from "./akun/akses";
import { json, parseJson, text, ALLOWED_ORIGINS } from "./dasar/http";
import { isPromoAuthorized } from "./promo/izin";
import { getOpenRouterKey, notifyAiQuotaOnce, handleAdminAiStatus, handleAdminAiKey } from "./ai/openrouter";
import {
  discordChannels,
  type DiscordChannelKey,
  DISCORD_CHANNEL_KEYS,
  telegramHtmlToDiscord,
  discordPost,
  discordChunks,
  DISCORD_API,
  promoTelegramEnabled,
  promoDiscordEnabled,
  discordNotify,
} from "./notifikasi/telegram";
import { nowIso } from "./dasar/umum";
import { constantTimeEqual } from "./dasar/kripto";
import { akunThreads, stepThreads } from "./threads";
import { FEATURES as PROMO_FEATURES, OFFER as PROMO_OFFER, HANDLES as PROMO_HANDLES } from "../../promo/content.mjs";
import { DurableObject } from "cloudflare:workers";
import { isMcpPublicOAuthPath, MCP_PUBLIC_CORS, handleMcpProtectedResourceMetadata, handleMcpAuthServerMetadata } from "./mcp/oauth-klien";
import { handleRegister, handleLogin, handleLogout } from "./akun/masuk";
import { handleMonthlyReportUnsubscribe, handleMonthlyReportPreference } from "./laporan/pilihan-email";
import { handleForgotPassword, handleResetPassword } from "./akun/lupa-sandi";
import { handleLoginCode, handleLoginApprovalStatus, handleMemberApprovals } from "./akun/login-tertunda";
import { handlePengelola, handleAdminSettings } from "./admin/pengaturan";
import { izinUntukRute } from "../../src/lib/persetujuan";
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
import { handleNotificationRoutes, cleanupNotifications } from "./notifikasi/riwayat";
import { handleReminderRoutes, sendDueReminders } from "./pengingat/buatan-sendiri";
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
import { handlePromoMarketData, handleMarketList } from "./investasi/pasar";
import { handlePromoSuaraAlkitab, pregenerateAlkitabSuara } from "./teduh/cicil-suara";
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
import { handleInvestmentPrices, refreshAllInvestmentValues } from "./investasi/nilai";
import { handleInvestmentSell } from "./investasi/jual";
import { handleDepositCairkan, processMaturedDeposits } from "./investasi/deposito";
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
import { handleAttachmentRoutes, cleanupPendingAttachments } from "./uang/lampiran-struk";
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
import { sendDailySummaryNotifications, sendInsightPushes } from "./laporan/push-wawasan";
import { processDueRecurringTransactions } from "./uang/jadwal-jalan";
import { backfillIndonesianBankLogos } from "./uang/logo-bank";
import { sendWebPushToAllUsers } from "./notifikasi/push";
import { type PesanEmail } from "./email-masuk";
import { terimaEmailMasuk } from "./kotak-masuk/dari-email";
import { sendBudgetAlerts } from "./pengingat/anggaran";
import { sendFitWindowReminders } from "./olahraga/pengingat";
import { refreshStaleCollectiblePrices, sendCollectiblePriceAlerts } from "./koleksi/pengingat";
import { pindahkanBuktiLama, bersihkanBuktiYatim } from "./bukti-bayar";
import { tutupComposio } from "./akun/tutup-composio";
import { sendShopLoanDigest, sendShopUtangReminders } from "./usaha/pengingat";
import { sendDailyReminders } from "./pengingat/tutup-hari";
import { sendTaxDeadlineReminders } from "./pengingat/pajak";
import { sendCreditCardDueReminders } from "./pengingat/kartu";
import { sendMonthlyReports } from "./laporan/email-bulanan";
import { sendPlanExpiryReminders } from "./pengingat/masa-aktif";
import { sendBillReminders } from "./pengingat/tagihan";
import { sendPremiumReminders, sendCheckReminders, sendClaimFollowups } from "./kesehatan/pengingat";
import { sendDebtDueReminders } from "./pengingat/hutang";
import { sendWarrantyReminders } from "./barang/pengingat";
import { processShopRecurring } from "./usaha/biaya-rutin";
import { sendSubscriptionReminders } from "./pengingat/langganan";
import { bersihkanDataLama } from "./dasar/bersih-harian";

const rewriteAuthRscPath = (pathname: string) => {
  const match = pathname.match(
    /^\/auth\/(login|register)\/(?:%20| )*_{0,2}next\.auth[./](login|register)(.*)$/i
  );
  if (!match) {
    return null;
  }

  const [, routeInPath, routeInFile, rawSuffix] = match;
  if (routeInPath !== routeInFile) {
    return null;
  }

  const suffix = rawSuffix.startsWith(".__PAGE__.txt")
    ? rawSuffix.replace(".__PAGE__.txt", "/__PAGE__.txt")
    : rawSuffix;

  return `/auth/${routeInPath}/__next.auth/${routeInFile}${suffix}`;
};

const buildDottedRscCandidates = (pathname: string, namespace: "membership" | "admin") => {
  const marker = `/__next.${namespace}.`;
  const idx = pathname.indexOf(marker);
  if (idx < 0) {
    return [];
  }

  const head = pathname.slice(0, idx);
  const dotted = pathname.slice(idx + marker.length).replace(/^_+/, "");
  const candidates: string[] = [];

  const pushUnique = (value: string) => {
    if (!candidates.includes(value)) {
      candidates.push(value);
    }
  };

  // Direct nested mapping: __next.membership.foo.bar.txt -> __next.membership/foo/bar.txt
  if (dotted.endsWith(".__PAGE__.txt")) {
    const stem = dotted.slice(0, -".__PAGE__.txt".length);
    pushUnique(`${head}/__next.${namespace}/${stem.replaceAll(".", "/")}/__PAGE__.txt`);
    pushUnique(`${head}/__next.${namespace}/${stem}.txt`);
  }

  if (dotted.endsWith(".txt")) {
    const stem = dotted.slice(0, -".txt".length);
    pushUnique(`${head}/__next.${namespace}/${stem.replaceAll(".", "/")}.txt`);
    pushUnique(`${head}/__next.${namespace}/${stem}.txt`);
    pushUnique(`${head}/__next.${namespace}/${stem.replaceAll(".", "/")}/__PAGE__.txt`);
  }

  // Fallback: only first dotted segment becomes subdir, rest as file name.
  const dotIndex = dotted.indexOf(".");
  if (dotIndex > 0) {
    const first = dotted.slice(0, dotIndex);
    const rest = dotted.slice(dotIndex + 1);
    pushUnique(`${head}/__next.${namespace}/${first}/${rest}`);
  }

  return candidates;
};

// Proxy CoinGecko untuk halaman member/admin: akses langsung dari browser sebagian ISP
// Indonesia diblokir (403 tanpa CORS). Pakai COINGECKO_API_KEY, cache edge, dan hanya path +
// parameter yang dipakai aplikasi yang diteruskan (bukan open proxy).
const COINGECKO_PROXY_RULES: Record<string, { params: string[]; ttl: number }> = {
  "simple/price": { params: ["ids", "vs_currencies", "include_24hr_change"], ttl: 60 },
  "coins/markets": { params: ["vs_currency", "ids", "price_change_percentage"], ttl: 60 },
  search: { params: ["query"], ttl: 86400 },
};

async function handleCoinGeckoProxy(request: Request, env: Env, subpath: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const rule = COINGECKO_PROXY_RULES[subpath];
  if (!rule) return json({ error: "Not found" }, { status: 404 });

  const incoming = new URL(request.url);
  const upstream = new URL(`https://api.coingecko.com/api/v3/${subpath}`);
  for (const name of rule.params) {
    const value = incoming.searchParams.get(name);
    if (value === null) continue;
    if (value.length > 600) return json({ error: "Parameter terlalu panjang." }, { status: 400 });
    upstream.searchParams.set(name, value);
  }

  const cacheKey = new Request(upstream.toString());
  const cache = (caches as unknown as { default: Cache }).default;
  const cached = await cache.match(cacheKey).catch(() => undefined);
  if (cached) return new Response(cached.body, { headers: { "content-type": "application/json", "cache-control": "private, max-age=30" } });

  const headers: Record<string, string> = { "User-Agent": "Leosiqra/1.0 (+https://www.leosiqra.com)", Accept: "application/json" };
  if (env.COINGECKO_API_KEY) headers["x-cg-demo-api-key"] = env.COINGECKO_API_KEY;
  const res = await fetch(upstream.toString(), { headers }).catch(() => null);
  if (!res || !res.ok) {
    console.error("CoinGecko proxy gagal:", subpath, res?.status);
    return json({ error: "Data kripto sedang tidak tersedia. Coba lagi sebentar." }, { status: 502 });
  }
  const body = await res.text();
  await cache
    .put(cacheKey, new Response(body, { headers: { "content-type": "application/json", "cache-control": `public, max-age=${rule.ttl}` } }))
    .catch(() => undefined);
  return new Response(body, { headers: { "content-type": "application/json", "cache-control": "private, max-age=30" } });
}

// ── Video promo harian (GitHub Actions → Worker) ───────────────────────────
// Job render di GitHub tidak memegang token Telegram / key OpenRouter; cukup
// satu PROMO_SECRET bersama. Worker yang memanggil OpenRouter (model & batas
// token dikunci — bukan proxy AI umum) dan meneruskan video ke chat admin.
const PROMO_MODELS = ["google/gemini-2.5-flash", "google/gemini-2.5-flash-lite"];
const PROMO_MAX_VIDEO_BYTES = 49 * 1024 * 1024; // batas sendVideo Bot API 50 MB

async function handlePromoScript(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const payload = await parseJson<{ system?: string; user?: string }>(request);
  const system = String(payload.system ?? "");
  const user = String(payload.user ?? "");
  if (!system || !user || system.length > 12_000 || user.length > 12_000) {
    return json({ error: "Prompt tidak valid." }, { status: 400 });
  }
  const openRouter = await getOpenRouterKey(env);
  if (!openRouter) return json({ error: "AI belum dikonfigurasi." }, { status: 503 });
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${openRouter.key}`,
      "http-referer": env.APP_URL || "https://www.leosiqra.com",
      "x-title": "Leosiqra Promo",
    },
    body: JSON.stringify({
      models: PROMO_MODELS,
      route: "fallback",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 1,
      max_tokens: 1500,
      response_format: { type: "json_object" },
    }),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    if (response.status === 402) await notifyAiQuotaOnce(env);
    console.error("Promo script OpenRouter gagal:", response.status, detail);
    return json({ error: `AI gagal (${response.status})` }, { status: 502 });
  }
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return json({ content: data.choices?.[0]?.message?.content ?? "" });
}

const DISCORD_MAX_FILE = 10 * 1024 * 1024 - 64 * 1024; // batas unggah bot tanpa boost: 10 MiB
type DiscordButton = { type: 2; style: number; label?: string; custom_id?: string; url?: string; disabled?: boolean };
type DiscordRow = { type: 1; components: DiscordButton[] };

const discordButton = (label: string, custom_id: string, style = 2): DiscordButton => ({ type: 2, style, label: label.slice(0, 80), custom_id });
const discordRow = (...components: DiscordButton[]): DiscordRow => ({ type: 1, components });

// Terjemahkan satu kiriman form /api/promo/telegram ke Discord.
async function promoDiscordForward(env: Env, form: FormData) {
  const ch = discordChannels(env);
  const text = String(form.get("text") ?? "").slice(0, 4000);
  const video = form.get("video");
  const image = form.get("image");
  const id = String(form.get("id") ?? "");
  const article = String(form.get("article") ?? "");
  const link = String(form.get("link") ?? "");
  const want = String(form.get("channel") ?? "") as DiscordChannelKey;
  const key: DiscordChannelKey = DISCORD_CHANNEL_KEYS.includes(want)
    ? want
    : video instanceof File
      ? "video"
      : image instanceof File
        ? "gambar"
        : PROMO_SLUG_RE.test(article)
          ? "artikel"
          : /^(⚠️|❌|🚨)/u.test(text.trim())
            ? "peringatan"
            : "laporan";
  const channelId = ch[key] ?? ch.laporan;
  if (!channelId) throw new Error("channel Discord belum diatur");

  const media = video instanceof File ? video : image instanceof File ? image : null;
  if (media) {
    const caption = telegramHtmlToDiscord(String(form.get("caption") ?? "")).slice(0, 1800);
    const rows: DiscordRow[] = [];
    if (PROMO_ID_RE.test(id)) {
      rows.push(discordRow(...PROMO_RATINGS.map((label, n) => discordButton(label, `r:${id}:${n + 1}`))));
      const second = [discordButton("📝 Catatan", `c:${id}`)];
      const on = promoPostingEnabled(env);
      if (video instanceof File && form.get("schedule") === "1" && (on.ig || on.yt || on.fb || on.th)) {
        second.push(discordButton("⛔ Batal posting", `q:${id}:x`, 4), discordButton("🚀 Posting sekarang", `q:${id}:p`, 3));
      }
      rows.push(discordRow(...second));
    }
    const name = video instanceof File ? "leosiqra-promo.mp4" : /\.(png|jpe?g|webp)$/i.test(media.name) ? media.name : "gambar-promo.png";
    if (media.size <= DISCORD_MAX_FILE) {
      await discordPost(env, channelId, { content: caption, components: rows }, { blob: media, name });
    } else {
      await discordPost(env, channelId, {
        content: `${caption}\n\n_(${video instanceof File ? "Video" : "Gambar"} ${(media.size / 1048576).toFixed(1)} MB, melewati batas unggah Discord 10 MB — file tetap ada di antrean posting.)_`.slice(0, 1990),
        components: rows,
      });
    }
  }
  if (text) {
    const parts = discordChunks(telegramHtmlToDiscord(text));
    for (let i = 0; i < parts.length; i++) {
      const last = i === parts.length - 1;
      const rows: DiscordRow[] = [];
      if (last && PROMO_SLUG_RE.test(article)) {
        if (link.startsWith(PROMO_REPO_URL + "/")) rows.push(discordRow({ type: 2, style: 5, label: "📖 Baca draf lengkap", url: link }));
        rows.push(discordRow(discordButton("✅ Terbitkan", `a:${article}:y`, 3), discordButton("❌ Tolak", `a:${article}:n`, 4)));
      }
      await discordPost(env, channelId, { content: parts[i], components: rows });
    }
  }
  return { ok: true, channel: key };
}

const promoHistoryLoad = async (env: Env) => {
  const obj = await env.FILES_BUCKET?.get(PROMO_HISTORY_KEY);
  return (obj ? JSON.parse(await obj.text()) : []) as PromoHistoryItem[];
};
const promoHistorySave = (env: Env, items: PromoHistoryItem[]) =>
  env.FILES_BUCKET?.put(PROMO_HISTORY_KEY, JSON.stringify(items.slice(-365)), { httpMetadata: { contentType: "application/json" } });

const hexBytes = (hex: string) => new Uint8Array((hex.match(/../g) ?? []).map((h) => parseInt(h, 16)));

const verifyDiscordSignature = async (request: Request, env: Env, body: string) => {
  const sig = request.headers.get("x-signature-ed25519") ?? "";
  const ts = request.headers.get("x-signature-timestamp") ?? "";
  if (!env.DISCORD_PUBLIC_KEY || !/^[0-9a-f]{64}$/i.test(env.DISCORD_PUBLIC_KEY) || !/^[0-9a-f]{128}$/i.test(sig) || !/^\d{1,12}$/.test(ts)) return false;
  const key = await crypto.subtle.importKey("raw", hexBytes(env.DISCORD_PUBLIC_KEY), { name: "Ed25519" }, false, ["verify"]);
  return crypto.subtle.verify({ name: "Ed25519" }, key, hexBytes(sig), new TextEncoder().encode(ts + body));
};

type DiscordInteraction = {
  type: number;
  guild_id?: string;
  channel_id?: string;
  member?: { permissions?: string; user?: { id?: string } };
  user?: { id?: string };
  data?: { custom_id?: string; components?: { components?: { custom_id?: string; value?: string }[] }[] };
  message?: { id?: string; components?: DiscordRow[] };
};

async function handlePromoDiscordInteractions(request: Request, env: Env) {
  const body = await request.text();
  if (body.length > 100_000 || !(await verifyDiscordSignature(request, env, body).catch(() => false))) {
    return new Response("invalid request signature", { status: 401 });
  }
  let it: DiscordInteraction;
  try {
    it = JSON.parse(body) as DiscordInteraction;
  } catch {
    return new Response("bad request", { status: 400 });
  }
  if (it.type === 1) return json({ type: 1 }); // PING dari Discord saat endpoint didaftarkan

  const reply = (content: string, ephemeral = false) =>
    json({ type: 4, data: { content: content.slice(0, 1900), flags: ephemeral ? 64 : 0, allowed_mentions: { parse: [] } } });

  // Hanya server tim & admin servernya (atau ID pemilik yang didaftarkan) yang boleh menekan tombol.
  if (env.DISCORD_GUILD_ID && it.guild_id !== env.DISCORD_GUILD_ID) return reply("Server ini tidak dikenali.", true);
  const uid = it.member?.user?.id ?? it.user?.id ?? "";
  const owners = (env.DISCORD_OWNER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  let isAdmin = false;
  try {
    isAdmin = (BigInt(it.member?.permissions ?? "0") & 8n) === 8n;
  } catch {
    isAdmin = false;
  }
  if (!isAdmin && !owners.includes(uid)) return reply("Hanya admin server yang bisa memakai tombol ini.", true);

  const cid = String(it.data?.custom_id ?? "");
  const rows = (it.message?.components ?? []).map((row) => ({ ...row, components: row.components.map((b) => ({ ...b })) }));
  const editButtons = async (next: DiscordRow[]) => {
    if (!it.channel_id || !it.message?.id || !env.DISCORD_BOT_TOKEN) return;
    await fetch(`${DISCORD_API}/channels/${it.channel_id}/messages/${it.message.id}`, {
      method: "PATCH",
      headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ components: next }),
    }).catch(() => null);
  };
  const statusRow = (prefix: string, label: string, ref: string) =>
    rows.map((row) =>
      row.components.some((b) => b.custom_id?.startsWith(prefix))
        ? discordRow(
            ...row.components.filter((b) => !b.custom_id?.startsWith(prefix)),
            { type: 2, style: 2, label: label.slice(0, 80), custom_id: `n:${ref}`, disabled: true }
          )
        : row
    );

  if (it.type === 3) {
    let m: RegExpExecArray | null;
    if ((m = /^c:([A-Za-z0-9_-]{4,40})$/.exec(cid))) {
      return json({
        type: 9,
        data: {
          custom_id: `m:${m[1]}`,
          title: "Catatan untuk video ini",
          components: [{ type: 1, components: [{ type: 4, custom_id: "note", label: "Catatan buat tim konten", style: 2, min_length: 2, max_length: 500, required: true, placeholder: "mis. hook-nya kepanjangan, suaranya enak" }] }],
        },
      });
    }
    if ((m = /^r:([A-Za-z0-9_-]{4,40}):([1-3])$/.exec(cid))) {
      const items = await promoHistoryLoad(env);
      const item = items.find((x) => x.id === m![1]);
      if (!item) return reply("Video ini tidak ada di riwayat.", true);
      item.rating = Number(m[2]);
      item.ratedAt = nowIso();
      await promoHistorySave(env, items);
      await editButtons(
        rows.map((row) => ({
          ...row,
          components: row.components.map((b) => {
            const mm = /^r:[A-Za-z0-9_-]{4,40}:([1-3])$/.exec(b.custom_id ?? "");
            return mm ? { ...b, label: (mm[1] === m![2] ? "✅ " : "") + PROMO_RATINGS[Number(mm[1]) - 1], style: mm[1] === m![2] ? 1 : 2 } : b;
          }),
        }))
      );
      return reply(`✅ Rating tersimpan: ${PROMO_RATINGS[item.rating - 1]}. Tim konten memakai ini untuk video besok. Mau kasih catatan? Tekan 📝 Catatan.`);
    }
    if ((m = /^q:([A-Za-z0-9_-]{4,40}):([xp])$/.exec(cid))) {
      const text = await setPromoQueueStatus(env, m[1], m[2] === "x" ? "batal" : "sekarang");
      const label = text.startsWith("⛔") ? "⛔ Posting dibatalkan" : text.startsWith("🚀") ? "🚀 Akan diposting ±10 menit" : text.startsWith("Sudah") ? "✅ Sudah terposting" : null;
      if (label) await editButtons(statusRow("q:", label, m[1]));
      return reply(text);
    }
    if ((m = /^a:([a-z0-9-]{3,50}):([yn])$/.exec(cid)) && PROMO_SLUG_RE.test(m[1])) {
      const r = await approvePromoArticle(env, m[1], m[2] === "y");
      if (r.label) await editButtons(statusRow("a:", r.label, m[1]));
      return reply(r.text);
    }
    if (cid.startsWith("n:")) return reply("Sudah diproses.", true);
    return reply("Tombol tidak dikenali.", true);
  }

  if (it.type === 5) {
    const m = /^m:([A-Za-z0-9_-]{4,40})$/.exec(cid);
    const note = String(it.data?.components?.[0]?.components?.[0]?.value ?? "").trim();
    if (!m || !note) return reply("Catatan kosong, tidak disimpan.", true);
    const items = await promoHistoryLoad(env);
    const item = items.find((x) => x.id === m[1]);
    if (!item) return reply("Video ini tidak ada di riwayat.", true);
    item.note = [item.note, note.slice(0, 500)].filter(Boolean).join(" | ").slice(-1000);
    await promoHistorySave(env, items);
    return reply(`📝 Catatan disimpan, dipakai tim konten besok:\n> ${note.slice(0, 500).replace(/\n/g, "\n> ")}`);
  }
  return reply("Interaksi tidak dikenali.", true);
}

async function handlePromoTelegram(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const tgOn = promoTelegramEnabled(env);
  const dcOn = promoDiscordEnabled(env);
  if (!tgOn && !dcOn) return json({ error: "Telegram/Discord belum dikonfigurasi." }, { status: 503 });
  const form = await request.formData().catch(() => null);
  if (!form) return json({ error: "Form tidak valid." }, { status: 400 });
  // Discord dulu (tujuan utama sejak 2026-12-27); gagal di Discord tidak menggagalkan Telegram.
  let discord: { ok: boolean; channel?: string; error?: string } | null = null;
  if (dcOn) {
    discord = await promoDiscordForward(env, form).catch((err: unknown) => ({ ok: false, error: String(err instanceof Error ? err.message : err).slice(0, 200) }));
    if (!discord.ok) console.error("Discord forward gagal:", discord.error);
  }
  if (!tgOn) {
    return discord?.ok ? json({ ok: true, discord }) : json({ error: `Discord gagal: ${discord?.error ?? "?"}`, discord }, { status: 502 });
  }
  const text = String(form.get("text") ?? "").slice(0, 4000);
  const video = form.get("video");
  const image = form.get("image");
  const api = (method: string) => `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`;
  const telegramError = async (res: Response) => {
    const body = (await res.json().catch(() => ({}))) as { description?: string };
    return json({ error: `Telegram ${res.status}: ${body.description ?? "gagal"}` }, { status: 502 });
  };

  // id riwayat (opsional) → tombol rating di bawah video; jawabannya masuk
  // lewat /api/promo/telegram-hook dan dibaca routine besok paginya.
  const id = String(form.get("id") ?? "");
  let messageId: number | undefined;

  if (video instanceof File) {
    if (video.size > PROMO_MAX_VIDEO_BYTES) return json({ error: "Video terlalu besar." }, { status: 413 });
    const out = new FormData();
    out.append("chat_id", String(env.TELEGRAM_CHAT_ID));
    out.append("supports_streaming", "true");
    if (PROMO_ID_RE.test(id)) {
      const rows = [PROMO_RATINGS.map((label, n) => ({ text: label, callback_data: `r:${id}:${n + 1}` }))];
      // Video yang masuk antrean posting otomatis: bisa dibatalkan / dipercepat.
      const on = promoPostingEnabled(env);
      if (form.get("schedule") === "1" && (on.ig || on.yt || on.fb || on.th)) {
        rows.push([
          { text: "⛔ Batal posting", callback_data: `q:${id}:x` },
          { text: "🚀 Posting sekarang", callback_data: `q:${id}:p` },
        ]);
      }
      out.append("reply_markup", JSON.stringify({ inline_keyboard: rows }));
    }
    for (const key of ["width", "height", "duration"]) {
      const v = form.get(key);
      if (typeof v === "string" && /^\d{1,5}$/.test(v)) out.append(key, v);
    }
    out.append("caption", String(form.get("caption") ?? "").slice(0, 1000));
    out.append("video", video, "leosiqra-promo.mp4");
    const thumb = form.get("thumbnail");
    if (thumb instanceof File && thumb.size < 2 * 1024 * 1024) out.append("thumbnail", thumb, "cover.jpg");
    const res = await fetch(api("sendVideo"), { method: "POST", body: out });
    if (!res.ok) return telegramError(res);
    const sent = (await res.json().catch(() => ({}))) as { result?: { message_id?: number } };
    messageId = sent.result?.message_id;
  }
  if (image instanceof File) {
    if (image.size > 10 * 1024 * 1024) return json({ error: "Gambar terlalu besar." }, { status: 413 });
    const out = new FormData();
    out.append("chat_id", env.TELEGRAM_CHAT_ID as string);
    out.append("caption", String(form.get("caption") ?? "").slice(0, 1000));
    out.append("photo", image, "gambar-promo.png");
    const res = await fetch(api("sendPhoto"), { method: "POST", body: out });
    if (!res.ok) return telegramError(res);
    const sent = (await res.json().catch(() => ({}))) as { result?: { message_id?: number } };
    messageId = messageId ?? sent.result?.message_id;
  }
  if (text) {
    // Pratinjau artikel dari CEO: tombol ✅ Terbitkan / ❌ Tolak (+ tautan baca draf di GitHub repo ini saja).
    const article = String(form.get("article") ?? "");
    const link = String(form.get("link") ?? "");
    let markup: unknown;
    if (PROMO_SLUG_RE.test(article)) {
      const rows: unknown[][] = [];
      if (link.startsWith(PROMO_REPO_URL + "/")) rows.push([{ text: "📖 Baca draf lengkap", url: link }]);
      rows.push([
        { text: "✅ Terbitkan", callback_data: `a:${article}:y` },
        { text: "❌ Tolak", callback_data: `a:${article}:n` },
      ]);
      markup = { inline_keyboard: rows };
    }
    const res = await fetch(api("sendMessage"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, parse_mode: "HTML", reply_markup: markup }),
    });
    if (!res.ok) return telegramError(res);
  }
  return json({ ok: true, messageId, discord });
}

// Riwayat video promo (topik/format/gaya yang sudah dipakai) — disimpan di R2
// supaya pembuat video (GitHub Actions / Claude Code routine) yang jalan dari
// mesin baru tiap hari tidak mengulang ide yang sama.
const PROMO_HISTORY_KEY = "promo/history.json";

async function handlePromoHistory(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const bucket = env.FILES_BUCKET;
  if (!bucket) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  if (request.method === "GET") {
    const obj = await bucket.get(PROMO_HISTORY_KEY);
    return json({ items: obj ? JSON.parse(await obj.text()) : [] });
  }
  const body = await request.text();
  if (body.length > 300_000) return json({ error: "Riwayat terlalu besar." }, { status: 413 });
  let items: unknown;
  try {
    items = (JSON.parse(body) as { items?: unknown }).items;
  } catch {
    return json({ error: "JSON tidak valid." }, { status: 400 });
  }
  if (!Array.isArray(items)) return json({ error: "items harus array." }, { status: 400 });
  // Pembuat video menulis ulang seluruh riwayat yang dibacanya di awal render;
  // rating/catatan yang masuk lewat webhook selama render jangan sampai hilang.
  const current = await bucket.get(PROMO_HISTORY_KEY);
  if (current) {
    const saved = new Map(
      (JSON.parse(await current.text()) as PromoHistoryItem[]).filter((it) => it && it.id).map((it) => [it.id, it])
    );
    for (const it of items as PromoHistoryItem[]) {
      const prev = it && it.id ? saved.get(it.id) : undefined;
      if (!prev) continue;
      if (it.rating === undefined && prev.rating !== undefined) Object.assign(it, { rating: prev.rating, ratedAt: prev.ratedAt });
      if (!it.note && prev.note) it.note = prev.note;
    }
  }
  await bucket.put(PROMO_HISTORY_KEY, JSON.stringify(items.slice(-365)), {
    httpMetadata: { contentType: "application/json" },
  });
  return json({ ok: true, count: Math.min(items.length, 365) });
}

// Rating video dari pemilik (tombol di bawah video Telegram) + catatan bebas
// (balas video dengan teks). Tersimpan di item riwayat yang sama, jadi routine
// besok bisa belajar format/gaya/suara mana yang disukai.
const PROMO_RATINGS = ["🔥 Bagus", "👍 Oke", "👎 Kurang"];
const PROMO_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PROMO_REPO = "Lgblack21/Leosiqra";
const PROMO_REPO_URL = `https://github.com/${PROMO_REPO}`;
const PROMO_ARTICLES_KEY = "promo/articles.json";
const PROMO_HOOK_URL = "https://membersite-leosiqra.leowendry.workers.dev/api/promo/telegram-hook";
type PromoArticleState = { slug: string; status: "diproses" | "ditolak" | "gagal"; at: string };
const PROMO_ID_RE = /^[A-Za-z0-9_-]{4,40}$/;

// Telegram hanya menerima [A-Za-z0-9_-] untuk secret_token, jadi turunkan
// dari PROMO_SECRET (promo/setup-webhook.mjs menghitung yang sama).
const promoHookToken = async (env: Env) => {
  if (!env.PROMO_SECRET || env.PROMO_SECRET.length < 32) return "";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`tg-hook:${env.PROMO_SECRET}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

type PromoHistoryItem = { id?: string; tgMessageId?: number; rating?: number; note?: string; ratedAt?: string };

// Webhook Telegram dipasang ulang otomatis kalau hilang / salah alamat / baru saja error
// (mis. PROMO_SECRET diganti sehingga token rahasia lama ditolak → semua tombol "mati").
async function ensurePromoWebhook(env: Env, force = false) {
  if (!env.TELEGRAM_BOT_TOKEN) return { ok: false, note: "TELEGRAM_BOT_TOKEN belum diatur" };
  const secretToken = await promoHookToken(env);
  if (!secretToken) return { ok: false, note: "PROMO_SECRET belum diatur / kurang dari 32 karakter" };
  const call = async (method: string, body?: unknown) =>
    (await (
      await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : undefined)
    ).json().catch(() => ({}))) as { ok?: boolean; description?: string; result?: { url?: string; pending_update_count?: number; last_error_message?: string; last_error_date?: number } };
  const info = (await call("getWebhookInfo")).result ?? {};
  const recentError = Boolean(info.last_error_message && info.last_error_date && Date.now() / 1000 - info.last_error_date < 3600);
  if (!force && info.url === PROMO_HOOK_URL && !recentError) return { ok: true, fixed: false, pending: info.pending_update_count ?? 0 };
  const set = await call("setWebhook", { url: PROMO_HOOK_URL, secret_token: secretToken, allowed_updates: ["callback_query", "message"] });
  return { ok: Boolean(set.ok), fixed: true, before: { url: info.url || null, error: info.last_error_message || null }, note: set.description };
}

async function handlePromoWebhookStatus(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  return json(await ensurePromoWebhook(env, request.method === "POST"));
}

const loadPromoArticles = async (env: Env) => {
  const obj = await env.FILES_BUCKET?.get(PROMO_ARTICLES_KEY);
  return obj ? (JSON.parse(await obj.text()) as PromoArticleState[]) : [];
};
const savePromoArticles = (env: Env, items: PromoArticleState[]) =>
  env.FILES_BUCKET?.put(PROMO_ARTICLES_KEY, JSON.stringify(items.slice(-100)), { httpMetadata: { contentType: "application/json" } });

// Tombol ✅ Terbitkan → picu workflow publish-article.yml (validasi → build → deploy → lapor ke Telegram).
const approvePromoArticle = async (env: Env, slug: string, approve: boolean) => {
  const items = await loadPromoArticles(env);
  const prev = items.find((x) => x.slug === slug);
  if (prev && prev.status === "diproses" && Date.now() - Date.parse(prev.at) < 30 * 60e3) return { text: "Artikel ini sudah disetujui dan sedang diproses.", label: null as string | null };
  if (prev && prev.status === "ditolak") return { text: "Artikel ini sudah ditolak sebelumnya.", label: null };
  if (!approve) {
    items.push({ slug, status: "ditolak", at: nowIso() });
    await savePromoArticles(env, items);
    return { text: `❌ Ditolak: ${slug}. Tidak diterbitkan, branch dibiarkan.`, label: "❌ Ditolak" };
  }
  if (!env.GITHUB_DISPATCH_TOKEN) return { text: "⚠️ GITHUB_DISPATCH_TOKEN belum dipasang di Worker, jadi belum bisa menerbitkan otomatis. Draf aman di branch GitHub.", label: null };
  const res = await fetch(`https://api.github.com/repos/${PROMO_REPO}/actions/workflows/publish-article.yml/dispatches`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.GITHUB_DISPATCH_TOKEN}`, accept: "application/vnd.github+json", "user-agent": "leosiqra-worker", "x-github-api-version": "2022-11-28", "content-type": "application/json" },
    body: JSON.stringify({ ref: "main", inputs: { slug } }),
  }).catch(() => null);
  if (!res || res.status !== 204) {
    return { text: `⚠️ Gagal memicu penerbitan (GitHub ${res?.status ?? "tidak terjangkau"}). Tekan tombol lagi sebentar lagi.`, label: null };
  }
  items.push({ slug, status: "diproses", at: nowIso() });
  await savePromoArticles(env, items);
  return { text: `🚀 Disetujui: ${slug}. Sedang divalidasi, di-build, dan di-deploy (±5 menit). Gua kabari di sini kalau sudah live.`, label: "🚀 Sedang diterbitkan…" };
};

async function handlePromoTelegramHook(request: Request, env: Env) {
  const expected = await promoHookToken(env);
  const given = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!expected || !constantTimeEqual(given, expected)) return json({ error: "Unauthorized" }, { status: 401 });
  const bucket = env.FILES_BUCKET;
  if (!bucket || !env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return json({ ok: true });

  const update = await parseJson<{
    callback_query?: {
      id: string;
      data?: string;
      from?: { id?: number };
      message?: { message_id?: number; chat?: { id?: number }; reply_markup?: { inline_keyboard?: { text: string; callback_data?: string }[][] } };
    };
    message?: {
      message_id?: number;
      text?: string;
      from?: { id?: number };
      chat?: { id?: number };
      reply_to_message?: { message_id?: number };
    };
  }>(request).catch(() => ({}) as Record<string, never>);
  const owner = String(env.TELEGRAM_CHAT_ID);
  const api = (method: string, body: unknown) =>
    fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  const load = async () => {
    const obj = await bucket.get(PROMO_HISTORY_KEY);
    return (obj ? JSON.parse(await obj.text()) : []) as PromoHistoryItem[];
  };
  const save = (items: PromoHistoryItem[]) =>
    bucket.put(PROMO_HISTORY_KEY, JSON.stringify(items.slice(-365)), {
      httpMetadata: { contentType: "application/json" },
    });

  const cb = update.callback_query;
  if (cb) {
    // Hanya pemilik (chat tujuan video) yang boleh menilai.
    if (String(cb.from?.id ?? "") !== owner && String(cb.message?.chat?.id ?? "") !== owner) {
      await api("answerCallbackQuery", { callback_query_id: cb.id });
      return json({ ok: true });
    }
    const m = /^r:([A-Za-z0-9_-]{4,40}):([1-3])$/.exec(cb.data ?? "");
    const q = /^q:([A-Za-z0-9_-]{4,40}):([xp])$/.exec(cb.data ?? "");
    if (/^n:/.test(cb.data ?? "")) {   // tombol status (sudah dipilih): tidak melakukan apa-apa
      await api("answerCallbackQuery", { callback_query_id: cb.id });
      return json({ ok: true });
    }
    const art = /^a:([a-z0-9-]{3,50}):([yn])$/.exec(cb.data ?? "");
    let reply = "Rating tidak dikenali.";
    let say = "";   // pesan balasan yang TETAP tinggal di chat (toast cepat hilang)
    // Tanda yang TETAP terlihat di pesan (notifikasi kecil cepat hilang): tombol terpilih diberi ✅,
    // tombol antrean diganti status, supaya jelas tombolnya bekerja.
    let kb = (cb.message?.reply_markup?.inline_keyboard ?? []).map((row) => row.map((b) => ({ ...b })));
    let touch = false;
    if (art && PROMO_SLUG_RE.test(art[1])) {
      const r = await approvePromoArticle(env, art[1], art[2] === "y");
      reply = r.text.slice(0, 190);
      say = r.text;
      if (r.label) {
        kb = kb.map((row) => (row.some((b) => b.callback_data?.startsWith("a:")) ? [{ text: r.label as string, callback_data: `n:${art[1]}` }] : row));
        touch = true;
      }
    } else if (q) {
      reply = await setPromoQueueStatus(env, q[1], q[2] === "x" ? "batal" : "sekarang");
      const label = reply.startsWith("⛔") ? "⛔ Posting dibatalkan" : reply.startsWith("🚀") ? "🚀 Akan diposting ±10 menit" : reply.startsWith("Sudah") ? "✅ Sudah terposting" : null;
      if (label) {
        kb = kb.map((row) => (row.some((b) => b.callback_data?.startsWith("q:")) ? [{ text: label, callback_data: `n:${q[1]}` }] : row));
        touch = true;
      }
    } else if (m) {
      const items = await load();
      const item = items.find((it) => it.id === m[1]);
      if (item) {
        item.rating = Number(m[2]);
        item.ratedAt = nowIso();
        await save(items);
        reply = `Tercatat: ${PROMO_RATINGS[item.rating - 1]}. Balas videonya kalau mau kasih catatan.`;
        say = `✅ Rating tersimpan: ${PROMO_RATINGS[item.rating - 1]}\nTim konten memakai ini untuk video besok. Mau kasih catatan? Balas video ini dengan teks.`;
        kb = kb.map((row) => row.map((b) => {
          const mm = /^r:[A-Za-z0-9_-]{4,40}:([1-3])$/.exec(b.callback_data ?? "");
          return mm ? { ...b, text: (mm[1] === m[2] ? "✅ " : "") + PROMO_RATINGS[Number(mm[1]) - 1] } : b;
        }));
        touch = true;
      } else {
        reply = "Video ini tidak ada di riwayat.";
      }
    }
    if (!say) say = reply;
    await api("answerCallbackQuery", { callback_query_id: cb.id, text: reply.slice(0, 190), show_alert: Boolean(q) });
    if (say && cb.message?.message_id) await api("sendMessage", { chat_id: owner, text: say, reply_to_message_id: cb.message.message_id }).catch(() => undefined);
    const msgId = cb.message?.message_id;
    if (touch && msgId && kb.length) await api("editMessageReplyMarkup", { chat_id: owner, message_id: msgId, reply_markup: { inline_keyboard: kb } }).catch(() => undefined);
    return json({ ok: true });
  }

  const msg = update.message;
  const replyTo = msg?.reply_to_message?.message_id;
  const text = (msg?.text ?? "").trim();
  if (msg && replyTo && text && String(msg.chat?.id ?? "") === owner && !text.startsWith("/")) {
    const items = await load();
    const item = items.find((it) => it.tgMessageId === replyTo);
    if (item) {
      item.note = [item.note, text.slice(0, 500)].filter(Boolean).join(" | ").slice(-1000);
      await save(items);
      await api("sendMessage", { chat_id: owner, text: "📝 Catatan disimpan, dipakai tim konten besok.", reply_to_message_id: msg.message_id });
    }
  }
  return json({ ok: true });
}

// Angka nyata untuk tim AI (LGBLACK Tower / routine): HANYA agregat jumlah —
// tidak ada id, email, nama, atau data keuangan user. Admin & akun demo promo
// tidak ikut dihitung.
async function handlePromoStats(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const row = await env.DB.prepare(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS new1d,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS new7d,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS new30d,
       SUM(CASE WHEN plan = 'PRO' AND (expired_at IS NULL OR expired_at > ?) THEN 1 ELSE 0 END) AS pro
     FROM users
     WHERE role = 'user' AND lower(email) NOT LIKE ?`
  )
    .bind(iso(now - 86400000), iso(now - 7 * 86400000), iso(now - 30 * 86400000), iso(now), PROMO_DEMO_POLA)
    .first<{ total: number; new1d: number | null; new7d: number | null; new30d: number | null; pro: number | null }>();
  // Agregat sumber pendaftaran 30 hari (tanpa PII). null = tabel belum ada (migrasi 0008).
  let signupSources30d: Array<{ source: string; medium: string; campaign: string; n: number }> | null = null;
  try {
    const rows = await env.DB.prepare(
      `SELECT COALESCE(s.source, 'langsung') AS source, COALESCE(s.medium, '-') AS medium,
              COALESCE(s.campaign, '-') AS campaign, COUNT(*) AS n
         FROM signup_sources s JOIN users u ON u.id = s.user_id
        WHERE u.role = 'user' AND lower(u.email) NOT LIKE ? AND s.created_at >= ?
        GROUP BY 1, 2, 3 ORDER BY n DESC LIMIT 30`
    )
      .bind(PROMO_DEMO_POLA, iso(now - 30 * 86400000))
      .all<{ source: string; medium: string; campaign: string; n: number }>();
    signupSources30d = rows.results ?? [];
  } catch {
    signupSources30d = null;
  }
  return json({
    members: {
      total: row?.total ?? 0,
      new1d: row?.new1d ?? 0,
      new7d: row?.new7d ?? 0,
      new30d: row?.new30d ?? 0,
      pro: row?.pro ?? 0,
    },
    signupSources30d,
    at: nowIso(),
  });
}
// Akun demo tim konten = alamat Gmail berakhiran "+demo". Ditulis sebagai pola supaya alamatnya tidak ikut ke kode publik.
const PROMO_DEMO_POLA = "%+demo@gmail.com";

// ── Posting otomatis video promo (Instagram Reels + YouTube Shorts) ─────────
// Alur: make.mjs mengunggah video (PUT /api/promo/upload) + mendaftarkan
// antrean (POST /api/promo/queue) → video Telegram dapat tombol ⛔ Batal /
// 🚀 Posting sekarang → cron 10 menitan memposting yang sudah waktunya
// (default 19:00 WIB). Instagram butuh URL video publik: dilayani Worker lewat
// URL bertanda tangan (HMAC, kedaluwarsa 2 hari), bukan bucket publik.
const PROMO_QUEUE_CRON = "*/10 * * * *";
// Trigger tiap menit: pengingat user tiap menit + tugas "10 menit" di menit kelipatan 10.
// Wajib punya cabang sendiri di scheduled() — cabang terakhir = tugas harian.
const REMINDER_CRON = "* * * * *";
const PROMO_QUEUE_KEY = "promo/queue.json";
const PROMO_IG_TOKEN_KEY = "promo/ig-token.json";
const IG_API = "https://graph.instagram.com/v23.0";
const FB_GRAPH = "https://graph.facebook.com/v23.0";
// Token System User Meta Business ("EAA…") lewat graph.facebook.com; token Instagram Login lewat graph.instagram.com.
const isMetaBusinessToken = (token: string) => token.startsWith("EAA");

type PromoPlatformState = { id?: string; container?: string; url?: string; error?: string; tries?: number; doneAt?: string };
type PromoQueueItem = {
  id: string;
  title: string;
  caption: string;
  postAt: string;
  status: "terjadwal" | "batal" | "terposting" | "gagal";
  createdAt: string;
  ig?: PromoPlatformState;
  yt?: PromoPlatformState;
  fb?: PromoPlatformState;
  th?: PromoPlatformState;
  metrics?: { ig?: Record<string, number>; yt?: Record<string, number>; at?: string };
  /** "gambar" = gambar feed dari Discord (IG/FB/Threads, tanpa YouTube). Kosong = video. */
  jenis?: "video" | "gambar";
  /** Pesan Discord asal gambar — hasil posting dibalas ke sana. */
  discord?: { channel: string; message: string };
};

const promoPostingEnabled = (env: Env) => ({
  ig: Boolean(env.IG_USER_ID && env.IG_ACCESS_TOKEN),
  yt: Boolean(env.YT_CLIENT_ID && env.YT_CLIENT_SECRET && env.YT_REFRESH_TOKEN),
  // Halaman Facebook hanya dengan token System User (token Halaman diturunkan darinya).
  fb: Boolean(env.FB_PAGE_ID && isMetaBusinessToken(env.IG_ACCESS_TOKEN ?? "")),
  th: Boolean(env.THREADS_ACCESS_TOKEN),
});

const loadPromoQueue = async (env: Env): Promise<PromoQueueItem[]> => {
  const obj = await env.FILES_BUCKET?.get(PROMO_QUEUE_KEY);
  return obj ? (JSON.parse(await obj.text()) as PromoQueueItem[]) : [];
};
const savePromoQueue = (env: Env, items: PromoQueueItem[]) =>
  env.FILES_BUCKET?.put(PROMO_QUEUE_KEY, JSON.stringify(items.slice(-60)), { httpMetadata: { contentType: "application/json" } });

const promoMediaSig = async (env: Env, id: string, exp: number) => {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`promo-media:${env.PROMO_SECRET ?? ""}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${exp}`));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
};
const promoMediaUrl = async (env: Env, id: string) => {
  const exp = Math.floor(Date.now() / 1000) + 2 * 86400;
  // workers.dev, bukan www: proteksi bot Cloudflare di zona www menantang IP
  // datacenter (termasuk server Meta yang mengunduh video).
  const base = "https://membersite-leosiqra.leowendry.workers.dev";
  return `${base}/api/promo/media/${id}.mp4?exp=${exp}&sig=${await promoMediaSig(env, id, exp)}`;
};

// PUT /api/promo/upload?id=<id> — body = mp4.
async function handlePromoUpload(request: Request, env: Env, url: URL) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const id = url.searchParams.get("id") ?? "";
  if (!PROMO_ID_RE.test(id)) return json({ error: "id tidak valid." }, { status: 400 });
  const size = Number(request.headers.get("content-length") ?? 0);
  if (!size || size > PROMO_MAX_VIDEO_BYTES) return json({ error: "Ukuran video tidak valid (maks 49 MB)." }, { status: 413 });
  if (!env.FILES_BUCKET) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  const body = await request.arrayBuffer();
  if (body.byteLength > PROMO_MAX_VIDEO_BYTES) return json({ error: "Video terlalu besar." }, { status: 413 });
  await env.FILES_BUCKET.put(`promo/videos/${id}.mp4`, body, { httpMetadata: { contentType: "video/mp4" } });
  return json({ ok: true, bytes: body.byteLength });
}

// GET /api/promo/media/<id>.mp4?exp&sig — untuk Instagram (butuh URL publik).
async function handlePromoMedia(request: Request, env: Env, url: URL, id: string, jenis: "video" | "gambar" = "video") {
  const exp = Number(url.searchParams.get("exp") ?? 0);
  const sig = url.searchParams.get("sig") ?? "";
  if (!PROMO_ID_RE.test(id) || !exp || exp < Date.now() / 1000 || !env.PROMO_SECRET) return new Response("Not found", { status: 404 });
  if (!constantTimeEqual(sig, await promoMediaSig(env, id, exp))) return new Response("Not found", { status: 404 });
  const obj = await env.FILES_BUCKET?.get(jenis === "gambar" ? `promo/images/${id}.jpg` : `promo/videos/${id}.mp4`);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, { headers: { "content-type": jenis === "gambar" ? "image/jpeg" : "video/mp4", "content-length": String(obj.size), "cache-control": "private, max-age=3600" } });
}

// POST /api/promo/queue {id, title, caption, postAt?} — daftarkan video ke antrean.
// POST /api/promo/queue {id, ulang: ["ig","fb","th"], postAt?} — posting ulang video yang sudah ada di antrean
// HANYA ke platform yang belum berhasil (mis. IG/FB gagal karena token/Halaman Meta). Platform yang sudah
// punya id tidak pernah diulang → tidak ada posting dobel (YouTube tetap aman).
async function handlePromoQueue(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  if (!env.FILES_BUCKET) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  if (request.method === "GET") return json({ items: await loadPromoQueue(env), enabled: promoPostingEnabled(env) });
  const p = await parseJson<{ id?: string; title?: string; caption?: string; postAt?: string; ulang?: unknown }>(request);
  const id = String(p.id ?? "");
  if (!PROMO_ID_RE.test(id)) return json({ error: "id tidak valid." }, { status: 400 });
  if (!(await env.FILES_BUCKET.head(`promo/videos/${id}.mp4`))) return json({ error: "Video belum diunggah." }, { status: 400 });
  const postAt = p.postAt && !Number.isNaN(Date.parse(p.postAt)) ? new Date(p.postAt).toISOString() : defaultPromoPostAt();
  const items = await loadPromoQueue(env);
  if (p.ulang !== undefined) {
    const names = Array.isArray(p.ulang) ? [...new Set(p.ulang.map(String))] : [];
    if (!names.length || names.some((n) => n !== "ig" && n !== "fb" && n !== "yt" && n !== "th")) return json({ error: "ulang harus berisi ig/fb/yt/th." }, { status: 400 });
    const item = items.find((x) => x.id === id);
    if (!item) return json({ error: "Video ini tidak ada di antrean." }, { status: 404 });
    if (item.status === "terjadwal") return json({ error: "Video ini masih terjadwal." }, { status: 409 });
    const reset = (names as ("ig" | "fb" | "yt" | "th")[]).filter((n) => !item[n]?.id);
    if (!reset.length) return json({ error: "Semua platform yang diminta sudah terposting." }, { status: 409 });
    for (const n of reset) item[n] = {};
    item.status = "terjadwal";
    item.postAt = postAt;
    await savePromoQueue(env, items);
    return json({ ok: true, postAt, ulang: reset, enabled: promoPostingEnabled(env) });
  }
  const item: PromoQueueItem = {
    id,
    title: String(p.title ?? "").slice(0, 95),
    caption: String(p.caption ?? "").slice(0, 2100),
    postAt,
    status: "terjadwal",
    createdAt: nowIso(),
  };
  const i = items.findIndex((x) => x.id === id);
  if (i >= 0) items[i] = { ...items[i], ...item, ig: items[i].ig, yt: items[i].yt, fb: items[i].fb, th: items[i].th };
  else items.push(item);
  await savePromoQueue(env, items);
  return json({ ok: true, postAt, enabled: promoPostingEnabled(env) });
}

// 19:00 WIB hari ini (atau besok kalau sudah lewat).
const defaultPromoPostAt = () => {
  const now = Date.now();
  const wib = new Date(now + 7 * 3600e3);
  const target = Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate(), 19 - 7, 0, 0);
  return new Date(target > now ? target : target + 86400e3).toISOString();
};

const setPromoQueueStatus = async (env: Env, id: string, action: "batal" | "sekarang") => {
  const items = await loadPromoQueue(env);
  const item = items.find((x) => x.id === id);
  if (!item) return "Video ini tidak ada di antrean posting.";
  if (item.status === "terposting") return "Sudah terposting.";
  if (action === "batal") {
    item.status = "batal";
    await savePromoQueue(env, items);
    return "⛔ Posting dibatalkan.";
  }
  item.status = "terjadwal";
  item.postAt = nowIso();
  await savePromoQueue(env, items);
  return "🚀 Diposting dalam ±10 menit.";
};

// ── Instagram (Instagram API with Instagram Login) ──
const instagramToken = async (env: Env) => {
  // Token System User tidak kedaluwarsa & tidak bisa di-refresh lewat ig_refresh_token.
  if (isMetaBusinessToken(env.IG_ACCESS_TOKEN ?? "")) return env.IG_ACCESS_TOKEN ?? "";
  const obj = await env.FILES_BUCKET?.get(PROMO_IG_TOKEN_KEY);
  const saved = obj ? (JSON.parse(await obj.text()) as { token: string; refreshedAt: string }) : null;
  let token = saved?.token || env.IG_ACCESS_TOKEN || "";
  const age = saved ? Date.now() - Date.parse(saved.refreshedAt) : Infinity;
  // Token long-lived berlaku 60 hari; perpanjang tiap ±20 hari.
  if (token && age > 20 * 86400e3) {
    const res = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`);
    const data = (await res.json().catch(() => ({}))) as { access_token?: string };
    if (res.ok && data.access_token) {
      token = data.access_token;
      await env.FILES_BUCKET?.put(PROMO_IG_TOKEN_KEY, JSON.stringify({ token, refreshedAt: nowIso() }), { httpMetadata: { contentType: "application/json" } });
    }
  }
  return token;
};

const igCall = async (path: string, token: string, params: Record<string, string> = {}, method: "GET" | "POST" = "GET") => {
  const qs = new URLSearchParams({ ...params, access_token: token });
  const api = isMetaBusinessToken(token) ? FB_GRAPH : IG_API;
  const res = await fetch(`${api}/${path}${method === "GET" ? `?${qs}` : ""}`, method === "POST" ? { method, body: qs } : undefined);
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: { message?: string } };
  if (!res.ok || data.error) throw new Error(`Meta ${res.status}: ${data.error?.message ?? "gagal"}`.slice(0, 200));
  return data;
};

// Satu langkah per cron (container → tunggu FINISHED → publish) supaya tidak
// menunggu lama di satu eksekusi.
const stepInstagram = async (env: Env, item: PromoQueueItem) => {
  const st = (item.ig ??= {});
  if (st.id) return;
  const token = await instagramToken(env);
  if (item.jenis === "gambar") {
    // Gambar: wadah biasanya selesai dalam hitungan detik → tunggu sebentar lalu terbitkan di run yang sama.
    if (!st.container) st.container = String((await igCall(`${env.IG_USER_ID}/media`, token, { image_url: await promoImageUrl(env, item.id), caption: item.caption }, "POST")).id);
    let code = "";
    for (let i = 0; i < 5 && code !== "FINISHED"; i++) {
      if (i) await new Promise((r) => setTimeout(r, 2000));
      const c = await igCall(st.container, token, { fields: "status_code,status" });
      code = String(c.status_code ?? "");
      if (code === "ERROR" || code === "EXPIRED") throw new Error(`Instagram memproses gambar gagal: ${String(c.status ?? code)}`);
    }
    if (code !== "FINISHED") return;
  } else if (!st.container) {
    const data = await igCall(`${env.IG_USER_ID}/media`, token, { media_type: "REELS", video_url: await promoMediaUrl(env, item.id), caption: item.caption, share_to_feed: "true" }, "POST");
    st.container = String(data.id);
    return;
  }
  const c = item.jenis === "gambar" ? { status_code: "FINISHED" } : await igCall(st.container, token, { fields: "status_code,status" });
  if (c.status_code === "ERROR" || c.status_code === "EXPIRED") throw new Error(`Instagram memproses video gagal: ${String(c.status ?? c.status_code)}`);
  if (c.status_code !== "FINISHED") return;
  const pub = await igCall(`${env.IG_USER_ID}/media_publish`, token, { creation_id: st.container }, "POST");
  st.id = String(pub.id);
  const info = await igCall(st.id, token, { fields: "permalink" }).catch(() => ({}) as Record<string, unknown>);
  st.url = String(info.permalink ?? "");
  st.doneAt = nowIso();
};

// ── Facebook Reels di Halaman (token Halaman diturunkan dari token System User) ──
// Tiap cron satu langkah: (1) start + unggah dari URL video, (2) tunggu unggahan selesai lalu terbitkan.
const facebookPageToken = async (env: Env) => {
  const d = await igCall(String(env.FB_PAGE_ID), env.IG_ACCESS_TOKEN ?? "", { fields: "access_token" });
  if (!d.access_token) throw new Error("token Halaman Facebook tidak didapat (cek aset Halaman & izin pages_manage_posts)");
  return String(d.access_token);
};

const stepFacebook = async (env: Env, item: PromoQueueItem) => {
  const st = (item.fb ??= {});
  if (st.id) return;
  const token = await facebookPageToken(env);
  if (item.jenis === "gambar") {
    const ph = await igCall(`${env.FB_PAGE_ID}/photos`, token, { url: await promoImageUrl(env, item.id), caption: item.caption, published: "true" }, "POST");
    st.id = String(ph.post_id ?? ph.id ?? "");
    if (!st.id) throw new Error("Facebook tidak memberi id posting foto");
    st.url = `https://www.facebook.com/${st.id}`;
    st.doneAt = nowIso();
    return;
  }
  if (!st.container) {
    const start = await igCall(`${env.FB_PAGE_ID}/video_reels`, token, { upload_phase: "start" }, "POST");
    const videoId = String(start.video_id ?? "");
    if (!videoId) throw new Error("Facebook tidak memberi video_id");
    const up = await fetch(`https://rupload.facebook.com/video-upload/v23.0/${videoId}`, {
      method: "POST",
      headers: { authorization: `OAuth ${token}`, file_url: await promoMediaUrl(env, item.id) },
    });
    const ud = (await up.json().catch(() => ({}))) as { success?: boolean; error?: { message?: string }; debug_info?: { message?: string } };
    if (!up.ok || !ud.success) throw new Error(`Facebook unggah ${up.status}: ${ud.error?.message ?? ud.debug_info?.message ?? "gagal"}`.slice(0, 200));
    st.container = videoId;
    return;
  }
  const v = await igCall(st.container, token, { fields: "status" });
  const status = (v.status ?? {}) as { video_status?: string; uploading_phase?: { status?: string } };
  if (status.video_status === "error") throw new Error("Facebook gagal memproses video");
  if (status.uploading_phase?.status && status.uploading_phase.status !== "complete") return;
  const fin = await igCall(`${env.FB_PAGE_ID}/video_reels`, token, { upload_phase: "finish", video_id: st.container, video_state: "PUBLISHED", description: item.caption }, "POST");
  if (!fin.success) throw new Error("Facebook menolak penerbitan Reel");
  st.id = st.container;
  const info = await igCall(st.id, token, { fields: "permalink_url" }).catch(() => ({}) as Record<string, unknown>);
  const link = String(info.permalink_url ?? "");
  st.url = link ? (link.startsWith("http") ? link : `https://www.facebook.com${link}`) : `https://www.facebook.com/reel/${st.id}`;
  st.doneAt = nowIso();
};

// GET /api/promo/meta-check — cek token Meta tanpa memposting: hanya membaca nama akun IG & Halaman FB.
// Pesan error Meta dikembalikan (tanpa token) supaya setup bisa didiagnosis.
async function handlePromoMetaCheck(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const token = env.IG_ACCESS_TOKEN ?? "";
  const out: Record<string, unknown> = { enabled: promoPostingEnabled(env), tokenType: !token ? "kosong" : isMetaBusinessToken(token) ? "system-user" : "instagram-login" };
  if (env.IG_USER_ID && token) {
    out.instagram = await igCall(env.IG_USER_ID, await instagramToken(env), { fields: "username" })
      .then((d) => ({ ok: true, username: d.username }))
      .catch((e) => ({ ok: false, error: String(e instanceof Error ? e.message : e) }));
  }
  if (env.FB_PAGE_ID && isMetaBusinessToken(token)) {
    out.facebook = await facebookPageToken(env)
      .then((pt) => igCall(String(env.FB_PAGE_ID), pt, { fields: "name" }))
      .then((d) => ({ ok: true, name: d.name }))
      .catch((e) => ({ ok: false, error: String(e instanceof Error ? e.message : e) }));
  }
  if (env.THREADS_ACCESS_TOKEN) {
    out.threads = await akunThreads(env, (teks) => promoTelegram(env, teks))
      .then((a) => ({
        ok: Boolean(a?.panjang && !a.error),
        username: a?.username || undefined,
        berakhir: a?.berakhir ? new Date(a.berakhir).toISOString() : undefined,
        error: a?.error,
      }))
      .catch((e) => ({ ok: false, error: String(e instanceof Error ? e.message : e) }));
  }
  return json(out);
}

// ── YouTube (Data API v3, upload resumable) ──
const youtubeAccessToken = async (env: Env) => {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.YT_CLIENT_ID ?? "", client_secret: env.YT_CLIENT_SECRET ?? "", refresh_token: env.YT_REFRESH_TOKEN ?? "", grant_type: "refresh_token" }),
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string; error?: string };
  if (!res.ok || !data.access_token) throw new Error(`Token YouTube gagal: ${data.error_description ?? data.error ?? res.status}`);
  return data.access_token;
};

const stepYoutube = async (env: Env, item: PromoQueueItem) => {
  const st = (item.yt ??= {});
  if (st.id) return;
  const obj = await env.FILES_BUCKET?.get(`promo/videos/${item.id}.mp4`);
  if (!obj) throw new Error("file video hilang dari R2");
  const token = await youtubeAccessToken(env);
  const title = /#shorts/i.test(item.title) ? item.title : `${item.title} #Shorts`.slice(0, 100);
  const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json; charset=UTF-8", "x-upload-content-type": "video/mp4", "x-upload-content-length": String(obj.size) },
    body: JSON.stringify({
      snippet: { title, description: item.caption.slice(0, 4900), categoryId: "22", defaultLanguage: "id", defaultAudioLanguage: "id" },
      status: { privacyStatus: "public", selfDeclaredMadeForKids: false },
    }),
  });
  const session = init.headers.get("location");
  if (!init.ok || !session) throw new Error(`YouTube init ${init.status}: ${(await init.text()).slice(0, 150)}`);
  const up = await fetch(session, { method: "PUT", headers: { "content-type": "video/mp4", "content-length": String(obj.size) }, body: await obj.arrayBuffer() });
  const data = (await up.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
  if (!up.ok || !data.id) throw new Error(`YouTube upload ${up.status}: ${data.error?.message ?? ""}`.slice(0, 200));
  st.id = data.id;
  st.url = `https://youtube.com/shorts/${data.id}`;
  st.doneAt = nowIso();
};

const promoTelegramOnly = (env: Env, text: string) =>
  fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
  }).catch(() => null);

const promoTelegram = async (env: Env, text: string) => {
  const tg = promoTelegramEnabled(env)
    ? fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
      }).catch(() => null)
    : Promise.resolve(null);
  const [res] = await Promise.all([tg, discordNotify(env, /^(⚠️|❌|🚨)/u.test(text.trim()) ? "peringatan" : "laporan", text)]);
  return res;
};

// Metrik nyata (views/likes/komentar) untuk video 7 hari terakhir — sekali sehari.
const collectPromoMetrics = async (env: Env, items: PromoQueueItem[]) => {
  const recent = items.filter((x) => x.status === "terposting" && Date.now() - Date.parse(x.postAt) < 8 * 86400e3);
  const ytIds = recent.map((x) => x.yt?.id).filter(Boolean) as string[];
  const yt: Record<string, Record<string, number>> = {};
  if (ytIds.length && promoPostingEnabled(env).yt) {
    try {
      const token = await youtubeAccessToken(env);
      const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${ytIds.join(",")}`, { headers: { authorization: `Bearer ${token}` } });
      const data = (await res.json().catch(() => ({}))) as { items?: Array<{ id: string; statistics?: Record<string, string> }> };
      for (const v of data.items ?? []) yt[v.id] = { views: Number(v.statistics?.viewCount ?? 0), likes: Number(v.statistics?.likeCount ?? 0), comments: Number(v.statistics?.commentCount ?? 0) };
    } catch (error) {
      console.error("metrik YouTube:", error);
    }
  }
  const igToken = promoPostingEnabled(env).ig ? await instagramToken(env).catch(() => "") : "";
  for (const item of recent) {
    item.metrics ??= {};
    if (item.yt?.id && yt[item.yt.id]) item.metrics.yt = yt[item.yt.id];
    if (igToken && item.ig?.id) {
      try {
        const base = await igCall(item.ig.id, igToken, { fields: "like_count,comments_count" });
        const ins = await igCall(`${item.ig.id}/insights`, igToken, { metric: "views,reach,saved,shares" }).catch(() => ({ data: [] }) as Record<string, unknown>);
        const m: Record<string, number> = { likes: Number(base.like_count ?? 0), comments: Number(base.comments_count ?? 0) };
        for (const d of (ins.data as Array<{ name: string; values?: Array<{ value: number }> }>) ?? []) m[d.name] = Number(d.values?.[0]?.value ?? 0);
        item.metrics.ig = m;
      } catch (error) {
        console.error("metrik Instagram:", error);
      }
    }
    item.metrics.at = nowIso();
  }
  // Salin ke riwayat supaya routine (lessons.mjs) belajar dari angka nyata.
  const obj = await env.FILES_BUCKET?.get(PROMO_HISTORY_KEY);
  if (obj) {
    const hist = JSON.parse(await obj.text()) as Array<Record<string, unknown>>;
    for (const item of recent) {
      const h = hist.find((x) => x.id === item.id);
      if (!h) continue;
      h.metrics = item.metrics;
      h.igUrl = item.ig?.url || undefined;
      h.ytUrl = item.yt?.url || undefined;
    }
    await env.FILES_BUCKET?.put(PROMO_HISTORY_KEY, JSON.stringify(hist.slice(-365)), { httpMetadata: { contentType: "application/json" } });
  }
};

// ── Gambar promo dari Discord → Instagram, Facebook, Threads (sejak 2026-12-27) ──
// Bos mengunggah gambar (buatan sendiri, mis. dari ChatGPT) ke channel #gambar-promo.
// Cron tiap menit membaca pesan baru (butuh "Message Content Intent" di bot) → memicu
// workflow gambar-promo.yml (Instagram hanya menerima JPEG rasio 4:5…1,91:1; konversi
// berat CPU, jadi dikerjakan GitHub Actions, bukan Worker paket Free 10 ms CPU) →
// workflow mengunggah JPEG ke POST /api/promo/gambar → analisis AI (isi, tulisan, klaim,
// merek lain) + caption → lolos: langsung diposting; ada masalah: ditahan, Bos memilih
// 🚀 Posting tetap / ⛔ Batal. Klaim caption hanya dari promo/content.mjs.
const PROMO_GAMBAR_STATE_KEY = "promo/discord-gambar.json";
const PROMO_GAMBAR_TAHAN = "2099-01-01T00:00:00.000Z";
type PromoGambarState = { after?: string; owner?: string; lock?: number; hintAt?: number };
type DiscordMessage = {
  id: string;
  content?: string;
  author?: { id?: string; bot?: boolean };
  attachments?: { url?: string; content_type?: string; size?: number; filename?: string }[];
  embeds?: unknown[];
  type?: number;
};

const discordGet = async <T>(env: Env, path: string): Promise<T> => {
  const res = await fetch(`${DISCORD_API}${path}`, { headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` } });
  if (!res.ok) throw new Error(`Discord ${res.status}: ${(await res.text().catch(() => "")).slice(0, 160)}`);
  return (await res.json()) as T;
};
const discordReply = (env: Env, channelId: string, messageId: string, content: string, components: DiscordRow[] = []) =>
  discordPost(env, channelId, { content: content.slice(0, 1990), components, message_reference: { message_id: messageId, fail_if_not_exists: false } });

const loadGambarState = async (env: Env) => {
  const obj = await env.FILES_BUCKET?.get(PROMO_GAMBAR_STATE_KEY);
  return (obj ? JSON.parse(await obj.text()) : {}) as PromoGambarState;
};
const saveGambarState = (env: Env, st: PromoGambarState) =>
  env.FILES_BUCKET?.put(PROMO_GAMBAR_STATE_KEY, JSON.stringify(st), { httpMetadata: { contentType: "application/json" } });

const promoImageUrl = async (env: Env, id: string) => {
  const exp = Math.floor(Date.now() / 1000) + 2 * 86400;
  return `https://membersite-leosiqra.leowendry.workers.dev/api/promo/media/${id}.jpg?exp=${exp}&sig=${await promoMediaSig(env, id, exp)}`;
};

type AnalisisGambar = { isi: string; teks: string; masalah: string[]; aman: boolean; judul: string; caption: string; hashtags: string[] };

const HASHTAG_RE = /^#[a-z0-9_]{2,40}$/;
async function analisisGambarPromo(env: Env, imageUrl: string, arahan: string): Promise<AnalisisGambar> {
  const keyInfo = await getOpenRouterKey(env);
  if (!keyInfo) throw new Error("API key OpenRouter belum diatur");
  const fakta = PROMO_FEATURES.map((f) => `- ${f.name}: ${f.fact}`).join("\n");
  const system = [
    "Kamu tim konten Leosiqra, aplikasi pencatat keuangan pribadi berbahasa Indonesia. Kamu menerima satu gambar promo buatan pemilik.",
    "Tugas: (1) analisis gambar, (2) cek apakah aman diposting, (3) tulis caption Instagram/Facebook/Threads.",
    "",
    "FAKTA RESMI (satu-satunya klaim yang boleh ada, di gambar maupun caption):",
    fakta,
    `- Penawaran: ${PROMO_OFFER}`,
    `- Akun: Instagram ${PROMO_HANDLES.instagram}, YouTube ${PROMO_HANDLES.youtube}, situs ${PROMO_HANDLES.site}`,
    "",
    "Masukkan ke `masalah` (aman=false) kalau ada: tulisan di gambar yang salah ketik/rusak/tidak terbaca (termasuk nama 'Leosiqra' yang salah);",
    "klaim fitur, harga, angka, jumlah pengguna, testimoni, atau penghargaan yang TIDAK ada di fakta resmi; logo/nama merek lain",
    "(bank, e-wallet, toko, aplikasi lain, merek perangkat yang jelas); wajah orang terkenal; konten SARA/politik/dewasa/menyesatkan;",
    "janji hasil keuangan pasti. Logo Leosiqra yang bentuknya jelas beda dari huruf 'L' biru juga masalah. Gambar yang aman → masalah [].",
    "",
    "Caption: bahasa Indonesia santai dan sopan, 1–3 kalimat (maks 300 huruf), baris pertama hook spesifik yang bikin berhenti scroll,",
    "tutup dengan ajakan simpan/komentar. Terdengar seperti orang, bukan iklan: hindari 'Yuk', 'Kini', 'Solusi', 'Tingkatkan', 'Dengan Leosiqra, kamu bisa',",
    "tanda pisah panjang, dan tumpukan emoji (maks 2). Jangan tulis hashtag di caption, jangan tulis link. hashtags: 5–8, huruf kecil, termasuk #leosiqra.",
    "",
    'Jawab HANYA JSON: {"isi":"1 kalimat isi gambar","teks":"semua tulisan yang terbaca di gambar","masalah":["…"],"aman":true,"judul":"maks 60 huruf","caption":"…","hashtags":["#leosiqra","…"]}',
  ].join("\n");
  const user = `Arahan pemilik untuk gambar ini: ${arahan.trim() ? arahan.trim().slice(0, 500) : "(tidak ada)"}`;
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${keyInfo.key}`, "content-type": "application/json", "x-title": "Leosiqra Promo" },
    body: JSON.stringify({
      model: env.PROMO_VISION_MODEL || "anthropic/claude-haiku-5.5",
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        {
          role: "user",
          content: [
            { type: "text", text: user },
            { type: "image_url", image_url: { url: imageUrl } },
          ],
        },
      ],
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { choices?: { message?: { content?: string } }[]; error?: { message?: string } };
  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${String(data.error?.message ?? "").slice(0, 160)}`);
  const raw = String(data.choices?.[0]?.message?.content ?? "");
  let p: Partial<AnalisisGambar> & { hashtags?: unknown; masalah?: unknown };
  try {
    p = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new Error("jawaban analisis bukan JSON");
  }
  const masalah = (Array.isArray(p.masalah) ? p.masalah : []).map((m) => String(m).slice(0, 200)).filter(Boolean).slice(0, 8);
  const tags = [...new Set((Array.isArray(p.hashtags) ? p.hashtags : []).map((t) => String(t).trim().toLowerCase()).filter((t) => HASHTAG_RE.test(t)))];
  if (!tags.includes("#leosiqra")) tags.unshift("#leosiqra");
  const caption = String(p.caption ?? "").replace(/#[^\s]+/g, "").trim().slice(0, 600);
  if (!caption) masalah.push("AI tidak menghasilkan caption");
  return {
    isi: String(p.isi ?? "").slice(0, 300),
    teks: String(p.teks ?? "").slice(0, 600),
    masalah,
    aman: p.aman === true && masalah.length === 0,
    judul: String(p.judul ?? "").slice(0, 60) || "Gambar promo",
    caption,
    hashtags: tags.slice(0, 8),
  };
}

const GAMBAR_ID_RE = /^g-\d{5,25}$/;
const DISCORD_CDN_RE = /^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\/attachments\//;

// Pesan Discord berisi gambar → picu workflow konversi (gambar-promo.yml).
async function mulaiGambarDiscord(env: Env, msg: DiscordMessage, channelId: string) {
  const att = (msg.attachments ?? []).find((a) => /^image\/(png|jpe?g|webp)$/i.test(a.content_type ?? "") || /\.(png|jpe?g|webp)$/i.test(a.filename ?? ""));
  if (!att?.url || !DISCORD_CDN_RE.test(att.url)) {
    await discordReply(env, channelId, msg.id, "⚠️ Formatnya belum bisa: kirim gambar **PNG, JPG, atau WEBP** (maks 8 MB).");
    return;
  }
  if ((att.size ?? 0) > 8 * 1024 * 1024) {
    await discordReply(env, channelId, msg.id, "⚠️ Gambarnya lebih dari 8 MB. Kecilkan dulu lalu kirim ulang.");
    return;
  }
  const id = `g-${msg.id}`;
  if ((await loadPromoQueue(env)).some((x) => x.id === id)) return;
  if (!env.GITHUB_DISPATCH_TOKEN) {
    await discordReply(env, channelId, msg.id, "⚠️ GITHUB_DISPATCH_TOKEN belum dipasang di Worker, jadi gambar belum bisa diproses otomatis.");
    return;
  }
  const res = await fetch(`https://api.github.com/repos/${PROMO_REPO}/actions/workflows/gambar-promo.yml/dispatches`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.GITHUB_DISPATCH_TOKEN}`, accept: "application/vnd.github+json", "user-agent": "leosiqra-worker", "x-github-api-version": "2022-11-28", "content-type": "application/json" },
    body: JSON.stringify({ ref: "main", inputs: { id, url: att.url, channel: channelId, pesan: msg.id, arahan: String(msg.content ?? "").slice(0, 500) } }),
  }).catch(() => null);
  if (!res || res.status !== 204) {
    await discordReply(env, channelId, msg.id, `⚠️ Gagal memulai pemrosesan gambar (GitHub ${res?.status ?? "tidak terjangkau"}). Kirim ulang gambarnya sebentar lagi.`);
    return;
  }
  await discordReply(env, channelId, msg.id, "⏳ Gambar diterima. Sedang disiapkan untuk feed, dianalisis, dan dibuatkan caption (±1–2 menit).");
}

// POST /api/promo/gambar (x-promo-secret, multipart: image=JPEG siap feed, id, channel, pesan, arahan, asli, bingkai)
// — dipanggil workflow gambar-promo.yml setelah konversi.
async function handlePromoGambar(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  if (!env.FILES_BUCKET) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  const form = await request.formData().catch(() => null);
  const image = form?.get("image");
  const id = String(form?.get("id") ?? "");
  const channelId = String(form?.get("channel") ?? "");
  const pesan = String(form?.get("pesan") ?? "");
  if (!form || !(image instanceof File) || !GAMBAR_ID_RE.test(id) || !/^\d{5,25}$/.test(channelId) || !/^\d{5,25}$/.test(pesan)) {
    return json({ error: "Form tidak valid." }, { status: 400 });
  }
  if (channelId !== discordChannels(env).gambar) return json({ error: "Channel tidak dikenali." }, { status: 400 });
  if (image.size > 8 * 1024 * 1024) return json({ error: "Gambar terlalu besar." }, { status: 413 });
  const head = new Uint8Array(await image.slice(0, 3).arrayBuffer());
  if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) return json({ error: "Gambar harus JPEG." }, { status: 400 });
  if ((await loadPromoQueue(env)).some((x) => x.id === id)) return json({ ok: true, ulang: true });
  try {
    await env.FILES_BUCKET.put(`promo/images/${id}.jpg`, await image.arrayBuffer(), { httpMetadata: { contentType: "image/jpeg" } });
    const a = await analisisGambarPromo(env, await promoImageUrl(env, id), String(form.get("arahan") ?? ""));
    const caption = `${a.caption}\n\n📲 Coba gratis 14 hari: ${PROMO_HANDLES.site}\n\n${a.hashtags.join(" ")}`;
    const items = await loadPromoQueue(env);
    if (items.some((x) => x.id === id)) return json({ ok: true, ulang: true });
    items.push({
      id,
      jenis: "gambar",
      title: a.judul,
      caption,
      postAt: a.aman ? nowIso() : PROMO_GAMBAR_TAHAN,
      status: "terjadwal",
      createdAt: nowIso(),
      discord: { channel: channelId, message: pesan },
    });
    await savePromoQueue(env, items);
    const on = promoPostingEnabled(env);
    const tujuan = [on.ig && "Instagram", on.fb && "Facebook", on.th && "Threads"].filter(Boolean).join(", ") || "(belum ada sosmed yang aktif)";
    const bingkai = String(form.get("bingkai") ?? "");
    const info = [
      `🔍 **Analisis:** ${a.isi}`,
      a.teks ? `**Tulisan di gambar:** ${a.teks}` : "",
      bingkai ? `🖼️ ${bingkai.slice(0, 160)}` : "",
      a.aman
        ? `✅ **Lolos cek.** Langsung diposting ke ${tujuan}. Link-nya menyusul di sini.`
        : `⚠️ **Ditahan dulu, ada yang perlu dicek:**\n${a.masalah.map((m) => `• ${m}`).join("\n")}\nTekan 🚀 kalau tetap mau diposting ke ${tujuan}.`,
      "",
      `**Caption:**\n${caption}`,
    ].filter((x) => x !== "").join("\n");
    await discordReply(
      env,
      channelId,
      pesan,
      info,
      a.aman ? [discordRow(discordButton("⛔ Batal posting", `q:${id}:x`, 4))] : [discordRow(discordButton("🚀 Posting tetap", `q:${id}:p`, 3), discordButton("⛔ Batal", `q:${id}:x`, 4))]
    );
    if (a.aman) await processPromoQueue(env);
    const after = (await loadPromoQueue(env)).find((x) => x.id === id);
    return json({ ok: true, aman: a.aman, masalah: a.masalah, status: after?.status, ig: after?.ig, fb: after?.fb, th: after?.th });
  } catch (err) {
    const why = String(err instanceof Error ? err.message : err).slice(0, 200);
    await discordReply(env, channelId, pesan, `⚠️ Gambar ini belum bisa diproses: ${why}. Tidak ada yang diposting. Coba kirim ulang.`).catch(() => null);
    return json({ error: why }, { status: 502 });
  }
}

// Tiap menit (cron): baca pesan baru di #gambar-promo dari pemilik server / DISCORD_OWNER_IDS.
async function pollDiscordGambar(env: Env) {
  if (!promoDiscordEnabled(env) || !env.FILES_BUCKET) return;
  const channelId = discordChannels(env).gambar;
  if (!channelId) return;
  const st = await loadGambarState(env);
  if (st.lock && Date.now() - st.lock < 2 * 60e3) return; // run sebelumnya masih jalan
  if (!st.after) {
    // Pertama kali: mulai dari pesan terbaru, pesan lama tidak diposting.
    const last = await discordGet<DiscordMessage[]>(env, `/channels/${channelId}/messages?limit=1`);
    st.after = last[0]?.id ?? "0";
    await saveGambarState(env, st);
    return;
  }
  const baru = await discordGet<DiscordMessage[]>(env, `/channels/${channelId}/messages?after=${st.after}&limit=20`);
  if (!baru.length) return;
  baru.sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
  if (!st.owner && env.DISCORD_GUILD_ID) st.owner = (await discordGet<{ owner_id?: string }>(env, `/guilds/${env.DISCORD_GUILD_ID}`)).owner_id;
  const boleh = new Set([st.owner, ...(env.DISCORD_OWNER_IDS ?? "").split(",").map((s) => s.trim())].filter(Boolean) as string[]);
  st.lock = Date.now();
  st.after = baru[baru.length - 1].id;
  await saveGambarState(env, st); // geser dulu: pesan yang sama tidak diproses dua kali
  try {
    for (const msg of baru) {
      if (msg.author?.bot || !boleh.has(msg.author?.id ?? "")) continue;
      const kosong = !msg.content && !(msg.attachments ?? []).length && !(msg.embeds ?? []).length && (msg.type ?? 0) === 0;
      if (kosong) {
        // Tanpa Message Content Intent, isi & lampiran pesan orang lain selalu kosong.
        if (!st.hintAt || Date.now() - st.hintAt > 6 * 3600e3) {
          st.hintAt = Date.now();
          await discordReply(env, channelId, msg.id, "⚠️ Gambarnya tidak terbaca oleh bot. Nyalakan **Message Content Intent**: discord.com/developers → Leosiqra Developer → Bot → Privileged Gateway Intents, lalu kirim ulang gambarnya.").catch(() => null);
        }
        continue;
      }
      if (!(msg.attachments ?? []).length) continue; // obrolan biasa
      await mulaiGambarDiscord(env, msg, channelId);
    }
  } finally {
    st.lock = undefined;
    await saveGambarState(env, st);
  }
}

// Satu pemroses antrean pada satu waktu (cron 10 menitan + gambar Discord bisa bertemu) → tidak ada posting dobel.
const PROMO_QUEUE_LOCK_KEY = "promo/queue.lock";
async function processPromoQueue(env: Env) {
  const bucket = env.FILES_BUCKET;
  if (bucket) {
    const lock = await bucket.get(PROMO_QUEUE_LOCK_KEY);
    if (lock && Date.now() - Number(await lock.text()) < 5 * 60e3) return;
    await bucket.put(PROMO_QUEUE_LOCK_KEY, String(Date.now()));
  }
  try {
    await processPromoQueueInner(env);
  } finally {
    await bucket?.delete(PROMO_QUEUE_LOCK_KEY);
  }
}

async function processPromoQueueInner(env: Env) {
  // Jaga tombol Telegram tetap hidup (memasang ulang webhook kalau hilang/salah).
  await ensurePromoWebhook(env).catch((error) => console.error("webhook Telegram:", error));
  if (!env.FILES_BUCKET) return;
  const on = promoPostingEnabled(env);
  // Selalu dipanggil (bukan hanya saat ada video) supaya token baru langsung ditukar ke 60 hari.
  const threads = await akunThreads(env, (teks) => promoTelegram(env, teks)).catch((error) => {
    console.error("token Threads:", error);
    return null;
  });
  const stepTh = async (e: Env, item: PromoQueueItem) => {
    const st = (item.th ??= {});
    if (item.jenis !== "gambar") return stepThreads(threads, st, () => promoMediaUrl(e, item.id), item.caption);
    const url = () => promoImageUrl(e, item.id);
    await stepThreads(threads, st, url, item.caption, "IMAGE");
    // Wadah gambar Threads cepat siap → coba terbitkan di run yang sama.
    for (let i = 0; i < 3 && !st.id && st.container; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      await stepThreads(threads, st, url, item.caption, "IMAGE");
    }
  };
  const items = await loadPromoQueue(env);
  let changed = false;
  for (const item of items) {
    if (item.status !== "terjadwal" || Date.parse(item.postAt) > Date.now()) continue;
    const gambar = item.jenis === "gambar";
    const ytOn = on.yt && !gambar; // YouTube hanya video
    for (const [name, enabled, step] of [["ig", on.ig, stepInstagram], ["yt", ytOn, stepYoutube], ["fb", on.fb, stepFacebook], ["th", on.th, stepTh]] as const) {
      if (!enabled) continue;
      const st = (item[name] ??= {});
      if (st.id || (st.tries ?? 0) >= 3) continue;
      try {
        await step(env, item);
        st.error = undefined;
      } catch (error) {
        st.tries = (st.tries ?? 0) + 1;
        st.error = String(error instanceof Error ? error.message : error).slice(0, 200);
        // Threads mengurus wadahnya sendiri (lihat stepThreads).
        if (name !== "yt" && name !== "th") st.container = undefined;
      }
      changed = true;
    }
    const states = [on.ig ? item.ig : null, ytOn ? item.yt : null, on.fb ? item.fb : null, on.th ? item.th : null].filter(Boolean) as PromoPlatformState[];
    const finished = states.every((s) => s.id || (s.tries ?? 0) >= 3);
    if (states.length && finished) {
      item.status = states.some((s) => s.id) ? "terposting" : "gagal";
      changed = true;
      const apa = gambar ? "Gambar" : "Video";
      const lines = [
        item.status === "terposting" ? `✅ ${apa} promo terposting: "${item.title}"` : `⚠️ Posting ${apa.toLowerCase()} "${item.title}" gagal`,
        on.ig ? `Instagram: ${item.ig?.url || item.ig?.error || "-"}` : "",
        ytOn ? `YouTube: ${item.yt?.url || item.yt?.error || "-"}` : "",
        on.fb ? `Facebook: ${item.fb?.url || item.fb?.error || "-"}` : "",
        on.th ? `Threads: ${item.th?.url || item.th?.error || "-"}` : "",
      ].filter(Boolean);
      if (gambar && item.discord && promoDiscordEnabled(env)) {
        await discordReply(env, item.discord.channel, item.discord.message, lines.join("\n")).catch((error) => console.error("balas Discord:", error));
        if (promoTelegramEnabled(env)) await promoTelegramOnly(env, lines.join("\n"));
      } else {
        await promoTelegram(env, lines.join("\n"));
      }
    }
  }
  // Metrik sekali sehari, sekitar 07:00 WIB.
  const wibHour = new Date(Date.now() + 7 * 3600e3).getUTCHours();
  const wibMin = new Date().getUTCMinutes();
  if (wibHour === 7 && wibMin < 10) {
    await collectPromoMetrics(env, items);
    changed = true;
  }
  if (changed) await savePromoQueue(env, items);
}

// Kerja tim konten dipecah beberapa sesi sehari (ide → naskah → produksi);
// tiap sesi jalan di mesin baru, jadi hasil antar-sesi disimpan di R2.
// key: draft-YYYY-MM-DD (per hari) atau playbook (pelajaran jangka panjang).
async function handlePromoDraft(request: Request, env: Env, url: URL) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const bucket = env.FILES_BUCKET;
  if (!bucket) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  const key = url.searchParams.get("key") ?? "";
  if (!/^(draft-\d{4}-\d{2}-\d{2}|playbook)$/.test(key)) return json({ error: "key tidak valid." }, { status: 400 });
  const r2Key = `promo/${key}.json`;
  if (request.method === "GET") {
    const obj = await bucket.get(r2Key);
    return json({ data: obj ? JSON.parse(await obj.text()) : null });
  }
  const body = await request.text();
  if (body.length > 200_000) return json({ error: "Draft terlalu besar." }, { status: 413 });
  let data: unknown;
  try {
    data = (JSON.parse(body) as { data?: unknown }).data;
  } catch {
    return json({ error: "JSON tidak valid." }, { status: 400 });
  }
  if (data === null || typeof data !== "object") return json({ error: "data harus objek." }, { status: 400 });
  await bucket.put(r2Key, JSON.stringify(data), { httpMetadata: { contentType: "application/json" } });
  return json({ ok: true });
}

// Tarik tunai koin DITUTUP permanen (POST /api/member/coins/withdraw → 410). LSQ
// tidak bisa dicairkan ke rupiah — itu yang menjaga LSQ tetap koin tertutup, bukan
// uang elektronik. Yang tersisa hanya pemrosesan pengajuan lama oleh admin.

async function handleRealtime(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const roomId = env.REALTIME_ROOM.idFromName(`member:${authResult.session.user.id}`);
  return env.REALTIME_ROOM.get(roomId).fetch(request);
}

export class RealtimeRoom extends DurableObject {
  private sessions = new Set<WritableStreamDefaultWriter>();

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/publish") {
      const body = await request.text();
      for (const writer of this.sessions) {
        await writer.write(`data: ${body}\n\n`);
      }
      return json({ ok: true });
    }

    if (url.pathname === "/sse") {
      const stream = new TransformStream();
      const writer = stream.writable.getWriter();
      this.sessions.add(writer);
      await writer.write(`event: ready\ndata: {"ok":true}\n\n`);

      request.signal.addEventListener("abort", () => {
        this.sessions.delete(writer);
        writer.close().catch(() => undefined);
      });

      return new Response(stream.readable, {
        headers: {
          "content-type": "text/event-stream",
          "cache-control": "no-cache, no-transform",
          connection: "keep-alive",
        },
      });
    }

    return json({ error: "Not found" }, { status: 404 });
  }
}

// --- Deposito: perpanjangan/pencairan otomatis saat jatuh tempo -----------
// Cron harian (wrangler.toml). maturity_action: cairkan / aro_bunga / aro_full.

// ===== Insight proaktif (AI Leosiqra) =====
// Dihitung on-demand dari data transaksi/budget yang sudah ada (tanpa tabel
// baru) — anomali kategori, proyeksi budget kebablasan, dan tren bulanan.
// Rule-based (bukan panggilan LLM) supaya cepat, gratis, dan deterministik;
// AI chat tetap bisa menjelaskan lebih lanjut kalau user tanya.

// ===== Insight mingguan (Beranda) =====
// 2–3 kartu proaktif dari 7 hari terakhir (WIB) vs 7 hari sebelumnya, plus
// konsistensi menabung per blok 7 hari. Sama seperti insight bulanan:
// rule-based, on-demand, tanpa tabel baru dan tanpa LLM (tidak ada data
// keuangan yang dikirim ke pihak ketiga). Tiap kartu membawa CTA ke halaman
// web (web member) dan aplikasi HP (/app) yang relevan.

// ===== Gamifikasi ringan =====
// Sama seperti insight: dihitung on-demand dari data yang sudah ada, tanpa
// tabel baru. Streak dipatahkan lembut (grace period 1 hari) supaya user
// yang belum sempat mencatat transaksi HARI INI tidak langsung kelihatan
// putus di 0 sebelum harinya berakhir.

// ===== Goal-based saving otomatis =====
// Sebuah "goal" adalah baris `recurring` bertipe 'Tabungan' (dieksekusi oleh
// processDueRecurringTransactions sebagai setoran otomatis ke tabel `savings`).
// Target total (opsional) disimpan di payload_json — lihat buildRecurringPayloadJson.

// ===== Job 1: ringkasan Pengeluaran/Pemasukan kemarin, jam 00:01 WIB =====

// ===== Job 2: eksekusi recurring yang jatuh tempo hari ini, jam 10:00 WIB =====

// ===== Dompet Bersama (Mode Keluarga/Patungan) fase 1 =====
// Rancangan: docs/rancangan/shared-wallet.md. Buku kas
// TERPISAH (tabel sw_*): tidak menyentuh transactions/accounts/budgets pribadi,
// jadi isolasi data pribadi tetap seperti sebelumnya. Setiap akses ke dompet
// lewat requireWalletRole (keanggotaan dibaca dengan user_id dari sesi);
// wallet_id/txId dari URL tidak pernah dipercaya tanpa cek itu. Saldo = SUM
// (tanpa UPDATE balance → bebas race), uang INTEGER rupiah utuh, anti-dobel
// lewat UNIQUE (wallet_id, client_request_id). Respons tidak memuat email
// anggota — hanya display_name.

// ---------------------------------------------------------------------------
// Leosiqra MCP (token manual, tool baca, tool tulis) — docs/rancangan/mcp.md.
// Jalur auth TERPISAH dari cookie: token MCP hanya dikenali requireMcpToken di
// POST /mcp, tidak pernah oleh requireSession (/api/member/*, /api/admin/*).
// User ID hanya dari token — tidak ada tool yang menerima user_id.
// ---------------------------------------------------------------------------

// --- Tool ---------------------------------------------------------------------

// --- Protokol (Streamable HTTP, stateless, jawaban JSON) ----------------------

// --- Kelola token (cookie sesi, dari Profil → Hubungkan ke AI) ----------------------

// ---------------------------------------------------------------------------
// Leosiqra MCP tahap 3: OAuth 2.1 supaya bisa dipasang dari claude.ai & ChatGPT
// ("Add custom connector" → login Leosiqra → Izinkan). Keputusan:
// #1 OAuth 2.1 + PKCE, #2 DCR terbuka + rate limit + domain klien di layar izin.
// - Authorization code + PKCE S256 wajib; kode 10 menit, sekali pakai.
// - Access token = token lsq_mcp_ biasa (1 jam) di mcp_tokens source='oauth',
//   jadi requireMcpToken/izin/plan PRO/log sama persis dengan token manual.
// - Refresh token berotasi sekali pakai; dipakai ulang → koneksi dicabut.
// - Endpoint publik /oauth/* & /.well-known/* tidak membaca/memasang cookie.
//   Persetujuan member lewat /api/member/mcp/authorize (cookie + Origin).
// ---------------------------------------------------------------------------

// --- Metadata (RFC 9728 & RFC 8414) ------------------------------------------

// --- Dynamic Client Registration (RFC 7591) ----------------------------------

// --- Authorization endpoint --------------------------------------------------

// --- Token endpoint ------------------------------------------------------------

// Header keamanan untuk SEMUA respons yang lewat Worker (API, redirect, aset yang
// diteruskan). Hanya mengisi yang belum diset handler — endpoint yang sengaja
// di-cache (logo, media promo) atau punya CSP sendiri (lampiran) tetap seperti aslinya.
// - API/OAuth/MCP: `no-store` → data keuangan tidak tersimpan di cache browser/WebView
//   atau proxy (HP bersama, cadangan perangkat).
// - nosniff + Referrer-Policy di semua respons; anti-framing untuk respons API.
const API_PATH_RE = /^\/(api|oauth|mcp)(\/|$)|^\/\.well-known\/oauth-/;
function applySecurityHeaders(request: Request, response: Response): Response {
  // WebSocket upgrade (101) tidak boleh dibungkus ulang.
  if (response.status === 101) return response;
  const isApi = API_PATH_RE.test(new URL(request.url).pathname);
  const wanted: [string, string][] = [
    ["x-content-type-options", "nosniff"],
    ["referrer-policy", "strict-origin-when-cross-origin"],
  ];
  if (isApi) {
    wanted.push(["cache-control", "no-store"], ["x-frame-options", "DENY"]);
  }
  const missing = wanted.filter(([name]) => !response.headers.has(name));
  if (!missing.length) return response;
  // Response.redirect() & respons ASSETS punya header immutable → salin dulu.
  const out = new Response(response.body, response);
  for (const [name, value] of missing) out.headers.set(name, value);
  return out;
}

async function routeRequest(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      if (isMcpPublicOAuthPath(url.pathname)) return new Response(null, { status: 204, headers: MCP_PUBLIC_CORS });
      const origin = request.headers.get("origin");
      const headers: Record<string, string> = {
        "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
        "access-control-allow-headers": "content-type",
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

      // Kanonis-kan ke www — apex & www sama-sama 200 dianggap duplikat oleh Search Console.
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

      // Kanonis-kan file .html mentah (artefak static export) ke URL bersih tanpa
      // ekstensi — Search Console menganggapnya duplikat versi bersih di sitemap.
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

      // Trigger manual buat testing notifikasi tanpa nunggu jadwal cron —
      // admin-only. ?job=daily untuk ringkasan harian (aman diulang-ulang,
      // cuma baca data), ?job=recurring untuk EKSEKUSI recurring jatuh tempo
      // (HATI-HATI: ini beneran bikin transaksi + update saldo, sama seperti
      // kalau cron asli jalan — jangan dipanggil sembarangan kalau cron
      // 10:00 WIB hari itu juga aktif, bisa dobel transaksi).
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

      // Admin-only, one-off: isi logo_url rekening lama yang cocok nama bank/
      // e-wallet Indonesia dan belum punya logo. Aman diulang — cuma menyentuh
      // baris yang logo_url-nya masih kosong.
      if (url.pathname === "/api/admin/debug/backfill-bank-logos" && request.method === "POST") {
        const authResult = await requireSession(env, request, "admin");
        if (authResult.error) return authResult.error;
        const result = await backfillIndonesianBankLogos(env);
        return json({ ok: true, ...result });
      }

      // Admin-only: broadcast push notification ke SEMUA user (bukan cuma satu).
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

      // Admin-only, one-off: tutup celah race condition di uniqueness username
      // dengan UNIQUE index di database. Kalau ternyata sudah ada username
      // yang bentrok (dibuat sebelum pengecekan aplikasi ada), index TIDAK
      // dipasang — daftar bentrokannya dikembalikan supaya diselesaikan manual dulu.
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
      // Pagar trigger D1 (migrasi 0052) — artinya ada jalur yang lolos dari spendCoins; saldo tetap aman.
      if (error instanceof Error && /lsq_overdraft/.test(error.message)) return json({ error: "Saldo LSQ tidak cukup." }, { status: 409 });
      return json({ error: "Terjadi kesalahan pada server." }, { status: 500 });
    }
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    return applySecurityHeaders(request, await routeRequest(request, env));
  },

  // Cloudflare Email Routing, aturan catch-all leosiqra.com → Worker ini. Alamat tetap (support@, no-reply@,
  // dst.) punya aturan sendiri yang didahulukan, jadi tidak lewat sini.
  async email(message: PesanEmail, env: Env): Promise<void> {
    await terimaEmailMasuk(env, message);
  },

  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    if (event.cron === REMINDER_CRON || event.cron === PROMO_QUEUE_CRON) {
      // Satu trigger tiap menit (paket Workers Free: maks 5 cron per AKUN, jadi
      // tidak bisa menambah trigger baru). Pengingat buatan user dicek tiap menit
      // supaya tepat waktu; klaim bersyarat di sendDueReminders mencegah kirim dobel.
      ctx.waitUntil(sendDueReminders(env).catch((error) => console.error("Pengingat user:", error)));
      // Tugas lama "tiap 10 menit" hanya di menit kelipatan 10 (perilaku sama dengan
      // trigger */10 dulu). PROMO_QUEUE_CRON tetap diterima selama trigger lama masih ada.
      const minute = new Date(event.scheduledTime).getUTCMinutes();
      // Tiap jam (menit ke-5): peringatan anggaran 80% / 100%.
      if (minute === 5) ctx.waitUntil(sendBudgetAlerts(env).catch((error) => console.error("Peringatan anggaran:", error)));
      // Tiap jam (menit ke-0): pengingat jendela makan Olahragaku (ikut shift kerja member).
      if (minute === 0) ctx.waitUntil(sendFitWindowReminders(env).catch((error) => console.error("Pengingat jendela makan:", error)));
      // Koleksiku (tiap jam, jalan terpisah supaya jatah subrequest tidak berebut):
      // :25 perbarui harga paling basi, :45 push kalau harga melonjak/anjlok.
      if (minute === 25) ctx.waitUntil(refreshStaleCollectiblePrices(env).catch((error) => console.error("Harga koleksi:", error)));
      if (minute === 45) ctx.waitUntil(sendCollectiblePriceAlerts(env).catch((error) => console.error("Peringatan harga koleksi:", error)));
      // Bukti bayar: tiap jam pindahkan yang lama, sekali sehari buang unggahan yang tidak jadi dikirim.
      if (minute === 35) ctx.waitUntil(pindahkanBuktiLama(env).catch((error) => console.error("Pindah bukti bayar:", error)));
      if (minute === 38 && new Date(event.scheduledTime).getUTCHours() === 20) ctx.waitUntil(bersihkanBuktiYatim(env).catch((error) => console.error("Bersihkan bukti bayar:", error)));
      // Tiap 10 menit (menit ke-7): cicil suara Alkitab ke R2 dalam batas gratis bulanan Google TTS.
      if (minute % 10 === 7) ctx.waitUntil(pregenerateAlkitabSuara(env).catch((error) => console.error("Suara Alkitab:", error)));
      // Composio dihentikan: cabut sambungan lama & kembalikan LSQ sisa hari, satu user per giliran.
      if (minute % 5 === 4) ctx.waitUntil(tutupComposio(env));
      // 07:00–07:09 WIB: ringkasan tagihan pinjaman (klaim per hari → tetap sekali walau jalan 10×).
      if (new Date(event.scheduledTime).getUTCHours() === 0 && minute < 10) ctx.waitUntil(sendShopLoanDigest(env).catch((error) => console.error("Ringkasan tagihan pinjaman:", error)));
      // Gambar promo yang Bos unggah ke Discord #gambar-promo → analisis → posting (tiap menit, murah: 1 permintaan).
      ctx.waitUntil(pollDiscordGambar(env).catch((error) => console.error("gambar Discord:", error)));
      if (event.cron === PROMO_QUEUE_CRON || minute % 10 === 0) {
        // Posting video promo yang sudah waktunya + metrik harian.
        ctx.waitUntil(processPromoQueue(env));
        // Pengingat harian pilihan user (jam :00/:30 WIB) — cek jamnya di dalam.
        ctx.waitUntil(sendDailyReminders(env).catch((error) => console.error("Pengingat harian:", error)));
      }
      // Cabang sendiri: TIDAK boleh jatuh ke tugas harian di bawah.
      return;
    }
    if (event.cron === "1 17 * * *") {
      // 17:01 UTC = 00:01 WIB (hari berikutnya) — ringkasan kemarin + (kalau
      // tanggalnya cocok) pengingat tenggat SPT Tahunan.
      ctx.waitUntil(sendDailySummaryNotifications(env));
      ctx.waitUntil(sendTaxDeadlineReminders(env));
      return;
    }
    // 03:00 UTC = 10:00 WIB — deposito jatuh tempo + eksekusi recurring hari ini.
    ctx.waitUntil(processMaturedDeposits(env));
    ctx.waitUntil(processDueRecurringTransactions(env));
    // Nilai sekarang emas/saham/kripto dari harga pasar (posisi beli aktif).
    ctx.waitUntil(refreshAllInvestmentValues(env).catch((error) => console.error("Nilai investasi:", error)));
    ctx.waitUntil(sendCreditCardDueReminders(env));
    // Tanggal 1–7 WIB saja (dicek di dalam): laporan bulanan via email (opt-in).
    ctx.waitUntil(sendMonthlyReports(env).catch((error) => console.error("Laporan bulanan:", error)));
    // Foto struk yang tidak pernah ditautkan ke transaksi (>24 jam).
    ctx.waitUntil(cleanupPendingAttachments(env));
    // Masa coba gratis / PRO habis H-3 & H-1 (push + lonceng).
    ctx.waitUntil(sendPlanExpiryReminders(env).catch((error) => console.error("Pengingat masa aktif:", error)));
    // Tagihan/setoran rutin yang tercatat otomatis 3 hari lagi.
    ctx.waitUntil(sendBillReminders(env).catch((error) => console.error("Pengingat tagihan:", error)));
    ctx.waitUntil(sendPremiumReminders(env).catch((error) => console.error("Pengingat premi:", error)));
    ctx.waitUntil(sendCheckReminders(env).catch((error) => console.error("Pengingat cek:", error)));
    ctx.waitUntil(sendClaimFollowups(env).catch((error) => console.error("Pengingat klaim:", error)));
    ctx.waitUntil(sendDebtDueReminders(env).catch((error) => console.error("Pengingat jatuh tempo hutang:", error)));
    ctx.waitUntil(sendWarrantyReminders(env).catch((error) => console.error("Pengingat garansi:", error)));
    ctx.waitUntil(sendShopUtangReminders(env).catch((error) => console.error("Pengingat utang supplier:", error)));
    ctx.waitUntil(processShopRecurring(env).catch((error) => console.error("Biaya rutin usaha:", error)));
    ctx.waitUntil(sendSubscriptionReminders(env).catch((error) => console.error("Pengingat langganan:", error)));
    ctx.waitUntil(cleanupNotifications(env).catch((error) => console.error("Bersihkan notifikasi:", error)));
    ctx.waitUntil(bersihkanDataLama(env));
    // Senin: wawasan mingguan; tanggal 1: rekap bulan lalu (push, bisa dimatikan user).
    ctx.waitUntil(sendInsightPushes(env).catch((error) => console.error("Wawasan push:", error)));
  },
};

export default worker;


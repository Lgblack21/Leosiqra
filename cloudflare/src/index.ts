import { type Env } from "./dasar/env";
import { applySecurityHeaders } from "./dasar/header-aman";
import { routeRequest } from "./rute";
import { type PesanEmail } from "./email-masuk";
import { terimaEmailMasuk } from "./kotak-masuk/dari-email";
import { sendDueReminders } from "./pengingat/buatan-sendiri";
import { sendBudgetAlerts } from "./pengingat/anggaran";
import { sendFitWindowReminders } from "./olahraga/pengingat";
import { refreshStaleCollectiblePrices, sendCollectiblePriceAlerts } from "./koleksi/pengingat";
import { pindahkanBuktiLama, bersihkanBuktiYatim } from "./bukti-bayar";
import { pregenerateAlkitabSuara } from "./teduh/cicil-suara";
import { tutupComposio } from "./akun/tutup-composio";
import { sendShopLoanDigest, sendShopUtangReminders } from "./usaha/pengingat";
import { pollDiscordGambar } from "./promo/gambar-discord";
import { processPromoQueue } from "./promo/posting";
import { sendDailyReminders } from "./pengingat/tutup-hari";
import { sendDailySummaryNotifications, sendInsightPushes } from "./laporan/push-wawasan";
import { sendTaxDeadlineReminders } from "./pengingat/pajak";
import { processMaturedDeposits } from "./investasi/deposito";
import { processDueRecurringTransactions } from "./uang/jadwal-jalan";
import { refreshAllInvestmentValues } from "./investasi/nilai";
import { sendCreditCardDueReminders } from "./pengingat/kartu";
import { sendMonthlyReports } from "./laporan/email-bulanan";
import { cleanupPendingAttachments } from "./uang/lampiran-struk";
import { sendPlanExpiryReminders } from "./pengingat/masa-aktif";
import { sendBillReminders } from "./pengingat/tagihan";
import { sendPremiumReminders, sendCheckReminders, sendClaimFollowups } from "./kesehatan/pengingat";
import { sendDebtDueReminders } from "./pengingat/hutang";
import { sendWarrantyReminders } from "./barang/pengingat";
import { processShopRecurring } from "./usaha/biaya-rutin";
import { sendSubscriptionReminders } from "./pengingat/langganan";
import { cleanupNotifications } from "./notifikasi/riwayat";
import { bersihkanDataLama } from "./dasar/bersih-harian";
import { cadangkanDatabase, periksaCadangan } from "./cadangan";
import { terimaEmailAlarm } from "./keamanan/email";
import { perintahAlarm } from "./keamanan/alarm";

const PROMO_QUEUE_CRON = "*/10 * * * *";
export { RealtimeRoom } from "./dasar/realtime";
export { AlarmKeamanan } from "./keamanan/alarm";

const REMINDER_CRON = "* * * * *";

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    return applySecurityHeaders(request, await routeRequest(request, env));
  },

  async email(message: PesanEmail, env: Env): Promise<void> {
    if (!(await terimaEmailAlarm(env, message))) await terimaEmailMasuk(env, message);
  },

  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    if (event.cron === REMINDER_CRON || event.cron === PROMO_QUEUE_CRON) {
      ctx.waitUntil(sendDueReminders(env).catch((error) => console.error("Pengingat user:", error)));
      const minute = new Date(event.scheduledTime).getUTCMinutes();
      if (minute === 5) ctx.waitUntil(sendBudgetAlerts(env).catch((error) => console.error("Peringatan anggaran:", error)));
      if (minute === 0) ctx.waitUntil(sendFitWindowReminders(env).catch((error) => console.error("Pengingat jendela makan:", error)));
      if (minute === 25) ctx.waitUntil(refreshStaleCollectiblePrices(env).catch((error) => console.error("Harga koleksi:", error)));
      if (minute === 45) ctx.waitUntil(sendCollectiblePriceAlerts(env).catch((error) => console.error("Peringatan harga koleksi:", error)));
      if (minute === 35) ctx.waitUntil(pindahkanBuktiLama(env).catch((error) => console.error("Pindah bukti bayar:", error)));
      if (minute === 38 && new Date(event.scheduledTime).getUTCHours() === 20) ctx.waitUntil(bersihkanBuktiYatim(env).catch((error) => console.error("Bersihkan bukti bayar:", error)));
      if (new Date(event.scheduledTime).getUTCHours() === 19) {
        if (minute === 22 || minute === 32) ctx.waitUntil(cadangkanDatabase(env).catch((error) => console.error("Cadangan database:", error)));
        if (minute === 42) ctx.waitUntil(periksaCadangan(env).catch((error) => console.error("Periksa cadangan:", error)));
      }
      if (minute % 10 === 3) ctx.waitUntil(perintahAlarm(env, { aksi: "periksa-cloudflare" }).catch((error) => console.error("Alarm Cloudflare:", error)));
      if (minute % 10 === 7) ctx.waitUntil(pregenerateAlkitabSuara(env).catch((error) => console.error("Suara Alkitab:", error)));
      if (minute % 5 === 4) ctx.waitUntil(tutupComposio(env));
      if (new Date(event.scheduledTime).getUTCHours() === 0 && minute < 10) ctx.waitUntil(sendShopLoanDigest(env).catch((error) => console.error("Ringkasan tagihan pinjaman:", error)));
      ctx.waitUntil(pollDiscordGambar(env).catch((error) => console.error("gambar Discord:", error)));
      if (event.cron === PROMO_QUEUE_CRON || minute % 10 === 0) {
        ctx.waitUntil(processPromoQueue(env));
        ctx.waitUntil(sendDailyReminders(env).catch((error) => console.error("Pengingat harian:", error)));
      }
      return;
    }
    if (event.cron === "1 17 * * *") {
      ctx.waitUntil(sendDailySummaryNotifications(env));
      ctx.waitUntil(sendTaxDeadlineReminders(env));
      return;
    }
    ctx.waitUntil(processMaturedDeposits(env));
    ctx.waitUntil(processDueRecurringTransactions(env));
    ctx.waitUntil(refreshAllInvestmentValues(env).catch((error) => console.error("Nilai investasi:", error)));
    ctx.waitUntil(sendCreditCardDueReminders(env));
    ctx.waitUntil(sendMonthlyReports(env).catch((error) => console.error("Laporan bulanan:", error)));
    ctx.waitUntil(cleanupPendingAttachments(env));
    ctx.waitUntil(sendPlanExpiryReminders(env).catch((error) => console.error("Pengingat masa aktif:", error)));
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
    ctx.waitUntil(sendInsightPushes(env).catch((error) => console.error("Wawasan push:", error)));
  },
};

export default worker;


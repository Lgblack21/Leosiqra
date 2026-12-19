import { stripLegacyMemberPrefix } from '@/lib/memberRoutes';

// URL notifikasi dari Worker ditulis untuk web (/dashboard, /laporan, …). Di aplikasi HP
// (/app) arahkan ke halaman versi app yang setara; fitur yang belum ada versi
// app-nya (mis. /aplikasi) tetap dibuka versi web.
const APP_EQUIVALENT: [prefix: string, app: string][] = [
  ['/dashboard?pengaturan=pengingat', '/app/notifikasi?tab=pengingat'],
  ['/dashboard?pengaturan=paket', '/app/profile'],
  ['/kekayaan#hutang', '/app/debts'],
  ['/kekayaan#barangku', '/app/barangku'],
  ['/kekayaan#koleksi', '/app/koleksi'],
  ['/langganan', '/app/langganan'],
  ['/ladang', '/app/ladang'],
  ['/transactions', '/app/transactions'],
  ['/laporan', '/app/statistics'],
  ['/profile', '/app/profile'],
  ['/rekening', '/app/cards'],
  ['/recurring', '/app/recurring'],
  ['/tabungan', '/app/savings'],
  ['/budget', '/app/budget'],
  ['/kotak-masuk', '/app/inbox'],
  ['/dashboard', '/app/statistics'],
];

export function toAppUrl(rawUrl: string): string {
  // Notifikasi lama di database masih menyimpan /membership/x.
  const url = stripLegacyMemberPrefix(rawUrl);
  for (const [prefix, app] of APP_EQUIVALENT) {
    if (url === prefix || url.startsWith(`${prefix}/`) || url.startsWith(`${prefix}?`) || url.startsWith(`${prefix}#`))
      return app;
  }
  return url;
}

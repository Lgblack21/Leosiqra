import { stripLegacyMemberPrefix } from '@/lib/memberRoutes';

const APP_EQUIVALENT: [prefix: string, app: string, keepRest?: boolean][] = [
  ['/dashboard?pengaturan=pengingat', '/app/notifikasi?tab=pengingat'],
  ['/dashboard?pengaturan=paket', '/app/paket'],
  ['/dashboard?pengaturan=profil', '/app/profile'],
  ['/dashboard?pengaturan=kategori', '/app/kategori'],
  ['/dashboard?pengaturan=koin', '/app/koin'],
  ['/dashboard?pengaturan=referral', '/app/koin'],
  ['/dashboard?pengaturan=privasi', '/app/privasi'],
  ['/dashboard?pengaturan=tema', '/app/profile'],
  ['/dashboard?pengaturan=notif-reader', '/app/catat-otomatis'],
  ['/kekayaan#hutang', '/app/debts'],
  ['/kekayaan#barangku', '/app/barangku'],
  ['/kekayaan#koleksi', '/app/koleksi'],
  ['/kekayaan', '/app/wallet'],
  ['/pembayaran', '/app/paket', true],
  ['/langganan', '/app/langganan'],
  ['/ladang', '/app/ladang', true],
  ['/transactions', '/app/transactions'],
  ['/laporan', '/app/statistics'],
  ['/jejak-uang', '/app/statistics'],
  ['/profile', '/app/profile'],
  ['/rekening', '/app/cards'],
  ['/cards', '/app/cards'],
  ['/recurring', '/app/recurring'],
  ['/tabungan', '/app/savings'],
  ['/budget', '/app/budget'],
  ['/kotak-masuk', '/app/inbox'],
  ['/investment#pasar', '/app/pasar#pasar'],
  ['/market-data', '/app/pasar#pasar'],
  ['/pajak-center', '/app/pajak'],
  ['/investment', '/app/investments'],
  ['/investasi', '/app/investments'],
  ['/cek-keuangan', '/app/cek-keuangan', true],
  ['/kanvas', '/app/kanvas', true],
  ['/sehat', '/app/sehat', true],
  ['/olahraga', '/app/olahraga', true],
  ['/makan', '/app/makan', true],
  ['/fokus', '/app/fokus', true],
  ['/cerita', '/app/cerita', true],
  ['/teduh', '/app/teduh', true],
  ['/stiker', '/app/stiker', true],
  ['/usahaku', '/app/usahaku', true],
  ['/peta', '/app/peta', true],
  ['/dompet-bersama', '/app/dompet-bersama', true],
  ['/ai-leosiqra', '/app/assistant/chat'],
  ['/versi', '/app/versi'],
  ['/saran', '/app/saran'],
  ['/fitur', '/app/more'],
  ['/dashboard', '/app/statistics'],
];

export function toAppUrl(rawUrl: string): string {
  const url = stripLegacyMemberPrefix(rawUrl);
  for (const [prefix, app, keepRest] of APP_EQUIVALENT) {
    if (
      url === prefix ||
      url.startsWith(`${prefix}/`) ||
      url.startsWith(`${prefix}?`) ||
      url.startsWith(`${prefix}#`)
    ) {
      const rest = url.slice(prefix.length);
      return keepRest && /^[?#]/.test(rest) ? app + rest : app;
    }
  }
  return url;
}

export function appHrefFor(rawUrl: string): string | null {
  const url = stripLegacyMemberPrefix(rawUrl);
  if (!url.startsWith('/') || url.startsWith('/app') || url.startsWith('//')) return null;
  const mapped = toAppUrl(url);
  if (mapped === '/app/statistics' && /^\/dashboard\/?([?#]|$)/.test(url)) {
    if (url.includes('pengaturan=')) return null;
    return '/app';
  }
  return mapped !== url ? mapped : null;
}

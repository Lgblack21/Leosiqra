export const MEMBER_SEGMENTS = [
  'ai-leosiqra', 'annual', 'aplikasi', 'bantuan', 'budget', 'cards', 'cek-keuangan', 'cerita',
  'dashboard', 'dompet-bersama', 'fitur', 'fokus', 'impor', 'investasi', 'investment',
  'jejak-uang', 'kanvas', 'kekayaan', 'kotak-masuk', 'ladang', 'langganan', 'laporan', 'makan',
  'market-data', 'nama-akun', 'olahraga', 'onboarding', 'pajak-center', 'panduan-fitur', 'pembayaran', 'peta',
  'profile', 'recurring', 'rekening', 'saran', 'sehat', 'stiker', 'tabungan', 'teduh',
  'transactions', 'usahaku', 'versi',
] as const;

export const MEMBER_SEGMENT_PATTERN = MEMBER_SEGMENTS.map((s) => s.replace(/-/g, '\\-')).join('|');

export function isMemberPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const seg = pathname.split('/')[1] ?? '';
  return (MEMBER_SEGMENTS as readonly string[]).includes(seg);
}

export function stripLegacyMemberPrefix(url: string): string {
  if (url === '/membership' || url.startsWith('/membership?') || url.startsWith('/membership#')) return `/dashboard${url.slice(11)}`;
  if (url.startsWith('/membership/hubungi-kami')) return `/bantuan${url.slice(24)}`;
  if (/^\/membership\/panduan(?![\w-])/.test(url)) return `/panduan-fitur${url.slice(19)}`;
  if (url.startsWith('/membership/')) return url.slice(11);
  return url;
}

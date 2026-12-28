// Halaman web member (dulu di bawah /membership/*, sekarang langsung di akar:
// /dashboard, /jejak-uang, …). Folder-nya src/app/(member)/ — route group,
// jadi "(member)" tidak ikut di URL. Daftar ini dipakai untuk mengenali
// "ini halaman member" (tema, banner pasang, robots). Tambah folder baru di
// src/app/(member)/ → tambahkan juga di sini (dicek scripts/cek-rute-member.mjs saat build).
// Tanpa React — aman diimpor root layout & robots.
export const MEMBER_SEGMENTS = [
  'ai-leosiqra', 'annual', 'aplikasi', 'bantuan', 'budget', 'cards', 'cek-keuangan', 'cerita',
  'dashboard', 'dompet-bersama', 'fitur', 'fokus', 'impor', 'investasi', 'investment',
  'jejak-uang', 'kanvas', 'kekayaan', 'kotak-masuk', 'ladang', 'langganan', 'laporan', 'makan',
  'market-data', 'nama-akun', 'olahraga', 'onboarding', 'pajak-center', 'panduan-fitur', 'pembayaran', 'peta',
  'profile', 'recurring', 'rekening', 'saran', 'sehat', 'stiker', 'tabungan', 'teduh',
  'transactions', 'usahaku', 'versi',
] as const;

/** Pola regex (string) segmen pertama halaman member, untuk skrip inline. */
export const MEMBER_SEGMENT_PATTERN = MEMBER_SEGMENTS.map((s) => s.replace(/-/g, '\\-')).join('|');

/** true untuk /dashboard, /jejak-uang, /usahaku/kasir, dst. (bukan /app, /panduan, /). */
export function isMemberPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const seg = pathname.split('/')[1] ?? '';
  return (MEMBER_SEGMENTS as readonly string[]).includes(seg);
}

/** Tautan lama /membership/x (notifikasi tersimpan, bookmark) → /x. */
export function stripLegacyMemberPrefix(url: string): string {
  if (url === '/membership' || url.startsWith('/membership?') || url.startsWith('/membership#')) return `/dashboard${url.slice(11)}`;
  if (url.startsWith('/membership/hubungi-kami')) return `/bantuan${url.slice(24)}`;
  if (/^\/membership\/panduan(?![\w-])/.test(url)) return `/panduan-fitur${url.slice(19)}`;
  if (url.startsWith('/membership/')) return url.slice(11);
  return url;
}

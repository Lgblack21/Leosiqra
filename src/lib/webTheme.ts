// Mode gelap web (bertahap). Kerangka (sidebar, header, tab bar, panel
// Pengaturan) selalu ikut tema; isi halaman hanya untuk rute yang sudah dicek
// tampilannya. Tambah prefix di sini setiap kali satu halaman selesai dirapikan.
// Dicek 2026-11-03 (screenshot 1280px, data contoh): Transaksi, Laporan,
// Rekening (kartu saldo pakai .web-keep), Anggaran, Transaksi berulang, AI Leo.
// + Investasiku, Kekayaan/Tabungan, Kotak Masuk (kartu gelap pakai .web-keep).
// Dicek 2026-12-18 (screenshot 1480px, data contoh): Jejak Uang, Usahaku, Fitur
// lainnya, Aplikasi, Rapor Keuangan, Kontak/Hubungi, Dompet Bersama, Fokus, Impor,
// Kanvas, Makan, Olahraga, Sehat, Teduh, Panduan, Peta, Saran, Versi.
// Belum dicek: Pajak Center, Profil, Cerita, Data pasar, Stikerku (panel kanan masih terang).
export const WEB_DARK_READY = [
  '/membership/dashboard',
  '/membership/transactions',
  '/membership/laporan',
  '/membership/rekening',
  '/membership/budget',
  '/membership/recurring',
  '/membership/ai-leosiqra',
  '/membership/investment',
  '/membership/kekayaan',
  '/membership/tabungan',
  '/membership/kotak-masuk',
  '/membership/langganan',
  '/membership/ladang',
  '/membership/jejak-uang',
  '/membership/usahaku',
  '/membership/fitur',
  '/membership/aplikasi',
  '/membership/cek-keuangan',
  '/membership/contact',
  '/membership/hubungi-kami',
  '/membership/dompet-bersama',
  '/membership/fokus',
  '/membership/impor',
  '/membership/kanvas',
  '/membership/makan',
  '/membership/olahraga',
  '/membership/sehat',
  '/membership/teduh',
  '/membership/panduan',
  '/membership/peta',
  '/membership/saran',
  '/membership/versi',
];

export const isWebDarkReady = (pathname: string | null) =>
  !!pathname && WEB_DARK_READY.some((p) => pathname === p || pathname.startsWith(`${p}/`));

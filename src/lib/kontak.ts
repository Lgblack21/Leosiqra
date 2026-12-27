// Alamat email resmi yang tampil ke pengunjung & member. Satu tempat, dipakai web, /app, dan Worker.
// Semuanya diteruskan ke inbox Bos lewat Cloudflare Email Routing: menambah alamat di sini
// berarti menambah aturannya di sana dulu, kalau tidak emailnya mental.
export const EMAIL_RESMI = {
  /** Bantuan pengguna */
  support: 'support@leosiqra.com',
  /** Pembayaran & langganan */
  billing: 'billing@leosiqra.com',
  /** Pertanyaan umum */
  info: 'info@leosiqra.com',
  /** Kerja sama & iklan */
  bisnis: 'bisnis@leosiqra.com',
  /** Urusan akun layanan & laporan keamanan (public/security.txt) — tidak dipajang di halaman */
  admin: 'admin@leosiqra.com',
} as const;

/** Alamat selain support, untuk daftar "email sesuai keperluan". Labelnya lewat tr(). */
export const EMAIL_KEPERLUAN = [
  { label: 'Pembayaran & langganan', email: EMAIL_RESMI.billing },
  { label: 'Pertanyaan umum', email: EMAIL_RESMI.info },
  { label: 'Kerja sama & iklan', email: EMAIL_RESMI.bisnis },
] as const;

// SBN ritel yang TIDAK diperdagangkan (SBR = Savings Bond Ritel, ST = Sukuk Tabungan): tidak ada di data harga pasar,
// jadi seri yang masih berjalan dicatat di sini dari sumber resmi (memorandum informasi Kemenkeu / rilis hasil penjualan).
// Kupon = imbalan MINIMAL saat terbit (floating with floor: bisa naik ikut BI Rate, tidak bisa turun di bawah ini).
// Perbarui tiap ada seri baru ditetapkan; seri yang sudah jatuh tempo otomatis tidak ditampilkan.
export type SeriSbn = {
  /** Kode seri, mis. ST015T2. */
  c: string;
  jenis: 'SBR' | 'ST';
  /** Kupon/imbalan minimal per tahun (desimal, 0.052 = 5,2%). */
  r: number;
  /** Spread tetap di atas BI Rate (bps), kalau diketahui. */
  spread: number | null;
  /** Jatuh tempo (YYYY-MM-DD). */
  m: string;
  /** Tanggal setelmen/terbit (sebelum ini = masih masa penawaran). */
  terbit: string;
  /** Sumber angka. */
  src: string;
};

// Diperiksa 2026-11-28 (memorandum Kemenkeu/DJPPR, pengumuman KSEI, halaman suku bunga BI). Seri T2 yang sudah jatuh tempo
// (SBR012T2, SBR013T2, ST010T2–ST013T2) tidak dicantumkan. Catatan: pengumuman KSEI ST015 menulis jatuh tempo "10 Desember"
// — salah templat; halaman seri KSEI, notice kupon & Early Redemption menunjuk 10 November (dipakai di sini).
export const SBN_RITEL: SeriSbn[] = [
  { c: 'SBR012T4', jenis: 'SBR', r: 0.0635, spread: 85, m: '2027-02-10', terbit: '2023-02-15', src: 'https://api-djppr.kemenkeu.go.id/web/api/v1/media/EAE0B0A7-D7C1-4CE9-B644-10D6AE783432' },
  { c: 'SBR013T4', jenis: 'SBR', r: 0.066, spread: 35, m: '2028-07-10', terbit: '2024-07-10', src: 'https://www.bi.go.id/id/publikasi/suku-bunga-obligasi/Pages/Suku-Bunga-Obligasi-Pemerintah-RI-Seri-SBR013T4-Periode-11-Oktober-2026-s.d-10-Januari-2027.aspx' },
  { c: 'SBR014T2', jenis: 'SBR', r: 0.0625, spread: 75, m: '2027-08-10', terbit: '2025-08-13', src: 'https://api-djppr.kemenkeu.go.id/web/api/v1/media/99B4421F-C22C-4E7C-8389-B1552F85CB50' },
  { c: 'SBR014T4', jenis: 'SBR', r: 0.0635, spread: 85, m: '2029-08-10', terbit: '2025-08-13', src: 'https://images.bareksa.com/sbn/memoinfo/Memorandum_Informasi_SBR014T4_VFF.pdf' },
  { c: 'SBR015T2', jenis: 'SBR', r: 0.0675, spread: 100, m: '2028-10-10', terbit: '2026-10-28', src: 'https://web.ksei.co.id/services/registered-securities/government-bonds/lc/SBR015T2' },
  { c: 'SBR015T4', jenis: 'SBR', r: 0.0685, spread: 110, m: '2030-10-10', terbit: '2026-10-28', src: 'https://web.ksei.co.id/services/registered-securities/government-bonds/lc/SBR015T4' },
  { c: 'ST010T4', jenis: 'ST', r: 0.064, spread: 65, m: '2027-06-10', terbit: '2023-06-14', src: 'https://api-djppr.kemenkeu.go.id/web/api/v1/media/B737D49D-7C1C-4A7D-8E17-0CC5798C60EA' },
  { c: 'ST011T4', jenis: 'ST', r: 0.065, spread: 50, m: '2027-11-10', terbit: '2023-12-13', src: 'https://api-djppr.kemenkeu.go.id/web/api/v1/media/B737D49D-7C1C-4A7D-8E17-0CC5798C60EA' },
  { c: 'ST012T4', jenis: 'ST', r: 0.0655, spread: 30, m: '2028-05-10', terbit: '2024-06-05', src: 'https://api-djppr.kemenkeu.go.id/web/api/v1/media/B737D49D-7C1C-4A7D-8E17-0CC5798C60EA' },
  { c: 'ST013T4', jenis: 'ST', r: 0.065, spread: 50, m: '2028-11-10', terbit: '2024-12-11', src: 'https://api-djppr.kemenkeu.go.id/web/api/v1/media/B737D49D-7C1C-4A7D-8E17-0CC5798C60EA' },
  { c: 'ST014T2', jenis: 'ST', r: 0.065, spread: 75, m: '2027-04-10', terbit: '2025-04-23', src: 'https://web.ksei.co.id/Announcement/Files/179426_ksei_1892_dir_0425_202504231603.pdf' },
  { c: 'ST014T4', jenis: 'ST', r: 0.066, spread: 85, m: '2029-04-10', terbit: '2025-04-23', src: 'https://web.ksei.co.id/Announcement/Files/179426_ksei_1892_dir_0425_202504231603.pdf' },
  { c: 'ST015T2', jenis: 'ST', r: 0.052, spread: 45, m: '2027-11-10', terbit: '2025-12-10', src: 'https://web.ksei.co.id/Announcement/Files/ST015T2_INT_20261106_118662_ID.pdf' },
  { c: 'ST015T4', jenis: 'ST', r: 0.0545, spread: 70, m: '2029-11-10', terbit: '2025-12-10', src: 'https://web.ksei.co.id/Announcement/Files/ST015T4_INT_20261106_118664_ID.pdf' },
  { c: 'ST016T2', jenis: 'ST', r: 0.0605, spread: 130, m: '2028-06-10', terbit: '2026-06-10', src: 'https://web.ksei.co.id/Announcement/Files/195304_ksei_3839_dir_0626_202606090943.pdf' },
  { c: 'ST016T4', jenis: 'ST', r: 0.0625, spread: 150, m: '2030-05-10', terbit: '2026-06-10', src: 'https://web.ksei.co.id/Announcement/Files/195304_ksei_3839_dir_0626_202606090943.pdf' },
  { c: 'ST017T2', jenis: 'ST', r: 0.0695, spread: 120, m: '2028-11-10', terbit: '2026-12-09', src: 'https://media.kemenkeu.go.id/getmedia/0cc56401-4a5d-40da-9e1c-62e267eac127/Memorandum_Informasi_ST017T2-pdf.pdf' },
  { c: 'ST017T4', jenis: 'ST', r: 0.0705, spread: 130, m: '2030-11-10', terbit: '2026-12-09', src: 'https://media.kemenkeu.go.id/getmedia/fc8b6c9c-c025-4bb6-80d5-42793b3fc73e/Memorandum_Informasi_ST017T4-pdf.pdf' },
];

/**
 * BI Rate acuan kupon mengambang SBR/ST (berlaku sejak 2026-10-21, menurut memorandum ST017 & halaman suku bunga BI).
 * Perbarui kalau BI Rate berubah — kupon yang ditampilkan = max(batas bawah, BI Rate + spread).
 */
export const BI_RATE = { r: 0.0575, sejak: '2026-10-21' };
export const kuponBerlaku = (x: SeriSbn) => (x.spread == null ? x.r : Math.max(x.r, Math.round((BI_RATE.r + x.spread / 10000) * 1e6) / 1e6));

export const sbnBerjalan = (today: string) => SBN_RITEL.filter((x) => x.m > today).sort((a, z) => z.m.localeCompare(a.m) || a.c.localeCompare(z.c));

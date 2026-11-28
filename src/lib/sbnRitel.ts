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
  /** Sumber angka. */
  src: string;
};

export const SBN_RITEL: SeriSbn[] = [];

export const sbnBerjalan = (today: string) => SBN_RITEL.filter((x) => x.m > today).sort((a, z) => z.m.localeCompare(a.m) || a.c.localeCompare(z.c));

import type { Teks } from '@/lib/bahasa/teks';

// Pilihan rentang tanggal (WIB) untuk unduh CSV dan kirim data ke email.
export type Rentang = [string | null, string | null];

const wib = (d = new Date()) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
const shift = (ymd: string, months: number) => {
  const [y, m] = ymd.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + months, 1));
  return d.toISOString().slice(0, 10);
};

export const PRESET_RENTANG: { id: string; label: Teks; range: () => Rentang }[] = [
  { id: 'bulan', label: 'Bulan ini', range: () => [shift(wib(), 0), wib()] },
  { id: '3bulan', label: '3 bulan', range: () => [shift(wib(), -2), wib()] },
  { id: 'tahun', label: 'Tahun ini', range: () => [`${wib().slice(0, 4)}-01-01`, wib()] },
  { id: 'semua', label: 'Semua', range: () => [null, null] },
];

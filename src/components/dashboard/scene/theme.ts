// Tema kartu sapaan Ringkasan:
// - Satu tema alam Indonesia per bulan (MONTHS). Kalau ilustrasinya sudah ada di
//   public/hero/ (lihat HERO_IMAGES di images.ts) yang tampil gambar itu; kalau belum,
//   pemandangan SVG `place` sebagai cadangan.
// - Tiap tanggal merah (+ Ramadan) punya tema sendiri, aktif H-7 s.d. H+2 (lib/season.ts).
// Murni dari tanggal WIB → semua perangkat sama, tanpa simpan apa pun.
import type { Holiday, HolidayKey } from '@/lib/season';
import type { SkyPeriod } from '../SkyScene';

export type Place = 'kota' | 'pantai' | 'sawah' | 'danau' | 'kereta';
/** Hiasan animasi SVG yang sudah ada (salju, kembang api, lampion, lentera, ketupat). */
export type HolidayTheme = 'natal' | 'tahunbaru' | 'imlek' | 'ramadan' | 'lebaran';

export type MonthTheme = { slug: string; name: string; place: Place };
export const MONTHS: MonthTheme[] = [
  { slug: '01-danau-toba', name: 'Danau Toba', place: 'danau' },
  { slug: '02-raja-ampat', name: 'Raja Ampat', place: 'pantai' },
  { slug: '03-kawah-ijen', name: 'Kawah Ijen', place: 'danau' },
  { slug: '04-bromo', name: 'Gunung Bromo', place: 'sawah' },
  { slug: '05-jatiluwih', name: 'Sawah Jatiluwih', place: 'sawah' },
  { slug: '06-labuan-bajo', name: 'Labuan Bajo', place: 'pantai' },
  { slug: '07-kelimutu', name: 'Danau Kelimutu', place: 'danau' },
  { slug: '08-rinjani', name: 'Gunung Rinjani', place: 'sawah' },
  { slug: '09-toraja', name: 'Tana Toraja', place: 'sawah' },
  { slug: '10-dieng', name: 'Dataran Tinggi Dieng', place: 'danau' },
  { slug: '11-ngarai-sianok', name: 'Ngarai Sianok', place: 'sawah' },
  { slug: '12-wae-rebo', name: 'Desa Wae Rebo', place: 'sawah' },
];

/** Bulan menurut WIB (0–11). */
export const wibMonth = (now: Date) => new Date(now.getTime() + 7 * 3600_000).getUTCMonth();
export const monthTheme = (now: Date): MonthTheme => MONTHS[wibMonth(now)];

/** Hiasan SVG untuk hari raya yang punya; yang lain cukup gambar (kalau ada) + aksesoris Leo. */
export const holidayTheme = (h: Holiday | null): HolidayTheme | null => {
  if (!h) return null;
  const map: Partial<Record<HolidayKey, HolidayTheme>> = {
    natal: 'natal',
    tahunbaru: 'tahunbaru',
    imlek: 'imlek',
    ramadan: 'ramadan',
    idulfitri: 'lebaran',
  };
  return map[h.key] ?? null;
};

// Kelas Tailwind harus literal (tidak dirakit dari string) supaya ikut ter-build.
const BASE: Record<SkyPeriod, string> = {
  morning: 'from-[#0b4f86] via-[#4a8df0] to-[#f5c6e8]',
  day: 'from-[#2b3aa8] via-[#5b7cf5] to-[#cbd8ff]',
  evening: 'from-[#3b1b78] via-[#c0306e] to-[#ffa25c]',
  night: 'from-[#040716] via-[#12194a] to-[#3b2a7a]',
};
const THEMED: Record<HolidayTheme, Record<SkyPeriod, string>> = {
  natal: {
    morning: 'from-[#173b8a] via-[#4f86e8] to-[#e0ecff]',
    day: 'from-[#1e3a8a] via-[#4b7be6] to-[#dbe7ff]',
    evening: 'from-[#2a1a63] via-[#8a3a8f] to-[#ffb38a]',
    night: 'from-[#030a1f] via-[#0f2152] to-[#2b4a8f]',
  },
  tahunbaru: {
    morning: 'from-[#1b2a78] via-[#5b5be6] to-[#f8c7ff]',
    day: 'from-[#22207a] via-[#5446d8] to-[#d9c8ff]',
    evening: 'from-[#1a0b4a] via-[#7a1f8f] to-[#ff8a5c]',
    night: 'from-[#03040f] via-[#140f3d] to-[#3d1d6e]',
  },
  imlek: {
    morning: 'from-[#7a1010] via-[#d62a2a] to-[#ffc46b]',
    day: 'from-[#7f1d1d] via-[#d63131] to-[#ffcf7a]',
    evening: 'from-[#430a10] via-[#b31d2a] to-[#f9a23b]',
    night: 'from-[#160306] via-[#4c0a1f] to-[#93163a]',
  },
  ramadan: {
    morning: 'from-[#0b3a56] via-[#1f7390] to-[#ffe3a3]',
    day: 'from-[#0f3d5c] via-[#2a7fa0] to-[#fde9b0]',
    evening: 'from-[#2a0f5e] via-[#8f1f5a] to-[#f9b43b]',
    night: 'from-[#020617] via-[#0c2546] to-[#155e75]',
  },
  lebaran: {
    morning: 'from-[#064e3b] via-[#14a37a] to-[#ffe9a3]',
    day: 'from-[#065f46] via-[#16a67a] to-[#fdf0b5]',
    evening: 'from-[#33115e] via-[#b45309] to-[#fcd34d]',
    night: 'from-[#021f1a] via-[#064e3b] to-[#0f766e]',
  },
};

export const skyGradient = (period: SkyPeriod, theme: HolidayTheme | null) =>
  theme ? THEMED[theme][period] : BASE[period];

// Tema kartu sapaan Ringkasan: lokasi latar ganti tiap hari (tanggal WIB) dan
// tema hari raya (lib/season.ts) menimpa hiasannya. Murni dari tanggal → semua
// perangkat menampilkan latar yang sama di hari yang sama, tanpa simpan apa pun.
import type { Holiday } from '@/lib/season';
import type { SkyPeriod } from '../SkyScene';

export type Place = 'kota' | 'pantai' | 'sawah' | 'danau' | 'kereta';
export type HolidayTheme = 'natal' | 'tahunbaru' | 'imlek' | 'ramadan' | 'lebaran';

export const PLACES: Place[] = ['kota', 'pantai', 'sawah', 'danau', 'kereta'];
export const PLACE_LABEL: Record<Place, string> = {
  kota: 'Kota',
  pantai: 'Pantai',
  sawah: 'Sawah & gunung',
  danau: 'Danau',
  kereta: 'Rel kereta',
};

/** Nomor hari (WIB) sejak 1970 — ganti tepat tengah malam WIB. */
export const wibDayNumber = (now: Date) => Math.floor((now.getTime() + 7 * 3600_000) / 86400000);

/** Lokasi latar hari ini. Urutan berputar tiap hari, jadi dua hari berturut-turut tidak pernah sama. */
export const dailyPlace = (now: Date): Place => PLACES[wibDayNumber(now) % PLACES.length];

/** Hari raya yang punya pemandangan khusus; yang lain cukup aksesoris Leo + hiasan emoji. */
export const holidayTheme = (h: Holiday | null): HolidayTheme | null => {
  if (!h) return null;
  if (h.season === 'natal' || h.season === 'tahunbaru' || h.season === 'imlek') return h.season;
  if (h.season === 'lebaran') return h.name === 'Ramadan' ? 'ramadan' : 'lebaran';
  return null;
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

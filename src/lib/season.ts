// Tema musiman maskot Leo (Pengaturan → Tema musiman) = hari raya & tanggal
// merah Indonesia. Ditentukan dari tanggal WIB.
// - Tanggal tetap (Tahun Baru, Hari Buruh, Pancasila, HUT RI, Natal) & yang
//   dihitung (Jumat Agung/Paskah/Kenaikan, dari rumus Paskah) selalu tepat.
// - Hari raya berbasis kalender bulan (hijriah, Imlek, Nyepi, Waisak) dari
//   tabel LUNAR: 2026 & 2027 mengikuti SKB 3 Menteri; tahun berikutnya
//   PERKIRAAN — perbarui saat SKB terbit. Lewat tabel, Ramadan & Idul Fitri
//   dihitung dengan kalender hijriah tabular (meleset ±1 hari dari sidang
//   isbat) dan Imlek dari tabel IMLEK. Cukup untuk hiasan (rentang beberapa hari).
export type Season =
  | 'tahunbaru'
  | 'islami'
  | 'imlek'
  | 'nyepi'
  | 'lebaran'
  | 'wafat'
  | 'paskah'
  | 'buruh'
  | 'kenaikan'
  | 'waisak'
  | 'pancasila'
  | 'iduladha'
  | 'merdeka'
  | 'natal';

export const SEASON_INFO: Record<Season, { label: string; desc: string; deco: string[]; greeting: string }> = {
  tahunbaru: {
    label: 'Tahun Baru',
    desc: 'Leo pakai topi pesta, kartu Ringkasan dihiasi kembang api.',
    deco: ['🎆', '🥳', '🎉'],
    greeting: 'Selamat Tahun Baru! Semoga tahun ini dompetmu makin sehat 🎉',
  },
  islami: {
    label: 'Hari besar Islam',
    desc: 'Isra Mikraj, Tahun Baru Islam & Maulid Nabi: Leo pakai peci, kartu dihiasi bulan sabit.',
    deco: ['🌙', '⭐', '🕌'],
    greeting: '',
  },
  imlek: {
    label: 'Tahun Baru Imlek',
    desc: 'Leo pakai topi merah, kartu Ringkasan dihiasi lampion & angpao.',
    deco: ['🏮', '🧧', '🐉'],
    greeting: 'Gong Xi Fa Cai! Semoga rezekimu makin lancar 🧧',
  },
  nyepi: {
    label: 'Hari Raya Nyepi',
    desc: 'Leo pakai udeng, kartu Ringkasan tenang dengan lilin.',
    deco: ['🕯️', '🌑', '🙏'],
    greeting: 'Selamat Hari Raya Nyepi. Hari hening — pas buat istirahat dari belanja juga 🙏',
  },
  lebaran: {
    label: 'Ramadan & Idul Fitri',
    desc: 'Leo pakai peci, kartu Ringkasan berhias bulan sabit & ketupat.',
    deco: ['🌙', '✨', '🕌'],
    greeting: 'Selamat Hari Raya Idul Fitri! Mohon maaf lahir & batin 🙏',
  },
  wafat: {
    label: 'Wafat Yesus Kristus',
    desc: 'Jumat Agung: kartu Ringkasan tenang dengan salib & merpati, Leo tanpa aksesoris.',
    deco: ['✝️', '🕊️', '🌿'],
    greeting: 'Selamat memperingati Wafat Yesus Kristus. Damai menyertaimu 🕊️',
  },
  paskah: {
    label: 'Paskah',
    desc: 'Leo pakai bando telinga kelinci, kartu Ringkasan dihiasi telur Paskah.',
    deco: ['🥚', '🐣', '🌷'],
    greeting: 'Selamat Paskah! Semoga damai & sukacita menyertaimu 🐣',
  },
  buruh: {
    label: 'Hari Buruh',
    desc: 'Leo pakai helm proyek — hormat buat semua pekerja.',
    deco: ['🛠️', '⚙️', '💪'],
    greeting: 'Selamat Hari Buruh! Kerja kerasmu layak dihargai — jangan lupa sisihkan buat diri sendiri 💪',
  },
  kenaikan: {
    label: 'Kenaikan Yesus Kristus',
    desc: 'Leo berhias lingkar cahaya, kartu Ringkasan dihiasi awan & merpati.',
    deco: ['🕊️', '☁️', '✨'],
    greeting: 'Selamat memperingati Kenaikan Yesus Kristus 🕊️',
  },
  waisak: {
    label: 'Hari Raya Waisak',
    desc: 'Leo berhias teratai, kartu Ringkasan dihiasi lampion.',
    deco: ['🪷', '🏮', '✨'],
    greeting: 'Selamat Hari Raya Waisak. Semoga semua makhluk berbahagia 🪷',
  },
  pancasila: {
    label: 'Hari Lahir Pancasila',
    desc: 'Leo pakai ikat kepala merah putih, kartu Ringkasan dihiasi Garuda.',
    deco: ['🦅', '🇮🇩', '⭐'],
    greeting: 'Selamat Hari Lahir Pancasila! 🇮🇩',
  },
  iduladha: {
    label: 'Idul Adha',
    desc: 'Leo pakai peci, kartu Ringkasan dihiasi kambing & sapi.',
    deco: ['🐐', '🕌', '✨'],
    greeting: 'Selamat Hari Raya Idul Adha! Semoga ibadah kurbanmu diterima 🙏',
  },
  merdeka: {
    label: 'Bulan Kemerdekaan',
    desc: 'Agustus: Leo pakai ikat kepala merah putih, ada bendera kecil berkibar.',
    deco: ['🇮🇩', '🎉', '⭐'],
    greeting: 'Dirgahayu Republik Indonesia! Merdeka! 🇮🇩',
  },
  natal: {
    label: 'Natal',
    desc: 'Leo pakai topi Santa, kartu Ringkasan bersalju.',
    deco: ['❄️', '🎄', '✨'],
    greeting: 'Selamat Natal! Semoga damai Natal menyertaimu 🎄',
  },
};

// Ramadan (awal puasa) → hari ke-7 setelah Idul Fitri.
const LEBARAN: [string, string][] = [
  ['2026-02-18', '2026-03-28'],
  ['2027-02-08', '2027-03-17'],
  ['2028-01-28', '2028-03-05'],
  ['2029-01-16', '2029-02-22'],
];

type LunarKey = 'isra' | 'imlek' | 'nyepi' | 'fitri' | 'adha' | 'waisak' | 'hijri' | 'maulid';
const LUNAR: [LunarKey, string][] = [
  // 2026 — SKB 3 Menteri
  ['isra', '2026-01-16'],
  ['imlek', '2026-02-17'],
  ['nyepi', '2026-03-19'],
  ['fitri', '2026-03-20'],
  ['adha', '2026-05-27'],
  ['waisak', '2026-05-31'],
  ['hijri', '2026-06-16'],
  ['maulid', '2026-08-25'],
  // 2027 — SKB 3 Menteri
  ['isra', '2027-01-05'],
  ['imlek', '2027-02-06'],
  ['nyepi', '2027-03-08'],
  ['fitri', '2027-03-10'],
  ['adha', '2027-05-17'],
  ['waisak', '2027-05-20'],
  ['hijri', '2027-06-06'],
  ['maulid', '2027-08-15'],
  ['isra', '2027-12-26'],
  // 2028–2029 — perkiraan
  ['imlek', '2028-01-26'],
  ['fitri', '2028-02-27'],
  ['nyepi', '2028-03-26'],
  ['adha', '2028-05-05'],
  ['waisak', '2028-05-09'],
  ['hijri', '2028-05-25'],
  ['maulid', '2028-08-03'],
  ['isra', '2028-12-14'],
  ['imlek', '2029-02-13'],
  ['fitri', '2029-02-15'],
  ['nyepi', '2029-03-15'],
  ['adha', '2029-04-24'],
  ['hijri', '2029-05-14'],
  ['waisak', '2029-05-27'],
  ['maulid', '2029-07-24'],
  // Imlek 2030–2036 (tanggal Tahun Baru Imlek, astronomis — tidak bergantung SKB).
  ['imlek', '2030-02-03'],
  ['imlek', '2031-01-23'],
  ['imlek', '2032-02-11'],
  ['imlek', '2033-01-31'],
  ['imlek', '2034-02-19'],
  ['imlek', '2035-02-08'],
  ['imlek', '2036-01-28'],
];

// Kalender hijriah tabular (aritmetika 30 tahun) → tanggal Masehi "YYYY-MM-DD".
// Dipakai hanya untuk tahun di luar tabel; Indonesia (isbat/hisab) bisa beda ±1 hari.
const hijriToYmd = (hy: number, hm: number, hd: number) => {
  const jdn = hd + Math.ceil(29.5 * (hm - 1)) + (hy - 1) * 354 + Math.floor((3 + 11 * hy) / 30) + 1948439;
  return new Date((jdn - 2440588) * 86400000).toISOString().slice(0, 10);
};
/** Rentang Ramadan (1 Ramadan s.d. H+7 Idul Fitri) & tanggal Idul Fitri yang jatuh di tahun Masehi `y`. */
const tabularLebaran = (y: number) => {
  const out: { start: string; fitri: string; end: string }[] = [];
  const base = Math.floor(((y - 622) * 33) / 32);
  for (let hy = base - 1; hy <= base + 2; hy++) {
    const fitri = hijriToYmd(hy, 10, 1);
    if (fitri.slice(0, 4) === String(y)) out.push({ start: hijriToYmd(hy, 9, 1), fitri, end: addDays(fitri, 7) });
  }
  return out;
};
const LAST_TABLE_YEAR = 2029;
const lebaranRanges = (y: number) =>
  y <= LAST_TABLE_YEAR
    ? LEBARAN.map(([a, b]) => ({ start: a, end: b, fitri: LUNAR.find(([k, d]) => k === 'fitri' && d.slice(0, 4) === a.slice(0, 4) && d <= b)?.[1] ?? b }))
    : [y - 1, y, y + 1].flatMap(tabularLebaran);
const LUNAR_NAME: Record<LunarKey, string> = {
  isra: 'Isra Mikraj',
  imlek: 'Tahun Baru Imlek',
  nyepi: 'Hari Raya Nyepi',
  fitri: 'Idul Fitri',
  adha: 'Idul Adha',
  waisak: 'Hari Raya Waisak',
  hijri: 'Tahun Baru Islam',
  maulid: 'Maulid Nabi Muhammad SAW',
};
const LUNAR_SEASON: Record<LunarKey, Season> = {
  isra: 'islami',
  imlek: 'imlek',
  nyepi: 'nyepi',
  fitri: 'lebaran',
  adha: 'iduladha',
  waisak: 'waisak',
  hijri: 'islami',
  maulid: 'islami',
};

const pad = (n: number) => String(n).padStart(2, '0');
const addDays = (ymd: string, d: number) => {
  const [y, m, day] = ymd.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, day + d));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
};
// Minggu Paskah (algoritma Meeus/Jones/Butcher, kalender Gregorian).
const easter = (y: number) => {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4;
  const f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31),
    day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${pad(month)}-${pad(day)}`;
};

/** Satu tema per tanggal merah (+ Ramadan). Dipakai pemandangan kartu sapaan. */
export type HolidayKey =
  | 'tahunbaru'
  | 'isra'
  | 'imlek'
  | 'nyepi'
  | 'ramadan'
  | 'idulfitri'
  | 'wafat'
  | 'paskah'
  | 'buruh'
  | 'kenaikan'
  | 'iduladha'
  | 'waisak'
  | 'pancasila'
  | 'hijri'
  | 'merdeka'
  | 'maulid'
  | 'natal';

export type Holiday = { key: HolidayKey; season: Season; name: string; isDay: boolean };

type Event = { key: HolidayKey; season: Season; name: string; days: string[]; from: string; to: string };
const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000);

// Tema tampil mulai H-7 dan hilang setelah H+2 (hari H terakhir untuk hari raya 2 hari).
const BEFORE = 7;
const AFTER = 2;
const LUNAR_KEY: Record<LunarKey, HolidayKey> = {
  isra: 'isra',
  imlek: 'imlek',
  nyepi: 'nyepi',
  fitri: 'idulfitri',
  adha: 'iduladha',
  waisak: 'waisak',
  hijri: 'hijri',
  maulid: 'maulid',
};

const eventsFor = (y: number): Event[] => {
  const ev: Event[] = [];
  const push = (key: HolidayKey, season: Season, name: string, days: string[]) =>
    ev.push({ key, season, name, days, from: addDays(days[0], -BEFORE), to: addDays(days[days.length - 1], AFTER) });
  const fitriDates: string[] = [];
  for (const [key, date] of LUNAR) {
    if (Math.abs(Number(date.slice(0, 4)) - y) > 1) continue;
    if (key === 'fitri') fitriDates.push(date);
    else push(LUNAR_KEY[key], LUNAR_SEASON[key], LUNAR_NAME[key], [date]);
  }
  if (y > LAST_TABLE_YEAR) for (const r of lebaranRanges(y)) fitriDates.push(r.fitri);
  // Idul Fitri lebih dulu: hari H-nya menang kalau bentrok (mis. Nyepi 2026 sehari sebelumnya).
  for (const d of fitriDates) ev.unshift({ key: 'idulfitri', season: 'lebaran', name: 'Idul Fitri', days: [d, addDays(d, 1)], from: addDays(d, -BEFORE), to: addDays(d, 1 + AFTER) });
  for (const yy of [y - 1, y]) {
    const es = easter(yy);
    push('wafat', 'wafat', 'Wafat Yesus Kristus', [addDays(es, -2)]);
    push('paskah', 'paskah', 'Paskah', [es]);
    push('kenaikan', 'kenaikan', 'Kenaikan Yesus Kristus', [addDays(es, 39)]);
    push('tahunbaru', 'tahunbaru', 'Tahun Baru', [`${yy + 1}-01-01`]);
    push('buruh', 'buruh', 'Hari Buruh', [`${yy}-05-01`]);
    push('pancasila', 'pancasila', 'Hari Lahir Pancasila', [`${yy}-06-01`]);
    push('merdeka', 'merdeka', 'HUT Kemerdekaan RI', [`${yy}-08-17`]);
    push('natal', 'natal', 'Natal', [`${yy}-12-25`]);
  }
  return ev;
};

/** Hari raya yang sedang berlangsung (atau sebentar lagi) menurut tanggal WIB. */
export function currentHoliday(now = new Date()): Holiday | null {
  const wib = new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
  const y = Number(wib.slice(0, 4));
  const events = eventsFor(y);

  // 1) Hari H selalu menang (urutan daftar = prioritas: Idul Fitri lebih dulu).
  const today = events.find((e) => e.days.includes(wib));
  if (today) return { key: today.key, season: today.season, name: today.name, isDay: true };
  // 2) Dalam rentang H-7..H+2 → yang hari H-nya paling dekat (seri: yang lebih dulu di daftar).
  const near = events
    .filter((e) => wib >= e.from && wib <= e.to)
    .map((e) => ({ e, dist: Math.min(...e.days.map((d) => Math.abs(daysBetween(d, wib)))) }))
    .sort((a, b) => a.dist - b.dist)[0];
  if (near) return { key: near.e.key, season: near.e.season, name: near.e.name, isDay: false };
  // 3) Sisa bulan puasa (di luar rentang hari raya lain) = tema Ramadan.
  const ramadan = lebaranRanges(y).find((r) => wib >= r.start && wib < r.fitri);
  if (ramadan) return { key: 'ramadan', season: 'lebaran', name: 'Ramadan', isDay: false };
  return null;
}

// ── Shio (Imlek) ──────────────────────────────────────────────────────────
export type Zodiac =
  | 'tikus'
  | 'kerbau'
  | 'macan'
  | 'kelinci'
  | 'naga'
  | 'ular'
  | 'kuda'
  | 'kambing'
  | 'monyet'
  | 'ayam'
  | 'anjing'
  | 'babi';
export const ZODIAC: Zodiac[] = ['tikus', 'kerbau', 'macan', 'kelinci', 'naga', 'ular', 'kuda', 'kambing', 'monyet', 'ayam', 'anjing', 'babi'];
export const ZODIAC_LABEL: Record<Zodiac, string> = {
  tikus: 'Tikus',
  kerbau: 'Kerbau',
  macan: 'Macan',
  kelinci: 'Kelinci',
  naga: 'Naga',
  ular: 'Ular',
  kuda: 'Kuda',
  kambing: 'Kambing',
  monyet: 'Monyet',
  ayam: 'Ayam',
  anjing: 'Anjing',
  babi: 'Babi',
};
/** Shio tahun Imlek yang berlaku pada tanggal itu (pergantian di hari Imlek, bukan 1 Januari). */
export function zodiacFor(now = new Date()): Zodiac {
  const wib = new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
  const y = Number(wib.slice(0, 4));
  const imlek = LUNAR.find(([k, d]) => k === 'imlek' && d.slice(0, 4) === String(y))?.[1] ?? `${y}-02-05`;
  const lunarYear = wib >= imlek ? y : y - 1;
  return ZODIAC[(((lunarYear - 4) % 12) + 12) % 12];
}

export function currentSeason(now = new Date()): Season | null {
  return currentHoliday(now)?.season ?? null;
}

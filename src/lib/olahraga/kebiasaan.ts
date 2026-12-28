// Olahragaku › Kebiasaan (habit tracker ala lembar "Habit Tracker" bulanan). Dipakai web, app HP, dan Worker.
// Satu kebiasaan = cek (ya/tidak) atau angka dengan target harian (mis. jalan 3.000 langkah). Target bulanan =
// berapa hari dalam sebulan kebiasaan itu mau dicapai (kolom GOALS). Semua hitungan di sini, tanpa AI.

export type HabitKind = 'cek' | 'angka';

export type Habit = {
  id: string;
  name: string;
  emoji: string;
  kind: HabitKind;
  target: number | null; // 'angka' saja
  unit: string | null; // 'angka' saja
  goalDays: number; // 1..31, dipotong ke jumlah hari bulan itu
  sort: number;
};

export type HabitLog = { habitId: string; date: string; value: number };

export const HABIT_MAX = 30;
export const HABIT_LOG_BACK_DAYS = 62; // tanggal paling lama yang masih boleh diubah (≈ bulan ini + bulan lalu)

const str = (v: unknown, max: number) =>
  typeof v === 'string'
    ? v
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, max)
    : '';

/** Bersihkan input kebiasaan (klien & Worker). null = tidak valid. */
export function sanitizeHabit(raw: unknown): Omit<Habit, 'id' | 'sort'> | null {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const name = str(r.name, 40);
  if (!name) return null;
  const emoji = str(r.emoji, 8) || '✅';
  const kind: HabitKind = r.kind === 'angka' ? 'angka' : 'cek';
  const goalRaw = Number(r.goalDays ?? r.goal_days);
  const goalDays = Number.isInteger(goalRaw) && goalRaw >= 1 && goalRaw <= 31 ? goalRaw : 30;
  if (kind === 'cek') return { name, emoji, kind, target: null, unit: null, goalDays };
  const t = Number(r.target);
  if (!Number.isFinite(t) || t <= 0 || t > 1_000_000) return null;
  return { name, emoji, kind, target: Math.round(t * 100) / 100, unit: str(r.unit, 16) || null, goalDays };
}

/** Nilai catatan harian: cek → 0/1, angka → 0..1 juta (2 desimal). null = tidak valid. */
export function sanitizeHabitValue(kind: HabitKind, v: unknown): number | null {
  const n = typeof v === 'boolean' ? (v ? 1 : 0) : Number(v);
  if (!Number.isFinite(n) || n < 0) return null;
  if (kind === 'cek') return n >= 1 ? 1 : 0;
  return n > 1_000_000 ? null : Math.round(n * 100) / 100;
}

export const habitDone = (h: Pick<Habit, 'kind' | 'target'>, value: number | undefined) =>
  value !== undefined && (h.kind === 'cek' ? value >= 1 : value >= (h.target ?? Infinity));

// Contoh siap pakai (diambil dari kebiasaan sehat yang umum; user bebas ubah angkanya).
export const HABIT_TEMPLATES: Omit<Habit, 'id' | 'sort'>[] = [
  { name: 'Jalan kaki', emoji: '🚶', kind: 'angka', target: 3000, unit: 'langkah', goalDays: 27 },
  { name: 'Minum air putih', emoji: '💧', kind: 'angka', target: 8, unit: 'gelas', goalDays: 30 },
  { name: 'Tidur cukup', emoji: '😴', kind: 'angka', target: 7, unit: 'jam', goalDays: 27 },
  { name: 'Olahraga / gym', emoji: '🏋️', kind: 'angka', target: 30, unit: 'menit', goalDays: 16 },
  { name: 'Bangun pagi', emoji: '🌅', kind: 'cek', target: null, unit: null, goalDays: 25 },
  { name: 'Makan sehat', emoji: '🥗', kind: 'cek', target: null, unit: null, goalDays: 25 },
  { name: 'Makan sayur & buah', emoji: '🥕', kind: 'cek', target: null, unit: null, goalDays: 28 },
  { name: 'Intermittent fasting', emoji: '⏱️', kind: 'cek', target: null, unit: null, goalDays: 20 },
  { name: 'Tanpa gula tambahan', emoji: '🚫', kind: 'cek', target: null, unit: null, goalDays: 20 },
  { name: 'Peregangan', emoji: '🧘', kind: 'angka', target: 10, unit: 'menit', goalDays: 25 },
  { name: 'Timbang badan', emoji: '⚖️', kind: 'cek', target: null, unit: null, goalDays: 8 },
  { name: 'Tidak merokok', emoji: '🚭', kind: 'cek', target: null, unit: null, goalDays: 30 },
  { name: 'Kurangi scroll medsos', emoji: '📵', kind: 'cek', target: null, unit: null, goalDays: 25 },
];

// ── Tanggal (string YYYY-MM-DD, tanpa zona waktu) ───────────────────────────────
export const daysInMonth = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
export const monthDates = (month: string) =>
  Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
export const shiftMonth = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};
export const shiftDay = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Minggu

// ── Statistik bulanan (padanan kolom SELESAI/TERSISA/TARGET, progres mingguan, Top 10) ──
export type HabitStat = {
  habit: Habit;
  goal: number; // goalDays dipotong ke jumlah hari bulan
  done: number;
  left: number;
  pct: number; // 0..100 terhadap goal
  streak: number; // hari beruntun sampai hari ini (atau kemarin kalau hari ini belum)
  best: number; // streak terpanjang di bulan ini
};

export type MonthStats = {
  dates: string[];
  perHabit: HabitStat[];
  done: number;
  target: number;
  left: number;
  pct: number;
  daily: { date: string; done: number; pct: number }[]; // % kebiasaan selesai per hari
  weeks: { label: string; done: number; target: number; pct: number }[]; // minggu ke-1..5 (tgl 1–7, 8–14, …)
  top: HabitStat[];
};

export function logMap(logs: HabitLog[]) {
  const m = new Map<string, number>();
  for (const l of logs) m.set(`${l.habitId}|${l.date}`, l.value);
  return m;
}

export function streakOf(h: Habit, map: Map<string, number>, today: string) {
  let d = habitDone(h, map.get(`${h.id}|${today}`)) ? today : shiftDay(today, -1);
  let n = 0;
  while (n < 400 && habitDone(h, map.get(`${h.id}|${d}`))) {
    n++;
    d = shiftDay(d, -1);
  }
  return n;
}

export function monthStats(habits: Habit[], logs: HabitLog[], month: string, today: string): MonthStats {
  const dates = monthDates(month);
  const map = logMap(logs);
  const perHabit: HabitStat[] = habits.map((h) => {
    let done = 0;
    let run = 0;
    let best = 0;
    for (const d of dates) {
      if (habitDone(h, map.get(`${h.id}|${d}`))) {
        done++;
        run++;
        best = Math.max(best, run);
      } else run = 0;
    }
    const goal = Math.min(h.goalDays, dates.length);
    return {
      habit: h,
      goal,
      done,
      left: Math.max(0, goal - done),
      pct: goal ? Math.min(100, Math.round((done / goal) * 100)) : 0,
      streak: streakOf(h, map, today),
      best,
    };
  });
  const done = perHabit.reduce((s, x) => s + Math.min(x.done, x.goal), 0);
  const target = perHabit.reduce((s, x) => s + x.goal, 0);
  const daily = dates.map((date) => {
    const n = habits.filter((h) => habitDone(h, map.get(`${h.id}|${date}`))).length;
    return { date, done: n, pct: habits.length ? Math.round((n / habits.length) * 100) : 0 };
  });
  const weeks = [0, 1, 2, 3, 4]
    .map((w) => {
      const slice = daily.slice(w * 7, w * 7 + 7);
      const t = slice.length * habits.length;
      const dn = slice.reduce((s, x) => s + x.done, 0);
      return { label: `Minggu ke-${w + 1}`, done: dn, target: t, pct: t ? Math.round((dn / t) * 100) : 0 };
    })
    .filter((w) => w.target > 0);
  const top = [...perHabit]
    .filter((x) => x.done > 0)
    .sort((a, b) => b.done - a.done || b.pct - a.pct)
    .slice(0, 10);
  return {
    dates,
    perHabit,
    done,
    target,
    left: Math.max(0, target - done),
    pct: target ? Math.round((done / target) * 100) : 0,
    daily,
    weeks,
    top,
  };
}

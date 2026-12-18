'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Flame, Pencil, Plus, Trophy } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { archiveHabit, createHabit, loadHabits, logHabit, updateHabit, type HabitData } from '@/lib/olahraga/api';
import {
  HABIT_LOG_BACK_DAYS,
  HABIT_MAX,
  HABIT_TEMPLATES,
  habitDone,
  logMap,
  monthStats,
  sanitizeHabit,
  shiftDay,
  shiftMonth,
  weekdayOf,
  type Habit,
  type HabitKind,
} from '@/lib/olahraga/kebiasaan';
import { cn } from '@/lib/utils';

// Tab Kebiasaan: habit tracker bulanan (ala lembar Habit Tracker) — centang harian, target harian berangka
// (mis. jalan 3.000 langkah), target hari per bulan, tabel bulan, grafik harian, progres mingguan, Top 10.

const card = 'rounded-[24px] bg-white p-5 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800';
const input =
  'h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 fs-15 font-semibold text-slate-900 outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const fmt = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 2 });
const BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const HARI1 = ['M', 'S', 'S', 'R', 'K', 'J', 'S']; // Minggu..Sabtu
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const namaBulan = (m: string) => `${BULAN[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const tgl = (d: string) =>
  `${HARI[weekdayOf(d)]}, ${Number(d.slice(8))} ${BULAN[Number(d.slice(5, 7)) - 1].slice(0, 3)}`;

type View = 'hari' | 'bulan' | 'ringkasan';
type Draft = { name: string; emoji: string; kind: HabitKind; target: string; unit: string; goalDays: string };
const emptyDraft: Draft = { name: '', emoji: '✅', kind: 'cek', target: '', unit: '', goalDays: '30' };

export function KebiasaanView({ onToast }: { onToast: (m: string) => void }) {
  const [data, setData] = useState<HabitData | null>(null);
  const [failed, setFailed] = useState(false);
  const [month, setMonth] = useState<string | null>(null);
  const [view, setView] = useState<View>('hari');
  const [day, setDay] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ habit: Habit | null } | null>(null);
  const [angka, setAngka] = useState<{ habit: Habit; date: string } | null>(null);

  const load = useCallback(async (m?: string) => {
    try {
      const d = await loadHabits(m);
      setData(d);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    let alive = true;
    void loadHabits()
      .then((d) => alive && setData(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  const today = data?.today ?? '';
  const shown = month ?? data?.month ?? '';
  const selDay = day ?? today;
  const map = useMemo(() => logMap(data?.logs ?? []), [data]);
  const stats = useMemo(
    () => (data && shown ? monthStats(data.habits, data.logs, shown, today) : null),
    [data, shown, today],
  );
  const minDate = today ? shiftDay(today, -HABIT_LOG_BACK_DAYS) : '';
  const editable = (d: string) => Boolean(today) && d <= today && d >= minDate;

  const gantiBulan = (n: number) => {
    const m = shiftMonth(shown, n);
    if (m > today.slice(0, 7)) return;
    setMonth(m);
    void load(m);
  };

  const setValue = async (h: Habit, date: string, value: number) => {
    if (!data || !editable(date)) return;
    const prev = data.logs;
    const next = prev.filter((l) => !(l.habitId === h.id && l.date === date));
    if (value > 0) next.push({ habitId: h.id, date, value });
    setData({ ...data, logs: next });
    try {
      await logHabit(h.id, date, value);
    } catch (e) {
      setData((d) => (d ? { ...d, logs: prev } : d));
      onToast(e instanceof Error ? e.message : 'Gagal menyimpan.');
    }
  };
  const tap = (h: Habit, date: string) => {
    if (!editable(date)) return;
    if (h.kind === 'angka') setAngka({ habit: h, date });
    else void setValue(h, date, habitDone(h, map.get(`${h.id}|${date}`)) ? 0 : 1);
  };

  if (failed && !data) {
    return (
      <div className={cn(card, 'text-center')}>
        <p className="fs-14 text-slate-500 dark:text-slate-400">Kebiasaan gagal dimuat. Cek koneksi lalu coba lagi.</p>
        <button
          type="button"
          onClick={() => load(month ?? undefined)}
          className="mt-3 rounded-full bg-slate-950 px-5 py-2.5 fs-13 font-bold text-white dark:bg-white dark:text-slate-900"
        >
          Coba lagi
        </button>
      </div>
    );
  }
  if (!data || !stats) {
    return (
      <div className="flex justify-center py-20">
        <span
          className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-500"
          aria-label="Memuat"
        />
      </div>
    );
  }
  if (!data.ready) {
    return (
      <div className={cn(card, 'text-center')}>
        <p className="fsh-18 font-extrabold text-slate-900 dark:text-white">Kebiasaan sedang disiapkan</p>
        <p className="mt-1 fs-13 text-slate-500 dark:text-slate-400">
          Fitur ini menunggu pembaruan database. Bagian Olahragaku lain tetap bisa dipakai seperti biasa.
        </p>
      </div>
    );
  }

  const habits = data.habits;
  const statOf = new Map(stats.perHabit.map((s) => [s.habit.id, s]));
  const days7 = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6));

  return (
    <div className="space-y-4">
      {/* Ringkasan bulan: padanan SELESAI / TERSISA / TARGET */}
      <section className="overflow-hidden rounded-[28px] bg-gradient-to-br from-emerald-400 to-lime-300 p-5 text-slate-950 shadow-sm">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => gantiBulan(-1)}
            aria-label="Bulan sebelumnya"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/40 hover:bg-white/60"
          >
            <ChevronLeft size={18} />
          </button>
          <p className="fs-15 font-black">{namaBulan(shown)}</p>
          <button
            type="button"
            onClick={() => gantiBulan(1)}
            disabled={shown >= today.slice(0, 7)}
            aria-label="Bulan berikutnya"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/40 hover:bg-white/60 disabled:opacity-30"
          >
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="mt-4 flex items-center gap-5">
          <Donut pct={stats.pct} />
          <div className="grid flex-1 grid-cols-3 gap-2 text-center">
            {[
              ['Selesai', stats.done],
              ['Tersisa', stats.left],
              ['Target', stats.target],
            ].map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-white/45 px-2 py-2.5">
                <p className="fsh-20 font-black leading-none">{fmt(v as number)}</p>
                <p className="mt-1 fs-11 font-bold uppercase tracking-wide opacity-70">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="flex rounded-full bg-slate-100 p-1 dark:bg-slate-900" role="tablist">
        {(
          [
            ['hari', 'Hari ini'],
            ['bulan', 'Tabel bulan'],
            ['ringkasan', 'Ringkasan'],
          ] as const
        ).map(([id, l]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={cn(
              'h-10 flex-1 rounded-full fs-13 font-bold transition',
              view === id
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 dark:text-slate-400',
            )}
          >
            {l}
          </button>
        ))}
      </div>

      {habits.length === 0 ? (
        <div className={cn(card, 'text-center')}>
          <p className="fsh-18 font-extrabold text-slate-900 dark:text-white">Mulai dari satu kebiasaan kecil</p>
          <p className="mx-auto mt-1 max-w-md fs-13 text-slate-500 dark:text-slate-400">
            Misalnya jalan 3.000 langkah sehari atau minum 8 gelas air. Centang tiap hari, lalu lihat progresmu sebulan.
          </p>
          <button
            type="button"
            onClick={() => setEdit({ habit: null })}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 fs-13 font-bold text-white dark:bg-white dark:text-slate-900"
          >
            <Plus size={16} /> Tambah kebiasaan
          </button>
        </div>
      ) : view === 'hari' ? (
        <>
          <div className="flex gap-1.5">
            {days7.map((d) => {
              const n = habits.filter((h) => habitDone(h, map.get(`${h.id}|${d}`))).length;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDay(d)}
                  className={cn(
                    'flex min-w-0 flex-1 flex-col items-center rounded-2xl px-1 py-2 ring-1 transition',
                    d === selDay
                      ? 'bg-slate-950 text-white ring-slate-950 dark:bg-white dark:text-slate-900 dark:ring-white'
                      : d === today
                        ? 'bg-white text-emerald-700 ring-emerald-400 dark:bg-slate-900 dark:text-emerald-400'
                        : 'bg-white text-slate-600 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800',
                  )}
                  aria-label={d === today ? 'Hari ini' : tgl(d)}
                >
                  <span className="fs-10 font-bold uppercase opacity-70">{HARI[weekdayOf(d)]}</span>
                  <span className="fsh-18 font-black">{Number(d.slice(8))}</span>
                  <span className="fs-10 font-bold opacity-70">
                    {n}/{habits.length}
                  </span>
                </button>
              );
            })}
          </div>
          <ul className="space-y-2.5">
            {habits.map((h) => {
              const v = map.get(`${h.id}|${selDay}`);
              const done = habitDone(h, v);
              const s = statOf.get(h.id);
              const pct = h.kind === 'angka' && h.target ? Math.min(100, ((v ?? 0) / h.target) * 100) : 0;
              return (
                <li key={h.id} className={cn(card, 'flex items-center gap-3 p-4')}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 fsh-22 dark:bg-emerald-500/10">
                    {h.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate fs-15 font-bold text-slate-900 dark:text-white">{h.name}</p>
                      <button
                        type="button"
                        onClick={() => setEdit({ habit: h })}
                        aria-label={`Ubah ${h.name}`}
                        className="shrink-0 rounded-full p-1 text-slate-300 hover:text-slate-600 dark:text-slate-600"
                      >
                        <Pencil size={13} />
                      </button>
                    </div>
                    <p className="flex flex-wrap items-center gap-x-2 fs-12 text-slate-500 dark:text-slate-400">
                      {h.kind === 'angka' ? (
                        <span>
                          {fmt(v ?? 0)} / {fmt(h.target ?? 0)} {h.unit}
                        </span>
                      ) : null}
                      {s ? (
                        <span>
                          {s.done}/{s.goal} hari
                        </span>
                      ) : null}
                      {s && s.streak > 1 ? (
                        <span className="inline-flex items-center gap-0.5 font-bold text-orange-500">
                          <Flame size={12} /> {s.streak} hari
                        </span>
                      ) : null}
                    </p>
                    {h.kind === 'angka' ? (
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div className="h-full rounded-full bg-emerald-400" style={{ width: `${pct}%` }} />
                      </div>
                    ) : null}
                  </div>
                  {h.kind === 'angka' && !done ? (
                    <button
                      type="button"
                      onClick={() => tap(h, selDay)}
                      aria-label={`Isi ${h.name}`}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-950 text-white dark:bg-white dark:text-slate-900"
                    >
                      <Plus size={20} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => tap(h, selDay)}
                      aria-label={done ? `Batalkan ${h.name}` : `Centang ${h.name}`}
                      aria-pressed={done}
                      className={cn(
                        'flex h-12 w-12 shrink-0 items-center justify-center rounded-full ring-2 transition active:scale-95',
                        done
                          ? 'bg-emerald-500 text-white ring-emerald-500'
                          : 'text-slate-300 ring-slate-200 dark:text-slate-600 dark:ring-slate-700',
                      )}
                    >
                      <Check size={22} strokeWidth={3} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {habits.length < HABIT_MAX ? (
            <button
              type="button"
              onClick={() => setEdit({ habit: null })}
              className="flex w-full items-center justify-center gap-2 rounded-[24px] border-2 border-dashed border-slate-200 py-4 fs-13 font-bold text-slate-500 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-400"
            >
              <Plus size={16} /> Tambah kebiasaan
            </button>
          ) : null}
        </>
      ) : view === 'bulan' ? (
        <Tabel
          habits={habits}
          dates={stats.dates}
          map={map}
          statOf={statOf}
          daily={stats.daily}
          today={today}
          editable={editable}
          onTap={tap}
        />
      ) : (
        <Ringkasan stats={stats} today={today} />
      )}

      <p className="text-center fs-11 text-slate-400">
        Langkah kaki diisi manual (salin dari Google Fit, Samsung Health, atau jam pintarmu). Tanggal yang sudah lewat
        masih bisa diubah sampai {HABIT_LOG_BACK_DAYS} hari ke belakang.
      </p>

      <AngkaSheet
        state={angka}
        value={angka ? map.get(`${angka.habit.id}|${angka.date}`) : undefined}
        onClose={() => setAngka(null)}
        onSave={async (v) => {
          if (!angka) return;
          const a = angka;
          setAngka(null);
          await setValue(a.habit, a.date, v);
        }}
      />
      <HabitSheet
        state={edit}
        existing={habits}
        onClose={() => setEdit(null)}
        onSaved={async (m) => {
          setEdit(null);
          onToast(m);
          await load(shown);
        }}
        onToast={onToast}
      />
    </div>
  );
}

function Donut({ pct }: { pct: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[76px] w-[76px] shrink-0">
      <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90">
        <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="9" />
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke="#0f172a"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${(Math.min(100, pct) / 100) * c} ${c}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center fs-15 font-black">{pct}%</span>
    </div>
  );
}

function Tabel({
  habits,
  dates,
  map,
  statOf,
  daily,
  today,
  editable,
  onTap,
}: {
  habits: Habit[];
  dates: string[];
  map: Map<string, number>;
  statOf: Map<string, { done: number; goal: number; pct: number }>;
  daily: { date: string; pct: number }[];
  today: string;
  editable: (d: string) => boolean;
  onTap: (h: Habit, d: string) => void;
}) {
  return (
    <div className={cn(card, 'p-0')}>
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-0 fs-11">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-white px-3 py-2 text-left font-bold text-slate-500 dark:bg-slate-900">
                Kebiasaan
              </th>
              {dates.map((d) => (
                <th
                  key={d}
                  className={cn(
                    'min-w-[30px] px-0.5 py-2 text-center font-bold',
                    d === today ? 'text-emerald-600' : 'text-slate-400',
                  )}
                >
                  <span className="block">{HARI1[weekdayOf(d)]}</span>
                  <span className="block text-slate-700 dark:text-slate-200">{Number(d.slice(8))}</span>
                </th>
              ))}
              <th className="px-3 py-2 text-right font-bold text-slate-500">Hasil</th>
            </tr>
          </thead>
          <tbody>
            {habits.map((h) => {
              const s = statOf.get(h.id);
              return (
                <tr key={h.id}>
                  <td className="sticky left-0 z-10 max-w-[140px] border-t border-slate-100 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900">
                    <p className="truncate fs-12 font-bold text-slate-800 dark:text-slate-100">
                      {h.emoji} {h.name}
                    </p>
                    <p className="text-slate-400">target {s?.goal ?? h.goalDays} hari</p>
                  </td>
                  {dates.map((d) => {
                    const v = map.get(`${h.id}|${d}`);
                    const done = habitDone(h, v);
                    const part = !done && v !== undefined && v > 0;
                    const ok = editable(d);
                    return (
                      <td key={d} className="border-t border-slate-100 px-0.5 py-1.5 text-center dark:border-slate-800">
                        <button
                          type="button"
                          disabled={!ok}
                          onClick={() => onTap(h, d)}
                          aria-label={`${h.name} ${d}${done ? ' selesai' : ''}`}
                          className={cn(
                            'flex h-6 w-6 items-center justify-center rounded-md ring-1 transition',
                            done
                              ? 'bg-emerald-500 text-white ring-emerald-500'
                              : part
                                ? 'bg-emerald-100 ring-emerald-300 dark:bg-emerald-500/20'
                                : 'ring-slate-200 dark:ring-slate-700',
                            !ok && 'opacity-30',
                          )}
                        >
                          {done ? <Check size={13} strokeWidth={3} /> : null}
                        </button>
                      </td>
                    );
                  })}
                  <td className="border-t border-slate-100 px-3 py-1.5 text-right dark:border-slate-800">
                    <p className="font-black text-slate-900 dark:text-white">
                      {s?.done ?? 0}/{s?.goal ?? 0}
                    </p>
                    <p className="text-slate-400">{s?.pct ?? 0}%</p>
                  </td>
                </tr>
              );
            })}
            <tr>
              <td className="sticky left-0 z-10 border-t border-slate-200 bg-white px-3 py-2 font-bold text-slate-500 dark:border-slate-700 dark:bg-slate-900">
                Progres harian
              </td>
              {daily.map((x) => (
                <td
                  key={x.date}
                  className="border-t border-slate-200 px-0.5 py-2 text-center font-bold text-slate-500 dark:border-slate-700"
                >
                  {x.date <= today ? `${x.pct}` : ''}
                </td>
              ))}
              <td className="border-t border-slate-200 px-3 py-2 text-right text-slate-400 dark:border-slate-700">%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Ringkasan({ stats, today }: { stats: ReturnType<typeof monthStats>; today: string }) {
  const pts = stats.daily.filter((d) => d.date <= today);
  const W = 600;
  const H = 180;
  const pad = 24;
  const n = stats.daily.length;
  const x = (i: number) => pad + (i / Math.max(1, n - 1)) * (W - pad * 2);
  const y = (p: number) => pad + ((100 - p) / 100) * (H - pad * 2);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.pct).toFixed(1)}`).join(' ');
  const area = pts.length ? `${line} L${x(pts.length - 1).toFixed(1)},${y(0)} L${x(0)},${y(0)} Z` : '';
  return (
    <div className="space-y-4">
      <section className={card}>
        <p className="fs-12 font-bold uppercase tracking-wide text-slate-500">Progres harian</p>
        {pts.length ? (
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-auto w-full" role="img" aria-label="Grafik progres harian">
            {[0, 50, 100].map((g) => (
              <g key={g}>
                <line x1={pad} x2={W - pad} y1={y(g)} y2={y(g)} className="stroke-slate-100 dark:stroke-slate-800" />
                <text x={pad - 4} y={y(g) + 4} textAnchor="end" fontSize={10} className="fill-slate-400">
                  {g}
                </text>
              </g>
            ))}
            <path d={area} className="fill-emerald-400/25" />
            <path d={line} fill="none" className="stroke-emerald-500" strokeWidth={3} strokeLinejoin="round" />
            <text x={pad} y={H - 4} fontSize={11} className="fill-slate-400">
              1
            </text>
            <text x={W - pad} y={H - 4} textAnchor="end" fontSize={11} className="fill-slate-400">
              {n}
            </text>
          </svg>
        ) : (
          <p className="py-8 text-center fs-13 text-slate-500">Bulan ini belum dimulai.</p>
        )}
      </section>

      <section className={card}>
        <p className="fs-12 font-bold uppercase tracking-wide text-slate-500">Progres mingguan</p>
        <div className="mt-3 space-y-2.5">
          {stats.weeks.map((w) => (
            <div key={w.label}>
              <div className="flex justify-between fs-12">
                <span className="font-bold text-slate-700 dark:text-slate-200">{w.label}</span>
                <span className="text-slate-500">
                  {w.done}/{w.target} · {w.pct}%
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full rounded-full bg-emerald-400" style={{ width: `${w.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className={card}>
          <p className="flex items-center gap-1.5 fs-12 font-bold uppercase tracking-wide text-slate-500">
            <Trophy size={14} /> Top 10 kebiasaan
          </p>
          {stats.top.length ? (
            <ol className="mt-3 space-y-1.5">
              {stats.top.map((s, i) => (
                <li key={s.habit.id} className="flex items-center gap-3 fs-13">
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full fs-11 font-black',
                      i < 3 ? 'bg-amber-300 text-amber-950' : 'bg-slate-100 text-slate-500 dark:bg-slate-800',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold text-slate-800 dark:text-slate-100">
                    {s.habit.emoji} {s.habit.name}
                  </span>
                  <span className="font-bold text-slate-500">{s.done} hari</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 fs-13 text-slate-500">Belum ada yang dicentang bulan ini.</p>
          )}
        </section>

        <section className={card}>
          <p className="fs-12 font-bold uppercase tracking-wide text-slate-500">Progres tiap kebiasaan</p>
          <div className="mt-3 space-y-2.5">
            {stats.perHabit.map((s) => (
              <div key={s.habit.id}>
                <div className="flex items-center justify-between gap-2 fs-12">
                  <span className="truncate font-bold text-slate-700 dark:text-slate-200">
                    {s.habit.emoji} {s.habit.name}
                  </span>
                  <span className="shrink-0 text-slate-500">
                    {s.done}/{s.goal}
                    {s.best > 1 ? ` · terbaik ${s.best} hari beruntun` : ''}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={cn('h-full rounded-full', s.pct >= 100 ? 'bg-amber-400' : 'bg-emerald-400')}
                    style={{ width: `${s.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function AngkaSheet({
  state,
  value,
  onClose,
  onSave,
}: {
  state: { habit: Habit; date: string } | null;
  value: number | undefined;
  onClose: () => void;
  onSave: (v: number) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const key = state ? `${state.habit.id}|${state.date}` : '';
  const [seenKey, setSeenKey] = useState('');
  if (key !== seenKey) {
    setSeenKey(key);
    setText(value ? String(value) : '');
  }
  const h = state?.habit;
  const t = h?.target ?? 0;
  const quick = t >= 1000 ? [500, 1000, 2000] : t >= 20 ? [5, 10, 15] : [1, 2];
  const num = Number(text.replace(/\./g, '').replace(',', '.')) || 0;
  return (
    <BottomSheet isOpen={Boolean(state)} onClose={onClose} title={h ? `${h.emoji} ${h.name}` : ''}>
      {state && h ? (
        <div className="space-y-4">
          <p className="fs-13 text-slate-500">
            {tgl(state.date)} · target {fmt(t)} {h.unit}
          </p>
          <input
            className={input}
            inputMode="decimal"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Jumlah ${h.unit ?? ''}`}
            aria-label={`Jumlah ${h.unit ?? ''}`}
          />
          <div className="flex flex-wrap gap-2">
            {quick.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setText(String(num + q))}
                className="rounded-full bg-slate-100 px-4 py-2 fs-13 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                +{fmt(q)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setText(String(t))}
              className="rounded-full bg-emerald-100 px-4 py-2 fs-13 font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
            >
              Pas target
            </button>
          </div>
          <div className="flex gap-2">
            {value ? (
              <button
                type="button"
                onClick={() => onSave(0)}
                className="h-12 rounded-2xl px-4 fs-14 font-bold text-rose-600"
              >
                Hapus
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onSave(num)}
              className="h-12 flex-1 rounded-2xl bg-slate-950 fs-14 font-bold text-white dark:bg-white dark:text-slate-900"
            >
              Simpan
            </button>
          </div>
        </div>
      ) : null}
    </BottomSheet>
  );
}

function HabitSheet({
  state,
  existing,
  onClose,
  onSaved,
  onToast,
}: {
  state: { habit: Habit | null } | null;
  existing: Habit[];
  onClose: () => void;
  onSaved: (msg: string) => Promise<void>;
  onToast: (m: string) => void;
}) {
  const [d, setD] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState('');
  const key = state ? (state.habit?.id ?? 'baru') : '';
  const [seenKey, setSeenKey] = useState('');
  if (key !== seenKey) {
    setSeenKey(key);
    const h = state?.habit;
    setD(
      h
        ? {
            name: h.name,
            emoji: h.emoji,
            kind: h.kind,
            target: h.target ? String(h.target) : '',
            unit: h.unit ?? '',
            goalDays: String(h.goalDays),
          }
        : emptyDraft,
    );
    setRequestId(state && !h ? crypto.randomUUID() : '');
  }
  const editing = state?.habit ?? null;
  const names = new Set(existing.map((h) => h.name.toLowerCase()));
  const templates = HABIT_TEMPLATES.filter((t) => !names.has(t.name.toLowerCase()));

  const save = async () => {
    const h = sanitizeHabit({
      ...d,
      target: Number(d.target.replace(/\./g, '').replace(',', '.')),
      goalDays: Number(d.goalDays),
    });
    if (!h) {
      onToast(d.kind === 'angka' ? 'Isi nama dan target harian.' : 'Isi nama kebiasaan.');
      return;
    }
    setBusy(true);
    try {
      if (editing) await updateHabit(editing.id, h);
      else await createHabit(requestId, h);
      await onSaved(editing ? 'Kebiasaan diperbarui.' : 'Kebiasaan ditambahkan.');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Gagal menyimpan.');
    } finally {
      setBusy(false);
    }
  };
  const arsip = async () => {
    if (!editing || !window.confirm(`Hapus "${editing.name}" dari daftar? Catatan lamanya tidak ikut tampil lagi.`))
      return;
    setBusy(true);
    try {
      await archiveHabit(editing.id);
      await onSaved('Kebiasaan dihapus dari daftar.');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Gagal menghapus.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet isOpen={Boolean(state)} onClose={onClose} title={editing ? 'Ubah kebiasaan' : 'Tambah kebiasaan'}>
      <div className="space-y-4">
        {!editing && templates.length ? (
          <div>
            <p className="mb-2 fs-12 font-bold uppercase tracking-wide text-slate-500">Pilih contoh</p>
            <div className="flex flex-wrap gap-2">
              {templates.map((t) => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() =>
                    setD({
                      name: t.name,
                      emoji: t.emoji,
                      kind: t.kind,
                      target: t.target ? String(t.target) : '',
                      unit: t.unit ?? '',
                      goalDays: String(t.goalDays),
                    })
                  }
                  className={cn(
                    'rounded-full px-3 py-2 fs-12 font-bold ring-1 transition',
                    d.name === t.name
                      ? 'bg-emerald-500 text-white ring-emerald-500'
                      : 'bg-white text-slate-700 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700',
                  )}
                >
                  {t.emoji} {t.name}
                  {t.kind === 'angka' ? ` ${fmt(t.target ?? 0)} ${t.unit}` : ''}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="grid grid-cols-[72px_1fr] gap-2">
          <input
            className={cn(input, 'text-center fsh-20')}
            value={d.emoji}
            onChange={(e) => setD({ ...d, emoji: e.target.value })}
            aria-label="Emoji"
            maxLength={8}
          />
          <input
            className={input}
            value={d.name}
            onChange={(e) => setD({ ...d, name: e.target.value })}
            placeholder="Nama kebiasaan"
            aria-label="Nama kebiasaan"
            maxLength={40}
          />
        </div>
        <div className="flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              ['cek', 'Centang saja'],
              ['angka', 'Pakai angka'],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setD({ ...d, kind: k })}
              className={cn(
                'h-10 flex-1 rounded-xl fs-13 font-bold',
                d.kind === k ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500',
              )}
            >
              {l}
            </button>
          ))}
        </div>
        {d.kind === 'angka' ? (
          <div className="grid grid-cols-2 gap-2">
            <label className="fs-12 font-bold text-slate-500">
              Target harian
              <input
                className={cn(input, 'mt-1')}
                inputMode="decimal"
                value={d.target}
                onChange={(e) => setD({ ...d, target: e.target.value })}
                placeholder="3000"
              />
            </label>
            <label className="fs-12 font-bold text-slate-500">
              Satuan
              <input
                className={cn(input, 'mt-1')}
                value={d.unit}
                onChange={(e) => setD({ ...d, unit: e.target.value })}
                placeholder="langkah"
                maxLength={16}
              />
            </label>
          </div>
        ) : null}
        <label className="block fs-12 font-bold text-slate-500">
          Target hari per bulan (1–31)
          <input
            className={cn(input, 'mt-1')}
            inputMode="numeric"
            value={d.goalDays}
            onChange={(e) => setD({ ...d, goalDays: e.target.value.replace(/\D/g, '').slice(0, 2) })}
          />
        </label>
        <div className="flex gap-2">
          {editing ? (
            <button
              type="button"
              disabled={busy}
              onClick={arsip}
              className="h-12 rounded-2xl px-4 fs-14 font-bold text-rose-600"
            >
              Hapus
            </button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={save}
            className="h-12 flex-1 rounded-2xl bg-slate-950 fs-14 font-bold text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
          >
            {busy ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}

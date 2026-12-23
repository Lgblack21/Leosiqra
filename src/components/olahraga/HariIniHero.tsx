'use client';

import { useEffect, useState } from 'react';
import { Activity, Flame, ListChecks, Lock, Scale, UtensilsCrossed } from 'lucide-react';
import { loadHabits, type HabitData, type Latihan, type Timbangan } from '@/lib/olahraga/api';
import { habitDone, logMap, shiftDay, streakOf } from '@/lib/olahraga/kebiasaan';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Kartu pembuka tab Program: sapaan, tiga cincin hari ini (kebiasaan, latihan minggu ini, hari beruntun),
// tombol cepat ke tab lain, dan lencana yang terbuka dari data sendiri. Semua dihitung di klien, tanpa AI.

type Tab = 'kebiasaan' | 'latihan' | 'progres' | 'makan';

const LATIHAN_TARGET = 3; // sesi per 7 hari (anjuran umum minimal 150 menit/minggu, dicicil 3×)

function sapaan() {
  const h = new Date().getHours();
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
}

function Ring({ pct, color, children }: { pct: number; color: string; children: React.ReactNode }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[68px] w-[68px] shrink-0">
      <svg viewBox="0 0 68 68" className="h-full w-full -rotate-90">
        <circle cx="34" cy="34" r={r} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="8" />
        <circle
          cx="34"
          cy="34"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${(Math.max(0, Math.min(100, pct)) / 100) * c} ${c}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center fs-14 font-black text-white">{children}</span>
    </div>
  );
}

export function HariIniHero({
  today,
  weights,
  workouts,
  onGo,
}: {
  today: string;
  weights: Timbangan[];
  workouts: Latihan[];
  onGo: (t: Tab) => void;
}) {
  const { tr, trBebas, tgl } = useTeks();
  const [hab, setHab] = useState<HabitData | null>(null);
  useEffect(() => {
    let alive = true;
    void loadHabits()
      .then((d) => alive && setHab(d))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const habits = hab?.ready ? hab.habits : [];
  const map = logMap(hab?.logs ?? []);
  const doneToday = habits.filter((h) => habitDone(h, map.get(`${h.id}|${today}`))).length;
  const streaks = habits.map((h) => streakOf(h, map, today));
  const bestStreak = Math.max(0, ...streaks);
  const weekStart = shiftDay(today, -6);
  const sesi = new Set(workouts.filter((w) => w.date >= weekStart).map((w) => w.date)).size;
  const timbang30 = weights.filter((w) => w.date >= shiftDay(today, -29)).length;
  const anyLog = (hab?.logs.length ?? 0) > 0;

  const lencana = [
    { emoji: '🌱', nama: 'Langkah pertama', dapat: anyLog || workouts.length > 0 },
    { emoji: '🔥', nama: '3 hari beruntun', dapat: bestStreak >= 3 },
    { emoji: '⚡', nama: '7 hari beruntun', dapat: bestStreak >= 7 },
    { emoji: '🏆', nama: '30 hari beruntun', dapat: bestStreak >= 30 },
    { emoji: '💪', nama: tr('{n}× latihan seminggu', { n: LATIHAN_TARGET }), dapat: sesi >= LATIHAN_TARGET },
    { emoji: '⚖️', nama: 'Timbang rutin', dapat: timbang30 >= 4 },
    { emoji: '✨', nama: 'Semua kebiasaan hari ini', dapat: habits.length > 0 && doneToday === habits.length },
  ];
  const dapat = lencana.filter((l) => l.dapat).length;
  const tanggal = tgl(new Date(`${today}T00:00:00`), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <section className="web-keep relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#0b1f4d] via-[#13429a] to-[#0e9f9a] p-5 text-white shadow-[0_24px_60px_-28px_rgba(19,66,154,0.8)] md:p-6">
      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-teal-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-blue-400/20 blur-3xl" />
      <div className="relative">
        <p className="fs-12 font-bold uppercase tracking-[0.16em] text-teal-200/90">{tanggal}</p>
        <p className="mt-1 fsh-24 font-black tracking-tight">{tr('{a}! Yuk, gerak 💪', { a: trBebas(sapaan()) })}</p>

        <div className="md:mt-5 md:grid md:grid-cols-2 md:items-center md:gap-6">
          <div className="mt-5 grid grid-cols-3 gap-2 md:mt-0">
            <button type="button" onClick={() => onGo('kebiasaan')} className="flex flex-col items-center gap-2">
              <Ring pct={habits.length ? (doneToday / habits.length) * 100 : 0} color="#5eead4">
                {habits.length ? `${doneToday}/${habits.length}` : '–'}
              </Ring>
              <span className="fs-11 font-bold text-white/75">{tr('Kebiasaan')}</span>
            </button>
            <button type="button" onClick={() => onGo('latihan')} className="flex flex-col items-center gap-2">
              <Ring pct={(sesi / LATIHAN_TARGET) * 100} color="#93c5fd">
                {sesi}/{LATIHAN_TARGET}
              </Ring>
              <span className="fs-11 font-bold text-white/75">{tr('Latihan 7 hari')}</span>
            </button>
            <button type="button" onClick={() => onGo('kebiasaan')} className="flex flex-col items-center gap-2">
              <Ring pct={Math.min(100, (bestStreak / 7) * 100)} color="#fdba74">
                <span className="flex items-center gap-0.5">
                  <Flame size={13} className="text-orange-300" />
                  {bestStreak}
                </span>
              </Ring>
              <span className="fs-11 font-bold text-white/75">{tr('Hari beruntun')}</span>
            </button>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-2 md:mt-0">
            {(
              [
                ['kebiasaan', 'Centang', ListChecks],
                ['latihan', 'Latihan', Activity],
                ['makan', 'Makan', UtensilsCrossed],
                ['progres', 'Timbang', Scale],
              ] as const
            ).map(([t, l, Icon]) => (
              <button
                key={t}
                type="button"
                onClick={() => onGo(t)}
                className="flex flex-col items-center gap-1 rounded-2xl bg-white/10 py-2.5 fs-11 font-bold text-white ring-1 ring-white/10 backdrop-blur transition hover:bg-white/20 active:scale-95"
              >
                <Icon size={18} />
                {trBebas(l)}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <p className="mb-2 flex items-center justify-between fs-11 font-bold uppercase tracking-[0.14em] text-white/60">
            <span>{tr('Lencana')}</span>
            <span>
              {dapat}/{lencana.length}
            </span>
          </p>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
            {lencana.map((l) => (
              <div
                key={l.nama}
                title={trBebas(l.nama)}
                className={cn(
                  'flex w-[76px] shrink-0 flex-col items-center gap-1 rounded-2xl px-1.5 py-2.5 text-center ring-1',
                  l.dapat ? 'bg-white/15 ring-white/25' : 'bg-black/15 ring-white/5',
                )}
              >
                <span className={cn('relative fsh-24 leading-none', !l.dapat && 'opacity-30 grayscale')}>
                  {l.emoji}
                  {!l.dapat ? (
                    <Lock size={11} className="absolute -bottom-0.5 -right-2 text-white/70" strokeWidth={3} />
                  ) : null}
                </span>
                <span className={cn('fs-10 font-bold leading-tight', l.dapat ? 'text-white' : 'text-white/45')}>
                  {trBebas(l.nama)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

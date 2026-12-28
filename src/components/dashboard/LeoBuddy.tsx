'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronRight, Hand } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LeoMascot, type LeoActivity, type LeoMood } from '@/components/mascot/LeoMascot';
import type { Season } from '@/lib/season';
import type { HolidayTheme } from '@/components/dashboard/scene/theme';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

export type LeoTip = {
  id: string;
  text: string;
  mood: LeoMood;
  action?: { label: string; href?: string; onClick?: () => void };
};

// ── Otak Leo ──────────────────────────────────────────────────────────────
// Leo memilih sendiri mau ngapain, ditimbang dari jam, tema hari raya & apa yang baru
// dia lakukan (tidak mengulang aksi yang sama dua kali berturut-turut). Durasi tiap aksi
// beda-beda, kadang dia cuma diam memperhatikan kursor (null) — biar tidak terasa berpola.
type Act = LeoActivity | null;
const DURATION: Record<LeoActivity | 'idle', [number, number]> = {
  idle: [4000, 8000],
  look: [4500, 6500],
  stretch: [2800, 2800],
  yawn: [2800, 2800],
  hop: [3000, 4200],
  think: [4500, 6500],
  cheer: [4500, 7000],
  snow: [4800, 7200],
  angpao: [4500, 6500],
  eat: [7000, 10000],
  play: [7000, 10000],
  coins: [6000, 8000],
  sleep: [12000, 18000],
};
const THOUGHTS: Record<string, string[]> = {
  base: ['💰', '🍜', '📈', '🧋', '🏖️', '🐷', '🛵'],
  natal: ['🎁', '🎄', '⛄'],
  tahunbaru: ['🎆', '🎯', '🗓️'],
  imlek: ['🧧', '🏮', '🍊'],
  ramadan: ['🌙', '🍲', '🕌'],
  lebaran: ['🥮', '🧧', '🛍️'],
};
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

export function chooseAction(now: Date, theme: HolidayTheme | null, last: Act): Act {
  const h = now.getHours() + now.getMinutes() / 60;
  const night = h >= 22 || h < 5;
  const morning = h >= 5 && h < 9;
  // Saat puasa Leo tidak makan siang hari; makan (buka puasa) mulai maghrib.
  const fasting = theme === 'ramadan' && h >= 4.5 && h < 18;
  const meal = !fasting && ((h >= 11 && h < 14) || (h >= 18 && h < 20) || (theme === 'ramadan' && h >= 18 && h < 19.5));
  const w: [Act, number][] = [
    [null, 3],
    ['look', 3],
    ['think', 2],
    ['play', night ? 0 : 2],
    ['coins', night ? 0 : 2],
    ['hop', night ? 0 : 1.5],
    ['eat', meal ? 5 : fasting ? 0 : 0.5],
    ['stretch', morning ? 3 : 0.6],
    ['yawn', morning || night ? 2.5 : 0.4],
    ['sleep', night ? 7 : 0],
  ];
  if (theme === 'natal') w.push(['snow', 4]);
  // Malam Tahun Baru Leo begadang nonton kembang api.
  if (theme === 'tahunbaru') w.push(['cheer', night ? 9 : 4]);
  if (theme === 'imlek') w.push(['angpao', 4]);
  const pool = w.filter(([a, n]) => n > 0 && a !== last);
  let r = Math.random() * pool.reduce((t, [, n]) => t + n, 0);
  for (const [a, n] of pool) if ((r -= n) <= 0) return a;
  return null;
}

const actLabel = (a: LeoActivity, theme: HolidayTheme | null): Teks =>
  (({
    eat: theme === 'ramadan' ? 'Leo lagi buka puasa 🍗' : 'Leo lagi makan 🍗',
    play: 'Leo lagi main bola ⚽',
    coins: 'Leo lagi main koin 🪙',
    sleep: 'Leo lagi tidur 😴',
    look: 'Leo lagi lihat-lihat 👀',
    stretch: 'Leo lagi menggeliat 🙆',
    yawn: 'Leo nguap… 🥱',
    hop: 'Leo lagi seneng 🎶',
    think: 'Leo lagi mikirin {x}',
    cheer: 'Leo nonton kembang api 🎆',
    snow: 'Leo nangkep salju ❄️',
    angpao: 'Leo dapet angpao 🧧',
  }) as const)[a];
const TALK_FOR = 6500;

// "rata-rata", "Rp1,2 jt-an" dst. tidak dipotong di tanda hubung saat teks turun baris.
const keepHyphenated = (text: string) =>
  text.split(/(\S+-\S+)/).map((part, k) =>
    k % 2 ? (
      <span key={k} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );

// Satu instans untuk semua layar (timer & listener tidak dobel); ukuran maskot lewat mascotClassName.
export function LeoBuddy({
  tips,
  season,
  theme = null,
  size = 150,
  className,
  mascotClassName,
  companion,
}: {
  tips: LeoTip[];
  season: Season | null;
  // Tema hari raya pemandangan → Leo ikut bereaksi (salju, kembang api, angpao, puasa).
  theme?: HolidayTheme | null;
  size?: number;
  className?: string;
  mascotClassName?: string;
  // Teman yang duduk di samping Leo (mis. hewan shio saat Imlek).
  companion?: ReactNode;
}) {
  const { tr } = useTeks();
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [pets, setPets] = useState(0);
  const tip = tips.length > 0 ? tips[i % tips.length] : null;

  // Daftar kata berubah (data dimuat ulang) → mulai dari yang pertama lagi.
  const key = tips.map((t) => t.id).join('|');
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset urutan saat isi berubah
    setI(0);
  }, [key]);

  const [activity, setActivity] = useState<LeoActivity | null>(null);
  const [thought, setThought] = useState('💭');
  const [talking, setTalking] = useState(false);
  // Ganti key → LeoMascot dipasang ulang → melambai lagi (dipakai saat user kembali ke tab).
  const [greetKey, setGreetKey] = useState(0);
  useEffect(() => {
    if (reduce) return;
    let alive = true;
    let last: Act = null;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      if (!alive) return;
      const next = chooseAction(new Date(), theme, last);
      last = next;
      if (next === 'think') setThought(pick([...THOUGHTS.base, ...(theme ? THOUGHTS[theme] : []), ...(theme ? THOUGHTS[theme] : [])]));
      setActivity(next);
      const [lo, hi] = DURATION[next ?? 'idle'];
      timer = setTimeout(step, lo + Math.random() * (hi - lo));
    };
    timer = setTimeout(step, 1800);
    // Balik ke tab setelah pergi agak lama → Leo menyapa (melambai) lalu lanjut sendiri.
    let hiddenAt = 0;
    const onVis = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 20000) {
        clearTimeout(timer);
        setActivity(null);
        setGreetKey((k) => k + 1);
        timer = setTimeout(step, 2500);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [reduce, theme]);
  useEffect(() => {
    if (!talking) return;
    const t = setTimeout(() => setTalking(false), TALK_FOR);
    return () => clearTimeout(t);
  }, [talking, pets]);
  const busy = talking ? null : activity;

  const next = () => {
    setPets((p) => p + 1);
    setI((v) => v + 1);
    setTalking(true);
  };

  const action = tip?.action;
  const actionCls =
    'mt-2 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 fs-12 font-bold text-white transition-colors hover:bg-indigo-700 md:fs-13';

  return (
    <div className={cn('flex items-end gap-2', className)}>
      <div className="relative min-w-0 max-w-[290px] flex-1 pb-6">
        <AnimatePresence mode="wait">
          {tip && (
            <motion.div
              key={`${tip.id}-${i}`}
              initial={reduce ? false : { opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.22 }}
              className="relative rounded-[18px] rounded-br-md bg-white/95 px-3.5 py-2.5 text-slate-800 shadow-[0_14px_32px_-20px_rgba(15,23,42,0.6)] backdrop-blur-sm"
              aria-live="polite"
            >
              <p className="fs-13 font-semibold leading-snug md:fs-14">{keepHyphenated(tip.text)}</p>
              {action &&
                (action.href ? (
                  <Link href={action.href} className={actionCls}>
                    {action.label} <ChevronRight size={14} />
                  </Link>
                ) : (
                  <button type="button" onClick={action.onClick} className={actionCls}>
                    {action.label} <ChevronRight size={14} />
                  </button>
                ))}
              <span aria-hidden className="absolute -right-1 bottom-2.5 h-3 w-3 rotate-45 rounded-[3px] bg-white/95" />
            </motion.div>
          )}
        </AnimatePresence>
        <div className="absolute bottom-0 left-1 flex items-center gap-1.5 fs-11 font-semibold text-white/75 md:fs-12">
          {tips.length > 1 && (
            <span className="flex gap-1" aria-hidden>
              {tips.map((t, k) => (
                <span
                  key={t.id}
                  className={cn(
                    'h-1.5 rounded-full transition-all',
                    k === i % tips.length ? 'w-4 bg-white' : 'w-1.5 bg-white/45',
                  )}
                />
              ))}
            </span>
          )}
          <motion.span
            key={busy ?? 'hint'}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-1"
          >
            {busy ? (
              tr(actLabel(busy, theme), { x: thought })
            ) : (
              <>
                <Hand size={12} /> {pets === 0 ? tr('Ketuk Leo') : pets < 5 ? tr('Ketuk lagi') : tr('Dielus {n}×', { n: pets })}
              </>
            )}
          </motion.span>
        </div>
      </div>
      <button
        type="button"
        onClick={next}
        aria-label={tr('Ketuk Leo untuk pesan berikutnya')}
        className="relative -mb-2 shrink-0 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-white/60"
      >
        <LeoMascot
          key={greetKey}
          thought={thought}
          mood={busy ? 'idle' : (tip?.mood ?? 'idle')}
          activity={busy}
          size={size}
          season={season}
          interactive
          ledge
          className={mascotClassName}
        />
        {companion && (
          <span aria-hidden className="pointer-events-none absolute -bottom-3 -left-7 md:-left-9">
            {companion}
          </span>
        )}
      </button>
    </div>
  );
}

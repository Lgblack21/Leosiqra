'use client';

import { useReducedMotion } from 'framer-motion';
import { LeoMascot, type LeoActivity, type LeoMood } from '@/components/mascot/LeoMascot';
import { cn } from '@/lib/utils';

// Ruang kerja Leo menghadap Monas — 1 ilustrasi per waktu (public/fokus/*.webp, ±200 KB, 1672px).
export type FocusSlot = 'subuh' | 'pagi' | 'siang' | 'senja' | 'malam';
export const slotOf = (h: number): FocusSlot =>
  h >= 4 && h < 6
    ? 'subuh'
    : h >= 6 && h < 10
      ? 'pagi'
      : h >= 10 && h < 15
        ? 'siang'
        : h >= 15 && h < 18
          ? 'senja'
          : 'malam';
// Titik di gambar (persen lebar/tinggi gambar ASLI): chair = tengah kursi & atas sandaran, desk = tepi belakang meja
// (Leo dipotong di garis ini → seolah duduk di balik meja), laptop = kotak layar laptop (Leo tidak boleh menimpanya).
// pos = object-position (di HP potret gambar dipotong; jaga Monas & kursi tetap terlihat).
type SlotInfo = {
  label: string;
  emoji: string;
  src: string;
  glow: string;
  ar: number;
  pos: [number, number];
  chair: [number, number];
  desk: number;
  // laptop = [kiri, kanan-atas, kanan-bawah (di tepi meja), atas] — layar laptop miring, jadi sisi kanannya serong.
  laptop: [number, number, number, number];
  // Leo: jarak dari atas sandaran (persen tinggi gambar) & lebar (persen lebar gambar).
  leo?: [number, number];
};
export const SLOT: Record<FocusSlot, SlotInfo> = {
  subuh: {
    label: 'Subuh di Monas',
    emoji: '🌌',
    src: '/fokus/subuh.webp',
    glow: '#A5B4FC',
    ar: 1672 / 941,
    pos: [0.5, 0.6],
    chair: [53.5, 41],
    desk: 77,
    laptop: [23, 40, 41.5, 61],
  },
  pagi: {
    label: 'Pagi di Monas',
    emoji: '🌅',
    src: '/fokus/pagi.webp',
    glow: '#FDE68A',
    ar: 1672 / 941,
    pos: [0.5, 0.6],
    chair: [56, 39],
    desk: 75,
    laptop: [27, 46, 50, 59],
  },
  siang: {
    label: 'Siang di Monas',
    emoji: '☀️',
    src: '/fokus/siang.webp',
    glow: '#7DD3FC',
    ar: 1672 / 941,
    pos: [0.5, 0.6],
    chair: [51.5, 30],
    leo: [6, 19],
    desk: 71,
    laptop: [23, 40.7, 50.6, 56.6],
  },
  senja: {
    label: 'Senja di Monas',
    emoji: '🌇',
    src: '/fokus/senja.webp',
    glow: '#FDBA74',
    ar: 1672 / 941,
    pos: [0.5, 0.6],
    chair: [56, 39],
    desk: 74,
    laptop: [30, 45, 49, 60],
  },
  malam: {
    label: 'Malam di Monas',
    emoji: '🌙',
    src: '/fokus/malam.webp',
    glow: '#C4B5FD',
    ar: 1672 / 869,
    pos: [0.5, 0.6],
    chair: [56, 41],
    desk: 78,
    laptop: [26, 42, 44, 60],
  },
};

export function FocusScene({
  slot,
  mood,
  activity,
  lookX,
  music,
  focusing,
  className,
}: {
  slot: FocusSlot;
  mood: LeoMood;
  activity: LeoActivity | null;
  lookX: number;
  music: boolean;
  focusing: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const s = SLOT[slot];
  const W = `max(100cqw, 100cqh * ${s.ar})`;
  const [l1, lTop, lBot, lt] = s.laptop;
  const D = s.desk;
  const [leoTop, leoW] = s.leo ?? [2.5, 17];
  const clip = `polygon(0% 0%, 100% 0%, 100% ${D}%, ${lBot}% ${D}%, ${lTop}% ${lt}%, ${l1}% ${lt}%, ${l1}% ${D}%, 0% ${D}%)`;

  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-slate-950 [container-type:size]', className)}>
      {/* Kotak seukuran gambar "cover" (dihitung manual, bukan object-fit) → Leo bisa ditaruh tepat di kursi
          pada ukuran layar apa pun, dan ikut bergerak saat gambar zoom pelan. */}
      <div
        key={slot}
        className={cn('focus-scene-img absolute', !reduce && focusing && 'focus-scene-drift')}
        style={{
          width: W,
          aspectRatio: String(s.ar),
          left: `calc((100cqw - ${W}) * ${s.pos[0]})`,
          top: `calc((100cqh - ${W} / ${s.ar}) * ${s.pos[1]})`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, gambar sudah webp */}
        <img
          src={s.src}
          alt=""
          aria-hidden
          draggable={false}
          decoding="async"
          className="absolute inset-0 h-full w-full select-none"
        />
        {/* Leo duduk di kursi gaming: dipotong di tepi meja & di belakang layar laptop. */}
        <div className="absolute inset-0" style={{ clipPath: clip }}>
          <div
            className={cn('absolute', !reduce && focusing && 'focus-leo-type')}
            style={{ left: `${s.chair[0]}%`, top: `${s.chair[1] + leoTop}%`, width: `${leoW}%`, translate: '-50% 0' }}
          >
            <LeoMascot
              mood={mood}
              activity={activity}
              lookX={lookX}
              size={140}
              headphones
              music={music}
              stayAwake
              className="h-auto w-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
            />
          </div>
        </div>
      </div>
      {/* Gelap tipis atas & bawah → timer dan status tetap terbaca di gambar mana pun. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(2,6,23,0.62) 0%, rgba(2,6,23,0.28) 28%, rgba(2,6,23,0) 52%, rgba(2,6,23,0) 70%, rgba(2,6,23,0.55) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 mix-blend-soft-light"
        style={{ background: `radial-gradient(120% 80% at 50% 0%, ${s.glow}55 0%, transparent 60%)` }}
      />
    </div>
  );
}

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
// pos = titik fokus object-position (di HP potret gambar dipotong; jaga Monas & kursi tetap terlihat).
export const SLOT: Record<FocusSlot, { label: string; emoji: string; src: string; glow: string; pos: string }> = {
  subuh: { label: 'Subuh di Monas', emoji: '🌌', src: '/fokus/subuh.webp', glow: '#A5B4FC', pos: '32% 60%' },
  pagi: { label: 'Pagi di Monas', emoji: '🌅', src: '/fokus/pagi.webp', glow: '#FDE68A', pos: '42% 60%' },
  siang: { label: 'Siang di Monas', emoji: '☀️', src: '/fokus/siang.webp', glow: '#7DD3FC', pos: '40% 60%' },
  senja: { label: 'Senja di Monas', emoji: '🌇', src: '/fokus/senja.webp', glow: '#FDBA74', pos: '32% 60%' },
  malam: { label: 'Malam di Monas', emoji: '🌙', src: '/fokus/malam.webp', glow: '#C4B5FD', pos: '45% 60%' },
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

  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-slate-950 [container-type:size]', className)}>
      {/* key → gambar baru memudar masuk saat waktu berganti (mis. senja → malam). */}
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, gambar sudah webp */}
      <img
        key={slot}
        src={s.src}
        alt=""
        aria-hidden
        draggable={false}
        decoding="async"
        style={{ objectPosition: s.pos }}
        className={cn(
          'focus-scene-img absolute inset-0 h-full w-full select-none object-cover',
          !reduce && focusing && 'focus-scene-drift',
        )}
      />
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

      {/* Leo duduk di meja, pojok kanan bawah. Ukuran ikut tinggi adegan, dibatasi lebar supaya tidak menutupi timer di HP. */}
      <div className="absolute bottom-[1.5cqh] right-[3cqw]" style={{ width: 'min(34cqh, 30cqw, 220px)' }}>
        <div className="absolute inset-x-[12%] bottom-[2%] h-[10%] rounded-[50%] bg-black/45 blur-md" aria-hidden />
        <LeoMascot
          mood={mood}
          activity={activity}
          lookX={lookX}
          size={140}
          headphones
          music={music}
          stayAwake
          className="relative h-auto w-full drop-shadow-[0_8px_18px_rgba(0,0,0,0.45)]"
        />
      </div>
    </div>
  );
}

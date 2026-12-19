'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { TEMA_KEY, TEMA_IDS, type TemaId } from '@/lib/temaBoot';

export { TEMA_KEY, type TemaId };

// Tema warna (Pengaturan → Tampilan → Tema). Berlaku di semua halaman member
// web (/membership) dan aplikasi HP (/app): warna utama (skala indigo/violet
// Tailwind) dipetakan ulang + latar bermotif — lihat blok "Tema warna" di
// globals.css. Disimpan per perangkat, sama dengan Mode gelap & Ukuran teks.
// Diterapkan sebagai data-tema di <html> oleh skrip <head> (temaBoot.ts) dan
// <TemaApplier/> di kerangka /membership & /app; halaman publik tidak ikut.
//
// Semua tema orisinal (nama, warna, motif digambar sendiri) — sengaja tidak
// memakai karakter/nama/logo berhak cipta.

export interface Tema {
  id: TemaId;
  nama: string;
  desc: string;
  emoji: string;
  /** Pratinjau kartu pemilih: [latar, utama, kedua]. */
  warna: [string, string, string];
  /** Warna latar halaman (juga bilah sistem HP) terang & gelap. */
  bar: { light: string; dark: string };
}

export const TEMAS: Tema[] = [
  {
    id: 'bawaan',
    nama: 'Leosiqra',
    desc: 'Biru-ungu khas Leosiqra, bersih tanpa motif.',
    emoji: '🦁',
    warna: ['#f6f7fb', '#4f46e5', '#7c3aed'],
    bar: { light: '#f6f7fb', dark: '#0b1020' },
  },
  {
    id: 'imut',
    nama: 'Pink Imut',
    desc: 'Pink pastel dengan hati, pita, dan titik-titik manis.',
    emoji: '🎀',
    warna: ['#fff4f8', '#db2777', '#c026d3'],
    bar: { light: '#fff4f8', dark: '#1a0a12' },
  },
  {
    id: 'ninja',
    nama: 'Ninja',
    desc: 'Oranye menyala, daun, dan bintang lempar. Semangat pantang menyerah.',
    emoji: '🍃',
    warna: ['#fff8f0', '#ea580c', '#1c1917'],
    bar: { light: '#fff8f0', dark: '#15100b' },
  },
  {
    id: 'samudra',
    nama: 'Samudra',
    desc: 'Biru laut segar dengan ombak dan gelembung.',
    emoji: '🌊',
    warna: ['#f0fbfd', '#0891b2', '#0d9488'],
    bar: { light: '#f0fbfd', dark: '#04141a' },
  },
  {
    id: 'batik',
    nama: 'Batik Emas',
    desc: 'Emas dan merah marun bermotif kawung, rasa Nusantara.',
    emoji: '🪷',
    warna: ['#fcf7ec', '#d97706', '#be123c'],
    bar: { light: '#fcf7ec', dark: '#16110a' },
  },
  {
    id: 'angkasa',
    nama: 'Angkasa',
    desc: 'Ungu galaksi, bintang, dan planet bercincin.',
    emoji: '🪐',
    warna: ['#f6f3ff', '#7c3aed', '#c026d3'],
    bar: { light: '#f6f3ff', dark: '#0b0718' },
  },
];

export const temaById = (id: TemaId): Tema => TEMAS.find((t) => t.id === id) ?? TEMAS[0];

const read = (): TemaId => {
  try {
    const v = localStorage.getItem(TEMA_KEY);
    return (TEMA_IDS as readonly string[]).includes(v ?? '') ? (v as TemaId) : 'bawaan';
  } catch {
    return 'bawaan';
  }
};

export const applyTema = (v: TemaId | null) => {
  const el = document.documentElement;
  if (!v || v === 'bawaan') delete el.dataset.tema;
  else el.dataset.tema = v;
};

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  // Diubah di tab lain → ikut berubah di sini.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== TEMA_KEY) return;
    applyTema(read());
    cb();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
};

export function useTema() {
  const tema = useSyncExternalStore<TemaId>(subscribe, read, () => 'bawaan');
  const setTema = (v: TemaId) => {
    try {
      if (v === 'bawaan') localStorage.removeItem(TEMA_KEY);
      else localStorage.setItem(TEMA_KEY, v);
    } catch {
      /* penyimpanan diblokir — tetap berlaku sampai halaman ditutup */
    }
    applyTema(v);
    listeners.forEach((l) => l());
  };
  return { tema, setTema, info: temaById(tema) };
}

/**
 * Pasang data-tema selama kerangka member (/membership, /app) terpasang, lepas
 * lagi saat pindah ke halaman publik (landing, login) di sisi klien.
 */
export function TemaApplier() {
  const { tema } = useTema();
  useEffect(() => {
    applyTema(tema);
    return () => applyTema(null);
  }, [tema]);
  return null;
}

'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { TEMA_KEY, TEMA_IDS, type TemaId } from '@/lib/temaBoot';
import { cloudflareApi } from '@/lib/cloudflare-api';

export { TEMA_KEY, type TemaId };

export interface Tema {
  id: TemaId;
  nama: string;
  desc: string;
  emoji: string;
  warna: [string, string, string];
  bar: { light: string; dark: string };
  pita: { light: string; dark: string };
}

export const TEMAS: Tema[] = [
  {
    id: 'bawaan',
    nama: 'Default',
    desc: 'Biru-ungu khas Leosiqra, bersih tanpa motif.',
    emoji: '✨',
    warna: ['#f6f7fb', '#4f46e5', '#7c3aed'],
    bar: { light: '#f6f7fb', dark: '#0b1020' },
    pita: { light: '#6366f1', dark: '#1e1b4b' },
  },
  {
    id: 'imut',
    nama: 'Pink Imut',
    desc: 'Pink pastel dengan hati, pita, dan titik-titik manis.',
    emoji: '🎀',
    warna: ['#fff4f8', '#db2777', '#c026d3'],
    bar: { light: '#fff4f8', dark: '#1a0a12' },
    pita: { light: '#ec6aa6', dark: '#3b0f26' },
  },
  {
    id: 'ninja',
    nama: 'Ninja',
    desc: 'Oranye menyala, daun, dan bintang lempar. Semangat pantang menyerah.',
    emoji: '🍃',
    warna: ['#fff8f0', '#ea580c', '#1c1917'],
    bar: { light: '#fff8f0', dark: '#15100b' },
    pita: { light: '#f4823a', dark: '#2c1608' },
  },
  {
    id: 'samudra',
    nama: 'Samudra',
    desc: 'Biru laut segar dengan ombak dan gelembung.',
    emoji: '🌊',
    warna: ['#f0fbfd', '#0891b2', '#0d9488'],
    bar: { light: '#f0fbfd', dark: '#04141a' },
    pita: { light: '#22a7c4', dark: '#082f3a' },
  },
  {
    id: 'batik',
    nama: 'Batik Emas',
    desc: 'Emas dan merah marun bermotif kawung, rasa Nusantara.',
    emoji: '🪷',
    warna: ['#fcf7ec', '#d97706', '#be123c'],
    bar: { light: '#fcf7ec', dark: '#16110a' },
    pita: { light: '#d4952b', dark: '#2b1d07' },
  },
  {
    id: 'angkasa',
    nama: 'Angkasa',
    desc: 'Ungu galaksi, bintang, dan planet bercincin.',
    emoji: '🪐',
    warna: ['#f6f3ff', '#7c3aed', '#c026d3'],
    bar: { light: '#f6f3ff', dark: '#0b0718' },
    pita: { light: '#8b6cf0', dark: '#1f1340' },
  },
  {
    id: 'singa',
    nama: 'Singa',
    desc: 'Kuning keemasan dengan mahkota, tapak, dan bintang. Gagah seperti raja hutan.',
    emoji: '🦁',
    warna: ['#fffbeb', '#ca8a04', '#ea580c'],
    bar: { light: '#fffbeb', dark: '#17120a' },
    pita: { light: '#d4841c', dark: '#2b1e06' },
  },
  {
    id: 'kucing',
    nama: 'Kucing',
    desc: 'Hijau mint dan pink lembut, wajah kucing, ikan, dan tapak kecil.',
    emoji: '🐱',
    warna: ['#f0fbf8', '#0d9488', '#e11d48'],
    bar: { light: '#f0fbf8', dark: '#061512' },
    pita: { light: '#2fb5a3', dark: '#06302b' },
  },
  {
    id: 'anjing',
    nama: 'Anjing',
    desc: 'Biru langit ceria dengan tulang, bola, dan jejak tapak.',
    emoji: '🐶',
    warna: ['#f2f8fd', '#0284c7', '#d97706'],
    bar: { light: '#f2f8fd', dark: '#07121b' },
    pita: { light: '#3ba5e0', dark: '#0a2638' },
  },
  {
    id: 'astronot',
    nama: 'Astronot',
    desc: 'Biru angkasa dengan roket, planet, dan bintang.',
    emoji: '🧑‍🚀',
    warna: ['#f2f6ff', '#2563eb', '#0891b2'],
    bar: { light: '#f2f6ff', dark: '#060a18' },
    pita: { light: '#3f6fd8', dark: '#0d1a3d' },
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

const simpanLokal = (v: TemaId) => {
  try {
    if (v === 'bawaan') localStorage.removeItem(TEMA_KEY);
    else localStorage.setItem(TEMA_KEY, v);
  } catch {
  }
  applyTema(v);
  listeners.forEach((l) => l());
};

let ubahKe = 0;
let terakhirCek = 0;
const JEDA_CEK_MS = 15_000;

const kirimKeAkun = (v: TemaId) =>
  cloudflareApi('/api/member/preferences', { method: 'PUT', json: { tema: v } }).catch(() => {
  });

export async function sinkronTemaAkun(paksa = false) {
  if (typeof window === 'undefined') return;
  if (!paksa && Date.now() - terakhirCek < JEDA_CEK_MS) return;
  terakhirCek = Date.now();
  const mulai = ubahKe;
  try {
    const res = await cloudflareApi<{ item?: { tema?: unknown } }>('/api/member/preferences', { cache: 'no-store' });
    if (ubahKe !== mulai) return;
    const akun = res.item?.tema;
    if ((TEMA_IDS as readonly unknown[]).includes(akun)) {
      if (akun !== read()) simpanLokal(akun as TemaId);
    } else if (read() !== 'bawaan') {
      void kirimKeAkun(read());
    }
  } catch {
  }
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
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
    ubahKe++;
    simpanLokal(v);
    void kirimKeAkun(v);
  };
  return { tema, setTema, info: temaById(tema) };
}

export function TemaApplier() {
  const { tema } = useTema();
  useEffect(() => {
    applyTema(tema);
    return () => applyTema(null);
  }, [tema]);
  useEffect(() => {
    void sinkronTemaAkun(true);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void sinkronTemaAkun();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);
  return null;
}

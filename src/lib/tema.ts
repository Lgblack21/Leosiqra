'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { TEMA_KEY, TEMA_IDS, type TemaId } from '@/lib/temaBoot';
import { cloudflareApi } from '@/lib/cloudflare-api';

export { TEMA_KEY, type TemaId };

// Tema warna (Pengaturan → Tampilan → Tema). Berlaku di semua halaman member
// web, aplikasi HP (/app) dan PWA Input Cepat: warna utama (skala indigo/violet
// Tailwind) dipetakan ulang + latar bermotif — lihat blok "Tema warna" di
// globals.css. Disimpan di localStorage (supaya langsung terpasang sebelum
// halaman digambar) DAN di akun ($.prefs.tema) supaya web, PWA, APK & Input
// Cepat — yang masing-masing punya penyimpanan sendiri — memakai tema yang sama.
// Diterapkan sebagai data-tema di <html> oleh skrip <head> (temaBoot.ts) dan
// <TemaApplier/> di kerangka web member, /app & /input-cepat; halaman publik tidak ikut.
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
  /** Warna pita kepala & bilah bawah aplikasi HP (juga bilah status HP saat pita tampil). Sengaja tidak terlalu pekat. */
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
    /* penyimpanan diblokir — tetap berlaku sampai halaman ditutup */
  }
  applyTema(v);
  listeners.forEach((l) => l());
};

// ── Sinkron ke akun ────────────────────────────────────────────────────────
// Tiap kali dipilih: kirim ke akun. Saat kerangka dibuka / aplikasi aktif lagi:
// ambil tema akun; kalau beda dengan perangkat ini → ikut akun. Akun yang belum
// pernah menyimpan tema (sebelum 4.14.0) diisi dari pilihan perangkat ini.
let ubahKe = 0; // naik tiap user memilih tema di perangkat ini
let terakhirCek = 0;
const JEDA_CEK_MS = 15_000;

const kirimKeAkun = (v: TemaId) =>
  cloudflareApi('/api/member/preferences', { method: 'PUT', json: { tema: v } }).catch(() => {
    /* belum login / offline — pilihan tetap tersimpan di perangkat */
  });

export async function sinkronTemaAkun(paksa = false) {
  if (typeof window === 'undefined') return;
  if (!paksa && Date.now() - terakhirCek < JEDA_CEK_MS) return;
  terakhirCek = Date.now();
  const mulai = ubahKe;
  try {
    const res = await cloudflareApi<{ item?: { tema?: unknown } }>('/api/member/preferences', { cache: 'no-store' });
    // User memilih tema selama permintaan berjalan → pilihan barunya yang menang.
    if (ubahKe !== mulai) return;
    const akun = res.item?.tema;
    if ((TEMA_IDS as readonly unknown[]).includes(akun)) {
      if (akun !== read()) simpanLokal(akun as TemaId);
    } else if (read() !== 'bawaan') {
      void kirimKeAkun(read());
    }
  } catch {
    /* belum login / offline — pakai tema perangkat */
  }
}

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
    ubahKe++;
    simpanLokal(v);
    void kirimKeAkun(v);
  };
  return { tema, setTema, info: temaById(tema) };
}

/**
 * Pasang data-tema selama kerangka member (web member, /app, /input-cepat) terpasang,
 * lepas lagi saat pindah ke halaman publik (landing, login) di sisi klien. Sekalian
 * menyamakan tema dengan akun saat dibuka & tiap aplikasi aktif lagi (mis. tema
 * diganti di APK lalu pindah ke Input Cepat).
 */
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

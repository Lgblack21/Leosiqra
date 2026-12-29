'use client';

import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { bacaBahasa, useBahasa, type Bahasa } from '@/lib/bahasaDepan';
import { formatIDR, formatShortIDR } from '@/lib/utils';
import type { KAMUS, Teks } from './kamus';
import type { cocokkanPola as CocokkanPola } from './polaGalat';
import type { cocokkanNotif as CocokkanNotif } from './polaNotif';
import type { KAMUS_KANVAS } from './kamusKanvas';
import type { KAMUS_OLAHRAGA } from './kamusOlahraga';
import { namaKategori, namaLibur } from './namaBawaan';

export type { Bahasa, Teks };
export type Isi = Record<string, string | number>;

let kamus: typeof KAMUS | null = null;
let cocokkanPola: typeof CocokkanPola | null = null;
let cocokkanNotif: typeof CocokkanNotif | null = null;
let unduhan: Promise<void> | null = null;
const pendengar = new Set<() => void>();
const muatKamus = () => {
  unduhan ??= Promise.all([import('./kamus'), import('./polaGalat'), import('./polaNotif')]).then(
    ([m, pola, notif]) => {
      kamus = m.KAMUS;
      cocokkanPola = pola.cocokkanPola;
      cocokkanNotif = notif.cocokkanNotif;
      pendengar.forEach((cb) => cb());
    },
    () => {
      unduhan = null;
      window.addEventListener('online', muatKamus, { once: true });
    },
  );
};
if (typeof window !== 'undefined' && bacaBahasa() !== 'id') muatKamus();
const pantauKamus = (cb: () => void) => {
  pendengar.add(cb);
  return () => void pendengar.delete(cb);
};
const kamusSiap = () => kamus !== null;

let kamusOlahraga: typeof KAMUS_OLAHRAGA | null = null;
let unduhanOlahraga: Promise<void> | null = null;
const muatKamusOlahraga = () => {
  unduhanOlahraga ??= import('./kamusOlahraga').then(
    (m) => {
      kamusOlahraga = m.KAMUS_OLAHRAGA;
      pendengar.forEach((cb) => cb());
    },
    () => {
      unduhanOlahraga = null;
      window.addEventListener('online', muatKamusOlahraga, { once: true });
    },
  );
};
const kamusOlahragaSiap = () => kamusOlahraga !== null;

let kamusKanvas: typeof KAMUS_KANVAS | null = null;
let unduhanKanvas: Promise<void> | null = null;
const muatKamusKanvas = () => {
  unduhanKanvas ??= import('./kamusKanvas').then(
    (m) => {
      kamusKanvas = m.KAMUS_KANVAS;
      pendengar.forEach((cb) => cb());
    },
    () => {
      unduhanKanvas = null;
      window.addEventListener('online', muatKamusKanvas, { once: true });
    },
  );
};
const kamusKanvasSiap = () => kamusKanvas !== null;

const LOKAL: Record<Bahasa, string> = { id: 'id-ID', en: 'en-GB', zh: 'zh-CN' };

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];

const buat = (b: Bahasa) => {
  const cari = (teks: string) => {
    if (b === 'id') return teks;
    const i = b === 'en' ? 0 : 1;
    if (kamus && Object.hasOwn(kamus, teks)) return kamus[teks as Teks][i];
    if (kamusOlahraga && Object.hasOwn(kamusOlahraga, teks)) return kamusOlahraga[teks][i];
    if (kamusKanvas && Object.hasOwn(kamusKanvas, teks)) return kamusKanvas[teks][i];
    return teks;
  };
  return {
    b,
    tr: (teks: Teks, isi?: Isi): string => {
      const s: string = cari(teks);
      if (!isi) return s;
      const hasil = s.replace(/\{(\w+)\}/g, (asli, k: string) => (k in isi ? String(isi[k]) : asli));
      return b === 'en'
        ? hasil
            .replace(
              /(\d\S*) ((?:[A-Za-z-]+ ){0,3}[A-Za-z-]+)\(s\)/g,
              (_, n: string, kata: string) => `${n} ${kata}${n === '1' ? '' : 's'}`,
            )
            .replace(/\(s\)/g, 's')
        : hasil;
    },
    trBebas: (teks: string): string => {
      const hasil = cari(teks);
      return b === 'id' || hasil !== teks ? hasil : (cocokkanPola?.(teks, b === 'en' ? 0 : 1) ?? teks);
    },
    notif: (teks: string): string => (b === 'id' ? teks : (cocokkanNotif?.(teks, b === 'en' ? 0 : 1) ?? teks)),
    kat: (nama: string) => namaKategori(nama, b),
    libur: (nama: string) => namaLibur(nama, b),
    tgl: (d: Date, opsi: Intl.DateTimeFormatOptions): string => {
      const o = b === 'zh' && opsi.month === 'long' ? { ...opsi, month: 'short' as const } : opsi;
      return new Intl.DateTimeFormat(LOKAL[b], o).format(d);
    },
    bln: (i: number) =>
      b === 'id' ? BULAN[i] : new Intl.DateTimeFormat(LOKAL[b], { month: 'short' }).format(new Date(2000, i, 1)),
    hari: (i: number, panjang: 'short' | 'long' = 'short') =>
      new Intl.DateTimeFormat(LOKAL[b], { weekday: panjang }).format(new Date(2024, 0, 1 + i)),
    angka: (n: number, desimal = 0): string => n.toLocaleString(LOKAL[b], { maximumFractionDigits: desimal }),
    ringkas: (n: number): string => {
      const a = Math.abs(n);
      if (b === 'id' || !Number.isFinite(n)) return formatShortIDR(n);
      const satuan: [number, string][] =
        b === 'en'
          ? [
              [1e9, 'B'],
              [1e6, 'M'],
              [1e3, 'K'],
            ]
          : [
              [1e8, '亿'],
              [1e4, '万'],
            ];
      const hit = satuan.find(([batas]) => a >= batas);
      if (!hit) return formatIDR(n);
      const nilai = n / hit[0];
      return `Rp${Number(nilai.toFixed(Math.abs(nilai) >= 1000 ? 0 : Math.abs(nilai) >= 100 ? 1 : 2))}${hit[1]}`;
    },
  };
};

export type AlatTeks = ReturnType<typeof buat>;
const ALAT: Record<Bahasa, AlatTeks> = { id: buat('id'), en: buat('en'), zh: buat('zh') };
export const teksId = ALAT.id;

const SUDAH =
  /^\/($|(app|input-cepat|dashboard|jejak-uang|laporan|transactions|rekening|cards|budget|nama-akun|recurring|kekayaan|investment|investasi|tabungan|market-data|impor|aplikasi|ai-leosiqra|kotak-masuk|fitur|onboarding|saran|pajak-center|langganan|dompet-bersama|usahaku|olahraga|olahragaku|sehat|ladang|teduh|fokus|cerita|stiker|kanvas|cek-keuangan|peta|tim|panduan-fitur|versi|bantuan|auth|masuk|hubungi-kami|install|layanan|mulai|contoh|izinkan-ai)(\/|$))/;

export const BahasaSelalu = createContext(false);

export function useTeks(selalu = false): AlatTeks {
  const b = useBahasa();
  const pathname = usePathname() ?? '';
  const paksa = useContext(BahasaSelalu);
  const siap = useSyncExternalStore(pantauKamus, kamusSiap, () => false);
  const pakai = b !== 'id' && (selalu || paksa || SUDAH.test(pathname));
  useEffect(() => {
    if (pakai) muatKamus();
  }, [pakai]);
  return pakai && siap ? ALAT[b] : ALAT.id;
}

export function useKamusOlahraga() {
  const { b } = useTeks();
  useSyncExternalStore(pantauKamus, kamusOlahragaSiap, () => false);
  useEffect(() => {
    if (b !== 'id') muatKamusOlahraga();
  }, [b]);
}

export function useKamusKanvas() {
  const { b } = useTeks();
  useSyncExternalStore(pantauKamus, kamusKanvasSiap, () => false);
  useEffect(() => {
    if (b !== 'id') muatKamusKanvas();
  }, [b]);
}

export function useLangDokumen() {
  const { b } = useTeks();
  useEffect(() => {
    document.documentElement.lang = b === 'zh' ? 'zh-Hans' : b;
    return () => {
      document.documentElement.lang = 'id';
    };
  }, [b]);
}

export function TeksBebas({ isi }: { isi: string }) {
  return useTeks().trBebas(isi);
}

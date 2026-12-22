'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useBahasa, type Bahasa } from '@/lib/bahasaDepan';
import { formatIDR, formatShortIDR } from '@/lib/utils';
import { KAMUS, type Teks } from './kamus';
import { namaKategori, namaLibur } from './namaBawaan';

// Terjemahan isi aplikasi (id/en/zh). Pilihan bahasanya satu, dipakai bersama layar depan
// (lib/bahasaDepan.ts); file ini hanya menambah kamus untuk layar di dalam aplikasi.
//
// Cara pakai: `const { tr } = useTeks();` lalu `tr('Total saldo')`. Kuncinya teks Indonesia itu sendiri:
// teks yang belum ada di kamus tidak lolos tsc, dan bahasa Indonesia selalu tampil apa adanya.
// Menambah halaman = bungkus teksnya dengan tr() dan isi KAMUS.
export type { Bahasa, Teks };
export type Isi = Record<string, string | number>;

const LOKAL: Record<Bahasa, string> = { id: 'id-ID', en: 'en-GB', zh: 'zh-CN' };

const buat = (b: Bahasa) => {
  const cari = (teks: string) => {
    if (b === 'id' || !Object.hasOwn(KAMUS, teks)) return teks;
    return KAMUS[teks as Teks][b === 'en' ? 0 : 1];
  };
  return {
    b,
    /** Terjemahan teks antarmuka; `{x}` diganti dari `isi`. */
    tr: (teks: Teks, isi?: Isi): string => {
      const s: string = cari(teks);
      if (!isi) return s;
      const hasil = s.replace(/\{(\w+)\}/g, (asli, k: string) => (k in isi ? String(isi[k]) : asli));
      // Jamak bahasa Inggris: "1 account(s)" → "1 account", "4 account(s)" → "4 accounts".
      return b === 'en'
        ? hasil.replace(/(\S+) (\w+)\(s\)/g, (_, n: string, kata: string) => `${n} ${kata}${n === '1' ? '' : 's'}`)
        : hasil;
    },
    /** Teks yang baru diketahui saat jalan (pesan galat, jawaban server): diterjemahkan kalau dikenal, kalau tidak apa adanya. */
    trBebas: cari,
    /** Nama kategori/subkategori BAWAAN untuk ditampilkan. Nama buatan user tidak berubah, dan yang disimpan tetap nama aslinya. */
    kat: (nama: string) => namaKategori(nama, b),
    libur: (nama: string) => namaLibur(nama, b),
    tgl: (d: Date, opsi: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOKAL[b], opsi).format(d),
    /** Nominal ringkas: "Rp1,07 jt" / "Rp1.07M" / "Rp107万". */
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
      return hit ? `Rp${Number((n / hit[0]).toFixed(2))}${hit[1]}` : formatIDR(n);
    },
  };
};

export type AlatTeks = ReturnType<typeof buat>;
const ALAT: Record<Bahasa, AlatTeks> = { id: buat('id'), en: buat('en'), zh: buat('zh') };
export const teksId = ALAT.id;

// Halaman yang sudah diterjemahkan. Komponen bersama (mis. pemilih kategori) juga dipakai web,
// yang belum diterjemahkan: di sana tetap bahasa Indonesia supaya satu halaman tidak campur.
const SUDAH = /^\/(app|input-cepat)(\/|$)/;

/** Alat terjemahan bahasa aktif. Objeknya tetap selama bahasanya sama (aman jadi dependensi hook). */
export function useTeks(): AlatTeks {
  const b = useBahasa();
  const pathname = usePathname() ?? '';
  return SUDAH.test(pathname) ? ALAT[b] : ALAT.id;
}

/** Samakan <html lang> dengan bahasa aktif (pelafalan pembaca layar & bentuk huruf Mandarin). */
export function useLangDokumen() {
  const { b } = useTeks();
  useEffect(() => {
    document.documentElement.lang = b === 'zh' ? 'zh-Hans' : b;
    return () => {
      document.documentElement.lang = 'id';
    };
  }, [b]);
}

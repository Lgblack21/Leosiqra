'use client';

import { useMemo } from 'react';
import { useTeks, type AlatTeks } from '@/lib/bahasa/teks';

// Bentuk tampilan Sehatku per bahasa. Daftar cek, jenis polis, dan subkategori biaya disimpan dalam bahasa Indonesia;
// terjemahannya hanya saat ditampilkan.
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const num = (n: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Math.round(n));
const rpSingkat = (n: number) =>
  n >= 1_000_000_000
    ? `Rp${(n / 1e9).toFixed(1).replace('.', ',')} M`
    : n >= 1_000_000
      ? `Rp${(n / 1e6).toFixed(1).replace('.', ',')} jt`
      : n >= 1000
        ? `Rp${num(n / 1000)} rb`
        : `Rp${num(n)}`;

const buat = ({ b, kat, trBebas, tgl, bln, ringkas }: AlatTeks) => {
  const luar = (d: string) => tgl(new Date(`${d}T00:00:00`), { day: 'numeric', month: 'short', year: 'numeric' });
  return {
    /** "7 Nov 2026" / "2026年11月7日". */
    dmy: (d: string) => {
      if (b !== 'id') return luar(d);
      const [y, m, dd] = d.split('-').map(Number);
      return `${dd} ${BULAN[m - 1]} ${y}`;
    },
    /** "07/11/2026"; bahasa lain memakai nama bulan supaya urutan hari-bulan tidak membingungkan. */
    garis: (d: string) => (b === 'id' ? d.split('-').reverse().join('/') : luar(d)),
    bulan: (i: number) => (b === 'id' ? BULAN[i] : bln(i)),
    singkat: b === 'id' ? rpSingkat : ringkas,
    /** Nama bawaan (jenis polis, subkategori Kesehatan). Nama buatan pengguna tampil apa adanya. */
    nama: (s: string) => (kat(s) !== s ? kat(s) : trBebas(s)),
  };
};

export function useTampilSehat() {
  const alat = useTeks();
  return useMemo(() => buat(alat), [alat]);
}

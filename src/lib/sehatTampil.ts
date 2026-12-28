'use client';

import { useMemo } from 'react';
import { useTeks, type AlatTeks } from '@/lib/bahasa/teks';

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
    dmy: (d: string) => {
      if (b !== 'id') return luar(d);
      const [y, m, dd] = d.split('-').map(Number);
      return `${dd} ${BULAN[m - 1]} ${y}`;
    },
    garis: (d: string) => (b === 'id' ? d.split('-').reverse().join('/') : luar(d)),
    bulan: (i: number) => (b === 'id' ? BULAN[i] : bln(i)),
    singkat: b === 'id' ? rpSingkat : ringkas,
    nama: (s: string) => (kat(s) !== s ? kat(s) : trBebas(s)),
  };
};

export function useTampilSehat() {
  const alat = useTeks();
  return useMemo(() => buat(alat), [alat]);
}

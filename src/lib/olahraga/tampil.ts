'use client';

import { useMemo } from 'react';
import { useTeks, type AlatTeks } from '@/lib/bahasa/teks';
import type { JadwalItem } from './jadwal';
import { HABIT_TEMPLATES } from './kebiasaan';
import type { Gerakan } from './types';

const NAMA_BAWAAN = new Set(HABIT_TEMPLATES.map((h) => h.name));
const SATUAN_BAWAAN = new Set(HABIT_TEMPLATES.flatMap((h) => h.unit ?? []));
const SHIFT_BAWAAN = new Set(['Pagi', 'Sore', 'Malam']);

const buat = ({ b, tr, trBebas, angka }: AlatTeks) => {
  const jam = (s: string) => (b === 'id' ? s.replace(':', '.') : s.replace('.', ':'));
  const jumlahSatuan = (satuan: string, n: number) =>
    satuan === 'menit'
      ? tr('{n} menit', { n })
      : satuan === 'detik'
        ? tr('{n} detik', { n })
        : b === 'id'
          ? `${n} ulang`
          : tr('{n} ulangan', { n });
  const shift = (label: string) => (b !== 'id' && SHIFT_BAWAAN.has(label) ? trBebas(`Shift ${label}`) : label);
  const baris = (s: string) => {
    const m = b === 'id' ? null : /^(\S+) (.+?) (?:(\d+)×)?(\d+) (ulang|detik|menit)$/.exec(s);
    if (!m) return trBebas(s);
    const isi = jumlahSatuan(m[5], Number(m[4]));
    return `${m[1]} ${trBebas(m[2])}, ${m[3] ? `${m[3]} × ${isi}` : isi}`;
  };
  const judul = (s: string) => {
    const kerja = /^Kerja sampai (.+)$/.exec(s);
    if (kerja) return tr('Kerja sampai {t}', { t: jam(kerja[1]) });
    const buka = /^Jendela makan buka \((\d+) jam\)$/.exec(s);
    if (buka) return tr('Jendela makan buka ({n} jam)', { n: buka[1] });
    return baris(s);
  };
  const isi = (s: string) => {
    const m = /^±(\d+) menit$/.exec(s);
    return m ? `±${tr('{n} menit', { n: m[1] })}` : trBebas(s);
  };
  const tempat = (s: string) =>
    s
      .split(' · ')
      .map((x) => x.split(' / ').map(trBebas).join(' / '))
      .join(' · ');
  return {
    jam,
    dosis: (g: Pick<Gerakan, 'satuan'>, it: { set: number; jumlah: number }) => {
      if (g.satuan === 'menit' && it.set === 1) return tr('{n} menit', { n: it.jumlah });
      const satu = g.satuan === 'ulang' && b === 'id' ? `${it.jumlah}×` : jumlahSatuan(g.satuan, it.jumlah);
      return `${tr('{n} set', { n: it.set })} × ${satu}`;
    },
    shift,
    shiftHari: (s: string) => {
      if (b === 'id') return s;
      if (s === 'Libur') return tr('Libur kerja');
      const m = /^(.*) \((\d\d\.\d\d)–(\d\d\.\d\d)\)$/.exec(s);
      if (!m) return s;
      return `${m[1] === 'Jam kerja biasa' ? tr('Jam kerja biasa') : shift(m[1])} (${jam(m[2])}–${jam(m[3])})`;
    },
    kebiasaan: (nama: string) => (NAMA_BAWAAN.has(nama) ? trBebas(nama) : nama),
    satuan: (u: string | null | undefined) => (u && SATUAN_BAWAAN.has(u) ? trBebas(u) : (u ?? '')),
    jadwal: (it: JadwalItem): JadwalItem =>
      b === 'id'
        ? it
        : {
            ...it,
            jam: jam(it.jam),
            judul: judul(it.judul),
            isi: it.isi && isi(it.isi),
            tempat: it.tempat && tempat(it.tempat),
            detail: it.detail?.map(baris),
          },
    kalimat: (s: string) => {
      if (b === 'id') return s;
      const batas = /^Kalori tidak diturunkan di bawah ([\d.]+) kkal\/hari/.exec(s);
      if (batas)
        return tr(
          'Kalori tidak diturunkan di bawah {n} kkal/hari (batas aman tanpa pengawasan dokter). Tambah gerak supaya defisitnya dari aktivitas.',
          { n: angka(Number(batas[1].replace(/\./g, ''))) },
        );
      const target = /^Target kalorimu ±([\d.]+) kkal\/hari/.exec(s);
      if (target)
        return tr('Target kalorimu ±{n} kkal/hari. Porsi nasi cukup 1/2 centong per makan.', {
          n: angka(Number(target[1].replace(/\./g, ''))),
        });
      return trBebas(s);
    },
    baca: (s: string) => Number(b === 'id' ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')) || 0,
    tulis: (n: number) => (b === 'id' ? String(n).replace('.', ',') : String(n)),
  };
};

export function useTampilFit() {
  const alat = useTeks();
  return useMemo(() => buat(alat), [alat]);
}

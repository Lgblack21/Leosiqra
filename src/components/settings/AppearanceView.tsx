'use client';

import { Monitor, Sun, Moon, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme, type ThemeMode } from '@/context/ThemeContext';
import { TEXT_SIZES, useTextSize } from '@/lib/textSize';
import { useTema } from '@/lib/tema';
import { PilihBahasa } from './PilihBahasa';
import { TemaGrid } from './TemaPicker';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

// Pengaturan → Tampilan: Tema warna, Mode gelap, Ukuran teks. Disimpan per perangkat (localStorage, sama dengan
// aplikasi HP). Web masih bertahap — lihat lib/webTheme.ts.
const MODES: { id: ThemeMode; label: Teks; desc: Teks; icon: React.ElementType; preview: string }[] = [
  {
    id: 'system',
    label: 'Ikuti perangkat',
    desc: 'Terang di siang hari, gelap kalau HP/laptop-mu sedang mode gelap.',
    icon: Monitor,
    preview: 'bg-gradient-to-br from-[#f5f6fa] from-50% to-[#0b1020] to-50%',
  },
  { id: 'light', label: 'Terang', desc: 'Selalu terang.', icon: Sun, preview: 'bg-[#f5f6fa]' },
  {
    id: 'dark',
    label: 'Gelap',
    desc: 'Lebih nyaman di malam hari & hemat baterai layar OLED.',
    icon: Moon,
    preview: 'bg-[#0b1020]',
  },
];

export const THEME_LABEL: Record<ThemeMode, Teks> = { system: 'Ikuti perangkat', light: 'Terang', dark: 'Gelap' };

export function AppearanceView() {
  const { tr, trBebas } = useTeks();
  const { theme, setTheme } = useTheme();
  const { size, setSize } = useTextSize();
  const { info } = useTema();
  return (
    <div className="space-y-4">
      <p className="px-1 fs-12 font-bold uppercase tracking-wider text-slate-400">{tr('Bahasa')}</p>
      <PilihBahasa />
      <p className="px-1 fs-13 leading-snug text-slate-500">
        {tr(
          'Bahasa Inggris dan Mandarin menyusul bertahap di web. Halaman yang belum diterjemahkan tetap berbahasa Indonesia.',
        )}
      </p>
      <div className="flex items-end justify-between px-1">
        <p className="fs-12 font-bold uppercase tracking-wider text-slate-400">{tr('Tema')}</p>
        <p className="fs-12 font-semibold text-indigo-600">
          {info.emoji} {trBebas(info.nama)}
        </p>
      </div>
      <TemaGrid />
      <p className="px-1 fs-12.5 leading-snug text-slate-500">
        {tr(
          'Tema mengganti warna & motif latar di semua halaman, web maupun aplikasi HP. Warna hijau (pemasukan) dan merah (pengeluaran) tetap sama supaya angka uangmu tidak membingungkan.',
        )}
      </p>
      <p className="px-1 pt-2 fs-12 font-bold uppercase tracking-wider text-slate-400">{tr('Mode gelap')}</p>
      <div className="grid grid-cols-3 gap-2">
        {MODES.map((m) => {
          const on = theme === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setTheme(m.id)}
              aria-pressed={on}
              className={cn(
                'rounded-[20px] p-2 text-left ring-1 transition',
                on ? 'ring-2 ring-indigo-500' : 'ring-slate-200 hover:ring-slate-300',
              )}
            >
              <span className={cn('relative block h-20 overflow-hidden rounded-[14px] ring-1 ring-black/5', m.preview)}>
                <span className="absolute left-2 top-2 h-2 w-8 rounded-full bg-white/70" />
                <span className="absolute left-2 top-6 h-8 w-12 rounded-lg bg-indigo-500/80" />
                {on && (
                  <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="mt-2 flex items-center gap-1.5 px-1 fs-13 font-semibold text-slate-900">
                <m.icon size={14} /> {tr(m.label)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="px-1 fs-13 leading-snug text-slate-500">{tr(MODES.find((m) => m.id === theme)!.desc)}</p>
      <p className="px-1 pt-2 fs-12 font-bold uppercase tracking-wider text-slate-400">{tr('Ukuran teks')}</p>
      <div className="grid grid-cols-3 gap-2">
        {TEXT_SIZES.map((t) => {
          const on = size === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSize(t.id)}
              aria-pressed={on}
              className={cn(
                'flex h-20 flex-col items-center justify-center gap-1 rounded-[20px] ring-1 transition',
                on ? 'bg-indigo-50 ring-2 ring-indigo-500' : 'ring-slate-200 hover:ring-slate-300',
              )}
            >
              <span
                className="font-black leading-none text-slate-900"
                style={{ fontSize: t.id === 'kecil' ? 15 : t.id === 'sedang' ? 19 : 23 }}
              >
                {tr('Aa')}
              </span>
              <span className="fs-12.5 font-semibold text-slate-700">{trBebas(t.label)}</span>
            </button>
          );
        })}
      </div>
      <p className="px-1 fs-13 leading-snug text-slate-500">
        {trBebas(TEXT_SIZES.find((t) => t.id === size)?.desc ?? '')}
      </p>
      <div className="rounded-2xl bg-slate-50 p-3 fs-12 leading-relaxed text-slate-500 ring-1 ring-slate-200">
        {tr(
          'Tema, mode gelap & ukuran teks disimpan di perangkat ini. Mode gelap web masih bertahap (beberapa halaman menyusul); aplikasi HP sudah gelap sepenuhnya.',
        )}
      </div>
    </div>
  );
}

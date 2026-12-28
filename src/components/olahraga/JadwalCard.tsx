'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Apple,
  Briefcase,
  ChevronDown,
  Clock,
  Footprints,
  Lightbulb,
  MapPin,
  Moon,
  RefreshCw,
  Sunrise,
  UtensilsCrossed,
} from 'lucide-react';
import { setShiftHari, type ProgramAktif } from '@/lib/olahraga/api';
import { jadwalHari, type JadwalItem, type JadwalJenis } from '@/lib/olahraga/jadwal';
import { METODE, METODE_BY_KEY } from '@/lib/olahraga/metode';
import { shiftDay } from '@/lib/olahraga/kebiasaan';
import type { FitKerja } from '@/lib/olahraga/program';
import { statusMetode } from '@/lib/olahraga/rules';
import type { FitProfile, MetodeKey } from '@/lib/olahraga/types';
import { useTampilFit } from '@/lib/olahraga/tampil';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Tab Jadwal (tanpa AI): kapan bangun, makan apa (yang gampang dicari), kapan olahraga, sesuai shift kerja hari
// itu + pola makan. Dibuat ringkas: satu baris per jadwal, ketuk untuk detail. Pola diambil dari program aktif;
// tanpa program, member memilih sendiri (disimpan di perangkat).

const POLA_KEY = 'olahragaku-pola';
const IKON: Record<JadwalJenis, typeof Clock> = {
  bangun: Sunrise,
  makan: UtensilsCrossed,
  camilan: Apple,
  olahraga: Footprints,
  kerja: Briefcase,
  tidur: Moon,
  jendela: Clock,
};
const WARNA: Record<JadwalJenis, string> = {
  bangun: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  makan: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
  camilan: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
  olahraga: 'bg-gradient-to-br from-[#1d4ed8] to-[#14b8a6] text-white',
  kerja: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  tidur: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  jendela: 'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
};

const menit = (jam: string) => {
  const [h, m] = jam.split('.').map(Number);
  return h * 60 + m;
};

// Indeks jadwal berikutnya untuk hari ini. Jadwal bisa lewat tengah malam (shift malam), jadi jam dibuat menaik.
function indeksBerikutnya(items: JadwalItem[], now: number): number {
  let geser = 0;
  let prev = -1;
  for (let i = 0; i < items.length; i++) {
    let m = menit(items[i].jam) + geser;
    if (m < prev) {
      geser += 1440;
      m += 1440;
    }
    prev = m;
    if (m >= now) return i;
  }
  return -1;
}

export function JadwalCard({
  profile,
  kerja,
  today,
  program,
  onChanged,
  onToast,
  onLatihan,
}: {
  profile: FitProfile;
  kerja: FitKerja;
  today: string;
  program: ProgramAktif | null;
  onChanged: () => Promise<void>;
  onToast: (m: string) => void;
  onLatihan: () => void;
}) {
  const { b, tr, trBebas } = useTeks();
  const tampil = useTampilFit();
  const [hari, setHari] = useState<0 | 1>(0);
  const [geser, setGeser] = useState(0);
  const [buka, setBuka] = useState<number | null>(null);
  const [busy, setBusy] = useState('');
  const [now, setNow] = useState<number | null>(null);
  const [polaPilih, setPolaPilih] = useState<MetodeKey>(() => {
    try {
      const v = window.localStorage.getItem(POLA_KEY) as MetodeKey | null;
      if (v && METODE_BY_KEY[v]) return v;
    } catch {
      /* abaikan */
    }
    return 'isi-piringku';
  });
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setNow(d.getHours() * 60 + d.getMinutes());
    };
    tick();
    const t = window.setInterval(tick, 60_000);
    return () => window.clearInterval(t);
  }, []);
  const date = hari === 0 ? today : shiftDay(today, 1);
  const pola = program?.diet_key ?? polaPilih;
  const bolehPola = useMemo(() => METODE.filter((m) => statusMetode(m.key, profile).boleh), [profile]);
  const j = useMemo(
    () =>
      jadwalHari({
        profile,
        kerja,
        date,
        pola,
        plan: program?.plan ?? null,
        programStart: program?.start ?? null,
        geser,
      }),
    [profile, kerja, date, pola, program, geser],
  );
  const next = hari === 0 && now !== null ? indeksBerikutnya(j.items, now) : -1;
  const pilihShift = async (id: string | null) => {
    setBusy(id ?? 'libur');
    try {
      await setShiftHari(date, id);
      await onChanged();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Gagal menyimpan shift.');
    } finally {
      setBusy('');
    }
  };
  const shiftDipilih = kerja.hari[date] ?? null;
  const chip = (aktif: boolean) =>
    cn(
      'h-8 shrink-0 whitespace-nowrap rounded-full px-3 fs-12 font-bold transition',
      aktif
        ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-900'
        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    );

  return (
    <div className="space-y-3">
      <section className="space-y-3 rounded-[24px] bg-white p-4 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate fs-13 font-bold text-slate-500 dark:text-slate-400">
            {tampil.shiftHari(j.shiftLabel)}
          </p>
          <div className="flex shrink-0 rounded-full bg-slate-100 p-1 dark:bg-slate-800">
            {(['Hari ini', 'Besok'] as const).map((l, i) => (
              <button
                key={l}
                type="button"
                onClick={() => {
                  setHari(i as 0 | 1);
                  setBuka(null);
                }}
                className={cn(
                  'h-7 whitespace-nowrap rounded-full px-3 fs-12 font-bold',
                  hari === i
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400',
                )}
              >
                {trBebas(l)}
              </button>
            ))}
          </div>
        </div>

        {kerja.mode === 'shift' ? (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={tr('Shift')}>
            {kerja.shifts.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={Boolean(busy)}
                onClick={() => pilihShift(s.id)}
                aria-pressed={shiftDipilih === s.id}
                className={chip(shiftDipilih === s.id)}
              >
                {busy === s.id ? '…' : tampil.shift(s.label)}
              </button>
            ))}
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => pilihShift(null)}
              aria-pressed={!shiftDipilih}
              className={chip(!shiftDipilih)}
            >
              {busy === 'libur' ? '…' : b === 'id' ? tr('Libur') : tr('Libur kerja')}
            </button>
          </div>
        ) : (
          <p className="fs-12 text-slate-500 dark:text-slate-400">
            {tr('Kerja shift? Atur di kartu')} <b>{tr('Jam kerja')}</b>{' '}
            {tr('(tab Program), jadwal ini ikut menyesuaikan.')}
          </p>
        )}

        <div className="flex items-center gap-2">
          {program ? (
            <span className="min-w-0 flex-1 truncate rounded-full bg-teal-50 px-3 py-1.5 fs-12 font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
              {METODE_BY_KEY[pola]?.emoji} {trBebas(METODE_BY_KEY[pola]?.nama ?? '')}
            </span>
          ) : (
            <select
              value={polaPilih}
              onChange={(e) => {
                const v = e.target.value as MetodeKey;
                setPolaPilih(v);
                try {
                  window.localStorage.setItem(POLA_KEY, v);
                } catch {
                  /* abaikan */
                }
              }}
              className="h-8 min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-3 fs-12 font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:[color-scheme:dark]"
              aria-label={tr('Pola makan')}
            >
              {bolehPola.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.emoji} {trBebas(m.nama)}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => {
              setGeser((g) => g + 1);
              onToast('Menu diganti.');
            }}
            aria-label={tr('Ganti menu')}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-3 fs-12 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw size={13} /> {tr('Menu')}
          </button>
        </div>
      </section>

      <ol className="overflow-hidden rounded-[24px] bg-white shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
        {j.items.map((asli, i) => {
          const it = tampil.jadwal(asli);
          const Icon = IKON[it.jenis];
          const open = buka === i;
          const lewat = next !== -1 && i < next;
          const sekarang = i === next;
          const punyaDetail = Boolean(it.isi || it.tempat || it.detail?.length);
          return (
            <li
              key={`${it.jam}-${i}`}
              className={cn(
                'border-b border-slate-100 last:border-0 dark:border-slate-800',
                sekarang && 'bg-gradient-to-r from-blue-50 to-teal-50 dark:from-blue-500/10 dark:to-teal-500/10',
              )}
            >
              <button
                type="button"
                disabled={!punyaDetail}
                onClick={() => setBuka(open ? null : i)}
                aria-expanded={punyaDetail ? open : undefined}
                className={cn('flex w-full items-center gap-3 px-4 py-3 text-left', lewat && 'opacity-50')}
              >
                <span className="w-10 shrink-0 fs-13 font-black tabular-nums text-slate-900 dark:text-white">
                  {it.jam}
                </span>
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', WARNA[it.jenis])}>
                  <Icon size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        'truncate fs-14 font-bold',
                        it.jenis === 'kerja' || it.jenis === 'jendela'
                          ? 'text-slate-500 dark:text-slate-400'
                          : 'text-slate-900 dark:text-white',
                      )}
                    >
                      {it.judul}
                    </span>
                  </span>
                  {(it.isi && !open) || sekarang ? (
                    <span className="block truncate fs-12 text-slate-500 dark:text-slate-400">
                      {sekarang ? (
                        <b className="font-black text-teal-700 dark:text-teal-300">
                          {tr('Berikutnya')}
                          {it.isi && !open ? ' · ' : ''}
                        </b>
                      ) : null}
                      {open ? '' : it.isi}
                    </span>
                  ) : null}
                </span>
                {punyaDetail ? (
                  <ChevronDown
                    size={16}
                    className={cn('shrink-0 text-slate-400 transition-transform', open && 'rotate-180')}
                  />
                ) : null}
              </button>
              {open ? (
                <div className="space-y-1.5 px-4 pb-3 pl-[108px] fs-13 text-slate-600 dark:text-slate-300">
                  {it.isi ? <p className="leading-snug">{it.isi}</p> : null}
                  {it.tempat ? (
                    <p className="flex items-start gap-1 fs-12 font-semibold text-slate-400">
                      <MapPin size={12} className="mt-0.5 shrink-0" /> {it.tempat}
                    </p>
                  ) : null}
                  {it.detail?.length ? (
                    <ul className="space-y-1 fs-12">
                      {it.detail.map((d) => (
                        <li key={d}>• {d}</li>
                      ))}
                    </ul>
                  ) : null}
                  {it.jenis === 'olahraga' ? (
                    <button
                      type="button"
                      onClick={onLatihan}
                      className="mt-1 rounded-full bg-slate-950 px-3 py-1.5 fs-12 font-bold text-white dark:bg-white dark:text-slate-900"
                    >
                      {tr('Catat di Latihan')}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      {j.catatan.length ? (
        <div className="space-y-1 rounded-[20px] bg-amber-50 px-4 py-3 fs-12 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          {j.catatan.map((c) => (
            <p key={c} className="flex gap-2">
              <Lightbulb size={14} className="mt-px shrink-0" /> {tampil.kalimat(c)}
            </p>
          ))}
        </div>
      ) : null}
      <p className="px-1 fs-11 text-slate-400">
        {tr('Perkiraan umum, bukan saran medis. Geser jamnya sesuai kebutuhanmu.')}
      </p>
    </div>
  );
}

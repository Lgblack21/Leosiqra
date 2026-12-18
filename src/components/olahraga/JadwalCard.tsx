'use client';

import { useMemo, useState } from 'react';
import {
  Apple,
  Briefcase,
  CalendarClock,
  ChevronDown,
  Clock,
  Footprints,
  MapPin,
  Moon,
  RefreshCw,
  Sunrise,
  UtensilsCrossed,
} from 'lucide-react';
import { setShiftHari, type ProgramAktif } from '@/lib/olahraga/api';
import { jadwalHari, type JadwalJenis } from '@/lib/olahraga/jadwal';
import { METODE, METODE_BY_KEY } from '@/lib/olahraga/metode';
import { shiftDay } from '@/lib/olahraga/kebiasaan';
import type { FitKerja } from '@/lib/olahraga/program';
import { statusMetode } from '@/lib/olahraga/rules';
import type { FitProfile, MetodeKey } from '@/lib/olahraga/types';
import { cn } from '@/lib/utils';

// Jadwal harian (tanpa AI): kapan bangun, makan apa (yang gampang dicari), kapan olahraga, sesuai shift kerja
// hari itu + pola makan. Pola diambil dari program aktif; tanpa program, member memilih sendiri (disimpan di perangkat).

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
  const [hari, setHari] = useState<0 | 1>(0);
  const [geser, setGeser] = useState(0);
  const [buka, setBuka] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [polaPilih, setPolaPilih] = useState<MetodeKey>(() => {
    try {
      const v = window.localStorage.getItem(POLA_KEY) as MetodeKey | null;
      if (v && METODE_BY_KEY[v]) return v;
    } catch {
      /* abaikan */
    }
    return 'isi-piringku';
  });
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

  return (
    <section className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200/70 md:p-6 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1d4ed8] to-[#14b8a6] text-white">
            <CalendarClock size={19} />
          </span>
          <div>
            <p className="fs-16 font-black text-slate-900 dark:text-white">
              Jadwal {hari === 0 ? 'hari ini' : 'besok'}
            </p>
            <p className="fs-12 text-slate-500 dark:text-slate-400">{j.shiftLabel}</p>
          </div>
        </div>
        <div className="flex rounded-full bg-slate-100 p-1 dark:bg-slate-800">
          {(['Hari ini', 'Besok'] as const).map((l, i) => (
            <button
              key={l}
              type="button"
              onClick={() => setHari(i as 0 | 1)}
              className={cn(
                'h-8 whitespace-nowrap rounded-full px-3 fs-12 font-bold',
                hari === i
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {kerja.mode === 'shift' ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {kerja.shifts.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={Boolean(busy)}
              onClick={() => pilihShift(s.id)}
              className={cn(
                'rounded-full px-3 py-1.5 fs-12 font-bold ring-1 transition',
                shiftDipilih === s.id
                  ? 'bg-slate-950 text-white ring-slate-950 dark:bg-white dark:text-slate-900'
                  : 'bg-white text-slate-600 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700',
              )}
            >
              {busy === s.id ? '…' : `${s.label} ${s.mulai.replace(':', '.')}–${s.selesai.replace(':', '.')}`}
            </button>
          ))}
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => pilihShift(null)}
            className={cn(
              'rounded-full px-3 py-1.5 fs-12 font-bold ring-1 transition',
              !shiftDipilih
                ? 'bg-slate-950 text-white ring-slate-950 dark:bg-white dark:text-slate-900'
                : 'bg-white text-slate-600 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700',
            )}
          >
            {busy === 'libur' ? '…' : 'Libur'}
          </button>
        </div>
      ) : (
        <p className="mt-3 fs-12 text-slate-500 dark:text-slate-400">
          Kerja shift? Atur di kartu <b>Jam kerja</b> di bawah, jadwal ini ikut menyesuaikan.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 fs-12">
        <span className="font-bold text-slate-500 dark:text-slate-400">Pola makan:</span>
        {program ? (
          <span className="rounded-full bg-teal-50 px-3 py-1 font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
            {METODE_BY_KEY[pola]?.emoji} {METODE_BY_KEY[pola]?.nama} · dari programmu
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
            className="h-8 rounded-full border border-slate-200 bg-white px-3 fs-12 font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:[color-scheme:dark]"
            aria-label="Pola makan"
          >
            {bolehPola.map((m) => (
              <option key={m.key} value={m.key}>
                {m.emoji} {m.nama}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          onClick={() => setGeser((g) => g + 1)}
          className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full bg-slate-100 px-3 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RefreshCw size={13} /> Ganti menu
        </button>
      </div>

      <ol className="relative mt-5 space-y-1 before:absolute before:bottom-3 before:left-[19px] before:top-3 before:w-0.5 before:bg-slate-100 dark:before:bg-slate-800">
        {j.items.map((it, i) => {
          const Icon = IKON[it.jenis];
          const key = `${it.jam}-${i}`;
          const olahraga = it.jenis === 'olahraga';
          const open = buka === key;
          return (
            <li key={key} className="relative flex gap-3">
              <span
                className={cn(
                  'relative z-[1] mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900',
                  WARNA[it.jenis],
                )}
              >
                <Icon size={17} />
              </span>
              <div
                className={cn(
                  'min-w-0 flex-1 rounded-2xl px-3 py-2.5',
                  olahraga &&
                    'bg-gradient-to-br from-blue-50 to-teal-50 ring-1 ring-teal-100 dark:from-blue-500/10 dark:to-teal-500/10 dark:ring-teal-500/20',
                )}
              >
                <div className="flex items-baseline gap-2">
                  <span className="w-11 shrink-0 fs-13 font-black tabular-nums text-slate-900 dark:text-white">
                    {it.jam}
                  </span>
                  <p
                    className={cn(
                      'min-w-0 flex-1 fs-14 font-bold',
                      it.jenis === 'kerja' || it.jenis === 'jendela'
                        ? 'text-slate-500 dark:text-slate-400'
                        : 'text-slate-900 dark:text-white',
                    )}
                  >
                    {it.judul}
                  </p>
                </div>
                {it.isi ? (
                  <p className="mt-0.5 pl-[52px] fs-13 leading-snug text-slate-600 dark:text-slate-300">{it.isi}</p>
                ) : null}
                {it.tempat ? (
                  <p className="mt-1 flex items-start gap-1 pl-[52px] fs-11 font-semibold text-slate-400">
                    <MapPin size={11} className="mt-px shrink-0" /> {it.tempat}
                  </p>
                ) : null}
                {olahraga && it.detail?.length ? (
                  <div className="pl-[52px]">
                    <button
                      type="button"
                      onClick={() => setBuka(open ? null : key)}
                      className="mt-1.5 inline-flex items-center gap-1 fs-12 font-bold text-teal-700 dark:text-teal-300"
                    >
                      {open ? 'Tutup' : 'Lihat caranya'}
                      <ChevronDown size={13} className={cn('transition-transform', open && 'rotate-180')} />
                    </button>
                    {open ? (
                      <ul className="mt-1.5 space-y-1 fs-12 text-slate-600 dark:text-slate-300">
                        {it.detail.map((d) => (
                          <li key={d}>• {d}</li>
                        ))}
                      </ul>
                    ) : null}
                    <button
                      type="button"
                      onClick={onLatihan}
                      className="mt-2 block rounded-full bg-slate-950 px-3 py-1.5 fs-12 font-bold text-white dark:bg-white dark:text-slate-900"
                    >
                      Catat di Latihan
                    </button>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      {j.catatan.length ? (
        <ul className="mt-4 space-y-1 rounded-2xl bg-slate-50 p-3 fs-12 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          {j.catatan.map((c) => (
            <li key={c}>💡 {c}</li>
          ))}
        </ul>
      ) : null}
      <p className="mt-3 fs-11 text-slate-400">
        Jadwal ini perkiraan umum, bukan saran medis. Geser jamnya sesuai kebutuhanmu.
      </p>
    </section>
  );
}

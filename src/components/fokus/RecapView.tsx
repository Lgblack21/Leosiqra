'use client';

import { useState } from 'react';
import { Flame, Timer, Trash2, TrendingUp } from 'lucide-react';
import { LeoMascot } from '@/components/mascot/LeoMascot';
import { FOCUS_KINDS, deleteSession, isServerReady, summarize, todayWib, type FocusSession } from '@/lib/focus/store';
import { lamaFokus, namaKegiatan } from '@/lib/focus/teks';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

const card = 'rounded-[28px] bg-white ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800';
const KIND = new Map(FOCUS_KINDS.map((k) => [k.id, k]));

export function RecapView({ sessions, onStart }: { sessions: FocusSession[]; onStart: () => void }) {
  const teks = useTeks();
  const { tr, trBebas, tgl } = teks;
  const [ask, setAsk] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const sum = summarize(sessions);
  const max = Math.max(1500, ...sum.week.map((w) => w.sec));
  const today = todayWib();
  const ready = isServerReady();

  if (!sessions.length) {
    return (
      <section className={cn(card, 'flex flex-col items-center px-6 py-10 text-center')}>
        <LeoMascot mood="idle" size={130} />
        <p className="mt-2 fs-17 font-bold text-slate-900 dark:text-white">{tr('Belum ada sesi fokus')}</p>
        <p className="mt-1 max-w-sm fs-13 text-slate-500 dark:text-slate-400">
          {tr('Mulai satu sesi — Leo yang mencatat berapa lama kamu fokus, beruntun berapa hari, dan buat apa saja.')}
        </p>
        <button
          type="button"
          onClick={onStart}
          className="mt-5 rounded-full bg-slate-900 px-6 py-3 fs-14 font-bold text-white dark:bg-white dark:text-slate-900"
        >
          {tr('Mulai fokus')}
        </button>
      </section>
    );
  }

  const remove = async (id: string) => {
    setErr('');
    try {
      await deleteSession(id);
      setAsk(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Gagal menghapus.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5 md:gap-4">
        {[
          {
            icon: Timer,
            label: tr('Hari ini'),
            value: lamaFokus(sum.todaySec, teks),
            sub: tr('{n} sesi selesai', { n: sum.todayDone }),
            tone: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 dark:text-indigo-300',
          },
          {
            icon: TrendingUp,
            label: tr('{n} hari', { n: 7 }),
            value: lamaFokus(sum.weekSec, teks),
            sub: tr('rata-rata {a}/hari', { a: lamaFokus(sum.weekSec / 7, teks) }),
            tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-300',
          },
          {
            icon: Flame,
            label: tr('Beruntun'),
            value: tr('{n} hari', { n: sum.streak }),
            sub: tr('min. 10 mnt/hari'),
            tone: 'text-orange-600 bg-orange-50 dark:bg-orange-500/15 dark:text-orange-300',
          },
        ].map(({ icon: Icon, label, value, sub, tone }) => (
          <div key={label} className={cn(card, 'min-w-0 p-3.5 md:p-5')}>
            <span className={cn('flex h-8 w-8 items-center justify-center rounded-xl', tone)}>
              <Icon size={16} />
            </span>
            <p className="mt-2 fs-12 font-semibold text-slate-500">{label}</p>
            <p className="truncate fs-17 font-extrabold tracking-tight text-slate-900 dark:text-white md:fsh-22">
              {value}
            </p>
            <p className="truncate fs-11 text-slate-400 md:fs-12">{sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className={cn(card, 'p-4 md:p-5')}>
          <p className="fs-15 font-bold text-slate-900 dark:text-white">{tr('7 hari terakhir')}</p>
          <div className="mt-4 flex h-40 items-end gap-2 md:gap-3">
            {sum.week.map((w) => (
              <div key={w.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <span className="fs-10 font-semibold tabular-nums text-slate-400">
                  {w.sec ? Math.round(w.sec / 60) : ''}
                </span>
                <div
                  className={cn(
                    'w-full max-w-[38px] rounded-xl transition-[height] duration-500',
                    w.date === today ? 'bg-indigo-600' : 'bg-indigo-200 dark:bg-indigo-500/40',
                  )}
                  style={{ height: `${Math.max(w.sec ? 6 : 3, (w.sec / max) * 100)}%` }}
                />
                <span
                  className={cn(
                    'fs-11 font-semibold',
                    w.date === today ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-400',
                  )}
                >
                  {tgl(new Date(`${w.date}T00:00:00Z`), { weekday: 'short', timeZone: 'UTC' })}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2 fs-11 text-slate-400">{tr('Angka di atas batang = menit fokus.')}</p>
        </section>

        <section className={cn(card, 'p-4 md:p-5')}>
          <p className="fs-15 font-bold text-slate-900 dark:text-white">{tr('Buat apa saja (7 hari)')}</p>
          <div className="mt-3 space-y-2.5">
            {sum.byKind.length === 0 && <p className="fs-13 text-slate-400">{tr('Belum ada sesi minggu ini.')}</p>}
            {sum.byKind.map(([k, sec]) => (
              <div key={k}>
                <div className="flex justify-between fs-13">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {KIND.get(k)?.emoji} {namaKegiatan(k, teks)}
                  </span>
                  <span className="tabular-nums text-slate-500">{lamaFokus(sec, teks)}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                    style={{ width: `${(sec / Math.max(1, sum.weekSec)) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className={cn(card, 'p-4 md:p-5')}>
        <p className="fs-15 font-bold text-slate-900 dark:text-white">{tr('Riwayat')}</p>
        {err && (
          <p role="alert" className="mt-2 fs-12 font-semibold text-rose-600">
            {trBebas(err)}
          </p>
        )}
        <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
          {sessions.slice(0, 40).map((s) => {
            const k = KIND.get(s.kind);
            const d = new Date(s.started_at);
            return (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 fs-17 dark:bg-slate-800"
                  aria-hidden
                >
                  {k?.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate fs-14 font-semibold text-slate-800 dark:text-slate-100">
                    {s.label || namaKegiatan(s.kind, teks)}
                  </span>
                  <span className="block truncate fs-12 text-slate-400">
                    {tgl(d, {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {s.completed ? '' : ` · ${tr('dihentikan')}`}
                  </span>
                </span>
                <span
                  className={cn(
                    'shrink-0 fs-13 font-bold tabular-nums',
                    s.completed ? 'text-slate-900 dark:text-white' : 'text-slate-400',
                  )}
                >
                  {lamaFokus(s.focus_sec, teks)}
                </span>
                {ask === s.id ? (
                  <span className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => setAsk(null)}
                      className="rounded-full bg-slate-100 px-2.5 py-1 fs-11 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {tr('Batal')}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(s.id)}
                      className="rounded-full bg-rose-600 px-2.5 py-1 fs-11 font-bold text-white"
                    >
                      {tr('Hapus')}
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAsk(s.id)}
                    className="shrink-0 rounded-full p-1.5 text-slate-300 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                    aria-label={tr('Hapus sesi')}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {ready === false && (
          <p className="mt-2 fs-11 text-amber-600">
            {tr('Rekap disimpan di perangkat ini dulu — otomatis tersinkron setelah server siap.')}
          </p>
        )}
      </section>
    </div>
  );
}

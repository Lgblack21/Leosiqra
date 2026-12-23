'use client';

import { useState } from 'react';
import { BookOpen, Flame, Search } from 'lucide-react';
import { MoodLeo } from './MoodLeo';
import { LeoFace } from './LeoFace';
import { longDate, moodOf, storyImageUrl, type StoryYear } from '@/lib/stories';
import { useTeks } from '@/lib/bahasa/teks';

// Kumpulan: hari beruntun, jumlah halaman, cari, daftar per bulan (gambar kecil + potongan tulisan).
export function KumpulanView({
  data,
  onOpen,
  onWrite,
}: {
  data: StoryYear | null;
  onOpen: (date: string) => void;
  onWrite: () => void;
}) {
  const teks = useTeks();
  const { tr, trBebas, tgl } = teks;
  const [q, setQ] = useState('');
  const items = (data?.items ?? []).filter(
    (i) => !q.trim() || (i.text ?? '').toLowerCase().includes(q.trim().toLowerCase()),
  );
  const groups = new Map<string, typeof items>();
  for (const i of items) {
    const k = tgl(new Date(`${i.date}T00:00:00Z`), {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    groups.set(k, [...(groups.get(k) ?? []), i]);
  }
  return (
    <div className="space-y-3 pb-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 px-3.5 py-2 fs-13 font-bold text-white shadow-sm">
          <Flame size={15} /> {tr('{n} hari beruntun', { n: data?.streak ?? 0 })}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 fs-13 font-bold text-slate-700 ring-1 ring-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800">
          <BookOpen size={15} /> {tr('{n} halaman', { n: data?.total ?? 0 })}
        </span>
        <label className="relative ml-auto w-full sm:w-64">
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tr('Cari di ceritamu')}
            aria-label={tr('Cari di ceritamu')}
            className="w-full rounded-full bg-white py-2.5 pl-10 pr-4 fs-14 outline-none ring-1 ring-slate-100 focus:ring-indigo-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-800"
          />
        </label>
      </div>
      {!items.length ? (
        <div className="flex flex-col items-center rounded-[28px] bg-white px-6 py-10 text-center ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
          <MoodLeo mood={3} size={110} />
          <p className="mt-2 fs-16 font-bold text-slate-900 dark:text-white">
            {q ? tr('Tidak ketemu') : tr('Belum ada cerita tahun ini')}
          </p>
          <p className="mt-1 max-w-xs fs-13 text-slate-500">
            {q ? tr('Coba kata lain.') : tr('Satu kalimat tiap hari sudah cukup — Leo yang simpan.')}
          </p>
          {!q && (
            <button
              type="button"
              onClick={onWrite}
              className="mt-4 rounded-full bg-slate-900 px-5 py-2.5 fs-13 font-bold text-white dark:bg-white dark:text-slate-900"
            >
              {tr('Tulis cerita hari ini')}
            </button>
          )}
        </div>
      ) : (
        [...groups].map(([month, list]) => (
          <section key={month}>
            <p className="mb-1.5 px-1 fs-13 font-bold text-slate-500">{month}</p>
            <ul className="space-y-2">
              {list.map((i) => {
                const m = moodOf(i.mood);
                const img = i.has_ai
                  ? storyImageUrl(i.date, 'ai', i.updated_at)
                  : i.has_photo
                    ? storyImageUrl(i.date, 'photo', i.updated_at)
                    : null;
                return (
                  <li key={i.date}>
                    <button
                      type="button"
                      onClick={() => onOpen(i.date)}
                      className="flex w-full items-center gap-3 rounded-[22px] bg-white p-2.5 text-left ring-1 ring-slate-100 transition-shadow hover:shadow-md dark:bg-slate-900 dark:ring-slate-800"
                    >
                      <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-50 dark:bg-slate-800">
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element -- gambar privat dari API
                          <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          <LeoFace mood={i.mood} className="h-12 w-12" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block fs-14 font-bold text-slate-900 dark:text-white">
                          {longDate(i.date, teks)}
                        </span>
                        <span className="block truncate fs-13 text-slate-500">{i.text || tr('Tanpa tulisan')}</span>
                      </span>
                      {m && (
                        <span className="shrink-0 fsh-20" title={trBebas(m.label)} aria-label={trBebas(m.label)}>
                          {m.emoji}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

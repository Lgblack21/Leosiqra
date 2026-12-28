'use client';

import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, Flag, Globe, History, Rocket, Smartphone, Sparkles } from 'lucide-react';
import { useDiToko } from '@/lib/useDiToko';
import { cn } from '@/lib/utils';
import { APP_BUILD, APP_VERSION, NATIVE_VERSION } from '@/lib/version';
import { useVersiPlatform } from '@/lib/useVersiPlatform';
import type { ChangelogEntry } from '@/lib/changelog';
import { useTeks, type AlatTeks } from '@/lib/bahasa/teks';

const ERA: Record<number, { name: string; desc: string; dot: string; chip: string }> = {
  3: {
    name: 'Leosiqra 3',
    desc: 'Tampilan baru, app HP makin lengkap, dan ekosistem usaha',
    dot: 'bg-indigo-500',
    chip: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  2: {
    name: 'Leosiqra 2',
    desc: 'Pindah ke Cloudflare, otomatisasi, dan aplikasi HP pertama',
    dot: 'bg-emerald-500',
    chip: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  1: {
    name: 'Leosiqra 1',
    desc: 'Awal mula',
    dot: 'bg-amber-500',
    chip: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
};
const eraOf = (major: number, jalur: Jalur, { tr }: AlatTeks) =>
  (jalur === 'web' ? ERA[major] : undefined) ?? {
    name: jalur === 'app' ? `${tr('Aplikasi')} ${major}` : `Leosiqra ${major}`,
    desc: '',
    dot: 'bg-violet-500',
    chip: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  };

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const tgl = (iso: string, t: AlatTeks) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (t.b !== 'id') return t.tgl(new Date(y, m - 1, d), { day: 'numeric', month: 'short', year: 'numeric' });
  return `${d} ${BULAN[m - 1] ?? ''} ${y}`;
};
const bulanTahun = (iso: string, t: AlatTeks) => {
  const [y, m] = iso.split('-').map(Number);
  return t.b === 'id'
    ? `${BULAN[m - 1] ?? ''} ${y}`
    : t.tgl(new Date(y, m - 1, 1), { month: 'short', year: 'numeric' });
};

// Markdown kecil dari CHANGELOG: **tebal** dan `kode` saja.
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? (
          <strong key={i} className="font-semibold text-slate-900 dark:text-white">
            {p.slice(2, -2)}
          </strong>
        ) : p.startsWith('`') ? (
          <code
            key={i}
            className="rounded bg-slate-100 px-1 py-px font-mono text-[0.85em] text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {p.slice(1, -1)}
          </code>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

const isMilestone = (v: string) => /\.0\.0$/.test(v);

// Aplikasi dari toko: butir soal APK luar toko, harga, dan cara bayar tidak ditampilkan.
const LUAR_TOKO = /\bapk\b|play protect|github|top ?up|qris|\bharga paket|langganan|\bbayar\b/i;
const tanpaLuarToko = (e: ChangelogEntry): ChangelogEntry | null => {
  if (LUAR_TOKO.test(e.title)) return null;
  const items = e.items.filter((t) => !LUAR_TOKO.test(t));
  const intro = e.intro.filter((t) => !LUAR_TOKO.test(t));
  return items.length || intro.length ? { ...e, items, intro } : null;
};

// Dua jalur versi: Web (situs + PWA, CHANGELOG.md) dan Aplikasi (Android + iOS, CHANGELOG-APP.md).
type Jalur = 'web' | 'app';

export function VersionHistory({
  entries: webEntries,
  appEntries,
  variant,
}: {
  entries: ChangelogEntry[];
  appEntries: ChangelogEntry[];
  variant: 'web' | 'app';
}) {
  const teks = useTeks();
  const { b, tr, trBebas } = teks;
  const versi = useVersiPlatform();
  const native = versi.platform === 'android' || versi.platform === 'ios';
  // Belum memilih tab → di aplikasi Android/iOS langsung riwayat versi Aplikasi, selain itu Web.
  const [pilihan, setPilihan] = useState<Jalur | null>(null);
  const jalur: Jalur = pilihan ?? (native ? 'app' : 'web');
  const diToko = useDiToko();
  const semua = jalur === 'app' ? appEntries : webEntries;
  const entries = useMemo(() => (diToko ? semua.map(tanpaLuarToko).filter((e) => e !== null) : semua), [diToko, semua]);
  const majors = useMemo(() => [...new Set(entries.map((e) => e.major))], [entries]);
  const [era, setEra] = useState<number | 'all'>('all');
  // Kunci "jalur:versi" — nomor versi Web dan Aplikasi bisa sama (mis. 1.0.0).
  const [open, setOpen] = useState<Set<string>>(
    () =>
      new Set([
        ...webEntries.slice(0, 3).map((e) => `web:${e.version}`),
        ...appEntries.slice(0, 3).map((e) => `app:${e.version}`),
      ]),
  );
  const pilihJalur = (j: Jalur) => {
    setPilihan(j);
    setEra('all');
  };
  // "Versi kamu" hanya di jalur yang sedang dipakai: Web/PWA → versi web; aplikasi → versi native terpasang.
  const versiKamu = jalur === 'web' ? (native ? '' : APP_VERSION) : native && !versi.lama ? versi.versi : '';
  const current = entries.find((e) => e.version === versiKamu);
  const heroVersi = jalur === 'web' ? APP_VERSION : versiKamu || NATIVE_VERSION;
  const heroNama = jalur === 'web' ? (native ? 'Web' : versi.nama) : native ? versi.nama : tr('Aplikasi');
  const first = entries[entries.length - 1];
  const shown = era === 'all' ? entries : entries.filter((e) => e.major === era);
  const toggle = (v: string) =>
    setOpen((s) => {
      const n = new Set(s);
      const k = `${jalur}:${v}`;
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const app = variant === 'app';

  return (
    <div className={cn('mx-auto pb-16', app ? 'max-w-md space-y-5 px-5 pt-6' : 'max-w-3xl space-y-6')}>
      {app ? (
        <Link
          href="/app/profile"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 dark:text-slate-400"
        >
          <ArrowLeft size={16} /> {tr('Profil')}
        </Link>
      ) : null}

      <div
        className={cn(
          'relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 text-white shadow-xl shadow-indigo-600/20',
          app ? 'rounded-[24px] p-5' : 'rounded-[24px] p-6 md:rounded-[32px] md:p-9',
        )}
      >
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden />
        <div className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/10" aria-hidden />
        <div className="relative">
          <div className="flex items-center gap-2 fs-13 font-semibold text-indigo-100">
            <History size={16} /> {tr('Riwayat versi')}
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-1">
            <h1 className={cn('font-black tracking-tight', app ? 'text-4xl' : 'text-4xl md:text-5xl')}>
              <span className="mr-2 align-middle text-[0.55em] font-bold text-indigo-100">{heroNama}</span>
              {heroVersi}
            </h1>
            {jalur === 'web' && APP_BUILD ? (
              <span className="mb-1 rounded-full bg-white/15 px-2.5 py-0.5 fs-12 font-semibold">build {APP_BUILD}</span>
            ) : null}
          </div>
          {current ? (
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-indigo-100">
              {tr('Versi kamu sekarang')} · {current.title} · {tgl(current.date, teks)}
            </p>
          ) : jalur === 'app' ? (
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-indigo-100">
              {versi.lama
                ? tr('Yang terpasang masih versi lama ({a}) · update ke Android {b} dari Pengaturan.', {
                    a: versi.versi,
                    b: NATIVE_VERSION,
                  })
                : tr(
                    'Versi terbaru aplikasi Android & iOS. Isi tampilannya ikut versi web, jadi fitur baru tetap datang tanpa pasang ulang.',
                  )}
            </p>
          ) : native ? (
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-indigo-100">
              {tr('Isi tampilan aplikasimu sekarang · versi web {a}', { a: versi.isi ?? '' })}
            </p>
          ) : null}
          {first ? (
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              {[
                { n: entries.length, l: tr('versi') },
                { n: majors.length, l: b === 'en' && majors.length === 1 ? 'generation' : tr('generasi') },
                { n: bulanTahun(first.date, teks), l: tr('versi pertama') },
              ].map((s) => (
                <div key={s.l} className="rounded-2xl bg-white/12 px-2 py-2.5 backdrop-blur">
                  <div className="fs-15 font-black leading-tight">{s.n}</div>
                  <div className="fs-11 font-medium text-indigo-100">{s.l}</div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div
        className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900"
        role="tablist"
        aria-label={tr('Pilih jenis versi')}
      >
        {(
          [
            { j: 'web', label: 'Web & PWA', Icon: Globe },
            { j: 'app', label: 'Android & iOS', Icon: Smartphone },
          ] as const
        ).map(({ j, label, Icon }) => (
          <button
            key={j}
            type="button"
            role="tab"
            aria-selected={jalur === j}
            onClick={() => pilihJalur(j)}
            className={cn(
              'flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 py-2 fs-13 font-semibold transition-colors',
              jalur === j
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
            )}
          >
            <Icon size={15} className="shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label={tr('Pilih generasi')}>
        {(['all', ...majors] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={era === m}
            onClick={() => setEra(m)}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1.5 fs-13 font-semibold transition-colors',
              era === m
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800',
            )}
          >
            {m === 'all' ? tr('Semua') : eraOf(m, jalur, teks).name}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
          {tr('Riwayat versi belum tersedia.')}
        </p>
      ) : null}

      {b !== 'id' && entries.length > 0 ? (
        <p className="fs-12 text-slate-500 dark:text-slate-400">
          {tr('Isi catatan tiap versi ditulis dalam bahasa Indonesia.')}
        </p>
      ) : null}

      <ol className="relative">
        {shown.map((e, i) => {
          const meta = eraOf(e.major, jalur, teks);
          const eraStart = i === 0 || shown[i - 1].major !== e.major;
          const expanded = open.has(`${jalur}:${e.version}`);
          const isCurrent = e.version === current?.version;
          const milestone = isMilestone(e.version);
          const last = i === shown.length - 1;
          return (
            <Fragment key={e.version}>
              {eraStart ? (
                <li className={cn('list-none', i > 0 && 'pt-4')}>
                  <div className="mb-3 flex items-center gap-2">
                    <span
                      className={cn('shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 fs-12 font-bold', meta.chip)}
                    >
                      {meta.name}
                    </span>
                    {meta.desc ? (
                      <span className="truncate fs-12 text-slate-500 dark:text-slate-400">{trBebas(meta.desc)}</span>
                    ) : null}
                  </div>
                </li>
              ) : null}
              <li className="relative list-none pb-3 pl-8">
                {!last ? (
                  <span
                    className="absolute left-[11px] top-6 -bottom-0 w-px bg-slate-200 dark:bg-slate-800"
                    aria-hidden
                  />
                ) : null}
                <span
                  className={cn(
                    'absolute left-0 top-3 flex h-[23px] w-[23px] items-center justify-center rounded-full ring-4 ring-slate-50 dark:ring-slate-950',
                    milestone ? meta.dot : 'bg-white ring-slate-50 dark:bg-slate-900',
                  )}
                  aria-hidden
                >
                  {milestone ? (
                    e.version === first?.version ? (
                      <Flag size={12} className="text-white" />
                    ) : (
                      <Rocket size={12} className="text-white" />
                    )
                  ) : (
                    <span className={cn('h-2.5 w-2.5 rounded-full', meta.dot)} />
                  )}
                </span>
                <div
                  className={cn(
                    'rounded-2xl bg-white ring-1 transition-shadow dark:bg-slate-900',
                    isCurrent
                      ? 'ring-2 ring-indigo-400 shadow-lg shadow-indigo-500/10 dark:ring-indigo-500'
                      : 'ring-slate-200 dark:ring-slate-800',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggle(e.version)}
                    aria-expanded={expanded}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          className={cn(
                            'font-black tracking-tight text-slate-900 dark:text-white',
                            milestone ? 'fs-17' : 'fs-15',
                          )}
                        >
                          v{e.version}
                        </span>
                        {isCurrent ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 fs-11 font-bold text-white">
                            <Sparkles size={11} /> {tr('Versi kamu')}
                          </span>
                        ) : null}
                        <span className="fs-12 text-slate-400 dark:text-slate-500">{tgl(e.date, teks)}</span>
                      </div>
                      <div className="mt-0.5 fs-14 font-semibold leading-snug text-slate-700 dark:text-slate-200">
                        {e.title}
                      </div>
                    </div>
                    <ChevronDown
                      size={18}
                      className={cn(
                        'mt-1 shrink-0 text-slate-400 transition-transform duration-200',
                        expanded && 'rotate-180',
                      )}
                    />
                  </button>
                  {expanded && (e.intro.length > 0 || e.items.length > 0) ? (
                    <div className="border-t border-slate-100 px-4 pb-4 pt-3 dark:border-slate-800">
                      {e.intro.map((p, k) => (
                        <p key={k} className="mb-2 fs-13 leading-relaxed text-slate-600 dark:text-slate-300">
                          <Inline text={p} />
                        </p>
                      ))}
                      <ul className="space-y-2">
                        {e.items.map((it, k) => (
                          <li
                            key={k}
                            className="relative pl-4 fs-13 leading-relaxed text-slate-600 dark:text-slate-300"
                          >
                            <span
                              className={cn('absolute left-0 top-[0.6em] h-1.5 w-1.5 rounded-full', meta.dot)}
                              aria-hidden
                            />
                            <Inline text={it} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </li>
            </Fragment>
          );
        })}
      </ol>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAplikasiAsli } from '@/lib/useDiToko';
import {
  ArrowLeft,
  Bot,
  CalendarDays,
  Check,
  ChevronRight,
  Mail,
  MonitorSmartphone,
  ShieldCheck,
  Sparkles,
  Zap,
  Sheet,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LeoAvatarSvg, DEFAULT_AVATAR } from '@/components/profile/LeoAvatar';
import { McpConnectCard } from '@/components/profile/McpConnectCard';
import { FeedView, useFeeds } from '@/components/settings/ConnectedApps';
import { useMcpStatus } from '@/lib/mcpStatus';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

// Aplikasi terhubung — halaman sendiri (bukan panel). Daftar aplikasi
// beserta fungsinya; detail tiap aplikasi dibuka di halaman yang sama lewat
// ?app=<id> supaya tombol Kembali browser & tautan langsung jalan.

type AppId = 'googlecalendar' | 'googlesheets' | 'mcp';

type AppInfo = {
  id: AppId;
  name: string;
  icon: React.ElementType;
  tile: string;
  tagline: Teks;
  bullets: Teks[];
  beta?: boolean;
  steps: Teks[];
};

const APPS: Record<AppId, AppInfo> = {
  googlecalendar: {
    id: 'googlecalendar',
    name: 'Google Calendar',
    icon: CalendarDays,
    tile: 'bg-sky-50 text-sky-600',
    tagline: 'Jadwal transaksi berulang & jatuh tempo kartu muncul di kalendermu.',
    bullets: [
      'Transaksi berulang (gaji, langganan, tabungan) jadi pengingat',
      'Jatuh tempo kartu kredit tiap bulan',
      'Hanya pengingat — pencatatan tetap otomatis di Leosiqra',
    ],
    steps: [
      'Buat tautan, lalu salin.',
      'Di Google Calendar (komputer): Setelan → Tambahkan kalender → Dari URL.',
      'Tempel tautannya. Pengingat ikut muncul di HP.',
    ],
  },
  googlesheets: {
    id: 'googlesheets',
    name: 'Google Sheets',
    icon: Sheet,
    tile: 'bg-emerald-50 text-emerald-600',
    tagline: 'Salinan semua transaksimu di spreadsheet, selalu ter-update.',
    bullets: [
      'Cukup tempel satu rumus di Google Sheets',
      'Ikut berubah saat transaksi diedit/dihapus',
      'Enak untuk olah data, pivot & laporan sendiri',
    ],
    steps: [
      'Buat tautan, lalu salin rumusnya.',
      'Buka Google Sheets baru, klik sel A1, lalu tempel.',
      'Selesai — transaksimu muncul dan ikut ter-update.',
    ],
  },
  mcp: {
    id: 'mcp',
    name: 'Claude & ChatGPT',
    icon: Bot,
    tile: 'bg-indigo-50 text-indigo-600',
    tagline: 'Tanya & catat keuangan langsung dari asisten AI favoritmu.',
    bullets: ['"Pengeluaran makan bulan ini berapa?"', '"Catat kopi 25rb pakai BCA"', 'Akses bisa dicabut kapan saja'],
    steps: [
      'Buka Claude atau ChatGPT, tambahkan connector Leosiqra.',
      'Masuk dengan akun Leosiqra & izinkan.',
      'Mulai bertanya atau mencatat dari chat.',
    ],
  },
};

function StatusChip({ on }: { on: boolean }) {
  const { tr } = useTeks();
  return on ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 fs-12 font-semibold text-emerald-700">
      <Check size={12} strokeWidth={3} /> {tr('Terhubung')}
    </span>
  ) : null;
}

function AppCard({ app, connected, onOpen }: { app: AppInfo; connected?: boolean; onOpen: () => void }) {
  const { tr } = useTeks();
  const Icon = app.icon;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex h-full flex-col rounded-[22px] bg-white p-4 text-left ring-1 sm:rounded-[24px] sm:p-5 ring-slate-100 transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-12px_rgba(79,70,229,0.25)] hover:ring-indigo-100"
    >
      <div className="flex items-start gap-4">
        <span
          className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14', app.tile)}
        >
          <Icon size={24} strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="fs-17 font-bold text-slate-900 sm:fs-18">{app.name}</span>
            {app.beta && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 fs-11 font-bold uppercase tracking-wide text-amber-700">
                {tr('Beta')}
              </span>
            )}
            <StatusChip on={Boolean(connected)} />
          </div>
          <p className="mt-1 fs-14 leading-snug text-slate-500">{tr(app.tagline)}</p>
        </div>
        <ChevronRight size={20} className="mt-3 shrink-0 text-slate-300 sm:hidden" />
      </div>
      <ul className="mt-4 hidden flex-1 space-y-2 sm:block">
        {app.bullets.map((b) => (
          <li key={b} className="flex items-start gap-2 fs-14 text-slate-600">
            <Check size={16} className="mt-0.5 shrink-0 text-indigo-500" /> {tr(b)}
          </li>
        ))}
      </ul>
      <span
        className={cn(
          'mt-5 hidden items-center justify-center gap-1.5 rounded-full sm:inline-flex py-2.5 fs-14 font-bold transition-colors',
          connected
            ? 'bg-slate-100 text-slate-800 group-hover:bg-slate-200'
            : 'bg-slate-900 text-white group-hover:bg-indigo-600',
        )}
      >
        {connected ? tr('Atur') : tr('Hubungkan')} <ChevronRight size={16} />
      </span>
    </button>
  );
}

const LinkCard = ({
  href,
  icon: Icon,
  tile,
  title,
  desc,
  action,
}: {
  href: string;
  icon: React.ElementType;
  tile: string;
  title: string;
  desc: string;
  action: string;
}) => (
  <a
    href={href}
    className="flex items-center gap-4 rounded-[22px] bg-white p-4 ring-1 ring-slate-100 transition-colors hover:ring-indigo-100"
  >
    <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', tile)}>
      <Icon size={22} strokeWidth={1.9} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block fs-16 font-semibold text-slate-900">{title}</span>
      <span className="block fs-13 leading-snug text-slate-500">{desc}</span>
    </span>
    <span className="hidden shrink-0 rounded-full bg-slate-100 px-4 py-2 fs-13 font-semibold text-slate-800 sm:block">
      {action}
    </span>
    <ChevronRight size={18} className="shrink-0 text-slate-400 sm:hidden" />
  </a>
);

function Hub({ open }: { open: (id: AppId) => void }) {
  const { tr } = useTeks();
  const aplikasiAsli = useAplikasiAsli();
  const { feeds } = useFeeds();
  const mcp = useMcpStatus();
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 p-6 text-white md:p-9">
        <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-center gap-6">
          <div className="min-w-0 flex-1">
            <p className="fs-13 font-semibold uppercase tracking-[0.18em] text-indigo-200">
              {tr('Aplikasi terhubung')}
            </p>
            <h1 className="mt-2 fsh-28 font-extrabold leading-tight tracking-tight md:fsh-38">
              {tr('Biar Leosiqra kerja sendiri.')}
            </h1>
            <p className="mt-2 max-w-xl fs-15 leading-relaxed text-indigo-100">
              {tr(
                'Sambungkan aplikasi yang sudah kamu pakai. Leosiqra bisa menaruh jadwal keuanganmu di kalender, menyalin transaksi ke spreadsheet, dan menjawab pertanyaan keuanganmu dari asisten AI.',
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                [CalendarDays, tr('Jadwal di kalender')],
                [Sheet, tr('Salinan di spreadsheet')],
                [Sparkles, tr('Tanya dari AI')],
              ].map(([Icon, label]) => {
                const I = Icon as React.ElementType;
                return (
                  <span
                    key={label as string}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 fs-13 font-medium backdrop-blur"
                  >
                    <I size={14} /> {label as string}
                  </span>
                );
              })}
            </div>
          </div>
          <LeoAvatarSvg
            config={DEFAULT_AVATAR}
            className="hidden h-36 w-36 shrink-0 drop-shadow-xl sm:block md:h-44 md:w-44"
          />
        </div>
      </section>

      <section>
        <h2 className="mb-1 fs-18 font-bold text-slate-900">{tr('Otomatis dari aplikasimu')}</h2>
        <p className="mb-4 fs-14 text-slate-500">
          {tr('Lewat tautan rahasia buatan Leosiqra. Kamu tidak perlu login atau memberi akses akun Google.')}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 md:[&>*:last-child:nth-child(odd)]:col-span-2">
          <AppCard
            app={APPS.googlecalendar}
            connected={Boolean(feeds?.calendar)}
            onOpen={() => open('googlecalendar')}
          />
          <AppCard app={APPS.googlesheets} connected={Boolean(feeds?.sheets)} onOpen={() => open('googlesheets')} />
        </div>
      </section>

      <section>
        <h2 className="mb-4 fs-18 font-bold text-slate-900">{tr('Asisten AI')}</h2>
        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 md:[&>*:last-child:nth-child(odd)]:col-span-2">
          <AppCard
            app={APPS.mcp}
            connected={mcp.state === 'write' || mcp.state === 'read'}
            onOpen={() => open('mcp')}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-4 fs-18 font-bold text-slate-900">{tr('Catat lebih cepat')}</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <LinkCard
            href="/dashboard?pengaturan=notif-reader"
            icon={Mail}
            tile="bg-rose-50 text-rose-600"
            title={tr('Notifikasi & email bank')}
            desc={tr('Transaksi dari bank dan e-wallet masuk ke Kotak Masuk, tanpa aplikasi lain.')}
            action={tr('Atur')}
          />
          <LinkCard
            href="/input-cepat"
            icon={Zap}
            tile="bg-amber-50 text-amber-600"
            title={tr('Input Cepat')}
            desc={tr('Catat dari layar utama HP — ketik, suara, atau foto struk.')}
            action={tr('Buka')}
          />
          {!aplikasiAsli && <LinkCard
            href="/install"
            icon={MonitorSmartphone}
            tile="bg-slate-100 text-slate-700"
            title={tr('Leosiqra di HP, Mac & PC')}
            desc={tr('Pasang sebagai aplikasi, buka dari layar utama atau taskbar.')}
            action={tr('Pasang')}
          />}
        </div>
      </section>

      <p className="flex items-start gap-2 px-1 fs-13 leading-relaxed text-slate-400">
        <ShieldCheck size={16} className="mt-0.5 shrink-0" />
        {tr(
          'Siapa pun yang memegang tautan kalender atau spreadsheet bisa membaca isinya, jadi jangan dibagikan. Kamu bisa mematikannya kapan saja.',
        )}
      </p>
    </div>
  );
}

function Detail({ id, back }: { id: AppId; back: () => void }) {
  const { tr } = useTeks();
  const app = APPS[id];
  const Icon = app.icon;
  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={back}
        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 fs-14 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
      >
        <ArrowLeft size={16} /> {tr('Aplikasi terhubung')}
      </button>
      <div className="flex items-center gap-4">
        <span className={cn('flex h-16 w-16 shrink-0 items-center justify-center rounded-[20px]', app.tile)}>
          <Icon size={30} strokeWidth={1.9} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="fsh-26 font-extrabold tracking-tight text-slate-900 md:fsh-32">{app.name}</h1>
            {app.beta && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 fs-11 font-bold uppercase tracking-wide text-amber-700">
                {tr('Beta')}
              </span>
            )}
          </div>
          <p className="fs-15 text-slate-500">{tr(app.tagline)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 rounded-[24px] bg-white p-4 ring-1 ring-slate-100 md:p-6">
          {id === 'mcp' ? <McpConnectCard /> : <FeedView kind={id === 'googlesheets' ? 'sheets' : 'calendar'} />}
        </div>
        <aside className="space-y-4">
          <div className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
            <p className="fs-15 font-bold text-slate-900">{tr('Fungsinya')}</p>
            <ul className="mt-3 space-y-2.5">
              {app.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2 fs-14 text-slate-600">
                  <Check size={16} className="mt-0.5 shrink-0 text-indigo-500" /> {tr(b)}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[24px] bg-white p-5 ring-1 ring-slate-100">
            <p className="fs-15 font-bold text-slate-900">{tr('Cara pakai')}</p>
            <ol className="mt-3 space-y-3">
              {app.steps.map((s, i) => (
                <li key={s} className="flex gap-3 fs-14 leading-snug text-slate-600">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 fs-12 font-bold text-indigo-700">
                    {i + 1}
                  </span>
                  {tr(s)}
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function AplikasiTerhubungPage() {
  const [app, setApp] = useState<AppId | null>(null);

  // ?app=<id> di URL → buka detailnya.
  useEffect(() => {
    const read = () => {
      const p = new URLSearchParams(window.location.search).get('app');
      setApp(p && p in APPS ? (p as AppId) : null);
    };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);

  const open = useCallback((id: AppId) => {
    window.history.pushState(null, '', `/aplikasi?app=${id}`);
    setApp(id);
    window.scrollTo({ top: 0 });
  }, []);
  const back = useCallback(() => {
    window.history.pushState(null, '', '/aplikasi');
    setApp(null);
  }, []);

  return <div className="mx-auto max-w-5xl pb-12">{app ? <Detail id={app} back={back} /> : <Hub open={open} />}</div>;
}

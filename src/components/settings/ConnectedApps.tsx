'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAplikasiAsli } from '@/lib/useDiToko';
import {
  Bot,
  Sheet,
  CalendarDays,
  Zap,
  MonitorSmartphone,
  ShieldCheck,
  Copy,
  ExternalLink,
  RefreshCw,
  Unlink,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { useFeedback } from '@/components/ui/Feedback';
import { McpConnectCard } from '@/components/profile/McpConnectCard';
import { useMcpStatus } from '@/lib/mcpStatus';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

// Aplikasi terhubung (panel Pengaturan). Hanya integrasi yang benar-benar
// jalan: MCP untuk Claude/ChatGPT, tautan rahasia Google Sheets (CSV untuk
// =IMPORTDATA) & Google Calendar (iCal), Input Cepat, dan pasang aplikasi.

export type AppsView = 'ai' | 'app-mcp' | 'app-sheets' | 'app-calendar';
type Feeds = { sheets: string | null; calendar: string | null };

const Tile = ({ icon: Icon, cls }: { icon: React.ElementType; cls: string }) => (
  <span className={cn('flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ring-1 ring-black/5', cls)}>
    <Icon size={26} strokeWidth={1.9} />
  </span>
);

export function useFeeds() {
  const [feeds, setFeeds] = useState<Feeds | null>(null);
  const load = useCallback(async () => {
    try {
      setFeeds(await cloudflareApi<Feeds>('/api/member/feeds'));
    } catch {
      setFeeds({ sheets: null, calendar: null });
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat status koneksi sekali saat dibuka
    void load();
  }, [load]);
  return { feeds, reload: load };
}

function AppCard({
  icon,
  tile,
  title,
  desc,
  connected,
  action,
  onClick,
  href,
}: {
  icon: React.ElementType;
  tile: string;
  title: string;
  desc: string;
  connected?: boolean;
  action: string;
  onClick?: () => void;
  href?: string;
}) {
  const { tr } = useTeks();
  const inner = (
    <>
      <Tile icon={icon} cls={tile} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 fs-17 font-semibold text-slate-900">
          {title}
          {connected && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 fs-11 font-semibold text-emerald-700">
              {tr('Terhubung')}
            </span>
          )}
        </span>
        <span className="mt-0.5 block fs-14 leading-snug text-slate-500">{desc}</span>
      </span>
      <span className="hidden shrink-0 rounded-full bg-white px-4 py-2 fs-14 font-semibold text-slate-800 ring-1 ring-slate-200 sm:block">
        {action}
      </span>
      <ChevronRight size={18} className="shrink-0 text-slate-400 sm:hidden" />
    </>
  );
  const cls =
    'flex w-full items-center gap-4 rounded-[22px] bg-slate-50 p-4 text-left transition-colors hover:bg-slate-100';
  return href ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

export function AppsHub({ go }: { go: (v: AppsView) => void }) {
  const aplikasiAsli = useAplikasiAsli();
  const { tr } = useTeks();
  const { feeds } = useFeeds();
  const mcp = useMcpStatus();
  return (
    <div className="space-y-3">
      <p className="px-1 pb-1 fs-15 leading-relaxed text-slate-500">
        {tr(
          'Hubungkan aplikasi yang sudah kamu pakai — asisten AI, pencatatan cepat dari HP, dan aplikasi lain yang menyusul.',
        )}
      </p>
      <AppCard
        icon={Bot}
        tile="bg-indigo-50 text-indigo-600"
        title={tr('Claude & ChatGPT')}
        connected={mcp.state === 'write' || mcp.state === 'read'}
        desc={
          mcp.state === 'write' || mcp.state === 'read'
            ? tr('Tersambung: {a} — Atur untuk menambah AI lain.', {
                a: `${mcp.names.join(', ') || 'AI'}${mcp.state === 'read' ? ` ${tr('(izin baca saja)')}` : ''}`,
              })
            : tr('Tanya & catat keuangan dari asisten AI lewat MCP.')
        }
        action={tr('Atur')}
        onClick={() => go('app-mcp')}
      />
      <AppCard
        icon={Sheet}
        tile="bg-emerald-50 text-emerald-600"
        title={tr('Google Sheets')}
        desc={tr('Salinan transaksimu di spreadsheet, ikut ter-update otomatis.')}
        connected={Boolean(feeds?.sheets)}
        action={feeds?.sheets ? tr('Atur') : tr('Hubungkan')}
        onClick={() => go('app-sheets')}
      />
      <AppCard
        icon={CalendarDays}
        tile="bg-sky-50 text-sky-600"
        title={tr('Google Calendar')}
        desc={tr('Transaksi rutin & jatuh tempo kartu kredit muncul di kalendermu.')}
        connected={Boolean(feeds?.calendar)}
        action={feeds?.calendar ? tr('Atur') : tr('Hubungkan')}
        onClick={() => go('app-calendar')}
      />
      <AppCard
        icon={Zap}
        tile="bg-amber-50 text-amber-600"
        title={tr('Input Cepat')}
        desc={tr('Catat dari layar utama HP — ketik, suara, atau foto struk.')}
        action={tr('Buka')}
        href="/input-cepat"
      />
      {!aplikasiAsli && <AppCard
        icon={MonitorSmartphone}
        tile="bg-slate-100 text-slate-700"
        title={tr('Leosiqra di HP, Mac & PC')}
        desc={tr('Pasang sebagai aplikasi, buka langsung dari layar utama atau taskbar.')}
        action={tr('Pasang')}
        href="/install"
      />}
      <p className="px-1 pt-2 fs-13 leading-relaxed text-slate-400">
        {tr('Leosiqra tidak pernah melihat kata sandi Google-mu. Memutuskan koneksi langsung mematikan tautannya.')}
      </p>
    </div>
  );
}

const FEED_COPY: Record<
  'sheets' | 'calendar',
  { title: Teks; intro: Teks; steps: Teks[]; open: { href: string; label: Teks }; copyLabel: Teks }
> = {
  sheets: {
    title: 'Hubungkan Google Sheets',
    intro:
      'Leosiqra membuat tautan rahasia berisi transaksimu (maks. 5.000 terbaru). Tempel di Google Sheets, dan isinya ikut ter-update sendiri — Google mengambil ulang tiap ±1 jam.',
    steps: [
      'Salin rumus di bawah.',
      'Buka Google Sheets baru, klik sel A1, lalu tempel.',
      'Selesai — transaksimu muncul dan ikut ter-update.',
    ],
    open: { href: 'https://sheets.new', label: 'Buka Google Sheets baru' },
    copyLabel: 'Rumus untuk sel A1',
  },
  calendar: {
    title: 'Hubungkan Google Calendar',
    intro:
      'Leosiqra membuat tautan kalender rahasia berisi transaksi rutin aktif dan jatuh tempo kartu kredit (dengan pengingat 2 hari sebelumnya). Juga bisa dipakai di Kalender iPhone & Outlook. Perubahan bisa baru muncul di Google Calendar setelah sampai sehari.',
    steps: [
      'Salin tautan di bawah.',
      'Di Google Calendar (komputer): Setelan → Tambahkan kalender → Dari URL.',
      'Tempel tautan, lalu Tambahkan kalender.',
    ],
    open: { href: 'https://calendar.google.com/calendar/r/settings/addbyurl', label: 'Buka Google Calendar' },
    copyLabel: 'Tautan kalender',
  },
};

export function FeedView({ kind }: { kind: 'sheets' | 'calendar' }) {
  const { tr } = useTeks();
  const { toast, confirm } = useFeedback();
  const { feeds, reload } = useFeeds();
  const [busy, setBusy] = useState(false);
  const c = FEED_COPY[kind];
  const url = feeds?.[kind] ?? null;
  const value = url ? (kind === 'sheets' ? `=IMPORTDATA("${url}")` : url) : '';

  const create = async (again: boolean) => {
    if (again) {
      const ok = await confirm({
        title: tr('Buat tautan baru?'),
        message: tr('Tautan lama langsung mati — spreadsheet/kalender yang memakainya harus diganti ke tautan baru.'),
        confirmLabel: tr('Buat ulang'),
        danger: true,
      });
      if (!ok) return;
    }
    setBusy(true);
    try {
      await cloudflareApi(`/api/member/feeds/${kind}`, { method: 'POST' });
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal membuat tautan.'));
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    const ok = await confirm({
      title: tr('Putuskan koneksi?'),
      message: tr('Tautan langsung mati. Data yang sudah tersalin di Google tidak ikut terhapus.'),
      confirmLabel: tr('Putuskan'),
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await cloudflareApi(`/api/member/feeds/${kind}`, { method: 'DELETE' });
      await reload();
      toast.success(tr('Koneksi diputus.'));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal memutus koneksi.'));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(tr('Disalin.'));
    } catch {
      toast.error(tr('Gagal menyalin — tekan lama tautannya untuk menyalin manual.'));
    }
  };

  if (!feeds) return <p className="py-10 text-center fs-14 text-slate-400">{tr('Memuat…')}</p>;

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-[22px] bg-slate-50 p-5">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white ring-1 ring-slate-200">
          <ShieldCheck size={22} className="text-slate-700" />
        </span>
        <p className="fs-19 font-semibold text-slate-900">{tr(c.title)}</p>
        <p className="fs-14 leading-relaxed text-slate-600">{tr(c.intro)}</p>
        <p className="fs-14 leading-relaxed text-slate-600">
          {tr(
            'Siapa pun yang memegang tautan ini bisa membaca isinya — jangan dibagikan. Kamu bisa membuat ulang atau memutusnya kapan saja.',
          )}
        </p>
      </div>

      {!url ? (
        <button
          type="button"
          onClick={() => create(false)}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-3.5 fs-16 font-bold text-white disabled:opacity-60"
        >
          {busy && <Loader2 size={16} className="animate-spin" />} {tr('Buat tautan')}
        </button>
      ) : (
        <>
          <ol className="space-y-2 rounded-[22px] bg-slate-50 p-5">
            {c.steps.map((s, i) => (
              <li key={s} className="flex gap-3 fs-14 leading-snug text-slate-700">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white fs-12 font-bold text-slate-900 ring-1 ring-slate-200">
                  {i + 1}
                </span>
                {tr(s)}
              </li>
            ))}
          </ol>
          <div className="space-y-2">
            <p className="px-1 fs-14 text-slate-500">{tr(c.copyLabel)}</p>
            <div className="flex items-center gap-2 rounded-2xl bg-white p-2 pl-4 ring-1 ring-slate-200">
              <code className="min-w-0 flex-1 truncate fs-13 text-slate-700">{value}</code>
              <button
                type="button"
                onClick={copy}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 fs-13 font-semibold text-white"
              >
                <Copy size={14} /> {tr('Salin')}
              </button>
            </div>
          </div>
          <a
            href={c.open.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-3.5 fs-16 font-bold text-white"
          >
            {tr(c.open.label)} <ExternalLink size={16} />
          </a>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => create(true)}
              disabled={busy}
              className="flex items-center justify-center gap-2 rounded-full bg-slate-100 py-3 fs-14 font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-60"
            >
              <RefreshCw size={15} /> {tr('Buat ulang')}
            </button>
            <button
              type="button"
              onClick={disconnect}
              disabled={busy}
              className="flex items-center justify-center gap-2 rounded-full bg-rose-50 py-3 fs-14 font-semibold text-rose-600 hover:bg-rose-100 disabled:opacity-60"
            >
              <Unlink size={15} /> {tr('Putuskan')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function AppsSection({ view, go }: { view: AppsView; go: (v: AppsView) => void }) {
  if (view === 'app-mcp') return <McpConnectCard />;
  if (view === 'app-sheets') return <FeedView kind="sheets" />;
  if (view === 'app-calendar') return <FeedView kind="calendar" />;
  return <AppsHub go={go} />;
}

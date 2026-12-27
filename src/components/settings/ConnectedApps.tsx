'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
  Mail,
  NotebookText,
  Hash,
  Lock,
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

export type AppsView = 'ai' | 'app-mcp' | 'app-sheets' | 'app-calendar' | 'app-gmail' | 'app-gcal';
type Feeds = { sheets: string | null; calendar: string | null };
const LEGACY_FEEDS_VISIBLE = false;

const Tile = ({ icon: Icon, cls }: { icon: React.ElementType; cls: string }) => (
  <span className={cn('flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ring-1 ring-black/5', cls)}>
    <Icon size={26} strokeWidth={1.9} />
  </span>
);

function useFeeds() {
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

// Status koneksi Composio. 401/403 = sesi habis / tidak diizinkan →
// kartunya disembunyikan; error lain ditampilkan apa adanya di kartunya.
export type AppAccess = {
  active: boolean;
  reason: 'pro' | 'beta' | 'coins' | null;
  until: string | null;
  price: number;
  days: number;
};
type ComposioApps = {
  state: 'loading' | 'hidden' | 'ready' | 'error';
  items: Record<string, { connected: boolean }>;
  access?: Record<string, AppAccess>;
  error?: string;
};
export function useComposioApps() {
  const { tr } = useTeks();
  const [apps, setApps] = useState<ComposioApps>({ state: 'loading', items: {} });
  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/member/apps', { credentials: 'include' });
      const body = (await res.json().catch(() => ({}))) as {
        items?: ComposioApps['items'];
        access?: ComposioApps['access'];
        error?: string;
      };
      if (res.status === 403 || res.status === 401) setApps({ state: 'hidden', items: {} });
      else if (!res.ok) setApps({ state: 'error', items: {}, error: body.error || tr('Belum tersedia.') });
      else setApps({ state: 'ready', items: body.items ?? {}, access: body.access });
    } catch {
      setApps({ state: 'error', items: {}, error: tr('Gagal memuat status koneksi.') });
    }
  }, [tr]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat status koneksi sekali saat dibuka
    void load();
  }, [load]);
  return { apps, reload: load };
}

export function AppsHub({ go }: { go: (v: AppsView) => void }) {
  const { tr } = useTeks();
  const { feeds } = useFeeds();
  const { apps } = useComposioApps();
  const mcp = useMcpStatus();
  // Kembali dari halaman login (callbackUrl ?terhubung=<toolkit>) → langsung ke layar aplikasinya.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const target = ({ gmail: 'app-gmail', googlecalendar: 'app-gcal' } as const)[params.get('terhubung') ?? ''];
    if (!target) return;
    params.delete('terhubung');
    const rest = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : ''));
    go(target);
  }, [go]);
  return (
    <div className="space-y-3">
      <p className="px-1 pb-1 fs-15 leading-relaxed text-slate-500">
        {tr(
          'Hubungkan aplikasi yang sudah kamu pakai — asisten AI, pencatatan cepat dari HP, dan aplikasi lain yang menyusul.',
        )}
      </p>
      {apps.state !== 'hidden' && apps.state !== 'loading' && (
        <AppCard
          icon={Mail}
          tile="bg-rose-50 text-rose-600"
          title={tr('Gmail')}
          desc={
            apps.state === 'error'
              ? (apps.error ?? tr('Belum tersedia.'))
              : tr('Hubungkan akun Gmail lewat mitra koneksi Composio. Pencatatan otomatis dari email menyusul.')
          }
          connected={Boolean(apps.items.gmail?.connected)}
          action={apps.items.gmail?.connected ? tr('Atur') : tr('Hubungkan')}
          onClick={() => go('app-gmail')}
        />
      )}
      {apps.state === 'ready' && (
        <AppCard
          icon={CalendarDays}
          tile="bg-sky-50 text-sky-600"
          title={tr('Google Calendar')}
          desc={tr('Transaksi rutin & jatuh tempo kartu kredit otomatis muncul di kalendermu.')}
          connected={Boolean(apps.items.googlecalendar?.connected)}
          action={apps.items.googlecalendar?.connected ? tr('Atur') : tr('Hubungkan')}
          onClick={() => go('app-gcal')}
        />
      )}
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
      {/* Cara lama (tautan rahasia IMPORTDATA/iCal) disimpan sebagai cadangan
          kalau Composio bermasalah; kartunya hanya muncul untuk yang sudah
          terlanjur memakainya, supaya tidak dobel dengan versi Composio. */}
      {LEGACY_FEEDS_VISIBLE || feeds?.sheets ? (
        <AppCard
          icon={Sheet}
          tile="bg-emerald-50 text-emerald-600"
          title={tr('Google Sheets')}
          desc={tr('Salinan transaksimu di spreadsheet, ikut ter-update otomatis.')}
          connected={Boolean(feeds?.sheets)}
          action={feeds?.sheets ? tr('Atur') : tr('Hubungkan')}
          onClick={() => go('app-sheets')}
        />
      ) : null}
      {LEGACY_FEEDS_VISIBLE || feeds?.calendar ? (
        <AppCard
          icon={CalendarDays}
          tile="bg-sky-50 text-sky-600"
          title={tr('Google Calendar')}
          desc={tr('Transaksi rutin & jatuh tempo kartu kredit muncul di kalendermu.')}
          connected={Boolean(feeds?.calendar)}
          action={feeds?.calendar ? tr('Atur') : tr('Hubungkan')}
          onClick={() => go('app-calendar')}
        />
      ) : null}
      <AppCard
        icon={Zap}
        tile="bg-amber-50 text-amber-600"
        title={tr('Input Cepat')}
        desc={tr('Catat dari layar utama HP — ketik, suara, atau foto struk.')}
        action={tr('Buka')}
        href="/input-cepat"
      />
      <AppCard
        icon={MonitorSmartphone}
        tile="bg-slate-100 text-slate-700"
        title={tr('Leosiqra di HP, Mac & PC')}
        desc={tr('Pasang sebagai aplikasi, buka langsung dari layar utama atau taskbar.')}
        action={tr('Pasang')}
        href="/install"
      />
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
      'Leosiqra membuat tautan kalender rahasia berisi transaksi rutin aktif dan jatuh tempo kartu kredit (dengan pengingat 2 hari sebelumnya). Juga bisa dipakai di Kalender iPhone & Outlook.',
    steps: [
      'Salin tautan di bawah.',
      'Di Google Calendar (komputer): Setelan → Tambahkan kalender → Dari URL.',
      'Tempel tautan, lalu Tambahkan kalender.',
    ],
    open: { href: 'https://calendar.google.com/calendar/r/settings/addbyurl', label: 'Buka Google Calendar' },
    copyLabel: 'Tautan kalender',
  },
};

function FeedView({ kind }: { kind: 'sheets' | 'calendar' }) {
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

// Layar satu aplikasi Composio: penjelasan & persetujuan → login di situs
// aplikasinya → kembali ke sini, lalu periksa koneksi (panggilan baca-saja).
export type ComposioToolkit = 'gmail' | 'googlecalendar' | 'googlesheets' | 'notion' | 'slack';
const COMPOSIO_COPY: Record<ComposioToolkit, { name: string; provider: string; about: Teks }> = {
  gmail: {
    name: 'Gmail',
    provider: 'Google',
    about:
      'Leosiqra membaca email pembayaran (bank, e-wallet, toko) dari 3 hari terakhir, lalu AI mengusulkannya sebagai transaksi di Kotak Masuk — tidak ada yang tercatat sebelum kamu menekan Simpan. Isi email tidak disimpan; yang tersimpan hanya subjek, pengirim & usulannya.',
  },
  slack: {
    name: 'Slack',
    provider: 'Slack',
    about:
      'Leosiqra membaca pesan baru di SATU channel pilihanmu (mis. #catatan-keuangan), lalu AI mengusulkannya sebagai transaksi di Kotak Masuk — tidak ada yang tercatat sebelum kamu menekan Simpan. Pesan lama & channel lain tidak dibaca; pesan yang jadi usulan diberi reaksi ✅.',
  },
  notion: {
    name: 'Notion',
    provider: 'Notion',
    about:
      'Leosiqra menulis laporan keuangan bulanan (pemasukan, pengeluaran, kategori terbesar, anggaran) sebagai halaman baru di bawah halaman Notion pilihanmu. Saat login Notion, bagikan halaman tujuan ke Leosiqra — halaman lain tidak bisa dibaca.',
  },
  googlesheets: {
    name: 'Google Sheets',
    provider: 'Google',
    about:
      'Leosiqra membuat spreadsheet "Leosiqra — Transaksi" di Google Drive-mu dan menyalin transaksimu ke sana (maks. 5.000 terbaru), lalu memperbaruinya tiap hari — termasuk transaksi yang kamu ubah atau hapus. Leosiqra tidak membaca file lain di Drive-mu.',
  },
  googlecalendar: {
    name: 'Google Calendar',
    provider: 'Google',
    about:
      'Leosiqra menyalin jadwal transaksi berulang (pemasukan, pengeluaran, tabungan) dan jatuh tempo kartu kredit ke kalender utamamu sebagai pengingat, lalu memperbaruinya tiap hari. Pencatatannya tetap otomatis di Leosiqra — kalender hanya pengingat. Leosiqra tidak membaca acara lain di kalendermu.',
  },
};

export function ComposioAppView({ toolkit, children }: { toolkit: ComposioToolkit; children?: React.ReactNode }) {
  const { tr } = useTeks();
  const { toast, confirm } = useFeedback();
  const { apps, reload } = useComposioApps();
  const [busy, setBusy] = useState(false);
  const [check, setCheck] = useState<{ ok: boolean; text: string; logId?: string } | null>(null);
  const copy = COMPOSIO_COPY[toolkit];
  const connected = Boolean(apps.items[toolkit]?.connected);

  const runCheck = useCallback(async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/member/apps/${toolkit}/check`, { method: 'POST', credentials: 'include' });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        summary?: string;
        error?: string;
        logId?: string;
      };
      setCheck({
        ok: Boolean(body.ok),
        text: body.summary || body.error || tr('Gagal memeriksa koneksi.'),
        logId: body.logId,
      });
    } catch {
      setCheck({ ok: false, text: tr('Gagal memeriksa koneksi.') });
    } finally {
      setBusy(false);
    }
  }, [toolkit, tr]);

  // Sekali saja setelah status terhubung terbaca (mis. baru kembali dari login).
  const checked = useRef(false);
  useEffect(() => {
    if (!connected || checked.current) return;
    checked.current = true;
    void runCheck();
  }, [connected, runCheck]);

  const connect = async () => {
    setBusy(true);
    try {
      const res = await cloudflareApi<{ redirectUrl: string }>(`/api/member/apps/${toolkit}/connect`, {
        method: 'POST',
      });
      window.location.href = res.redirectUrl;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal membuka halaman {a}.', { a: copy.provider }));
      setBusy(false);
    }
  };

  const disconnect = async () => {
    const ok = await confirm({
      title: tr('Putuskan {a}?', { a: copy.name }),
      message:
        toolkit === 'googlecalendar'
          ? tr(
              'Acara jadwal buatan Leosiqra dihapus dari kalendermu, lalu aksesnya dicabut. Transaksi berulangmu di Leosiqra tidak berubah.',
            )
          : tr('Akses Leosiqra ke {a}-mu dicabut. Transaksi yang sudah tercatat tidak terhapus.', { a: copy.name }),
      confirmLabel: tr('Putuskan'),
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await cloudflareApi(`/api/member/apps/${toolkit}`, { method: 'DELETE' });
      setCheck(null);
      checked.current = false;
      await reload();
      toast.success(tr('{a} diputus.', { a: copy.name }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal memutus.'));
    } finally {
      setBusy(false);
    }
  };

  if (apps.state === 'loading') return <p className="py-10 text-center fs-14 text-slate-400">{tr('Memuat…')}</p>;
  if (apps.state !== 'ready')
    return <p className="rounded-[22px] bg-slate-50 p-5 fs-14 text-slate-600">{apps.error ?? tr('Belum tersedia.')}</p>;

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-[22px] bg-slate-50 p-5">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white ring-1 ring-slate-200">
          <ShieldCheck size={22} className="text-slate-700" />
        </span>
        <p className="fs-19 font-semibold text-slate-900">{tr('Hubungkan {a}', { a: copy.name })}</p>
        <p className="fs-14 leading-relaxed text-slate-600">
          {tr(
            'Setelah ini kamu akan melihat nama mitra koneksi kami, Composio, layanan bersertifikat SOC 2 Type II yang menjaga koneksi ini tetap aman. Leosiqra tidak pernah melihat kata sandi {a}-mu.',
            { a: copy.provider },
          )}
        </p>
        <p className="fs-14 leading-relaxed text-slate-600">{tr(copy.about)}</p>
      </div>

      <ActivationCard toolkit={toolkit} access={apps.access?.[toolkit]} onChange={reload} />

      {connected ? (
        <>
          <div
            className={cn(
              'rounded-[22px] p-4 fs-15',
              check?.ok === false ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800',
            )}
          >
            {busy && !check ? tr('Memeriksa koneksi…') : (check?.text ?? tr('Terhubung'))}
            {check?.logId && (
              <span className="mt-1 block font-mono fs-11 opacity-60">{tr('log {a}', { a: check.logId })}</span>
            )}
          </div>
          {children}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void runCheck()}
              disabled={busy}
              className="flex items-center justify-center gap-2 rounded-full bg-slate-100 py-3 fs-14 font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-60"
            >
              <RefreshCw size={15} className={cn(busy && 'animate-spin')} /> {tr('Periksa')}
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
      ) : apps.access?.[toolkit] && !apps.access[toolkit].active ? null : (
        <button
          type="button"
          onClick={connect}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-3.5 fs-16 font-bold text-white disabled:opacity-60"
        >
          {busy && <Loader2 size={16} className="animate-spin" />} {tr('Lanjutkan ke {a}', { a: copy.provider })}
        </button>
      )}
    </div>
  );
}

// Status aktivasi: gratis (PRO/beta), aktif sampai tanggal X (koin), atau
// belum aktif → tombol aktifkan pakai koin. Tidak ada potong otomatis.
function ActivationCard({
  toolkit,
  access,
  onChange,
}: {
  toolkit: ComposioToolkit;
  access?: AppAccess;
  onChange: () => Promise<void>;
}) {
  const { tr, tgl } = useTeks();
  const { toast, confirm } = useFeedback();
  const [busy, setBusy] = useState(false);
  if (!access) return null;
  const name = COMPOSIO_COPY[toolkit].name;
  const until = access.until ? tgl(new Date(access.until), { day: 'numeric', month: 'long', year: 'numeric' }) : null;

  if (access.reason === 'pro' || access.reason === 'beta') {
    return (
      <div className="flex items-center gap-3 rounded-[22px] bg-indigo-50 px-4 py-3 fs-14 text-indigo-900">
        <ShieldCheck size={18} className="shrink-0 text-indigo-600" />
        {access.reason === 'pro'
          ? tr('Gratis untuk member PRO.')
          : tr('Gratis selama beta. Nanti {a} LSQ / {n} hari.', {
              a: access.price.toLocaleString('id-ID'),
              n: access.days,
            })}
      </div>
    );
  }

  const activate = async () => {
    const ok = await confirm({
      title: tr(access.active ? 'Perpanjang {a}?' : 'Aktifkan {a}?', { a: name }),
      message: `${tr('{a} LSQ untuk {n} hari', { a: access.price.toLocaleString('id-ID'), n: access.days })}${access.active && until ? ` ${tr('(ditambahkan setelah {t})', { t: until })}` : ''}${tr('. Koin tidak dipotong otomatis — kamu akan diingatkan 3 hari sebelum habis.')}`,
      confirmLabel: access.active ? tr('Perpanjang') : tr('Aktifkan'),
    });
    if (!ok) return;
    setBusy(true);
    try {
      await cloudflareApi(`/api/member/apps/${toolkit}/activate`, { method: 'POST' });
      toast.success(tr('{a} aktif {n} hari.', { a: name, n: access.days }));
      await onChange();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal mengaktifkan.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-[22px] bg-amber-50 p-4">
      <p className="fs-14 leading-relaxed text-amber-900">
        {access.active && until ? (
          <>
            {tr('Aktif sampai')} <b>{until}</b>
            {tr('. Perpanjang kapan saja — sisa harinya tidak hilang.')}
          </>
        ) : (
          <>
            {tr('{a} butuh aktivasi:', { a: name })}{' '}
            <b>{tr('{a} LSQ / {n} hari', { a: access.price.toLocaleString('id-ID'), n: access.days })}</b>
            {tr('. Gratis untuk member PRO.')}
          </>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={activate}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 fs-14 font-bold text-white disabled:opacity-60"
        >
          {busy && <Loader2 size={15} className="animate-spin" />} {access.active ? tr('Perpanjang') : tr('Aktifkan')} ·{' '}
          {tr('{a} LSQ', { a: access.price.toLocaleString('id-ID') })}
        </button>
        <a
          href="/dashboard?pengaturan=koin"
          className="inline-flex items-center rounded-full bg-white px-4 py-2.5 fs-14 font-semibold text-slate-700 ring-1 ring-amber-200"
        >
          {tr('Lihat saldo LSQ')}
        </a>
      </div>
    </div>
  );
}

// Laporan bulanan ke Notion (tampil setelah terhubung): pilih halaman induk,
// otomatis tiap awal bulan, atau tulis laporan bulan lalu sekarang.
type NotionState = {
  enabled: boolean;
  parentId: string | null;
  parentTitle: string | null;
  lastPeriod: string | null;
  lastPageUrl: string | null;
};
export function NotionReportCard() {
  const { tr } = useTeks();
  const { toast, confirm } = useFeedback();
  const [state, setState] = useState<NotionState | null>(null);
  const [pages, setPages] = useState<{ id: string; title: string }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ text: string; url?: string | null } | null>(null);
  const load = useCallback(async () => {
    try {
      setState(await cloudflareApi<NotionState>('/api/member/apps/notion/report'));
    } catch {
      setState(null);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const loadPages = async () => {
    setBusy(true);
    try {
      const r = await cloudflareApi<{ pages: { id: string; title: string }[] }>('/api/member/apps/notion/pages');
      setPages(r.pages);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal membaca halaman Notion.'));
    } finally {
      setBusy(false);
    }
  };
  const save = async (patch: Record<string, unknown>) => {
    setBusy(true);
    try {
      await cloudflareApi('/api/member/apps/notion/report', { method: 'PUT', json: patch });
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal menyimpan.'));
    } finally {
      setBusy(false);
    }
  };
  const write = async () => {
    let force = false;
    if (state?.lastPeriod) {
      const now = new Date();
      const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastKey = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}`;
      if (state.lastPeriod === lastKey) {
        const ok = await confirm({
          title: tr('Tulis ulang laporan?'),
          message: tr('Laporan bulan lalu sudah ada di Notion. Tulis lagi akan membuat halaman baru.'),
          confirmLabel: tr('Tulis lagi'),
        });
        if (!ok) return;
        force = true;
      }
    }
    setBusy(true);
    setResult(null);
    try {
      const r = await cloudflareApi<{ already: boolean; empty: boolean; url: string | null }>(
        '/api/member/apps/notion/report',
        { method: 'POST', json: { force } },
      );
      setResult(
        r.empty
          ? { text: tr('Bulan lalu belum ada transaksi — tidak ada yang ditulis.') }
          : { text: tr('Laporan bulan lalu sudah ditulis ke Notion.'), url: r.url },
      );
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal menulis laporan.'));
    } finally {
      setBusy(false);
    }
  };

  if (!state) return null;
  return (
    <div className="space-y-3 rounded-[22px] bg-slate-50 p-4">
      <div className="flex items-center gap-3">
        <NotebookText size={20} className="shrink-0 text-slate-700" />
        <span className="min-w-0 flex-1">
          <span className="block fs-15 font-semibold text-slate-900">{tr('Laporan bulanan')}</span>
          <span className="block truncate fs-13 text-slate-500">
            {state.parentId
              ? tr('Ditulis di bawah “{a}”', { a: state.parentTitle ?? '' })
              : tr('Pilih halaman Notion tujuan dulu.')}
          </span>
        </span>
        {state.parentId && (
          <button
            type="button"
            onClick={() => void save({ enabled: !state.enabled })}
            disabled={busy}
            aria-label={tr('Tulis otomatis tiap awal bulan')}
            aria-pressed={state.enabled}
            className={cn(
              'relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60',
              state.enabled ? 'bg-emerald-500' : 'bg-slate-300',
            )}
          >
            <span
              className={cn(
                'absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                state.enabled ? 'right-1' : 'left-1',
              )}
            />
          </button>
        )}
      </div>
      {state.parentId && (
        <p className="px-1 fs-12 text-slate-500">
          {state.enabled
            ? tr('Otomatis tiap tanggal 1–7 untuk bulan sebelumnya.')
            : tr('Nyalakan untuk menulis otomatis tiap awal bulan.')}
        </p>
      )}

      {pages && (
        <div className="max-h-64 space-y-1 overflow-y-auto rounded-2xl bg-white p-2 ring-1 ring-slate-200">
          {pages.length === 0 ? (
            <p className="p-3 fs-13 text-slate-500">
              {tr(
                'Belum ada halaman yang dibagikan. Putuskan lalu hubungkan lagi, dan pilih halaman tujuan saat login Notion.',
              )}
            </p>
          ) : (
            pages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  void save({ parentId: p.id, parentTitle: p.title });
                  setPages(null);
                }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left fs-14 hover:bg-slate-100',
                  state.parentId === p.id && 'bg-indigo-50 font-semibold text-indigo-700',
                )}
              >
                <NotebookText size={15} className="shrink-0 text-slate-400" />{' '}
                <span className="truncate">{p.title}</span>
              </button>
            ))
          )}
        </div>
      )}

      {result && (
        <p className="rounded-2xl bg-white px-4 py-2.5 fs-13 text-slate-600 ring-1 ring-slate-200">
          {result.text}{' '}
          {result.url && (
            <a href={result.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-600">
              {tr('Buka di Notion')}
            </a>
          )}
        </p>
      )}

      <div className={cn('grid gap-2', state.parentId && 'sm:grid-cols-2')}>
        <button
          type="button"
          onClick={() => void loadPages()}
          disabled={busy}
          className={cn(
            'flex items-center justify-center gap-2 rounded-full py-3 fs-14 font-bold disabled:opacity-60',
            state.parentId
              ? 'bg-white text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100'
              : 'bg-slate-900 text-white',
          )}
        >
          {busy && !state.parentId ? <Loader2 size={15} className="animate-spin" /> : null}{' '}
          {state.parentId ? tr('Ganti halaman') : tr('Pilih halaman Notion')}
        </button>
        {state.parentId && (
          <button
            type="button"
            onClick={() => void write()}
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-full bg-slate-900 py-3 fs-14 font-bold text-white disabled:opacity-60"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : null} {tr('Tulis laporan bulan lalu')}
          </button>
        )}
      </div>
      {state.lastPageUrl && !result && (
        <a
          href={state.lastPageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 fs-13 font-semibold text-indigo-600"
        >
          {tr('Buka laporan terakhir')} <ExternalLink size={13} />
        </a>
      )}
    </div>
  );
}

// Slack → Kotak Masuk: pilih satu channel, baca pesan baru 2× sehari.
type SlackState = {
  enabled: boolean;
  channelId: string | null;
  channelName: string | null;
  lastCheckAt: string | null;
};
type SlackChannel = { id: string; name: string; isPrivate: boolean; isMember: boolean };
type SlackCheck = { fetched: number; suggested: number; notTransaction: number; skipped: number; aiStopped: boolean };
export function SlackInboxCard() {
  const { tr, tgl } = useTeks();
  const { toast } = useFeedback();
  const [state, setState] = useState<SlackState | null>(null);
  const [channels, setChannels] = useState<SlackChannel[] | null>(null);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const load = useCallback(async () => {
    try {
      setState(await cloudflareApi<SlackState>('/api/member/apps/slack/inbox'));
    } catch {
      setState(null);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const loadChannels = async (q = query) => {
    setBusy(true);
    try {
      const r = await cloudflareApi<{ channels: SlackChannel[] }>(
        `/api/member/apps/slack/channels${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`,
      );
      setChannels(r.channels);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal membaca channel Slack.'));
    } finally {
      setBusy(false);
    }
  };
  const save = async (patch: Record<string, unknown>) => {
    setBusy(true);
    try {
      await cloudflareApi('/api/member/apps/slack/inbox', { method: 'PUT', json: patch });
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal menyimpan.'));
    } finally {
      setBusy(false);
    }
  };
  const check = async () => {
    setBusy(true);
    setResult('');
    try {
      const s = await cloudflareApi<SlackCheck>('/api/member/apps/slack/inbox', { method: 'POST' });
      setResult(
        [
          s.fetched ? tr('{n} pesan baru', { n: s.fetched }) : tr('Tidak ada pesan baru'),
          s.suggested ? tr('{n} jadi usulan', { n: s.suggested }) : null,
          s.notTransaction ? tr('{n} bukan transaksi', { n: s.notTransaction }) : null,
          s.skipped ? tr('{n} dilewati (bot/tanpa angka)', { n: s.skipped }) : null,
          s.aiStopped ? tr('AI sedang tidak tersedia, sisanya dicoba lagi nanti') : null,
        ]
          .filter(Boolean)
          .join(' · '),
      );
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal memeriksa Slack.'));
    } finally {
      setBusy(false);
    }
  };

  if (!state) return null;
  const when = state.lastCheckAt
    ? tgl(new Date(state.lastCheckAt), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : null;
  return (
    <div className="space-y-3 rounded-[22px] bg-slate-50 p-4">
      <div className="flex items-center gap-3">
        <Hash size={20} className="shrink-0 text-violet-600" />
        <span className="min-w-0 flex-1">
          <span className="block fs-15 font-semibold text-slate-900">
            {state.channelId ? `#${state.channelName}` : tr('Catat dari pesan channel')}
          </span>
          <span className="block truncate fs-13 text-slate-500">
            {state.channelId
              ? `${tr('Otomatis sekitar 13.00 & 21.00 WIB')}${when ? ` · ${tr('terakhir {t}', { t: when })}` : ''}${tr('. Hasilnya masuk Kotak Masuk.')}`
              : tr('Pilih channel yang kamu pakai untuk catatan keuangan.')}
          </span>
        </span>
        {state.channelId && (
          <button
            type="button"
            onClick={() => void save({ enabled: !state.enabled })}
            disabled={busy}
            aria-label={tr('Baca pesan channel otomatis')}
            aria-pressed={state.enabled}
            className={cn(
              'relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60',
              state.enabled ? 'bg-emerald-500' : 'bg-slate-300',
            )}
          >
            <span
              className={cn(
                'absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                state.enabled ? 'right-1' : 'left-1',
              )}
            />
          </button>
        )}
      </div>
      {state.channelId && (
        <p className="px-1 fs-12 text-slate-500">
          {tr(
            'Contoh pesan: “makan siang 45rb pakai BCA” atau “gaji masuk 8jt”. Hanya pesan setelah channel dipilih yang dibaca.',
          )}
        </p>
      )}

      {channels && (
        <div className="space-y-2 rounded-2xl bg-white p-2 ring-1 ring-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadChannels();
            }}
            className="flex gap-2 p-1"
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr('Cari nama channel')}
              className="min-w-0 flex-1 rounded-xl bg-slate-50 px-3 py-2 fs-14 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-slate-900 px-3 fs-13 font-bold text-white disabled:opacity-60"
            >
              {tr('Cari')}
            </button>
          </form>
          <div className="max-h-64 space-y-1 overflow-y-auto">
            {channels.length === 0 ? (
              <p className="p-3 fs-13 text-slate-500">{tr('Channel tidak ditemukan. Coba cari dengan nama lain.')}</p>
            ) : (
              channels.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    void save({ channelId: c.id, channelName: c.name, ...(state.channelId ? {} : { enabled: true }) });
                    setChannels(null);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left fs-14 hover:bg-slate-100',
                    state.channelId === c.id && 'bg-indigo-50 font-semibold text-indigo-700',
                  )}
                >
                  {c.isPrivate ? (
                    <Lock size={14} className="shrink-0 text-slate-400" />
                  ) : (
                    <Hash size={14} className="shrink-0 text-slate-400" />
                  )}
                  <span className="truncate">{c.name}</span>
                  {!c.isMember && (
                    <span className="ml-auto shrink-0 fs-11 text-slate-400">{tr('belum bergabung')}</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {result && (
        <p className="rounded-2xl bg-white px-4 py-2.5 fs-13 text-slate-600 ring-1 ring-slate-200">{result}</p>
      )}

      <div className={cn('grid gap-2', state.channelId && 'sm:grid-cols-2')}>
        <button
          type="button"
          onClick={() => (channels ? setChannels(null) : void loadChannels(''))}
          disabled={busy}
          className={cn(
            'flex items-center justify-center gap-2 rounded-full py-3 fs-14 font-bold disabled:opacity-60',
            state.channelId
              ? 'bg-white text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100'
              : 'bg-slate-900 text-white',
          )}
        >
          {busy && !state.channelId ? <Loader2 size={15} className="animate-spin" /> : null}{' '}
          {channels ? tr('Tutup daftar') : state.channelId ? tr('Ganti channel') : tr('Pilih channel')}
        </button>
        {state.channelId && (
          <button
            type="button"
            onClick={() => void check()}
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-full bg-slate-900 py-3 fs-14 font-bold text-white disabled:opacity-60"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />} {tr('Periksa sekarang')}
          </button>
        )}
      </div>
      {state.channelId && (
        <a href="/kotak-masuk" className="flex items-center justify-center gap-1.5 fs-13 font-semibold text-indigo-600">
          {tr('Buka Kotak Masuk')} <ChevronRight size={13} />
        </a>
      )}
    </div>
  );
}

// Salinan transaksi ke Google Sheets (tampil setelah terhubung).
export function SheetsSyncCard() {
  const { tr, tgl } = useTeks();
  const { toast } = useFeedback();
  const [state, setState] = useState<{
    enabled: boolean;
    lastSyncAt: string | null;
    rows: number;
    url: string | null;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const load = useCallback(async () => {
    try {
      setState(
        await cloudflareApi<{ enabled: boolean; lastSyncAt: string | null; rows: number; url: string | null }>(
          '/api/member/apps/googlesheets/sync',
        ),
      );
    } catch {
      setState(null);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const sync = async () => {
    setBusy(true);
    setResult('');
    try {
      const r = await cloudflareApi<{ unchanged: boolean; rows: number; created: boolean }>(
        '/api/member/apps/googlesheets/sync',
        { method: 'POST' },
      );
      setResult(
        r.unchanged
          ? tr('Sudah sama — {n} transaksi.', { n: r.rows })
          : `${r.created ? `${tr('Spreadsheet dibuat')} · ` : ''}${tr('{n} transaksi disalin.', { n: r.rows })}`,
      );
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal menyalin.'));
    } finally {
      setBusy(false);
    }
  };

  const when = state?.lastSyncAt
    ? tgl(new Date(state.lastSyncAt), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : null;
  return (
    <div className="space-y-3 rounded-[22px] bg-slate-50 p-4">
      <div className="flex items-center gap-3">
        <Sheet size={20} className="shrink-0 text-emerald-600" />
        <span className="min-w-0 flex-1">
          <span className="block fs-15 font-semibold text-slate-900">{tr('Salinan transaksi')}</span>
          <span className="block fs-13 text-slate-500">
            {state?.enabled
              ? `${tr('{n} transaksi · diperbarui otomatis tiap hari', { n: state.rows })}${when ? ` · ${tr('terakhir {t}', { t: when })}` : ''}`
              : tr('Belum ada spreadsheet — dibuat saat pertama kali disalin.')}
          </span>
        </span>
      </div>
      {result && (
        <p className="rounded-2xl bg-white px-4 py-2.5 fs-13 text-slate-600 ring-1 ring-slate-200">{result}</p>
      )}
      <div className={cn('grid gap-2', state?.url && 'sm:grid-cols-2')}>
        <button
          type="button"
          onClick={sync}
          disabled={busy}
          className="flex items-center justify-center gap-2 rounded-full bg-slate-900 py-3 fs-14 font-bold text-white disabled:opacity-60"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}{' '}
          {state?.enabled ? tr('Sinkronkan sekarang') : tr('Buat spreadsheet & salin')}
        </button>
        {state?.url && (
          <a
            href={state.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-full bg-white py-3 fs-14 font-bold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100"
          >
            {tr('Buka spreadsheet')} <ExternalLink size={14} />
          </a>
        )}
      </div>
    </div>
  );
}

// Salin jadwal (transaksi berulang & jatuh tempo kartu) ke Google Calendar.
type SyncEvent = { summary: string | null; start: string | null; freq: string | null; link: string | null };
type SyncState = { enabled: boolean; lastSyncAt: string | null; count: number; events?: SyncEvent[] };
const FREQ_LABEL: Record<string, Teks | undefined> = {
  DAILY: 'tiap hari',
  WEEKLY: 'tiap minggu',
  MONTHLY: 'tiap bulan',
  YEARLY: 'tiap tahun',
};

export function CalendarSyncCard() {
  const { tr, tgl } = useTeks();
  const { toast } = useFeedback();
  const [state, setState] = useState<SyncState | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const load = useCallback(async () => {
    try {
      setState(await cloudflareApi<SyncState>('/api/member/apps/googlecalendar/sync'));
    } catch {
      setState(null);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const sync = async () => {
    setBusy(true);
    setResult('');
    try {
      const r = await cloudflareApi<{
        created: number;
        updated: number;
        deleted: number;
        unchanged: number;
        failed: number;
        total: number;
      }>('/api/member/apps/googlecalendar/sync', { method: 'POST' });
      const parts = [
        r.created && tr('{n} dibuat', { n: r.created }),
        r.updated && tr('{n} diperbarui', { n: r.updated }),
        r.deleted && tr('{n} dihapus', { n: r.deleted }),
        r.unchanged && tr('{n} tetap', { n: r.unchanged }),
      ].filter(Boolean);
      setResult(
        r.total === 0 && !r.deleted
          ? tr('Belum ada transaksi rutin atau kartu kredit dengan tanggal jatuh tempo.')
          : `${parts.join(' · ') || tr('Selesai')}${r.failed ? ` · ${tr('{n} gagal, dicoba lagi besok', { n: r.failed })}` : ''}`,
      );
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal menyinkronkan.'));
    } finally {
      setBusy(false);
    }
  };

  const when = state?.lastSyncAt
    ? tgl(new Date(state.lastSyncAt), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : null;
  return (
    <div className="space-y-3 rounded-[22px] bg-slate-50 p-4">
      <div className="flex items-center gap-3">
        <CalendarDays size={20} className="shrink-0 text-sky-600" />
        <span className="min-w-0 flex-1">
          <span className="block fs-15 font-semibold text-slate-900">{tr('Jadwal di kalender')}</span>
          <span className="block fs-13 text-slate-500">
            {state?.enabled
              ? `${tr('{n} acara · sinkron otomatis tiap hari', { n: state.count })}${when ? ` · ${tr('terakhir {t}', { t: when })}` : ''}`
              : tr('Transaksi rutin & jatuh tempo kartu kredit.')}
          </span>
        </span>
      </div>
      {result && (
        <p className="rounded-2xl bg-white px-4 py-2.5 fs-13 text-slate-600 ring-1 ring-slate-200">{result}</p>
      )}
      {Boolean(state?.events?.length) && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
          {state!.events!.map((e, i) => {
            const start = e.start ? new Date(`${e.start}T00:00:00`) : null;
            const dayUrl = start
              ? `https://calendar.google.com/calendar/r/day/${start.getFullYear()}/${start.getMonth() + 1}/${start.getDate()}`
              : 'https://calendar.google.com/calendar/r';
            return (
              <li key={`${e.summary}-${i}`} className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <span className="fs-10 font-semibold uppercase leading-none">
                    {start ? tgl(start, { month: 'short' }) : '—'}
                  </span>
                  <span className="fs-15 font-bold leading-tight">{start ? start.getDate() : ''}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate fs-14 font-medium text-slate-900">
                    {e.summary ?? tr('Acara jadwal')}
                  </span>
                  <span className="block fs-12 text-slate-500">
                    {start
                      ? tr('Mulai {t}', { t: tgl(start, { day: 'numeric', month: 'long', year: 'numeric' }) })
                      : tr('Tanggal belum terbaca — sinkronkan ulang')}
                    {e.freq ? ` · ${FREQ_LABEL[e.freq] ? tr(FREQ_LABEL[e.freq]!) : ''}` : ''}
                  </span>
                </span>
                <a
                  href={e.link ?? dayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 fs-12 font-semibold text-slate-700 hover:bg-slate-200"
                >
                  {tr('Lihat')} <ExternalLink size={12} />
                </a>
              </li>
            );
          })}
        </ul>
      )}
      <button
        type="button"
        onClick={sync}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-3 fs-15 font-bold text-white disabled:opacity-60"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}{' '}
        {state?.enabled ? tr('Sinkronkan sekarang') : tr('Salin jadwal ke kalender')}
      </button>
    </div>
  );
}

export function AppsSection({ view, go }: { view: AppsView; go: (v: AppsView) => void }) {
  if (view === 'app-gmail') return <ComposioAppView toolkit="gmail" />;
  if (view === 'app-gcal')
    return (
      <ComposioAppView toolkit="googlecalendar">
        <CalendarSyncCard />
      </ComposioAppView>
    );
  if (view === 'app-mcp') return <McpConnectCard />;
  if (view === 'app-sheets') return <FeedView kind="sheets" />;
  if (view === 'app-calendar') return <FeedView kind="calendar" />;
  return <AppsHub go={go} />;
}

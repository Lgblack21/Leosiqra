'use client';

import { useCallback, useEffect, useState } from 'react';
import { BellRing, Inbox, Mail, Hash, Loader2, RefreshCw, ChevronRight } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { useFeedback } from '@/components/ui/Feedback';
import { INBOX_EVENT, NotifBank, sinkronNotifBank, statusNotifBank, useNotifBank } from '@/lib/notifBank';
import { useTeks, type AlatTeks } from '@/lib/bahasa/teks';

export type InboxSuggestion = {
  type: 'pengeluaran' | 'pemasukan';
  amount: number;
  category: string | null;
  sub_category: string | null;
  note: string | null;
  confidence: 'high' | 'medium' | 'low';
  account_id?: string | null;
  date?: string | null;
  mungkin_transfer?: boolean;
};
export type InboxItem = {
  id: string;
  source?: string;
  /** Usulan/catatan dengan nominal sama dari sumber lain dalam beberapa jam. */
  kembar?: { source: string; tersimpan: boolean } | null;
  title: string | null;
  sender: string | null;
  receivedAt: string;
  suggestion: InboxSuggestion | null;
};
export type InboxData = {
  items: InboxItem[];
  gmail: { enabled: boolean; lastCheckAt: string | null };
  email?: { aktif: boolean; terakhir: string | null };
  slack?: { configured: boolean; enabled: boolean; channelName: string | null; lastCheckAt: string | null };
};

export function useInbox() {
  const { tr } = useTeks();
  const [data, setData] = useState<InboxData | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      setData(await cloudflareApi<InboxData>('/api/member/inbox'));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Gagal memuat Kotak Masuk.'));
    }
  }, [tr]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat sekali saat dibuka
    void load();
    const onBaru = () => void load();
    window.addEventListener(INBOX_EVENT, onBaru);
    return () => window.removeEventListener(INBOX_EVENT, onBaru);
  }, [load]);
  useEffect(() => {
    // Aplikasi Android: antrean dari Pembaca Notifikasi dipindah ke sini, pemberitahuannya dibersihkan.
    void statusNotifBank().then((s) => {
      if (!s) return;
      void sinkronNotifBank();
      void NotifBank.bersihkanNotif().catch(() => undefined);
    });
  }, []);
  return { data, error, reload: load, setData };
}

type GmailStats = {
  fetched: number;
  newItems: number;
  suggested: number;
  notTransaction: number;
  noText: number;
  aiStopped: boolean;
};
type SlackStats = { fetched: number; suggested: number; notTransaction: number; skipped: number; aiStopped: boolean };

// Angka diagnostik sengaja ditampilkan selama beta — kalau format dari
// Composio berubah, langsung kelihatan (mis. "teks tidak terbaca").
const gmailSummary = (s: GmailStats, { tr }: AlatTeks) =>
  [
    tr('{n} email pembayaran ditemukan', { n: s.fetched }),
    s.newItems ? tr('{n} baru', { n: s.newItems }) : tr('tidak ada yang baru'),
    s.suggested ? tr('{n} jadi usulan', { n: s.suggested }) : null,
    s.notTransaction ? tr('{n} bukan transaksi', { n: s.notTransaction }) : null,
    s.noText ? tr('{n} teks tidak terbaca', { n: s.noText }) : null,
    s.aiStopped ? tr('AI sedang tidak tersedia, sisanya dicoba lagi nanti') : null,
  ]
    .filter(Boolean)
    .join(' · ');
const slackSummary = (s: SlackStats, { tr }: AlatTeks) =>
  [
    s.fetched ? tr('{n} pesan baru', { n: s.fetched }) : tr('tidak ada pesan baru'),
    s.suggested ? tr('{n} jadi usulan', { n: s.suggested }) : null,
    s.notTransaction ? tr('{n} bukan transaksi', { n: s.notTransaction }) : null,
    s.skipped ? tr('{n} dilewati', { n: s.skipped }) : null,
    s.aiStopped ? tr('AI sedang tidak tersedia, sisanya dicoba lagi nanti') : null,
  ]
    .filter(Boolean)
    .join(' · ');

function SourceRow({
  icon: Icon,
  iconCls,
  title,
  sub,
  enabled,
  onToggle,
  saving,
}: {
  icon: React.ElementType;
  iconCls: string;
  title: string;
  sub: string;
  enabled: boolean;
  onToggle: () => void;
  saving: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <Icon size={20} className={cn('shrink-0', iconCls)} />
      <span className="min-w-0 flex-1">
        <span className="block truncate fs-15 font-semibold text-slate-900 dark:text-white">{title}</span>
        <span className="block fs-13 text-slate-500 dark:text-slate-400">{sub}</span>
      </span>
      <button
        type="button"
        onClick={onToggle}
        disabled={saving}
        aria-label={title}
        aria-pressed={enabled}
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60',
          enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700',
        )}
      >
        <span
          className={cn(
            'absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
            enabled ? 'right-1' : 'left-1',
          )}
        />
      </button>
    </div>
  );
}

export function InboxControls({
  inbox,
  onChecked,
  showLink,
  only,
  kotakMasukHref = '/kotak-masuk',
}: {
  inbox: ReturnType<typeof useInbox>;
  onChecked?: () => void;
  showLink?: boolean;
  only?: 'gmail';
  kotakMasukHref?: string;
}) {
  const teks = useTeks();
  const { tr, tgl } = teks;
  const fmtWhen = (iso: string | null) =>
    iso ? tgl(new Date(iso), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null;
  const { toast } = useFeedback();
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<string[]>([]);
  const { data } = inbox;
  const notif = useNotifBank();
  const app = usePathname()?.startsWith('/app');

  if (inbox.error)
    return (
      <p className="rounded-[22px] bg-slate-50 p-4 fs-14 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
        {teks.trBebas(inbox.error)}
      </p>
    );
  if (!data) return <p className="py-4 text-center fs-14 text-slate-400">{tr('Memuat…')}</p>;

  // Gmail tampil kalau pernah dipakai (atau di layar Gmail); Slack kalau channel sudah dipilih.
  const showGmail = only === 'gmail' || data.gmail.enabled || Boolean(data.gmail.lastCheckAt);
  const slack = data.slack;
  const showSlack = only !== 'gmail' && Boolean(slack?.configured);

  const showNotif = only !== 'gmail' && notif.aktif;
  const showEmail = only !== 'gmail' && Boolean(data.email?.aktif);
  const emailWhen = fmtWhen(data.email?.terakhir ?? null);
  const aturHref = app ? '/app/catat-otomatis' : '/dashboard?pengaturan=notif-reader';

  if (!showGmail && !showSlack && !showNotif && !showEmail) {
    return (
      <div className="flex items-center gap-3 rounded-[22px] bg-slate-50 p-4 dark:bg-slate-900">
        <Inbox size={20} className="shrink-0 text-slate-400" />
        <span className="min-w-0 flex-1 fs-14 text-slate-600 dark:text-slate-300">
          {tr('Belum ada sumber. Pilih notifikasi HP atau email bank supaya usulan transaksi masuk ke sini.')}
        </span>
        <a
          href={aturHref}
          className="shrink-0 rounded-full bg-slate-900 px-4 py-2 fs-13 font-bold text-white dark:bg-white dark:text-slate-900"
        >
          {tr('Pilih sumber')}
        </a>
      </div>
    );
  }

  const check = async () => {
    setBusy(true);
    setResult([]);
    const jobs: { label: string; run: () => Promise<string> }[] = [];
    if (showGmail)
      jobs.push({
        label: 'Gmail',
        run: async () =>
          gmailSummary(await cloudflareApi<GmailStats>('/api/member/inbox/check', { method: 'POST' }), teks),
      });
    if (showSlack)
      jobs.push({
        label: 'Slack',
        run: async () =>
          slackSummary(await cloudflareApi<SlackStats>('/api/member/apps/slack/inbox', { method: 'POST' }), teks),
      });
    const settled = await Promise.allSettled(jobs.map((j) => j.run()));
    const lines = settled.map((r, i) => {
      const text =
        r.status === 'fulfilled' ? r.value : r.reason instanceof Error ? r.reason.message : tr('Gagal memeriksa.');
      return jobs.length > 1 ? `${jobs[i].label}: ${text}` : text;
    });
    if (jobs.length === 1 && settled[0].status === 'rejected') toast.error(lines[0]);
    else setResult(lines);
    await inbox.reload();
    onChecked?.();
    setBusy(false);
  };

  const toggle = async (source: 'gmail' | 'slack') => {
    setSaving(true);
    try {
      if (source === 'gmail')
        await cloudflareApi('/api/member/inbox/settings', { method: 'PUT', json: { enabled: !data.gmail.enabled } });
      else await cloudflareApi('/api/member/apps/slack/inbox', { method: 'PUT', json: { enabled: !slack?.enabled } });
      await inbox.reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal menyimpan.'));
    } finally {
      setSaving(false);
    }
  };

  const gmailWhen = fmtWhen(data.gmail.lastCheckAt);
  const slackWhen = fmtWhen(slack?.lastCheckAt ?? null);

  return (
    <div className="space-y-3 rounded-[22px] bg-slate-50 p-4 dark:bg-slate-900">
      {showNotif && (
        <div className="flex items-center gap-3">
          <BellRing size={20} className="shrink-0 text-amber-500" />
          <span className="min-w-0 flex-1">
            <span className="block truncate fs-15 font-semibold text-slate-900 dark:text-white">
              {tr('Notifikasi bank & e-wallet')}
            </span>
            <span className="block fs-13 text-slate-500 dark:text-slate-400">
              {tr('Dibaca di HP ini · {n} aplikasi dipilih', { n: notif.paket.length })}
            </span>
          </span>
        </div>
      )}
      {showEmail && (
        <div className="flex items-center gap-3">
          <Mail size={20} className="shrink-0 text-rose-500" />
          <span className="min-w-0 flex-1">
            <span className="block truncate fs-15 font-semibold text-slate-900 dark:text-white">
              {tr('Email bank yang diteruskan')}
            </span>
            <span className="block fs-13 text-slate-500 dark:text-slate-400">
              {emailWhen ? tr('Email bank terakhir {t}', { t: emailWhen }) : tr('Menunggu email pertama')}
            </span>
          </span>
        </div>
      )}
      {showGmail && (
        <SourceRow
          icon={Inbox}
          iconCls="text-rose-500"
          title={tr('Email pembayaran (Gmail)')}
          sub={tr('Dibaca otomatis sekitar 13.00 & 21.00 WIB{a}', {
            a: gmailWhen ? ` · ${tr('terakhir {t}', { t: gmailWhen })}` : '',
          })}
          enabled={data.gmail.enabled}
          onToggle={() => void toggle('gmail')}
          saving={saving}
        />
      )}
      {showSlack && slack && (
        <SourceRow
          icon={Hash}
          iconCls="text-violet-600"
          title={`Slack #${slack.channelName ?? 'channel'}`}
          sub={tr('Dibaca otomatis sekitar 13.00 & 21.00 WIB{a}', {
            a: slackWhen ? ` · ${tr('terakhir {t}', { t: slackWhen })}` : '',
          })}
          enabled={slack.enabled}
          onToggle={() => void toggle('slack')}
          saving={saving}
        />
      )}
      {only !== 'gmail' && (
        <a href={aturHref} className="inline-flex items-center gap-1 fs-13 font-semibold text-indigo-600">
          {tr('Atur sumber')} <ChevronRight size={14} />
        </a>
      )}
      {result.length > 0 && (
        <div className="space-y-1 rounded-2xl bg-white px-4 py-2.5 fs-13 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-950 dark:text-slate-300 dark:ring-slate-800">
          {result.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      <div className={cn('grid gap-2', showLink && 'sm:grid-cols-2')}>
        {(showGmail || showSlack) && (
          <button
            type="button"
            onClick={() => void check()}
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-full bg-slate-900 py-3 fs-14 font-bold text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}{' '}
            {only === 'gmail' ? tr('Periksa email sekarang') : tr('Periksa sekarang')}
          </button>
        )}
        {showLink && (
          <a
            href={kotakMasukHref}
            className="flex items-center justify-center gap-1.5 rounded-full bg-white py-3 fs-14 font-bold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100"
          >
            {tr('Buka Kotak Masuk')}
            {data.items.length ? ` (${data.items.length})` : ''} <ChevronRight size={15} />
          </a>
        )}
      </div>
    </div>
  );
}

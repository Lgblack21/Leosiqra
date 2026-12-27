'use client';

import { useCallback, useEffect, useState } from 'react';
import { BellRing, Inbox, Mail, ChevronRight } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { INBOX_EVENT, NotifBank, sinkronNotifBank, statusNotifBank, useNotifBank } from '@/lib/notifBank';
import { useTeks } from '@/lib/bahasa/teks';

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
  email?: { aktif: boolean; terakhir: string | null };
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

export function InboxControls({ inbox }: { inbox: ReturnType<typeof useInbox> }) {
  const teks = useTeks();
  const { tr, tgl } = teks;
  const fmtWhen = (iso: string | null) =>
    iso ? tgl(new Date(iso), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null;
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

  const showNotif = notif.aktif;
  const showEmail = Boolean(data.email?.aktif);
  const emailWhen = fmtWhen(data.email?.terakhir ?? null);
  const aturHref = app ? '/app/catat-otomatis' : '/dashboard?pengaturan=notif-reader';

  if (!showNotif && !showEmail) {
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
      <a href={aturHref} className="inline-flex items-center gap-1 fs-13 font-semibold text-indigo-600">
        {tr('Atur sumber')} <ChevronRight size={14} />
      </a>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { ArrowLeftRight, BellRing, Copy, Mail, Hash, Sparkles, Check, X, ChevronDown, Loader2 } from 'lucide-react';
import { cn, formatMoney } from '@/lib/utils';
import { cloudflareApi } from '@/lib/cloudflare-api';
import type { Account } from '@/lib/services/accountService';
import { quickTxService } from '@/lib/services/quickTxService';
import { CategorySelect } from '@/components/CategorySelect';
import { NumberInput } from '@/components/ui/NumberInput';
import { TxTypeToggle, type TxType } from '@/components/app/TxTypeToggle';
import { AccountPicker } from '@/components/app/AccountPicker';
import { useFeedback } from '@/components/ui/Feedback';
import type { InboxItem } from '@/components/inbox/InboxControls';
import { matchAccount } from '@/lib/quick/parse';
import { namaUntukRekening } from '@/lib/notifBank';
import { GelapWeb } from '@/components/app/WebViewFrame';
import { useTeks } from '@/lib/bahasa/teks';

const senderName = (s: string | null) =>
  (s ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/"/g, '')
    .trim() || 'Email';

const rekeningNotif = (accounts: Account[], aplikasi: string | null) => {
  const rupiah = accounts.filter((a) => a.currency === 'IDR');
  return matchAccount(namaUntukRekening(aplikasi ?? ''), rupiah)?.id ?? '';
};

export function InboxItemCard({
  item,
  accounts,
  onDone,
  awalTerbuka = false,
}: {
  item: InboxItem;
  accounts: Account[];
  onDone: (id: string) => void;
  awalTerbuka?: boolean;
}) {
  const { tr, kat, tgl } = useTeks();
  const shortDate = (iso: string) =>
    tgl(new Date(iso), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const { toast } = useFeedback();
  const s = item.suggestion;
  const fromNotif = item.source === 'notif';
  const fromEmail = item.source === 'email';
  const dariBank = fromNotif || fromEmail;
  const [open, setOpen] = useState(awalTerbuka);
  const [type, setType] = useState<TxType>(s?.type ?? 'pengeluaran');
  const [amount, setAmount] = useState(s?.amount ? String(s.amount) : '');
  const [accountId, setAccountId] = useState(
    s?.account_id && accounts.some((a) => a.id === s.account_id)
      ? s.account_id
      : dariBank
        ? rekeningNotif(accounts, item.sender)
        : (accounts[0]?.id ?? ''),
  );
  const [category, setCategory] = useState(s?.category ?? '');
  const [subCategory, setSubCategory] = useState(s?.sub_category ?? '');
  const [note, setNote] = useState(s?.note ?? item.title ?? '');
  const [busy, setBusy] = useState(false);
  const fromSlack = item.source === 'slack';
  const SourceIcon = fromSlack ? Hash : fromNotif ? BellRing : Mail;

  useEffect(() => {
    if (!accountId && accounts[0]?.id) setAccountId(dariBank ? rekeningNotif(accounts, item.sender) : accounts[0].id);
  }, [accounts, accountId, dariBank, item.sender]);

  const account = accounts.find((a) => a.id === accountId);
  const amountNumber = Number(amount || '0');
  const canSave = amountNumber > 0 && Boolean(account) && category.trim().length > 0 && !busy;

  const save = async () => {
    if (!canSave || !account) return;
    setBusy(true);
    try {
      await cloudflareApi(`/api/member/inbox/${item.id}/claim`, { method: 'POST' });
      try {
        const res = await quickTxService.create({
          type,
          amount: amountNumber,
          accountId: account.id ?? '',
          category,
          subCategory,
          note,
          ...(s?.date ? { date: s.date } : {}),
        });
        await cloudflareApi(`/api/member/inbox/${item.id}/link`, {
          method: 'POST',
          json: { transactionId: res.id },
        }).catch(() => undefined);
        toast.success(tr('Transaksi disimpan.'));
        onDone(item.id);
      } catch (e) {
        await cloudflareApi(`/api/member/inbox/${item.id}/release`, { method: 'POST' }).catch(() => undefined);
        throw e;
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal menyimpan.'));
    } finally {
      setBusy(false);
    }
  };

  const ignore = async () => {
    setBusy(true);
    try {
      await cloudflareApi(`/api/member/inbox/${item.id}/ignore`, {
        method: 'POST',
        json: { gabungan: item.gabungan?.id },
      });
      onDone(item.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr('Gagal mengabaikan.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-[22px] bg-white ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-4 p-4 text-left">
        <span
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
            s?.type === 'pemasukan'
              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10'
              : 'bg-rose-50 text-rose-500 dark:bg-rose-500/10',
          )}
        >
          <SourceIcon size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate fs-15 font-semibold text-slate-900 dark:text-white">
            {s?.note ||
              item.title ||
              (fromSlack ? tr('Pesan Slack') : fromNotif ? tr('Transaksi bank') : tr('Email pembayaran'))}
          </span>
          <span className="block truncate fs-13 text-slate-500">
            {senderName(item.sender)} · {shortDate(item.receivedAt)}
          </span>
          {item.gabungan && (
            <span className="block fs-12 font-semibold text-emerald-600">{tr('Dari notifikasi + email')}</span>
          )}
          {item.kembar && <span className="block fs-12 font-semibold text-amber-600">{tr('Mungkin kembar')}</span>}
        </span>
        <span className="text-right">
          <span
            className={cn(
              'block whitespace-nowrap fs-15 font-bold tabular-nums',
              s?.type === 'pemasukan' ? 'text-emerald-600' : 'text-slate-900 dark:text-white',
            )}
          >
            {s ? `${s.type === 'pemasukan' ? '+' : '−'}${formatMoney(s.amount, account?.currency)}` : '—'}
          </span>
          <span className="block fs-12 text-slate-400">{s?.category ? kat(s.category) : tr('Belum ada kategori')}</span>
        </span>
        <ChevronDown size={18} className={cn('shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="space-y-4 border-t border-slate-100 p-4 dark:border-slate-800">
          {item.kembar && (
            <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-2.5 fs-13 text-amber-800">
              <Copy size={15} className="mt-0.5 shrink-0" />{' '}
              {item.kembar.tersimpan
                ? tr('Nominal yang sama dari sumber lain sudah kamu simpan. Kalau transaksinya sama, tolak yang ini.')
                : tr(
                    'Ada usulan lain dengan nominal sama dari sumber berbeda. Kalau transaksinya sama, simpan satu saja.',
                  )}
            </p>
          )}
          {s?.mungkin_transfer && (
            <p className="flex items-start gap-2 rounded-2xl bg-sky-50 px-4 py-2.5 fs-13 text-sky-800">
              <ArrowLeftRight size={15} className="mt-0.5 shrink-0" />{' '}
              {tr(
                'Cuma pindah uang antar rekeningmu sendiri? Tolak, lalu catat sebagai Transfer supaya tidak dihitung dua kali.',
              )}
            </p>
          )}
          {s && (
            <p
              className={cn(
                'flex items-center gap-2 rounded-2xl px-4 py-2.5 fs-13 font-semibold',
                item.gabungan || s.confidence === 'high'
                  ? 'bg-emerald-50 text-emerald-700'
                  : s.confidence === 'medium'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-slate-100 text-slate-600',
              )}
            >
              <Sparkles size={14} />{' '}
              {item.gabungan
                ? tr('Notifikasi dan email {x} digabung karena transaksinya sama. Cukup simpan sekali.', {
                    x: senderName(item.sender),
                  })
                : fromNotif
                  ? tr('Dari notifikasi {x}. Periksa dulu sebelum disimpan.', { x: item.sender ?? '' })
                  : fromEmail
                    ? tr('Dari email {x}. Periksa dulu sebelum disimpan.', { x: senderName(item.sender) })
                    : tr(
                        fromSlack
                          ? 'Usulan AI dari pesan Slack “{x}” — periksa dulu sebelum disimpan.'
                          : 'Usulan AI dari email “{x}” — periksa dulu sebelum disimpan.',
                        { x: item.title ?? tr('tanpa subjek') },
                      )}
            </p>
          )}
          <TxTypeToggle value={type} onChange={setType} />
          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
            <p className="fs-12 font-semibold text-slate-500">
              {tr('Nominal')} {account ? `(${account.currency})` : ''}
            </p>
            <NumberInput
              value={amount}
              onChange={setAmount}
              placeholder="0"
              className="mt-1 w-full bg-transparent fsh-28 font-bold tabular-nums text-slate-900 outline-none dark:text-white"
            />
          </div>
          <AccountPicker accounts={accounts} value={accountId} onChange={setAccountId} />
          <GelapWeb>
            <CategorySelect
              label={tr('Kategori')}
              value={category}
              type={type === 'pengeluaran' ? 'expense' : 'income'}
              onChange={setCategory}
              onSubCategoryChange={setSubCategory}
              subValue={subCategory}
              showBadge={false}
            />
          </GelapWeb>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={tr('Catatan')}
            className="w-full rounded-2xl bg-slate-50 px-4 py-3 fs-15 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-400 dark:bg-slate-800 dark:text-white dark:ring-slate-700"
          />
          {s?.date && (
            <p className="px-1 fs-13 text-slate-500">
              {tr('Tanggal transaksi:')}{' '}
              {tgl(new Date(`${s.date}T00:00:00`), { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={ignore}
              disabled={busy}
              className="flex items-center justify-center gap-2 rounded-full bg-slate-100 py-3 fs-14 font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-60 dark:bg-slate-800 dark:text-slate-200"
            >
              <X size={16} /> {dariBank ? tr('Tolak') : tr('Abaikan')}
            </button>
            <button
              type="button"
              onClick={save}
              disabled={!canSave}
              className="flex items-center justify-center gap-2 rounded-full bg-slate-900 py-3 fs-14 font-bold text-white disabled:opacity-40 dark:bg-white dark:text-slate-900"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} {tr('Simpan')}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

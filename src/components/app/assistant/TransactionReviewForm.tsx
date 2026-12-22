'use client';

import { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { accountService, Account } from '@/lib/services/accountService';
import { auth } from '@/lib/cf-client';
import { notifyCollectionChanged, subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { CategorySelect } from '@/components/CategorySelect';
import { NumberInput } from '@/components/ui/NumberInput';
import { TxTypeToggle, TxType } from '@/components/app/TxTypeToggle';
import { AccountPicker } from '@/components/app/AccountPicker';
import { cn } from '@/lib/utils';
import { attachmentService } from '@/lib/services/attachmentService';
import { usePlaceDraft } from '@/components/peta/PlaceDraft';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

export interface ParsedTransactionSuggestion {
  type: TxType;
  amount: number;
  category: string | null;
  sub_category: string | null;
  note: string | null;
  confidence: 'high' | 'medium' | 'low';
  account_id?: string | null;
  date?: string | null;
  /** Foto struk yang disimpan server saat scan (bukan dari AI). */
  attachment_id?: string | null;
  /** Nama & alamat toko dari struk (scan foto) — untuk Peta Belanja. */
  place?: { name: string | null; address: string | null } | null;
}

interface TransactionReviewFormProps {
  suggestion: ParsedTransactionSuggestion | null;
  onSaved: () => void;
}

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const CONFIDENCE_LABEL: Record<ParsedTransactionSuggestion['confidence'], Teks> = {
  high: 'Yakin',
  medium: 'Cukup yakin',
  low: 'Kurang yakin',
};

export function TransactionReviewForm({ suggestion, onSaved }: TransactionReviewFormProps) {
  const { tr } = useTeks();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [type, setType] = useState<TxType>(suggestion?.type ?? 'pengeluaran');
  const [amount, setAmount] = useState(suggestion?.amount ? String(suggestion.amount) : '');
  const [accountId, setAccountId] = useState('');
  const [category, setCategory] = useState(suggestion?.category ?? '');
  const [subCategory, setSubCategory] = useState(suggestion?.sub_category ?? '');
  const [note, setNote] = useState(suggestion?.note ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  // Tanggal dari struk/ucapan ("kemarin") — server AI sudah membatasi maks 60 hari ke belakang & bukan masa depan.
  const today = localToday();
  const [date, setDate] = useState(suggestion?.date && suggestion.date <= today ? suggestion.date : today);
  // Lokasi otomatis hanya berlaku kalau tanggalnya hari ini (diatur di dalam usePlaceDraft).
  const place = usePlaceDraft({ type, date, struk: suggestion?.place });

  const namedAccount = suggestion?.account_id ?? null;
  useEffect(() => {
    const loadAccounts = () =>
      accountService
        .getUserAccounts(auth.currentUser?.uid ?? '')
        .then((accs) => {
          setAccounts(accs);
          // Rekening yang disebut (mis. "pakai BCA") dipakai kalau memang milik user.
          const named = namedAccount && accs.some((a) => a.id === namedAccount) ? namedAccount : null;
          setAccountId((prev) => prev || named || accs[0]?.id || '');
        })
        .catch(() => setAccounts([]));
    loadAccounts();
    return subscribeToCollectionChanges('accounts', loadAccounts);
  }, [namedAccount]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), feedback.ok ? 1500 : 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const selectedAccount = useMemo(() => accounts.find((a) => a.id === accountId), [accounts, accountId]);

  const amountNumber = Number(amount || '0');
  // category wajib — kolom transactions.category di D1 punya constraint
  // NOT NULL, submit tanpa kategori gagal di server dengan error generik.
  // AI biasanya sudah ngisi category dari suggestion, tapi bisa kosong
  // kalau AI gak yakin/gagal nebak.
  const canSubmit = amountNumber > 0 && Boolean(selectedAccount) && category.trim().length > 0 && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit || !selectedAccount) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await cloudflareApi<{ id: string }>('/api/member/quick-transaction', {
        method: 'POST',
        json: {
          type,
          amount: amountNumber,
          category: category.trim(),
          sub_category: subCategory.trim(),
          account: selectedAccount.name,
          note: note.trim(),
          ...(date && date !== today ? { date } : {}),
        },
      });
      await attachmentService.link(suggestion?.attachment_id, res.id);
      await place.commit(res.id, note);
      notifyCollectionChanged('transactions');
      notifyCollectionChanged('accounts');
      onSaved();
    } catch (e) {
      setFeedback({ ok: false, msg: e instanceof Error ? e.message : tr('Gagal menyimpan transaksi.') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {suggestion && (
        <div
          className={cn(
            'flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold',
            suggestion.confidence === 'high'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : suggestion.confidence === 'medium'
                ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
          )}
        >
          <Sparkles size={14} />
          {tr('AI menyarankan ini ({x}) — periksa dulu sebelum disimpan.', {
            x: tr(CONFIDENCE_LABEL[suggestion.confidence]),
          })}
        </div>
      )}

      {feedback && !feedback.ok && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20 px-4 py-3 text-xs font-bold text-rose-600 dark:text-rose-400">
          {feedback.msg}
        </div>
      )}

      <TxTypeToggle value={type} onChange={setType} />

      <div className="bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 p-6">
        <label className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
          {tr('Nominal')} {selectedAccount ? `(${selectedAccount.currency})` : ''}
        </label>
        <div className="flex items-baseline gap-2 mt-2">
          <span className="text-2xl font-black text-slate-300 dark:text-slate-600">
            {selectedAccount?.currency ?? tr('Rp')}
          </span>
          <NumberInput
            value={amount}
            onChange={setAmount}
            placeholder="0"
            className="flex-1 min-w-0 text-4xl font-black text-slate-900 dark:text-white bg-transparent outline-none placeholder:text-slate-200 dark:placeholder:text-slate-700 tabular-nums"
          />
        </div>
      </div>

      <AccountPicker accounts={accounts} value={accountId} onChange={setAccountId} />

      <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-700 dark:bg-slate-800">
        <span className="fs-10 font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
          {tr('Tanggal')}
        </span>
        <input
          type="date"
          value={date}
          max={today}
          onChange={(e) => setDate(e.target.value || today)}
          className="min-w-0 flex-1 bg-transparent text-right text-sm font-bold text-slate-900 outline-none dark:text-white"
        />
        {date !== today ? (
          <button
            type="button"
            onClick={() => setDate(today)}
            className="shrink-0 fs-11 font-bold text-indigo-600 dark:text-indigo-400"
          >
            {tr('Hari ini')}
          </button>
        ) : null}
      </label>

      <CategorySelect
        label={tr('Kategori')}
        value={category}
        type={type === 'pengeluaran' ? 'expense' : 'income'}
        onChange={setCategory}
        onSubCategoryChange={setSubCategory}
        showBadge={false}
      />

      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={tr('Catatan (opsional)')}
        className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-5 py-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-4 focus:ring-indigo-500/5"
      />
      {type === 'pengeluaran' ? place.chip : null}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!canSubmit}
        className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-black text-sm shadow-lg shadow-indigo-200 disabled:opacity-40 disabled:shadow-none transition-all active:scale-[0.98]"
      >
        {submitting ? tr('Menyimpan...') : tr('Simpan Transaksi')}
      </button>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Wallet, Landmark, Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { accountService } from '@/lib/services/accountService';
import { auth } from '@/lib/cf-client';
import { NumberInput } from '@/components/ui/NumberInput';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';

interface FirstWalletStepProps {
  onDone: () => void;
}

const TYPES = [
  { value: 'Cash', label: 'Cash', icon: Wallet },
  { value: 'Bank Account', label: 'Bank', icon: Landmark },
  { value: 'E-Wallet', label: 'E-Wallet', icon: Smartphone },
] as const;

export function FirstWalletStep({ onDone }: FirstWalletStepProps) {
  const { tr } = useTeks();
  const [name, setName] = useState('');
  const [type, setType] = useState<(typeof TYPES)[number]['value']>('Cash');
  const [balance, setBalance] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = name.trim().length > 0 && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError('');
    try {
      // Currency di-hardcode IDR di sini (bukan pakai CurrencySelect) — user
      // baru belum tentu punya baris `currencies` sama sekali (currency
      // seeding di backend belum jalan otomatis), jadi picker-nya bisa
      // kosong dan bikin macet langkah wajib ini. IDR juga sudah jadi
      // mata uang utama di seluruh app.
      await accountService.createAccount({
        userId: auth.currentUser?.uid ?? '',
        name: name.trim(),
        type,
        currency: 'IDR',
        balance: Number(balance || '0'),
        initialBalance: Number(balance || '0'),
      });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Gagal membuat rekening.'));
      setSubmitting(false);
    }
  };

  return (
    <div className="px-6 pt-12">
      <p className="fs-14 font-semibold text-slate-500 dark:text-slate-400">{tr('Langkah terakhir')}</p>
      <h1 className="mt-1.5 fsh-34 leading-[1.05] font-black tracking-[-0.03em] text-slate-900 dark:text-white">
        {tr('Rekening pertama.')}
      </h1>
      <p className="fs-16 leading-relaxed text-slate-500 dark:text-slate-400 mt-3">
        {tr('Buat satu rekening dulu. Rekening lain bisa ditambah kapan saja.')}
      </p>

      <div className="mt-6 space-y-4">
        <div>
          <label className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-1">
            {tr('Nama Rekening')}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={tr('mis. Dompet, BCA, GoPay')}
            className="mt-2 w-full rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-4 focus:ring-indigo-500/5"
          />
        </div>

        <div>
          <label className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-1">
            {tr('Jenis')}
          </label>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {TYPES.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 py-3.5 rounded-[18px] text-xs font-bold bg-white dark:bg-slate-900 transition-all',
                    type === t.value
                      ? 'ring-2 ring-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'ring-1 ring-slate-200/70 dark:ring-slate-800 text-slate-400 dark:text-slate-500',
                  )}
                >
                  <Icon size={18} />
                  {tr(t.label)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-[22px] p-6">
          <label className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            {tr('Saldo Awal (IDR)')}
          </label>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-slate-300 dark:text-slate-600">{tr('Rp')}</span>
            <NumberInput
              value={balance}
              onChange={setBalance}
              placeholder="0"
              className="flex-1 min-w-0 text-3xl font-black text-slate-900 dark:text-white bg-transparent outline-none placeholder:text-slate-200 dark:placeholder:text-slate-700 tabular-nums"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20 px-4 py-3 text-xs font-bold text-rose-600 dark:text-rose-400">
            <TeksBebas isi={error} />
          </div>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="w-full h-12 rounded-full bg-indigo-600 text-white font-bold fs-15 disabled:opacity-40 transition-all active:scale-[0.98]"
        >
          {submitting ? tr('Menyimpan...') : tr('Selesai')}
        </button>
      </div>
    </div>
  );
}

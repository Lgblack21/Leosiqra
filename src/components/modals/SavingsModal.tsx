'use client';

import { useState, useEffect } from 'react';
import { ChevronDown, Save, RefreshCw } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { NumberInput } from '@/components/ui/NumberInput';
import { savingsService } from '@/lib/services/savingsService';
import { accountService, Account } from '@/lib/services/accountService';
import { CurrencySelect } from '@/components/CurrencySelect';
import { exchangeRateService, ExchangeRates } from '@/lib/services/exchangeRateService';
import { formatCurrency, getCurrencySymbol, toLocalDateString } from '@/lib/utils';
import { SAVING_GOALS } from '@/lib/savingsGoals';
import { savingsGoalService, type SavingsGoal } from '@/lib/services/savingsGoalService';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';

interface SavingsModalProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  initialTransactionType?: 'Setoran' | 'Penarikan';
  // Kategori/target yang langsung terpilih (mis. tombol "Setor" di kartu target).
  initialCategory?: string;
}

export const SavingsModal = ({
  userId,
  isOpen,
  onClose,
  initialTransactionType = 'Setoran',
  initialCategory,
}: SavingsModalProps) => {
  const { tr, kat } = useTeks();
  const [targets, setTargets] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [convertedAmount, setConvertedAmount] = useState<number>(0);

  const [formData, setFormData] = useState({
    description: '',
    subCategory: '',
    amount: '',
    category: 'Dana Darurat',
    fromAccount: '',
    toGoal: '',
    transactionType: initialTransactionType as 'Setoran' | 'Penarikan',
    date: toLocalDateString(),
    currency: 'IDR',
  });

  useEffect(() => {
    if (isOpen && userId) {
      setError('');
      setFormData((p) => ({
        ...p,
        transactionType: initialTransactionType,
        ...(initialCategory ? { category: initialCategory } : {}),
      }));
      accountService.getUserAccounts(userId).then(setAccounts).catch(console.error);
      savingsGoalService
        .getUserSavingsGoals()
        .then((g) => setTargets(g.filter((x) => x.targetAmount)))
        .catch(() => setTargets([]));
      exchangeRateService.getLatestRates().then(setRates).catch(console.error);
    }
  }, [isOpen, userId, initialTransactionType, initialCategory]);

  useEffect(() => {
    if (formData.amount && formData.currency && rates) {
      const amount = parseFloat(formData.amount);
      if (formData.currency === 'IDR') {
        setConvertedAmount(amount);
      } else {
        const idrValue = exchangeRateService.convert(amount, formData.currency, 'IDR', rates);
        setConvertedAmount(idrValue);
      }
    } else {
      setConvertedAmount(0);
    }
  }, [formData.amount, formData.currency, rates]);

  const handleCreate = async () => {
    if (!userId || !formData.description || !formData.amount) return;
    setError('');
    setLoading(true);

    try {
      const selectedDate = new Date(formData.date);
      const displayDate = selectedDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
      // Kurs belum siap? Biarkan backend hitung ulang amountIDR, jangan kirim amount mentah.
      const canConvert = formData.currency === 'IDR' || Boolean(rates && rates[formData.currency] && rates['IDR']);

      const isPenarikan = formData.transactionType === 'Penarikan';
      const amount = parseFloat(formData.amount);
      await savingsService.createSaving({
        userId,
        description: formData.description,
        subCategory: formData.subCategory,
        amount,
        amountIDR: canConvert ? convertedAmount : undefined,
        currency: formData.currency,
        category: formData.category,
        fromAccount: formData.fromAccount || 'General',
        toGoal: isPenarikan ? formData.category : formData.toGoal || formData.category,
        transactionType: formData.transactionType,
        date: selectedDate,
        displayDate: displayDate,
      });

      // Saldo rekening (Setoran −, Penarikan +) diubah server di batch yang sama.
      onClose();
      setFormData({
        description: '',
        subCategory: '',
        amount: '',
        category: 'Dana Darurat',
        fromAccount: '',
        toGoal: '',
        transactionType: 'Setoran',
        date: toLocalDateString(),
        currency: 'IDR',
      });
    } catch (e) {
      console.error(e);
      setError(
        e instanceof Error
          ? e.message
          : formData.transactionType === 'Penarikan'
            ? tr('Gagal menyimpan penarikan. Silakan coba lagi.')
            : tr('Gagal menyimpan setoran. Silakan coba lagi.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const isPenarikan = formData.transactionType === 'Penarikan';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isPenarikan ? tr('Tarik Dana Tabungan') : tr('Catat Setoran Tabungan')}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4 max-h-[70vh] overflow-y-auto px-1 custom-scrollbar">
        {error && (
          <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 text-sm font-medium text-rose-600">
            <TeksBebas isi={error} />
          </div>
        )}

        <div className="space-y-2">
          <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
            {isPenarikan ? tr('Untuk Apa (Keperluan Penarikan)') : tr('Deskripsi')}
          </label>
          <input
            type="text"
            value={formData.description}
            onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
            placeholder={isPenarikan ? tr('Bayar rumah sakit, DP rumah...') : tr('Setoran Dana Darurat...')}
            className="w-full bg-slate-50 border-none focus:ring-2 focus:ring-blue-100 rounded-xl py-3.5 px-5 text-sm font-bold text-slate-700 transition-all"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
              {tr('Goal / Kategori')}
            </label>
            <div className="relative">
              <select
                value={formData.category}
                onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
                className="w-full appearance-none bg-slate-50 border-none focus:ring-2 focus:ring-blue-100 rounded-xl py-3.5 px-5 text-sm font-bold text-slate-700 transition-all cursor-pointer"
              >
                {targets.length > 0 && (
                  <optgroup label={tr('Target')}>
                    {targets.map((t) => (
                      <option key={t.id} value={t.category}>
                        {t.icon ? `${t.icon} ` : ''}
                        {t.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label={tr('Kategori')}>
                  {SAVING_GOALS.filter((g) => !targets.some((t) => t.category === g)).map((g) => (
                    <option key={g} value={g}>
                      {kat(g)}
                    </option>
                  ))}
                  {formData.category &&
                    !SAVING_GOALS.includes(formData.category) &&
                    !targets.some((t) => t.category === formData.category) && (
                      <option value={formData.category}>{kat(formData.category)}</option>
                    )}
                </optgroup>
              </select>
              <ChevronDown
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                size={16}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
              {tr('Sub Kategori')}
            </label>
            <input
              type="text"
              value={formData.subCategory}
              onChange={(e) => setFormData((p) => ({ ...p, subCategory: e.target.value }))}
              placeholder={tr('Opsional')}
              className="w-full bg-slate-50 border-none focus:ring-2 focus:ring-blue-100 rounded-xl py-3.5 px-5 text-sm font-bold text-slate-700 transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">{tr('Nominal')}</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                {getCurrencySymbol(formData.currency)}
              </span>
              <NumberInput
                value={formData.amount}
                onChange={(val) => setFormData((p) => ({ ...p, amount: val }))}
                placeholder="0"
                className="w-full bg-slate-50 border-none focus:ring-2 focus:ring-blue-100 rounded-xl py-3.5 pl-11 pr-5 text-sm font-bold text-slate-700 transition-all"
              />
            </div>
          </div>
          <CurrencySelect
            value={formData.currency}
            onChange={(val) => setFormData({ ...formData, currency: val })}
            label={tr('Mata Uang')}
          />
        </div>

        {formData.currency !== 'IDR' && formData.amount && (
          <div className="bg-emerald-50/50 border border-emerald-100/50 rounded-2xl p-4 flex items-center justify-between animate-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0">
                <RefreshCw size={14} />
              </div>
              <div>
                <p className="fs-9 font-black text-emerald-600 uppercase tracking-widest leading-none mb-1">
                  {tr('Terkonversi ke IDR')}
                </p>
                <p className="text-sm font-black text-slate-900 leading-none">
                  ~ {formatCurrency(convertedAmount, 'IDR')}
                </p>
              </div>
            </div>
            <span className="fs-10 font-medium text-slate-400 italic">{tr('Live Rate')}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
              {isPenarikan ? tr('Ke Rekening') : tr('Dari Rekening')}
            </label>
            <div className="relative">
              <select
                value={formData.fromAccount}
                onChange={(e) => {
                  const selectedAccount = accounts.find((acc) => acc.id === e.target.value);
                  setFormData((p) => ({
                    ...p,
                    fromAccount: e.target.value,
                    currency: selectedAccount?.currency || p.currency,
                  }));
                }}
                className="w-full appearance-none bg-slate-50 border-none focus:ring-2 focus:ring-blue-100 rounded-xl py-3.5 px-5 text-sm font-bold text-slate-700 transition-all cursor-pointer"
              >
                <option value="">{tr('Pilih Rekening')}</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.currency})
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">{tr('Tanggal')}</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
              className="w-full bg-slate-50 border-none focus:ring-2 focus:ring-blue-100 rounded-xl py-3.5 px-5 text-sm font-bold text-slate-700 transition-all"
            />
          </div>
        </div>

        {!isPenarikan && (
          <div className="space-y-2">
            <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
              {tr('Ke Goal (Tujuan)')}
            </label>
            <input
              type="text"
              value={formData.toGoal}
              onChange={(e) => setFormData((p) => ({ ...p, toGoal: e.target.value }))}
              placeholder={tr('Ketik tujuan spesifik (opsional)...')}
              className="w-full bg-slate-50 border-none focus:ring-2 focus:ring-blue-100 rounded-xl py-3.5 px-5 text-sm font-bold text-slate-700 transition-all"
            />
          </div>
        )}

        <button
          onClick={handleCreate}
          disabled={loading || !formData.description || !formData.amount}
          className={`w-full disabled:bg-slate-300 text-white py-4 rounded-xl text-sm font-black transition-all mt-6 shadow-xl flex items-center justify-center gap-2 ${isPenarikan ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-100' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100'}`}
        >
          {loading ? (
            tr('Menyimpan...')
          ) : (
            <>
              <Save size={18} />
              {isPenarikan ? tr('Tarik Dana') : tr('Simpan Setoran')}
            </>
          )}
        </button>
      </div>
    </Modal>
  );
};

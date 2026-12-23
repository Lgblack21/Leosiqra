'use client';

import { useState, useEffect } from 'react';
import { Save, ChevronDown, RefreshCw } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { NumberInput } from '@/components/ui/NumberInput';
import { transactionService } from '@/lib/services/transactionService';
import { transferService } from '@/lib/services/transferService';
import { accountService, Account } from '@/lib/services/accountService';
import { updateMemberTotals } from '@/lib/services/userService';
import { CurrencySelect } from '@/components/CurrencySelect';
import { exchangeRateService, ExchangeRates } from '@/lib/services/exchangeRateService';
import { formatCurrency, getCurrencySymbol, toLocalDateString } from '@/lib/utils';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';

interface TopUpModalProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
}

export const TopUpModal = ({ userId, isOpen, onClose }: TopUpModalProps) => {
  const { tr } = useTeks();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [convertedAmount, setConvertedAmount] = useState<number>(0);

  const [formData, setFormData] = useState({
    type: 'topup' as 'topup' | 'transfer',
    amount: '',
    currency: 'IDR',
    accountId: '',
    targetAccountId: '',
    note: '',
    date: toLocalDateString(),
  });

  useEffect(() => {
    if (isOpen && userId) {
      setError('');
      accountService.getUserAccounts(userId).then(setAccounts).catch(console.error);
      exchangeRateService.getLatestRates().then(setRates).catch(console.error);
    }
  }, [isOpen, userId]);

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
    if (!userId || !formData.amount) return;
    const selesai = () => {
      onClose();
      setFormData({
        type: 'topup',
        amount: '',
        currency: 'IDR',
        accountId: '',
        targetAccountId: '',
        note: '',
        date: toLocalDateString(),
      });
    };
    setError('');
    setLoading(true);

    try {
      const amount = parseFloat(formData.amount);
      const selectedDate = new Date(formData.date);
      const displayDate = selectedDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
      const label = formData.type === 'topup' ? 'Top Up' : 'Transfer';
      const note =
        formData.note ||
        `${label} ke ${accounts.find((a) => a.id === formData.targetAccountId)?.name || formData.targetAccountId}`;
      // Kalau kurs gagal dikonversi, jangan kirim amount mentah sebagai
      // amountIDR — biarkan backend menghitung ulang lewat kurs server-side.
      const canConvert = formData.currency === 'IDR' || Boolean(rates && rates[formData.currency] && rates['IDR']);

      // Saldo tiap rekening tersimpan dalam mata uangnya sendiri, jadi delta
      // ke rekening tujuan HARUS dikonversi ke mata uang rekening tujuan itu
      // sendiri — bukan ke IDR (convertedAmount selalu IDR, dipakai cuma
      // untuk amountIDR/ringkasan total, bukan buat update saldo langsung).
      const targetAccount = accounts.find((a) => a.id === formData.targetAccountId);
      const targetCurrency = targetAccount?.currency || 'IDR';
      const canConvertToTarget =
        formData.currency === targetCurrency || Boolean(rates && rates[formData.currency] && rates[targetCurrency]);
      const amountForTarget =
        formData.currency === targetCurrency
          ? amount
          : canConvertToTarget && rates
            ? exchangeRateService.convert(amount, formData.currency, targetCurrency, rates)
            : amount;

      // Kalau tujuannya rekening sendiri (bukan Wallet eksternal), ini cuma
      // uang pindah kantong — jangan dicatat sebagai pemasukan/pengeluaran
      // beneran (itu bikin dashboard Pemasukan/Pengeluaran naik palsu tiap
      // kali transfer antar rekening sendiri). Top Up ke Wallet eksternal
      // (OVO/Gopay/dll, tidak terlacak akunnya) tetap dihitung pengeluaran
      // karena uangnya beneran keluar dari rekening yang terlacak.
      const isInternalTransfer = !!formData.targetAccountId && formData.targetAccountId !== 'Wallet';
      const sourceType = isInternalTransfer ? 'transfer' : 'pengeluaran';

      // Satu permintaan atomik di server (dua sisi + saldo); tanpa internet (PWA/APK) tersimpan di HP dan
      // terkirim sendiri. Jalur lama di bawah tinggal untuk rekening kosong / mata uang yang beda dari rekeningnya.
      const sumber = accounts.find((a) => a.id === formData.accountId);
      if (
        sumber &&
        formData.targetAccountId &&
        formData.targetAccountId !== formData.accountId &&
        (sumber.currency || 'IDR') === formData.currency
      ) {
        await transferService.createTransfer({
          fromAccountId: formData.accountId,
          toAccountId: formData.targetAccountId,
          amount,
          note: formData.note,
          date: formData.date,
          kind: formData.type,
        });
        selesai();
        return;
      }

      // Penyimpanan inti — pengeluaran/transfer dari rekening sumber.
      await transactionService.createTransaction({
        userId,
        type: sourceType,
        amount,
        amountIDR: canConvert ? convertedAmount : undefined,
        currency: formData.currency,
        category: label,
        subCategory: `${label} Keluar`,
        accountId: formData.accountId || 'General',
        targetAccountId: formData.targetAccountId,
        date: selectedDate,
        displayDate,
        note: `[${label} Keluar] ${note}`,
        status: 'VERIFIED',
      });

      // Sinkronisasi lanjutan (pemasukan ke tujuan, ringkasan total, saldo
      // akun) bersifat non-fatal — pengeluaran sumbernya sudah tersimpan,
      // jadi kegagalan di sini tidak boleh membuat modal terlihat "gagal
      // total" dan memicu submit ulang yang bisa membuat catatan dobel.
      try {
        if (isInternalTransfer) {
          await transactionService.createTransaction({
            userId,
            type: 'transfer',
            amount: amountForTarget,
            amountIDR: canConvert ? convertedAmount : undefined,
            currency: targetCurrency,
            category: label,
            subCategory: `${label} Masuk`,
            accountId: formData.targetAccountId,
            date: selectedDate,
            displayDate,
            note: `[${label} Masuk] ${note}`,
            status: 'VERIFIED',
          });
        }

        // Transfer antar rekening sendiri tidak menambah/mengurangi total
        // Pemasukan/Pengeluaran — cuma Top Up ke Wallet eksternal yang benar
        // benar mengurangi kekayaan yang terlacak.
        if (!isInternalTransfer) {
          await updateMemberTotals(userId, 'pengeluaran', convertedAmount || amount);
        }

        if (formData.accountId) {
          await accountService.updateAccountBalance(formData.accountId, -amount);
        }
        if (formData.targetAccountId && formData.targetAccountId !== 'Wallet') {
          await accountService.updateAccountBalance(formData.targetAccountId, amountForTarget);
        }
      } catch (syncErr) {
        console.error('Pengeluaran sumber tersimpan, tapi gagal sinkronisasi tujuan/saldo:', syncErr);
      }

      selesai();
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : tr('Gagal menyimpan transfer/top up. Silakan coba lagi.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={tr('Transfer / Top Up Baru')} maxWidth="max-w-lg">
      <div className="space-y-5 max-h-[75vh] overflow-y-auto px-1 custom-scrollbar">
        {error && (
          <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 text-sm font-medium text-rose-600">
            <TeksBebas isi={error} />
          </div>
        )}

        <div className="space-y-2">
          <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
            {tr('Jenis Layanan')}
          </label>
          <div className="grid grid-cols-2 gap-3">
            {(['topup', 'transfer'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFormData((p) => ({ ...p, type }))}
                className={`py-3.5 rounded-2xl text-sm font-black capitalize transition-all ${
                  formData.type === type
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-100'
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {type === 'topup' ? tr('Top Up') : tr('Transfer')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-4">
          <div className="space-y-2 flex-1">
            <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">{tr('Nominal')}</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                {getCurrencySymbol(formData.currency)}
              </span>
              <NumberInput
                value={formData.amount}
                onChange={(val) => setFormData((p) => ({ ...p, amount: val }))}
                placeholder="0"
                className="w-full bg-slate-50 border-none focus:ring-2 focus:ring-blue-100 rounded-xl py-3.5 pl-11 pr-4 text-sm font-bold text-slate-700 transition-all"
              />
            </div>
          </div>
          <CurrencySelect
            value={formData.currency}
            onChange={(val) => setFormData({ ...formData, currency: val })}
            label={tr('Mata Uang')}
            className="w-1/3"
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
              {formData.type === 'topup' ? tr('Rekening Sumber') : tr('Dari (Asal)')}
            </label>
            <div className="relative">
              <select
                value={formData.accountId}
                onChange={(e) => {
                  const selectedAccount = accounts.find((acc) => acc.id === e.target.value);
                  setFormData((p) => ({
                    ...p,
                    accountId: e.target.value,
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
            <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
              {formData.type === 'topup' ? tr('Tujuan Top Up') : tr('Ke (Tujuan)')}
            </label>
            <div className="relative">
              <select
                value={formData.targetAccountId}
                onChange={(e) => setFormData((p) => ({ ...p, targetAccountId: e.target.value }))}
                className="w-full appearance-none bg-slate-50 border-none focus:ring-2 focus:ring-blue-100 rounded-xl py-3.5 px-5 text-sm font-bold text-slate-700 transition-all cursor-pointer"
              >
                <option value="">{tr('Pilih Tujuan')}</option>
                <option value="Wallet">{tr('Digital Wallet (OVO/Gopay/DANA)')}</option>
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

        <div className="space-y-2">
          <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
            {tr('Deskripsi / Catatan')}
          </label>
          <input
            type="text"
            value={formData.note}
            onChange={(e) => setFormData((p) => ({ ...p, note: e.target.value }))}
            placeholder={tr('Tujuan transfer...')}
            className="w-full bg-slate-50 border-none focus:ring-2 focus:ring-blue-100 rounded-xl py-3.5 px-5 text-sm font-bold text-slate-700 transition-all"
          />
        </div>

        <button
          onClick={handleCreate}
          disabled={loading || !formData.amount}
          className="w-full bg-blue-600 disabled:bg-slate-300 text-white py-4 rounded-xl text-sm font-black transition-all mt-6 shadow-xl shadow-blue-100 flex items-center justify-center gap-2"
        >
          {loading ? (
            tr('Menyimpan...')
          ) : (
            <>
              <Save size={18} />
              {tr('Simpan Transfer')}
            </>
          )}
        </button>
      </div>
    </Modal>
  );
};

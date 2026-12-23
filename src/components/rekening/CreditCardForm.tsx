'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BellOff, Check, ChevronDown, Landmark, Loader2, Plus, ScanLine, Search, Trash2 } from 'lucide-react';
import { LogoImage } from '@/components/ui/LogoImage';
import { Modal } from '@/components/ui/Modal';
import { NumberInput } from '@/components/ui/NumberInput';
import { useFeedback } from '@/components/ui/Feedback';
import { CardFace } from '@/components/rekening/CardFace';
import { accountService, type Account } from '@/lib/services/accountService';
import { CARD_NETWORK_OPTIONS, computeCreditUsage, creditBalanceFromUsed } from '@/lib/creditCard';
import { CARD_COLOR_OPTIONS } from '@/lib/cardColors';
import { matchIndonesianInstitutionLogo } from '@/lib/indonesianBanks';
import { imageFileToBase64 } from '@/lib/quick/ai';
import { cn, formatMoney } from '@/lib/utils';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';

// Form khusus kartu kredit (tambah & ubah) — menggantikan form rekening umum
// untuk jenis "Credit Card". Pratinjau kartu ikut berubah saat diisi; "Pindai
// kartu" mengisi bank, jaringan & 4 digit terakhir dari foto depan kartu
// (foto tidak disimpan, nomor lengkap tidak pernah dikirim balik server).
// Data disimpan ke rekening biasa (type 'Credit Card'): tagihan terpakai →
// balance negatif (creditBalanceFromUsed), siklus/identitas/pengingat di
// payload_json lewat accountService.

// Penerbit kartu kredit — label = nama tampil; logo dari matchIndonesianInstitutionLogo.
const BANKS = [
  'BCA',
  'Bank Mandiri',
  'BRI',
  'BNI',
  'BSI',
  'BTN',
  'CIMB Niaga',
  'Permata',
  'Danamon',
  'OCBC',
  'Bank Jago',
  'Jenius',
  'SeaBank',
  'blu by BCA',
  'Allo Bank',
  'Krom',
  'Maybank',
  'DBS',
  'UOB',
  'HSBC',
  'Citibank',
  'Standard Chartered',
  'Panin',
  'Bank Mega',
  'Sinarmas',
];
const OTHER_BANK = 'Bank lain';
// Monogram warna merek — tampil kalau logo bank gagal dimuat (tanpa globe).
const BANK_BRAND: Record<string, [bg: string, fg: string, mark: string]> = {
  BCA: ['#005EB8', '#fff', 'BCA'],
  'Bank Mandiri': ['#003D79', '#FFB700', 'mdr'],
  BRI: ['#00529C', '#fff', 'BRI'],
  BNI: ['#F15A23', '#fff', 'BNI'],
  BSI: ['#00A39D', '#fff', 'BSI'],
  BTN: ['#0057A8', '#fff', 'BTN'],
  'CIMB Niaga': ['#AD1F23', '#fff', 'CIMB'],
  Permata: ['#00877A', '#fff', 'PB'],
  Danamon: ['#F7941D', '#fff', 'D'],
  OCBC: ['#E30613', '#fff', 'OCBC'],
  'Bank Jago': ['#FDB813', '#1f2937', 'jago'],
  Jenius: ['#00A9E0', '#fff', 'J'],
  SeaBank: ['#FF6A00', '#fff', 'Sea'],
  'blu by BCA': ['#00B5E2', '#fff', 'blu'],
  'Allo Bank': ['#FFCD00', '#111827', 'allo'],
  Krom: ['#6C2BD9', '#fff', 'K'],
  Maybank: ['#FFC72C', '#111827', 'May'],
  DBS: ['#E00000', '#fff', 'DBS'],
  UOB: ['#0B3B8C', '#fff', 'UOB'],
  HSBC: ['#DB0011', '#fff', 'HSBC'],
  Citibank: ['#056DAE', '#fff', 'citi'],
  'Standard Chartered': ['#0473EA', '#fff', 'SC'],
  Panin: ['#003E7E', '#fff', 'PNB'],
  'Bank Mega': ['#F58220', '#fff', 'MEGA'],
  Sinarmas: ['#E2231A', '#fff', 'SMS'],
};
function BankMark({ bank }: { bank: string }) {
  const [bg, fg, mark] = BANK_BRAND[bank] ?? ['#e2e8f0', '#475569', bank.slice(0, 3).toUpperCase()];
  return (
    <LogoImage
      src={BANK_LOGO[bank] ?? undefined}
      alt={bank}
      fallbackText={mark}
      className="h-full w-full object-cover"
      fallbackIcon={
        <span
          className="flex h-full w-full items-center justify-center font-black tracking-tight"
          style={{ background: bg, color: fg, fontSize: mark.length > 3 ? 10 : 12 }}
        >
          {mark}
        </span>
      }
    />
  );
}
const BANK_LOGO: Record<string, string | null> = Object.fromEntries(
  BANKS.map((b) => [b, matchIndonesianInstitutionLogo(b, 'Credit Card')]),
);
const normBank = (b: string) =>
  b
    .toLowerCase()
    .replace(/^(pt\.?\s+)?bank\s+/, '')
    .replace(/\s+bank$/, '')
    .trim();
// Nama kartu otomatis dari bank (tetap bisa diubah): "BCA" → "Kartu Kredit BCA".
const autoName = (bank: string) =>
  bank && bank !== OTHER_BANK ? `Kartu Kredit ${bank.replace(/^Bank\s+|\s+Bank$/g, '')}` : '';
// Tebak bank dari nama kartu lama (yang paling panjang dulu: "blu by BCA" sebelum "BCA").
const bankFromName = (name: string) => {
  const n = name.toLowerCase();
  return (
    [...BANKS]
      .sort((a, b) => b.length - a.length)
      .find((b) => n.includes(b.toLowerCase()) || n.includes(normBank(b))) ?? ''
  );
};
const REMINDERS: { v: number; label: string }[] = [
  { v: 0, label: 'Mati' },
  { v: 1, label: 'H-1' },
  { v: 3, label: 'H-3' },
  { v: 5, label: 'H-5' },
  { v: 7, label: 'H-7' },
];
const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

type Form = {
  bank: string;
  name: string;
  logoUrl: string;
  last4: string;
  statementDay: number | null;
  dueDay: number | null;
  used: string;
  limit: string;
  minPct: string;
  minAmount: string;
  reminder: number;
  network: string;
  color: string;
};

const emptyForm: Form = {
  bank: '',
  name: '',
  logoUrl: '',
  last4: '',
  statementDay: null,
  dueDay: null,
  used: '',
  limit: '',
  minPct: '',
  minAmount: '',
  reminder: 3,
  network: '',
  color: 'slate',
};

const BANK_ALIASES: Record<string, string> = {
  'central asia': 'BCA',
  'negara indonesia': 'BNI',
  'rakyat indonesia': 'BRI',
  'syariah indonesia': 'BSI',
  'tabungan negara': 'BTN',
  cimb: 'CIMB Niaga',
  'ocbc nisp': 'OCBC',
  mega: 'Bank Mega',
  mandiri: 'Bank Mandiri',
  jago: 'Bank Jago',
  allo: 'Allo Bank',
  blu: 'blu by BCA',
};

const fromAccount = (a: Account): Form => ({
  bank: bankFromName(a.name),
  name: a.name,
  logoUrl: a.logoUrl ?? '',
  last4: a.cardLast4 ?? '',
  statementDay: a.statementDay ?? null,
  dueDay: a.dueDay ?? null,
  used: String(Math.round(computeCreditUsage(a).used) || ''),
  limit: a.creditLimit ? String(a.creditLimit) : '',
  minPct: a.minPaymentPercent !== undefined ? String(a.minPaymentPercent) : '',
  minAmount: a.minPaymentAmount !== undefined ? String(a.minPaymentAmount) : '',
  reminder: a.reminderDays ?? 3,
  network: a.cardNetwork ?? '',
  color: a.cardColor || 'slate',
});

export function CreditCardForm({
  isOpen,
  onClose,
  userId,
  initialData,
  onDeleted,
}: {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  initialData?: Account | null;
  onDeleted?: () => void;
}) {
  const { tr, trBebas } = useTeks();
  const { toast, confirm } = useFeedback();
  const [f, setF] = useState<Form>(emptyForm);
  const [picker, setPicker] = useState<'statement' | 'due' | null>(null);
  const [showMin, setShowMin] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const editing = Boolean(initialData?.id);
  const currency = initialData?.currency || 'IDR';

  useEffect(() => {
    if (!isOpen) return;
    setF(initialData ? fromAccount(initialData) : emptyForm);
    setPicker(null);
    setShowMin(Boolean(initialData?.minPaymentPercent !== undefined || initialData?.minPaymentAmount !== undefined));
    setScanned([]);
    setError('');
  }, [isOpen, initialData]);

  const set = (patch: Partial<Form>) => setF((cur) => ({ ...cur, ...patch }));
  // Pilih bank: logo ikut; nama kartu terisi otomatis kalau masih kosong atau
  // masih nama otomatis dari bank sebelumnya (nama yang diketik user tidak ditimpa).
  const pickBank = (bank: string, cur: Form): Partial<Form> => {
    const wasAuto = !cur.name.trim() || cur.name === autoName(cur.bank) || cur.name === cur.bank;
    const prevLogoAuto = !cur.logoUrl || cur.logoUrl === BANK_LOGO[cur.bank];
    return {
      bank,
      logoUrl: bank === OTHER_BANK ? (prevLogoAuto ? '' : cur.logoUrl) : (BANK_LOGO[bank] ?? cur.logoUrl),
      name: wasAuto ? autoName(bank) : cur.name,
    };
  };
  const [bankOpen, setBankOpen] = useState(false);
  const [bankQuery, setBankQuery] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const shownBanks = BANKS.filter((b) => !bankQuery.trim() || b.toLowerCase().includes(bankQuery.trim().toLowerCase()));
  const choose = (bank: string) => {
    setF((cur) => ({ ...cur, ...pickBank(bank, cur) }));
    setBankOpen(false);
    setBankQuery('');
    if (bank === OTHER_BANK) requestAnimationFrame(() => nameRef.current?.focus());
  };

  const onScanFile = async (file: File | undefined) => {
    if (!file) return;
    setScanning(true);
    setError('');
    try {
      const base64 = await imageFileToBase64(file, 1280, 0.82);
      const res = await accountService.scanCard(base64);
      // "Bank Mandiri", "PT Bank Central Asia" → cocokkan tanpa awalan umum.
      const bankText = normBank(res.bank ?? '');
      const known = bankText
        ? (BANKS.find((b) => bankText === normBank(b) || bankText.startsWith(`${normBank(b)} `)) ??
          Object.entries(BANK_ALIASES).find(([alias]) => bankText.startsWith(alias))?.[1])
        : undefined;
      const found = [
        known ?? res.bank,
        res.network ? (CARD_NETWORK_OPTIONS.find((n) => n.key === res.network)?.label ?? res.network) : null,
        res.last4 ? `•••• ${res.last4}` : null,
      ].filter((x): x is string => Boolean(x));
      setF((cur) => {
        let next: Form = { ...cur };
        if (known) next = { ...next, ...pickBank(known, next) };
        else if (res.bank) next.name = next.name || res.bank;
        if (res.network) next.network = res.network;
        if (res.last4) next.last4 = res.last4;
        return next;
      });
      setScanned(found);
      toast.success(found.length ? tr('Terbaca: {a}', { a: found.join(' · ') }) : tr('Kartu terbaca.'));
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error && e.message ? e.message : tr('Kartu tidak terbaca. Isi manual ya.'));
    } finally {
      setScanning(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const save = async () => {
    setError('');
    const name = f.name.trim();
    if (!name) return setError(tr('Isi nama kartu.'));
    if (f.last4 && !/^\d{4}$/.test(f.last4)) return setError(tr('4 digit terakhir harus tepat 4 angka.'));
    if (f.statementDay && f.statementDay === f.dueDay)
      return setError(tr('Tanggal cetak dan jatuh tempo tidak boleh sama.'));
    const used = Number(f.used) || 0;
    const fields = {
      name,
      logoUrl: f.logoUrl,
      type: 'Credit Card',
      currency,
      balance: creditBalanceFromUsed(used),
      creditLimit: Number(f.limit) || 0,
      cardColor: f.color,
      statementDay: f.statementDay ?? undefined,
      dueDay: f.dueDay ?? undefined,
      minPaymentPercent: f.minPct.trim() === '' ? undefined : Number(f.minPct),
      minPaymentAmount: f.minAmount.trim() === '' ? undefined : Number(f.minAmount),
      cardLast4: f.last4,
      cardNetwork: f.network,
      reminderDays: f.reminder,
    };
    setSaving(true);
    try {
      if (initialData?.id) await accountService.updateAccount(initialData.id, fields);
      else await accountService.createAccount({ userId, ...fields, initialBalance: used, baseValue: 0 });
      toast.success(editing ? tr('Kartu diperbarui.') : tr('Kartu {a} ditambahkan.', { a: name }));
      onClose();
    } catch (e) {
      console.error(e);
      setError(e instanceof Error && e.message ? e.message : tr('Gagal menyimpan kartu. Coba lagi.'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!initialData?.id) return;
    const ok = await confirm({
      title: tr('Hapus kartu {a}?', { a: initialData.name }),
      message: tr('Kartu hanya bisa dihapus kalau belum punya transaksi. Tindakan ini tidak bisa dibatalkan.'),
      confirmLabel: tr('Hapus kartu'),
      danger: true,
    });
    if (!ok) return;
    setSaving(true);
    try {
      await accountService.deleteAccount(initialData.id);
      toast.success(tr('Kartu {a} dihapus.', { a: initialData.name }));
      onClose();
      onDeleted?.();
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error && e.message ? e.message : tr('Gagal menghapus kartu.'));
    } finally {
      setSaving(false);
    }
  };

  const dueHint =
    f.statementDay && f.dueDay
      ? f.dueDay > f.statementDay
        ? tr('Tagihan dicetak tgl {a}, bayar paling lambat tgl {b} bulan yang sama.', {
            a: f.statementDay,
            b: f.dueDay,
          })
        : tr('Tagihan dicetak tgl {a}, bayar paling lambat tgl {b} bulan berikutnya.', {
            a: f.statementDay,
            b: f.dueDay,
          })
      : tr('Ada di lembar tagihan atau aplikasi bankmu. Tanpa ini, tagihan & pengingat tidak dihitung.');

  const section = 'space-y-2.5 rounded-[18px] bg-slate-50 p-3.5';
  const label = 'fs-11 font-semibold uppercase tracking-wide text-slate-400';
  const input =
    'w-full rounded-xl bg-white px-3 py-2 fs-14 font-semibold text-slate-900 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-400 placeholder:font-normal placeholder:text-slate-400';
  const chip = (active: boolean) =>
    cn(
      'shrink-0 rounded-full px-2.5 py-1 fs-12 font-semibold ring-1 transition-colors',
      active ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-100',
    );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editing ? tr('Ubah kartu kredit') : tr('Kartu kredit baru')}
      maxWidth="max-w-md"
    >
      <div className="space-y-3">
        <div className="relative mx-auto w-full max-w-[290px]">
          <CardFace
            name={f.name}
            logoUrl={f.logoUrl}
            last4={f.last4}
            network={f.network}
            color={f.color}
            chip={
              f.statementDay && f.dueDay
                ? tr('Cetak {a} · tempo {b}', { a: f.statementDay, b: f.dueDay })
                : tr('Belum ada tanggal')
            }
            amountLabel={tr('Tagihan saat ini')}
            amount={formatMoney(Number(f.used) || 0, currency)}
            className="shadow-[0_18px_34px_-18px_rgba(15,23,42,0.7)]"
            overlay={
              <AnimatePresence>
                {scanning && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/55"
                  >
                    <motion.span
                      aria-hidden
                      className="absolute inset-x-4 h-0.5 rounded-full bg-emerald-300 shadow-[0_0_12px_2px_rgba(110,231,183,0.8)]"
                      animate={{ top: ['12%', '88%', '12%'] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                    />
                    <p className="relative fs-13 font-semibold">{tr('Leo lagi baca kartumu…')}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            }
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => void onScanFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={scanning || saving}
            aria-label={tr('Pindai kartu dari foto')}
            className="absolute -bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 fs-12 font-bold text-slate-900 shadow-[0_8px_20px_-8px_rgba(15,23,42,0.5)] ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-60"
          >
            {scanning ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <ScanLine size={14} className="text-indigo-600" />
            )}{' '}
            {tr('Pindai')}
          </button>
        </div>
        <p className="pt-1 text-center fs-11 text-slate-400">
          {scanned.length
            ? tr('Terisi dari foto: {a}', { a: scanned.join(' · ') })
            : tr('Pindai foto depan kartu untuk isi otomatis · foto tidak disimpan')}
        </p>

        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 fs-13 font-medium text-rose-600 ring-1 ring-rose-100">
            <TeksBebas isi={error} />
          </p>
        )}

        <div className={section}>
          <div>
            <span className={label}>{tr('Bank')}</span>
            <button
              type="button"
              onClick={() => setBankOpen((o) => !o)}
              aria-expanded={bankOpen}
              aria-label={`Bank: ${f.bank || tr('Pilih bank penerbit')}`}
              className={cn(
                'mt-1 flex w-full items-center gap-2.5 rounded-xl bg-white px-2.5 py-1.5 text-left ring-1',
                bankOpen ? 'ring-2 ring-indigo-400' : 'ring-slate-200',
              )}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                {f.bank && f.bank !== OTHER_BANK ? (
                  <BankMark bank={f.bank} />
                ) : (
                  <Landmark size={16} className="text-slate-400" />
                )}
              </span>
              <span
                className={cn(
                  'min-w-0 flex-1 truncate fs-14 font-semibold',
                  f.bank ? 'text-slate-900' : 'font-normal text-slate-400',
                )}
              >
                {f.bank || tr('Pilih bank penerbit')}
              </span>
              <ChevronDown
                size={16}
                className={cn('shrink-0 text-slate-400 transition-transform', bankOpen && 'rotate-180')}
              />
            </button>
            <AnimatePresence initial={false}>
              {bankOpen && (
                <motion.div
                  key="bank-grid"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 rounded-xl bg-white p-2 ring-1 ring-slate-200">
                    <label className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5">
                      <Search size={14} className="shrink-0 text-slate-400" />
                      <input
                        value={bankQuery}
                        onChange={(e) => setBankQuery(e.target.value)}
                        placeholder={tr('Cari bank…')}
                        aria-label={tr('Cari bank')}
                        className="w-full bg-transparent py-1.5 fs-13 outline-none"
                      />
                    </label>
                    <div className="mt-2 grid max-h-60 grid-cols-4 gap-1 overflow-y-auto sm:grid-cols-5">
                      {[...shownBanks, OTHER_BANK].map((b, i) => {
                        const active = f.bank === b;
                        return (
                          <motion.button
                            key={b}
                            type="button"
                            onClick={() => choose(b)}
                            aria-label={b}
                            aria-pressed={active}
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: Math.min(i, 16) * 0.015 }}
                            className={cn(
                              'relative flex flex-col items-center gap-1 rounded-xl px-1 py-2 transition-colors',
                              active ? 'bg-indigo-50 ring-2 ring-indigo-500' : 'hover:bg-slate-50',
                            )}
                          >
                            <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-slate-100 shadow-sm">
                              {b === OTHER_BANK ? <Plus size={16} className="text-slate-500" /> : <BankMark bank={b} />}
                            </span>
                            <span className="line-clamp-1 w-full text-center fs-10.5 font-semibold text-slate-700">
                              {b.replace(/^Bank\s+/, '')}
                            </span>
                            {active && (
                              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-white">
                                <Check size={10} strokeWidth={3} />
                              </span>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="flex gap-2">
            <label className="block min-w-0 flex-1">
              <span className={label}>{tr('Nama kartu')}</span>
              <input
                ref={nameRef}
                value={f.name}
                onChange={(e) => set({ name: e.target.value })}
                maxLength={60}
                placeholder={tr('mis. Kartu Kredit BCA')}
                className={cn(input, 'mt-1')}
              />
            </label>
            <label className="block w-[92px] shrink-0">
              <span className={label}>{tr('4 digit')}</span>
              <input
                inputMode="numeric"
                value={f.last4}
                onChange={(e) => set({ last4: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                placeholder="4821"
                aria-label={tr('4 digit terakhir')}
                className={cn(input, 'mt-1 text-center font-mono tracking-[0.2em]')}
              />
            </label>
          </div>
          {f.bank && f.name === autoName(f.bank) && (
            <p className="-mt-1 fs-11 text-slate-400">{tr('Nama terisi otomatis dari bank — boleh diubah.')}</p>
          )}
        </div>

        <div className={section}>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['statement', tr('Tgl cetak'), f.statementDay],
                ['due', tr('Jatuh tempo'), f.dueDay],
              ] as const
            ).map(([key, text, value]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPicker((p) => (p === key ? null : key))}
                className={cn(
                  'rounded-xl bg-white px-3 py-1.5 text-left ring-1',
                  picker === key ? 'ring-2 ring-indigo-400' : 'ring-slate-200',
                )}
              >
                <span className={label}>{text}</span>
                <span className="flex items-center justify-between fs-14 font-bold text-slate-900">
                  {value ? (
                    tr('Tgl {a}', { a: value })
                  ) : (
                    <span className="font-normal text-slate-400">{tr('Pilih')}</span>
                  )}
                  <ChevronDown
                    size={15}
                    className={cn('text-slate-400 transition-transform', picker === key && 'rotate-180')}
                  />
                </span>
              </button>
            ))}
          </div>
          <AnimatePresence initial={false}>
            {picker && (
              <motion.div
                key="day-grid"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-7 gap-1 rounded-xl bg-white p-1.5 ring-1 ring-slate-200">
                  {DAYS.map((d) => {
                    const active = (picker === 'statement' ? f.statementDay : f.dueDay) === d;
                    const other = (picker === 'statement' ? f.dueDay : f.statementDay) === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={other}
                        onClick={() => {
                          set(picker === 'statement' ? { statementDay: d } : { dueDay: d });
                          setPicker(picker === 'statement' && !f.dueDay ? 'due' : null);
                        }}
                        className={cn(
                          'h-8 rounded-lg fs-12 font-semibold transition-colors',
                          active
                            ? 'bg-slate-900 text-white'
                            : other
                              ? 'text-slate-300 line-through'
                              : 'text-slate-700 hover:bg-indigo-50',
                        )}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <p className="fs-11 text-slate-500">{dueHint}</p>
          <div className="flex items-center gap-2">
            <span className="flex shrink-0 items-center gap-1 fs-12 font-semibold text-slate-500">
              {f.reminder ? <Bell size={13} /> : <BellOff size={13} />} {tr('Ingatkan')}
            </span>
            <div className="flex flex-1 rounded-full bg-slate-200/70 p-0.5">
              {REMINDERS.map((r) => (
                <button
                  key={r.v}
                  type="button"
                  onClick={() => set({ reminder: r.v })}
                  className={cn(
                    'flex-1 rounded-full py-1 fs-12 font-semibold transition-colors',
                    f.reminder === r.v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500',
                  )}
                >
                  {trBebas(r.label)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={section}>
          <div className="grid grid-cols-2 gap-2">
            <label className="block min-w-0">
              <span className={label}>{tr('Tagihan saat ini')}</span>
              <NumberInput
                value={f.used}
                onChange={(v) => set({ used: v })}
                placeholder="0"
                className={cn(input, 'mt-1')}
              />
            </label>
            <label className="block min-w-0">
              <span className={label}>{tr('Limit · opsional')}</span>
              <NumberInput
                value={f.limit}
                onChange={(v) => set({ limit: v })}
                placeholder="0"
                className={cn(input, 'mt-1')}
              />
            </label>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="fs-11 text-slate-400">{tr('Yang terpakai hari ini · 0 kalau lunas')}</p>
            <button
              type="button"
              onClick={() => setShowMin((v) => !v)}
              className="flex shrink-0 items-center gap-0.5 fs-12 font-bold text-indigo-600"
            >
              {tr('Min. bayar')}{' '}
              <ChevronDown size={13} className={cn('transition-transform', showMin && 'rotate-180')} />
            </button>
          </div>
          {showMin && (
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className={label}>{tr('Persen (%)')}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step="0.5"
                  value={f.minPct}
                  onChange={(e) => set({ minPct: e.target.value })}
                  placeholder="10"
                  className={cn(input, 'mt-1')}
                />
              </label>
              <label className="block">
                <span className={label}>{tr('Paling sedikit')}</span>
                <NumberInput
                  value={f.minAmount}
                  onChange={(v) => set({ minAmount: v })}
                  placeholder="50.000"
                  className={cn(input, 'mt-1')}
                />
              </label>
            </div>
          )}
        </div>

        <div className={section}>
          <div className="-mx-3.5 flex gap-1.5 overflow-x-auto px-3.5 no-scrollbar">
            {CARD_NETWORK_OPTIONS.map((n) => (
              <button
                key={n.key}
                type="button"
                onClick={() => set({ network: f.network === n.key ? '' : n.key })}
                className={chip(f.network === n.key)}
              >
                {n.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {CARD_COLOR_OPTIONS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => set({ color: c.key })}
                aria-label={tr('Warna {a}', { a: c.label })}
                aria-pressed={f.color === c.key}
                className={cn(
                  'h-7 w-7 rounded-full transition-transform hover:scale-110',
                  c.gradient,
                  f.color === c.key && 'ring-2 ring-slate-900 ring-offset-2',
                )}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void save()}
          disabled={saving || scanning}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-2.5 fs-14 font-bold text-white disabled:opacity-50"
        >
          {saving && <Loader2 size={16} className="animate-spin" />}{' '}
          {editing ? tr('Simpan perubahan') : tr('Simpan kartu')}
        </button>
        {editing && (
          <button
            type="button"
            onClick={() => void remove()}
            disabled={saving}
            className="flex w-full items-center justify-center gap-1.5 py-1 fs-12 font-semibold text-rose-600 disabled:opacity-50"
          >
            <Trash2 size={13} /> {tr('Hapus kartu')}
          </button>
        )}
      </div>
    </Modal>
  );
}

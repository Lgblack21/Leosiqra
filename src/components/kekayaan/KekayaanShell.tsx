'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeftRight,
  Car,
  CreditCard,
  HandCoins,
  Layers,
  Package,
  PieChart,
  PiggyBank,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useModal } from '@/context/ModalContext';
import { AddAccountPicker, type AccountPick } from '@/components/kekayaan/AddAccountPicker';
import { AddInvestmentModal } from '@/components/kekayaan/AddInvestmentModal';
import { HeaderSlot } from '@/components/Header';
import { RingkasanKekayaan } from '@/components/kekayaan/RingkasanKekayaan';
import TabunganPanel from '@/components/kekayaan/TabunganPanel';
import HutangPanel from '@/components/kekayaan/HutangPanel';
import { BarangkuView } from '@/components/barangku/BarangkuView';
import { KoleksiView } from '@/components/koleksi/KoleksiView';
import { useFeedback } from '@/components/ui/Feedback';
import { cn } from '@/lib/utils';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

// Tab di hash URL (#tabungan, #hutang, #barangku) supaya tautan lama (/tabungan, /transactions/debt)
// bisa diarahkan ke sini.

export type KekayaanTab = 'ringkasan' | 'tabungan' | 'hutang' | 'barangku' | 'koleksi';
// `short` = label di HP (4 tab harus muat tanpa digeser).
const TABS: { id: KekayaanTab; label: Teks; short: Teks; icon: typeof PieChart }[] = [
  { id: 'ringkasan', label: 'Ringkasan', short: 'Ringkasan', icon: PieChart },
  { id: 'tabungan', label: 'Tabungan', short: 'Tabungan', icon: PiggyBank },
  { id: 'hutang', label: 'Hutang & Piutang', short: 'Hutang', icon: HandCoins },
  { id: 'barangku', label: 'Barangku', short: 'Barang', icon: Package },
  { id: 'koleksi', label: 'Koleksiku', short: 'Koleksi', icon: Layers },
];
const fromHash = (): KekayaanTab => {
  const h = window.location.hash.slice(1) as KekayaanTab;
  return TABS.some((t) => t.id === h) ? h : 'ringkasan';
};

export function KekayaanShell() {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<KekayaanTab>('ringkasan');
  const { openModal } = useModal();
  const { tr } = useTeks();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [investOpen, setInvestOpen] = useState(false);
  const [addItem, setAddItem] = useState(0);
  const [addKoleksi, setAddKoleksi] = useState(0);
  const { toast } = useFeedback();
  const addAccount = () => {
    setMenuOpen(false);
    setPickerOpen(true);
  };
  const onPick = (p: AccountPick) => {
    setPickerOpen(false);
    if (p === 'kartu') openModal('kartu');
    else if (p === 'manual') openModal('rekening');
    else openModal('rekening', p);
  };
  const run = (f: () => void) => () => {
    setMenuOpen(false);
    f();
  };
  const ADD: { label: Teks; desc: Teks; icon: typeof Plus; tone: string; on?: () => void }[] = [
    { label: 'Akun', desc: 'Bank, e-wallet, tunai', icon: Wallet, tone: 'bg-sky-50 text-sky-600', on: addAccount },
    {
      label: 'Kartu kredit',
      desc: 'Limit & jatuh tempo',
      icon: CreditCard,
      tone: 'bg-indigo-50 text-indigo-600',
      on: run(() => openModal('kartu')),
    },
    {
      label: 'Investasi',
      desc: 'Saham, kripto, emas, dll',
      icon: TrendingUp,
      tone: 'bg-violet-50 text-violet-600',
      on: run(() => setInvestOpen(true)),
    },
    {
      label: 'Target tabungan',
      desc: 'Dana darurat, liburan',
      icon: PiggyBank,
      tone: 'bg-pink-50 text-pink-600',
      on: run(() => go('tabungan')),
    },
    {
      label: 'Piutang / utang',
      desc: 'Pinjam & meminjamkan',
      icon: HandCoins,
      tone: 'bg-emerald-50 text-emerald-600',
      on: run(() => openModal('hutang_piutang')),
    },
    {
      label: 'Transfer',
      desc: 'Pindah dana antar akun',
      icon: ArrowLeftRight,
      tone: 'bg-cyan-50 text-cyan-600',
      on: run(() => openModal('topup_transfer')),
    },
    {
      label: 'Barangku',
      desc: 'HP, laptop, motor, jam',
      icon: Package,
      tone: 'bg-amber-50 text-amber-600',
      on: run(() => {
        go('barangku');
        setAddItem((n) => n + 1);
      }),
    },
    {
      label: 'Koleksiku',
      desc: 'Kartu Pokémon, item Steam, sneakers',
      icon: Layers,
      tone: 'bg-violet-50 text-violet-600',
      on: run(() => {
        go('koleksi');
        setAddKoleksi((n) => n + 1);
      }),
    },
    { label: 'Properti', desc: 'Rumah, tanah, ruko', icon: Car, tone: 'bg-slate-100 text-slate-400' },
  ];

  useEffect(() => {
    const sync = () => setTab(fromHash());
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const go = (t: KekayaanTab) => {
    if (t !== 'barangku') setAddItem(0);
    if (t !== 'koleksi') setAddKoleksi(0); // sinyal "tambah barang" jangan terpicu lagi saat tab dibuka ulang
    if (t === tab) return;
    window.history.pushState(null, '', t === 'ringkasan' ? window.location.pathname : `#${t}`);
    setTab(t);
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <div className="mx-auto mb-12 max-w-[1400px] space-y-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="fsh-26 font-extrabold tracking-tight text-slate-900 md:fsh-30">{tr('Kekayaan')}</h1>
            <p className="fs-14 text-slate-500">
              {tr('Semua yang kamu punya dan yang masih harus dibayar, di satu tempat.')}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={tr('Tambah')}
              className="flex h-10 w-10 items-center justify-center gap-1.5 rounded-full bg-slate-900 fs-13 font-bold text-white shadow-sm hover:bg-slate-800 sm:h-auto sm:w-auto sm:px-4 sm:py-2.5"
            >
              <Plus size={17} strokeWidth={2.6} /> <span className="hidden sm:inline">{tr('Tambah')}</span>
            </button>
            <HeaderSlot />
          </div>
        </div>
        <LayoutGroup id="kekayaan-tabs">
          <div
            role="tablist"
            aria-label={tr('Bagian kekayaan')}
            className="no-scrollbar flex gap-0.5 overflow-x-auto rounded-full bg-slate-100 p-1 md:inline-flex md:gap-1"
          >
            {TABS.map((t) => {
              const active = t.id === tab;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => go(t.id)}
                  className={cn(
                    'relative flex flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 py-2 fs-12.5 font-semibold md:flex-none md:px-4 md:fs-13',
                    active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={reduce ? undefined : 'kekayaan-tab'}
                      className="absolute inset-0 rounded-full bg-white shadow-sm"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <t.icon size={15} className="relative hidden sm:block" />
                  <span className="relative sm:hidden">{tr(t.short)}</span>
                  <span className="relative hidden sm:inline">{tr(t.label)}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      <Modal isOpen={menuOpen} onClose={() => setMenuOpen(false)} title={tr('Tambah ke kekayaan')} maxWidth="max-w-lg">
        <div className="grid grid-cols-2 gap-2">
          {ADD.map((a, i) => (
            <motion.button
              key={a.label}
              type="button"
              onClick={a.on}
              disabled={!a.on}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              whileTap={reduce || !a.on ? undefined : { scale: 0.96 }}
              className={cn(
                'relative flex items-start gap-3 rounded-2xl p-3 text-left ring-1 transition-colors',
                a.on ? 'bg-white ring-slate-200 hover:bg-slate-50' : 'cursor-not-allowed bg-slate-50 ring-slate-100',
              )}
            >
              <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', a.tone)}>
                <a.icon size={19} />
              </span>
              <span className="min-w-0">
                <span className={cn('block fs-14 font-bold', a.on ? 'text-slate-900' : 'text-slate-400')}>
                  {tr(a.label)}
                </span>
                <span className="block fs-11 leading-snug text-slate-400">{tr(a.desc)}</span>
              </span>
              {!a.on && (
                <span className="absolute right-2 top-2 rounded-full bg-amber-100 px-1.5 py-0.5 fs-9 font-bold uppercase text-amber-700">
                  {tr('Segera')}
                </span>
              )}
            </motion.button>
          ))}
        </div>
      </Modal>
      <AddAccountPicker isOpen={pickerOpen} onClose={() => setPickerOpen(false)} onPick={onPick} />
      <AddInvestmentModal
        isOpen={investOpen}
        onClose={() => setInvestOpen(false)}
        onDeposito={() => openModal('deposito')}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
        >
          {tab === 'ringkasan' && <RingkasanKekayaan go={go} onAddAccount={addAccount} />}
          {tab === 'tabungan' && <TabunganPanel />}
          {tab === 'hutang' && <HutangPanel />}
          {tab === 'barangku' && <BarangkuView variant="web" addSignal={addItem} toast={(m) => toast.success(m)} />}
          {tab === 'koleksi' && <KoleksiView variant="web" addSignal={addKoleksi} toast={(m) => toast.success(m)} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

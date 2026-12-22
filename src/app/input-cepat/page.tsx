'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  StickyNote,
  Check,
  Loader2,
  LogIn,
  X,
  AlertTriangle,
  ArrowLeft,
  Zap,
  CalendarDays,
  Sparkles,
  Globe,
} from 'lucide-react';
import { cn, toLocalDateString } from '@/lib/utils';
import { accountService, Account } from '@/lib/services/accountService';
import { auth } from '@/lib/cf-client';
import { onAuthStateChanged } from '@/lib/cf-auth';
import { CategorySelect } from '@/components/CategorySelect';
import { subscribeUserProfile, UserProfile } from '@/lib/services/userService';
import { LogoImage } from '@/components/ui/LogoImage';
import { UserAvatar } from '@/components/profile/LeoAvatar';
import { useMyAvatar } from '@/lib/useMyAvatar';
import { SplashScreen } from '@/components/input-cepat/SplashScreen';
import { InputCepatInstall } from '@/components/install/InputCepatInstall';
import { reportAppOpened } from '@/lib/appUsage';
import { Modal } from '@/components/ui/Modal';
import { NumberInput } from '@/components/ui/NumberInput';
import { AmountCalculatorButton } from '@/components/ui/AmountCalculator';
import { transactionService, Transaction } from '@/lib/services/transactionService';
import { isCreditAccountType, computeCreditUsage } from '@/lib/creditCard';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { quickTxService } from '@/lib/services/quickTxService';
import { usePlaceDraft, type StrukPlace } from '@/components/peta/PlaceDraft';
import { useQuickContext } from '@/lib/quick/useQuickContext';
import type { QuickDraft } from '@/lib/quick/parse';
import { SmartBar, type DraftSource } from '@/components/quick/SmartBar';
import { homePathForDevice } from '@/lib/device';
import { useAppLinkGuard } from '@/lib/useAppLinkGuard';
import { UndoToast, type UndoItem } from '@/components/quick/UndoToast';
import { AppTopBand } from '@/components/app/AppTopBand';
import { KelolaKategoriSheet } from '@/components/app/TambahKategoriSheet';
import { DAFTAR_BAHASA } from '@/lib/bahasaDepan';
import { PilihBahasa } from '@/components/settings/PilihBahasa';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { useTeks } from '@/lib/bahasa/teks';

type AuthState = 'loading' | 'ok' | 'unauth';
type TxType = 'pengeluaran' | 'pemasukan';

// "50000.5" -> "50,000.5" (koma ribuan, titik desimal — gaya internasional,
// supaya nominal mata uang asing seperti USD "4.5" gampang diketik apa
// adanya). Input disimpan sebagai angka polos; format hanya untuk tampilan.
const groupDigits = (raw: string) => {
  if (!raw) return raw;
  const [intPart, decPart] = raw.split('.');
  const sign = intPart.startsWith('-') ? '-' : '';
  const digits = intPart.replace('-', '');
  const formattedInt = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${sign}${formattedInt}.${decPart}` : `${sign}${formattedInt}`;
};

export default function InputCepatPage() {
  const { tr, trBebas, kat, tgl, b } = useTeks();
  const [authState, setAuthState] = useState<AuthState>('loading');
  // ?mulai=suara|foto|tempel dari tombol + (Cara catat utama) atau Shortcut
  // iPhone; ?teks=… = teks dikte / SMS bank dari Shortcut.
  const [autoStart] = useState<'suara' | 'foto' | 'tempel' | undefined>(() => {
    if (typeof window === 'undefined') return undefined;
    const m = new URLSearchParams(window.location.search).get('mulai');
    return m === 'suara' || m === 'foto' || m === 'tempel' ? m : undefined;
  });
  const [initialText] = useState<string | undefined>(() => {
    if (typeof window === 'undefined') return undefined;
    return new URLSearchParams(window.location.search).get('teks')?.trim() || undefined;
  });
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const me = useMyAvatar();

  const [type, setType] = useState<TxType>('pengeluaran');
  const [amount, setAmount] = useState(''); // digit murni
  const [accountId, setAccountId] = useState('');
  const [category, setCategory] = useState('');
  const [subCategory, setSubCategory] = useState('');
  const [note, setNote] = useState('');
  // null = hari ini (tanggal ditentukan server, WIB).
  const [date, setDate] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [hint, setHint] = useState<{ source: DraftSource; text?: string } | null>(null);
  // Foto struk dari scan AI (disimpan server) — ditautkan setelah transaksi tersimpan.
  const [attachmentId, setAttachmentId] = useState<string | undefined>();
  // Peta Belanja: tempat dari struk + lokasi transaksi (otomatis/manual).
  const [struk, setStruk] = useState<StrukPlace>(null);
  const place = usePlaceDraft({ type, date: date ?? undefined, struk });
  const [undoItem, setUndoItem] = useState<UndoItem | null>(null);
  const [uid, setUid] = useState('');
  // Masuk lewat Input Cepat = sesi khusus input: tanpa jalan ke beranda/profil/rekening
  // (server juga menolak semua selain mencatat).
  const [khususInput, setKhususInput] = useState(false);
  // Nominal "meletup" sebentar saat terisi dari ketik pintar / suara / struk.
  const amountControls = useAnimationControls();

  // Tombol kembali: menu utama sesuai perangkat (HP → /app, tablet/komputer → web).
  const [homeHref, setHomeHref] = useState('/app');
  useEffect(() => {
    setHomeHref(homePathForDevice());
  }, []);
  // Tautan lain ikut perangkat yang sama: HP (PWA/APK) ke halaman /app, tablet/komputer ke web.
  const diHp = homeHref.startsWith('/app');
  // Di HP, tautan ke halaman web (mis. "Lihat halaman Anggaran") dibuka versi HP-nya.
  useAppLinkGuard(diHp);
  const linkProfil = diHp ? '/app/profile' : '/dashboard?pengaturan=profil';
  const linkRekening = diHp ? '/app/wallet' : '/rekening';
  // Kategori dikelola di sheet di halaman ini sendiri — tidak keluar dari PWA Input Cepat.
  const [kelolaKategori, setKelolaKategori] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Popup notifikasi auto-tutup — sukses lebih cepat (form sudah siap dipakai
  // lagi buat input cepat berikutnya), gagal lebih lama supaya sempat dibaca.
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), feedback.ok ? 1800 : 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Pakai onAuthStateChanged (bukan panggil /api/auth/me langsung) supaya
  // auth.currentUser terisi — dibutuhkan CategorySelect (kategori yang sama
  // dengan Input Harian) untuk query kategori milik user.
  useEffect(() => {
    let unsubProfile: (() => void) | undefined;
    let unsubAcc: (() => void) | undefined;
    let unsubTrx: (() => void) | undefined;
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) {
        setAuthState('unauth');
        return;
      }
      setAuthState('ok');
      setUid(u.uid);
      setKhususInput(u.scope === 'input');
      reportAppOpened('input-cepat');

      const loadAccounts = () =>
        accountService
          .getUserAccounts(u.uid)
          .then((accs) => {
            setAccounts(accs);
            setAccountId((prev) => prev || accs[0]?.id || '');
          })
          .catch(() => setAccounts([]));
      loadAccounts();

      // Transaksi dipakai untuk menghitung sisa limit kartu kredit/paylater —
      // lihat lib/creditCard.ts, kolom `balance` kartu kredit bukan saldo kas.
      const loadTransactions = () =>
        transactionService
          .getUserTransactions(u.uid)
          .then(setTransactions)
          .catch(() => setTransactions([]));
      loadTransactions();

      unsubProfile = subscribeUserProfile(u.uid, setProfile);

      // getUserAccounts/getUserTransactions cuma fetch sekali — refetch manual
      // tiap ada tambah rekening/transaksi baru/hapus di mana pun (termasuk
      // dari halaman ini sendiri) supaya tidak perlu reload manual.
      unsubAcc = subscribeToCollectionChanges('accounts', loadAccounts);
      unsubTrx = subscribeToCollectionChanges('transactions', loadTransactions);
    });
    return () => {
      unsub();
      if (unsubProfile) unsubProfile();
      if (unsubAcc) unsubAcc();
      if (unsubTrx) unsubTrx();
    };
  }, []);

  const formatBalance = (amount: number, currency: string) => {
    try {
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: currency || 'IDR',
        maximumFractionDigits: 0,
      }).format(amount);
    } catch {
      return `${currency || ''} ${groupDigits(String(Math.round(amount)))}`.trim();
    }
  };

  const selectedAccount = useMemo(() => accounts.find((a) => a.id === accountId), [accounts, accountId]);

  // Kartu kredit/paylater dimodelkan sebagai limit, bukan saldo kas — jadi
  // tampilkan sisa limit (dihitung dari transaksi) alih-alih kolom `balance`
  // mentah (yang memang 0 untuk kartu kredit), sama seperti halaman Rekening.
  const creditUsageByAccount = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeCreditUsage>>();
    accounts
      .filter((a) => isCreditAccountType(a.type) && a.id)
      .forEach((acc) => {
        map.set(acc.id!, computeCreditUsage(acc, transactions));
      });
    return map;
  }, [accounts, transactions]);

  const amountNumber = Number(amount || '0');
  // category wajib — kolom transactions.category di D1 punya constraint
  // NOT NULL, submit tanpa kategori gagal di server dengan error generik.
  const canSubmit = amountNumber > 0 && Boolean(selectedAccount) && category.trim().length > 0 && !submitting;

  // Transaksi hari ini (kalender lokal), dipisah per jenis — daftar ini yang
  // dipakai BAIK buat kartu total maupun daftar rincian pas diklik, supaya
  // angka total dan daftarnya dijamin selalu sinkron (satu sumber data).
  const todayTransactions = useMemo(() => {
    const now = new Date();
    const pengeluaran: Transaction[] = [];
    const pemasukan: Transaction[] = [];
    for (const t of transactions) {
      const d = new Date(t.date);
      if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth() || d.getDate() !== now.getDate()) {
        continue;
      }
      if (t.type === 'pengeluaran') pengeluaran.push(t);
      else if (t.type === 'pemasukan') pemasukan.push(t);
    }
    const byCreatedAtDesc = (a: Transaction, b: Transaction) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    pengeluaran.sort(byCreatedAtDesc);
    pemasukan.sort(byCreatedAtDesc);
    return { pengeluaran, pemasukan };
  }, [transactions]);

  const todayTotals = useMemo(() => {
    const sum = (list: Transaction[]) => list.reduce((s, t) => s + (Number(t.amountIDR) || Number(t.amount) || 0), 0);
    return {
      pengeluaran: sum(todayTransactions.pengeluaran),
      pemasukan: sum(todayTransactions.pemasukan),
    };
  }, [todayTransactions]);

  const [pilihBahasa, setPilihBahasa] = useState(false);
  const [showTodayList, setShowTodayList] = useState(false);

  const formatRp = (n: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
  const formatTime = (d: Date) => tgl(d, { hour: '2-digit', minute: '2-digit' });
  const getAccountName = (id?: string) => accounts.find((a) => a.id === id)?.name || '-';

  const { ctx } = useQuickContext(uid, accounts, transactions);
  const today = toLocalDateString();
  const yesterday = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return toLocalDateString(d);
  })();

  // Isi form dari ketik pintar / suara / foto struk — tidak langsung disimpan.
  const applyDraft = (draft: QuickDraft, source: DraftSource, info?: string) => {
    if (draft.type) setType(draft.type);
    if (draft.amount) {
      setAmount(String(draft.amount));
      void amountControls.start({ scale: [1, 1.12, 1], transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } });
    }
    if (draft.accountId && accounts.some((a) => a.id === draft.accountId)) setAccountId(draft.accountId);
    if (draft.category) {
      setCategory(draft.category);
      setSubCategory(draft.subCategory ?? '');
    }
    if (draft.note) setNote(draft.note);
    if (draft.date) {
      setDate(draft.date === today ? null : draft.date);
      setShowDatePicker(false);
    }
    if (source === 'scan') {
      setAttachmentId(draft.attachmentId);
      setStruk(draft.place ?? null);
    }
    setHint({ source, text: info });
  };

  const saved = (id: string, label: string) => {
    setUndoItem({ id, label });
    // Reset field yang berubah-ubah; sisakan type/akun/kategori untuk input cepat berikutnya.
    setAmount('');
    setNote('');
    setDate(null);
    setShowDatePicker(false);
    setHint(null);
    setAttachmentId(undefined);
    setStruk(null);
    place.reset();
  };

  const handleSubmit = async () => {
    if (!canSubmit || !selectedAccount) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      // quickTxService: transaksi + saldo atomik di server, lalu memberi tahu
      // halaman lain (Rekening, Kartu Saya, dst) supaya langsung ter-update.
      const res = await quickTxService.create({
        type,
        amount: amountNumber,
        accountId: selectedAccount.id ?? '',
        category,
        subCategory,
        note,
        ...(date ? { date } : {}),
        attachmentId,
      });
      void place.commit(res.id, note);
      saved(
        res.id,
        `${type === 'pengeluaran' ? tr('Pengeluaran') : tr('Pemasukan')} ${res.currency} ${groupDigits(amount)} · ${res.matchedAccount}`,
      );
    } catch (e) {
      setFeedback({ ok: false, msg: e instanceof Error ? trBebas(e.message) : tr('Gagal menyimpan transaksi.') });
    } finally {
      setSubmitting(false);
    }
  };

  if (authState === 'loading') {
    return (
      <>
        <SplashScreen ready={false} userName={profile?.name} userPhoto={profile?.photoURL} />
      </>
    );
  }

  if (authState === 'unauth') {
    return (
      <>
        <SplashScreen ready userName={profile?.name} userPhoto={profile?.photoURL} />
        <div className="app-page app-lembar min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <Wallet size={28} />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">{tr('Masuk dulu')}</h1>
            <p className="text-sm font-medium text-slate-400 mt-1 max-w-xs">
              {tr('Login sekali di sini, setelah itu Input Cepat langsung siap dipakai dari layar utama.')}
            </p>
          </div>
          <Link
            href="/auth/login?next=/input-cepat"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-indigo-600 text-white font-black text-sm shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all"
          >
            <LogIn size={16} /> {tr('Masuk ke Leosiqra')}
          </Link>
          <InputCepatInstall />
        </div>
      </>
    );
  }

  return (
    <>
      <SplashScreen ready userName={profile?.name} userPhoto={profile?.photoURL} />
      <div className="app-page relative min-h-screen flex flex-col">
        {/* Pita kepala berwarna tema — gaya yang sama dengan aplikasi HP (/app). */}
        <AppTopBand
          wadah="max-w-md md:max-w-5xl px-5 md:px-8"
          className="md:pb-14"
          title={
            <div className="flex items-center gap-3 min-w-0">
              {!khususInput && (
                <Link
                  href={homeHref}
                  aria-label={tr('Kembali ke menu utama')}
                  className="w-10 h-10 shrink-0 rounded-full bg-white/15 ring-1 ring-white/25 flex items-center justify-center active:scale-95 transition-transform"
                >
                  <ArrowLeft size={18} />
                </Link>
              )}
              <Link
                href={khususInput ? '#' : linkProfil}
                onClick={khususInput ? (e) => e.preventDefault() : undefined}
                aria-disabled={khususInput || undefined}
                className="flex items-center gap-3 min-w-0"
              >
                <div className="w-10 h-10 rounded-full bg-white/20 shrink-0 overflow-hidden ring-2 ring-white/40">
                  {/* Foto/avatar Leo dari profil terkini — sama dengan web & app HP. */}
                  {me ? (
                    <UserAvatar avatar={me.avatar} photoURL={me.photoURL} name={me.name || profile?.name} size={40} />
                  ) : (
                    <LogoImage
                      src={profile?.photoURL}
                      alt={profile?.name || 'Profil'}
                      fallbackText={(profile?.name || 'U').slice(0, 1).toUpperCase()}
                      fallbackIcon={<Wallet size={18} className="text-white" />}
                      className="w-full h-full object-cover text-white"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <h1 className="flex items-center gap-1.5 text-lg font-extrabold leading-tight">
                    <Zap size={15} className="fill-current" /> {tr('Input Cepat')}
                  </h1>
                  <p className="fs-11 font-bold text-white/75 truncate">
                    {profile?.name ? `${tr('Halo,')} ${profile.name.split(' ')[0]}` : 'Leosiqra'}
                    {khususInput ? ` · ${tr('khusus input')}` : ''}
                  </p>
                </div>
              </Link>
            </div>
          }
          actions={
            <button
              type="button"
              onClick={() => setPilihBahasa(true)}
              aria-label={tr('Bahasa')}
              className="flex h-9 items-center gap-1 rounded-full bg-white/15 px-2.5 fs-12 font-extrabold ring-1 ring-white/25 active:scale-95 transition-transform"
            >
              <Globe size={15} /> {DAFTAR_BAHASA.find((x) => x.kode === b)?.label}
            </button>
          }
        >
          {/* Ringkasan hari ini di atas pita (ketuk = rinciannya). */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 md:max-w-md md:ml-auto">
            {(
              [
                ['pengeluaran', tr('Keluar hari ini'), todayTotals.pengeluaran, ArrowDownCircle],
                ['pemasukan', tr('Masuk hari ini'), todayTotals.pemasukan, ArrowUpCircle],
              ] as const
            ).map(([value, label, total, Icon]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setType(value);
                  setShowTodayList(true);
                }}
                className={cn(
                  'rounded-2xl px-3.5 py-2.5 text-left ring-1 transition-colors active:scale-[0.98]',
                  type === value ? 'bg-white/25 ring-white/50' : 'bg-white/10 ring-white/20',
                )}
              >
                <span className="flex items-center gap-1.5 fs-10 font-black uppercase tracking-wider text-white/75">
                  <Icon size={12} /> {label}
                </span>
                <span className="mt-0.5 block text-base font-black tabular-nums truncate">{formatRp(total)}</span>
              </button>
            ))}
          </div>
        </AppTopBand>

        <div className="app-lembar relative -mt-7 flex-1 rounded-t-[28px]">
          <div className="stagger-in relative w-full max-w-md md:max-w-5xl mx-auto px-5 md:px-8 pt-6 md:pt-8 pb-36 md:pb-12">
            <div className="grid gap-4 md:gap-6 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:items-start">
              {/* Kolom kiri: ketik pintar + nominal */}
              <div className="space-y-4 min-w-0">
                <div>
                  <SmartBar ctx={ctx} onDraft={applyDraft} autoStart={autoStart} initialText={initialText} />
                  {hint && (
                    <div className="flex items-start gap-2 rounded-2xl bg-indigo-50 px-3.5 py-2.5 mt-2 fs-11 font-bold text-indigo-700">
                      <Sparkles size={13} className="mt-0.5 shrink-0" />
                      <span>
                        {hint.source === 'voice'
                          ? tr('Terisi dari suara — cek lalu simpan.')
                          : hint.source === 'scan'
                            ? tr('Terisi dari foto struk — cek lalu simpan.')
                            : tr('Terisi dari teks — cek lalu simpan.')}
                        {hint.text ? <span className="block font-medium text-amber-600">{hint.text}</span> : null}
                      </span>
                    </div>
                  )}
                </div>

                <div
                  className={cn(
                    'app-hero rounded-[28px] p-4 md:p-5 text-white shadow-xl transition-colors duration-500',
                    type === 'pengeluaran'
                      ? 'bg-gradient-to-br from-rose-500 via-rose-500 to-orange-400 shadow-rose-300/40'
                      : 'bg-gradient-to-br from-emerald-500 via-emerald-500 to-teal-400 shadow-emerald-300/40',
                  )}
                >
                  <div aria-hidden className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
                  <div aria-hidden className="absolute -left-8 -bottom-16 h-44 w-44 rounded-full bg-white/10" />

                  <div className="relative grid grid-cols-2 gap-1 p-1 rounded-2xl bg-black/10">
                    {(
                      [
                        ['pengeluaran', tr('Pengeluaran'), ArrowDownCircle],
                        ['pemasukan', tr('Pemasukan'), ArrowUpCircle],
                      ] as const
                    ).map(([value, label, Icon]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setType(value)}
                        className={cn(
                          'relative flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-black transition-colors duration-300',
                          type === value
                            ? value === 'pengeluaran'
                              ? 'text-rose-600'
                              : 'text-emerald-700'
                            : 'text-white/85',
                        )}
                      >
                        {type === value && (
                          <motion.span
                            layoutId="qc-type-pill"
                            className="absolute inset-0 rounded-xl bg-white shadow-sm"
                            transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          />
                        )}
                        <span className="relative flex items-center gap-1.5">
                          <Icon size={14} /> {label}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="relative pt-7 pb-6 md:pt-10 md:pb-9 text-center">
                    <p className="fs-10 font-black text-white/70 uppercase tracking-widest">{tr('Nominal')}</p>
                    <motion.div animate={amountControls} className="mt-1.5 flex items-baseline justify-center gap-2">
                      <span className="text-xl md:text-2xl font-black text-white/60">
                        {selectedAccount?.currency ?? 'IDR'}
                      </span>
                      <NumberInput
                        autoFocus
                        value={amount}
                        onChange={setAmount}
                        placeholder="0"
                        aria-label={tr('Nominal')}
                        // Lebar mengikuti panjang angka supaya kode mata uang menempel di depannya.
                        style={{ width: `${Math.max(1, groupDigits(amount).length) + 0.5}ch` }}
                        className="max-w-[75%] min-w-0 text-[42px] md:text-6xl leading-none font-black bg-transparent outline-none text-white caret-white placeholder:text-white/40 tabular-nums text-left"
                      />
                      <AmountCalculatorButton
                        value={amount}
                        onChange={setAmount}
                        className="self-center rounded-full bg-white/90"
                      />
                    </motion.div>
                  </div>

                  <div className="relative flex items-center justify-center gap-2">
                    {(
                      [
                        [null, tr('Hari ini')],
                        [yesterday, tr('Kemarin')],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          setDate(value);
                          setShowDatePicker(false);
                        }}
                        className={cn(
                          'px-3.5 py-1.5 rounded-full fs-11 font-bold transition-colors',
                          date === value ? 'bg-white text-slate-900 shadow-sm' : 'bg-white/15 text-white',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setShowDatePicker((v) => !v)}
                      aria-label={tr('Pilih tanggal lain')}
                      className={cn(
                        'h-[30px] shrink-0 rounded-full flex items-center justify-center gap-1.5 px-3 fs-11 font-bold transition-colors',
                        showDatePicker || (date !== null && date !== yesterday)
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'bg-white/15 text-white',
                      )}
                    >
                      <CalendarDays size={13} />
                      {date !== null && date !== yesterday ? date.split('-').reverse().join('/') : null}
                    </button>
                  </div>
                  {showDatePicker && (
                    <input
                      type="date"
                      value={date ?? today}
                      max={today}
                      onChange={(e) => setDate(e.target.value && e.target.value !== today ? e.target.value : null)}
                      aria-label={tr('Tanggal')}
                      className="relative w-full mt-3 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-slate-900"
                    />
                  )}
                </div>

                {/* Catatan terakhir hari ini — sumber data sama dengan total di header. */}
                <div className="hidden md:block bg-white rounded-3xl border border-slate-100 shadow-sm p-4">
                  {(() => {
                    const list = (
                      type === 'pengeluaran' ? todayTransactions.pengeluaran : todayTransactions.pemasukan
                    ).slice(0, 4);
                    return (
                      <>
                        <div className="flex items-center justify-between mb-2">
                          <p className="fs-10 font-black text-slate-400 uppercase tracking-widest">
                            {type === 'pengeluaran'
                              ? tr('Pengeluaran terakhir hari ini')
                              : tr('Pemasukan terakhir hari ini')}
                          </p>
                          {list.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setShowTodayList(true)}
                              className="fs-11 font-bold text-indigo-600"
                            >
                              {tr('Lihat semua')}
                            </button>
                          )}
                        </div>
                        {list.length === 0 ? (
                          <p className="text-xs font-medium text-slate-400 py-2">
                            {tr('Belum ada catatan hari ini. Yang kamu simpan akan muncul di sini.')}
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100">
                            {list.map((t) => (
                              <div key={t.id} className="flex items-center justify-between gap-3 py-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-slate-800 truncate">
                                    {kat(t.subCategory || t.category || '-')}
                                  </p>
                                  <p className="fs-10 font-bold text-slate-400 truncate">
                                    {formatTime(new Date(t.createdAt))} · {getAccountName(t.accountId)}
                                    {t.note ? ` · ${t.note}` : ''}
                                  </p>
                                </div>
                                <p
                                  className={cn(
                                    'text-sm font-black shrink-0 tabular-nums',
                                    type === 'pengeluaran' ? 'text-rose-600' : 'text-emerald-700',
                                  )}
                                >
                                  {type === 'pengeluaran' ? '-' : '+'} {formatBalance(t.amount, t.currency || 'IDR')}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Kolom kanan: rekening, kategori, catatan, simpan */}
              <div className="space-y-4 min-w-0">
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm divide-y divide-slate-100">
                  <div className="p-4">
                    <p className="flex items-center gap-1.5 fs-10 font-black text-slate-400 uppercase tracking-widest mb-3">
                      <Wallet size={12} /> {type === 'pengeluaran' ? tr('Dari rekening') : tr('Masuk ke rekening')}
                    </p>
                    {accounts.length === 0 ? (
                      <p className="text-xs font-medium text-slate-400">
                        {tr('Belum ada rekening.')}{' '}
                        {khususInput ? (
                          tr('Buat dulu di aplikasi Leosiqra.')
                        ) : (
                          <>
                            <Link href={linkRekening} className="text-indigo-600 font-bold underline">
                              {tr('Buat dulu')}
                            </Link>
                            .
                          </>
                        )}
                      </p>
                    ) : (
                      // Rekening sebagai deretan kartu yang bisa digeser — pilih dengan satu ketukan.
                      <div className="-mx-4 px-4 flex gap-2 overflow-x-auto snap-x scroll-px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {accounts.map((a) => {
                          const isSelected = a.id === accountId;
                          const isCredit = isCreditAccountType(a.type);
                          const creditUsage = a.id ? creditUsageByAccount.get(a.id) : undefined;
                          const displayAmount = isCredit ? (creditUsage?.remaining ?? 0) : a.balance || 0;
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => setAccountId(a.id || '')}
                              aria-pressed={isSelected}
                              className={cn(
                                'snap-start shrink-0 w-40 rounded-2xl border p-3 text-left transition-all active:scale-[0.98]',
                                isSelected
                                  ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                                  : 'border-slate-200 bg-white',
                              )}
                            >
                              <div className="flex items-center justify-between">
                                <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-slate-100 bg-white">
                                  <LogoImage
                                    src={a.logoUrl}
                                    alt={a.name}
                                    fallbackText={a.name.slice(0, 2).toUpperCase()}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                {isSelected && (
                                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                                    <Check size={12} strokeWidth={3} />
                                  </span>
                                )}
                              </div>
                              <p className="mt-2 text-sm font-black text-slate-800 truncate">{a.name}</p>
                              <p
                                className={cn(
                                  'fs-11 font-bold tabular-nums truncate',
                                  isCredit ? 'text-emerald-600' : 'text-slate-400',
                                )}
                              >
                                {isCredit ? `${tr('Sisa')} ` : ''}
                                {formatBalance(displayAmount, a.currency)}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Kategori — picker yang sama dengan Input Harian, supaya daftar
                  kategori & sub-kategorinya konsisten di seluruh aplikasi. */}
                  <div className="p-4">
                    <CategorySelect
                      label={tr('Kategori')}
                      type={type === 'pengeluaran' ? 'expense' : 'income'}
                      value={category}
                      onChange={setCategory}
                      onSubCategoryChange={setSubCategory}
                      subValue={subCategory}
                      showBadge={false}
                    />
                    <button
                      type="button"
                      onClick={() => setKelolaKategori(true)}
                      className="inline-flex items-center gap-1 fs-10 font-bold text-indigo-600 mt-2 pl-1"
                    >
                      {tr('Kelola kategori')}
                    </button>
                    <KelolaKategoriSheet open={kelolaKategori} onClose={() => setKelolaKategori(false)} />
                  </div>

                  <label className="flex items-center gap-3 px-4 py-3.5">
                    <StickyNote size={16} className="text-slate-300 shrink-0" />
                    <input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={tr('Catatan (opsional)')}
                      aria-label={tr('Catatan')}
                      className="flex-1 min-w-0 text-sm font-bold text-slate-800 bg-transparent outline-none placeholder:text-slate-300 placeholder:font-medium"
                    />
                  </label>
                  {type === 'pengeluaran' ? <div className="px-4 py-3">{place.chip}</div> : null}
                </div>

                {/* Simpan: menempel di bawah layar HP, menyatu di kolom kanan di tablet/komputer. */}
                <div className="qc-bawah fixed md:static bottom-0 inset-x-0 z-30 pt-6 md:pt-0 pb-[calc(env(safe-area-inset-bottom)+20px)] md:pb-0 px-5 md:px-0">
                  <div className="max-w-md md:max-w-none mx-auto">
                    <button
                      onClick={handleSubmit}
                      disabled={!canSubmit}
                      className={cn(
                        'w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-sm font-black transition-all shadow-lg active:scale-[0.99]',
                        !canSubmit
                          ? 'bg-slate-200 text-slate-400 shadow-none'
                          : type === 'pengeluaran'
                            ? 'bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-rose-200'
                            : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-white shadow-emerald-200',
                      )}
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={16} className="animate-spin" /> {tr('Menyimpan…')}
                        </>
                      ) : (
                        <>
                          <Check size={16} />{' '}
                          {type === 'pengeluaran' ? tr('Simpan Pengeluaran') : tr('Simpan Pemasukan')}
                          {amountNumber > 0 ? ` ${selectedAccount?.currency ?? ''} ${groupDigits(amount)}` : ''}
                        </>
                      )}
                    </button>
                    {!canSubmit && amountNumber > 0 && !category && (
                      <p className="mt-2 text-center fs-11 font-bold text-slate-400">{tr('Pilih kategori dulu')}</p>
                    )}
                  </div>
                </div>

                <InputCepatInstall />
              </div>
            </div>
          </div>
        </div>

        <BottomSheet isOpen={pilihBahasa} onClose={() => setPilihBahasa(false)} title={tr('Bahasa')}>
          <PilihBahasa onPilih={() => setPilihBahasa(false)} />
        </BottomSheet>

        <UndoToast item={undoItem} onUndo={(item) => quickTxService.undo(item.id)} onDone={() => setUndoItem(null)} />

        {/* Popup notifikasi hasil simpan — menggantikan banner inline supaya
          lebih kelihatan di layar kecil dan tidak mendorong-dorong layout. */}
        <AnimatePresence>
          {feedback && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-5 pointer-events-none">
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 24, scale: 0.95 }}
                transition={{ type: 'spring', duration: 0.4, bounce: 0.35 }}
                className="relative pointer-events-auto w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 flex flex-col items-center text-center gap-3"
              >
                <div
                  className={cn(
                    'w-14 h-14 rounded-full flex items-center justify-center shrink-0',
                    feedback.ok ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600',
                  )}
                >
                  {feedback.ok ? <Check size={26} /> : <AlertTriangle size={24} />}
                </div>
                <div>
                  <p className="text-sm font-black text-slate-900">
                    {feedback.ok ? tr('Tersimpan!') : tr('Gagal Menyimpan')}
                  </p>
                  <p className="text-xs font-medium text-slate-400 mt-1">{feedback.msg}</p>
                </div>
                <button
                  onClick={() => setFeedback(null)}
                  className="absolute top-4 right-4 p-1.5 rounded-full text-slate-300 hover:bg-slate-50 hover:text-slate-500 transition-colors"
                >
                  <X size={16} />
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Rincian transaksi hari ini — daftar ini dihitung dari sumber data yang
          SAMA dengan kartu total di atas (todayTransactions), jadi angka total
          dan daftarnya dijamin selalu cocok. */}
        <Modal
          isOpen={showTodayList}
          onClose={() => setShowTodayList(false)}
          title={type === 'pengeluaran' ? tr('Pengeluaran Hari Ini') : tr('Pemasukan Hari Ini')}
          maxWidth="max-w-md"
        >
          {(() => {
            const list = type === 'pengeluaran' ? todayTransactions.pengeluaran : todayTransactions.pemasukan;
            if (list.length === 0) {
              return (
                <p className="text-sm font-medium text-slate-400 text-center py-6">
                  {type === 'pengeluaran' ? tr('Belum ada pengeluaran hari ini.') : tr('Belum ada pemasukan hari ini.')}
                </p>
              );
            }
            return (
              <div className="space-y-2">
                {list.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">
                        {kat(t.subCategory || t.category || '-')}
                      </p>
                      <p className="fs-10 font-bold text-slate-400 mt-0.5">
                        {formatTime(new Date(t.createdAt))} · {getAccountName(t.accountId)}
                        {t.note ? ` · ${t.note}` : ''}
                      </p>
                    </div>
                    <p
                      className={cn(
                        'text-sm font-black shrink-0',
                        type === 'pengeluaran' ? 'text-rose-600' : 'text-emerald-700',
                      )}
                    >
                      {type === 'pengeluaran' ? '-' : '+'} {formatBalance(t.amount, t.currency || 'IDR')}
                    </p>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-3 mt-1 border-t border-slate-100">
                  <span className="text-xs font-black text-slate-500">{tr('Total')}</span>
                  <span
                    className={cn('text-sm font-black', type === 'pengeluaran' ? 'text-rose-600' : 'text-emerald-700')}
                  >
                    {formatRp(type === 'pengeluaran' ? todayTotals.pengeluaran : todayTotals.pemasukan)}
                  </span>
                </div>
              </div>
            );
          })()}
        </Modal>
      </div>
    </>
  );
}

'use client';

import { LogoUsaha } from '@/components/usahaku/LogoUsaha';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Globe,
  ArrowDownLeft,
  ArrowUpRight,
  Calculator,
  ChevronRight,
  KeyRound,
  LayoutGrid,
  Loader2,
  LogOut,
  MessageCircle,
  IdCard,
  NotebookPen,
  Users,
  Package,
  ReceiptText,
  Store,
  Wallet,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { teksSelisih } from '@/components/usahaku/TutupKasir';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { staffService, staffStockService, type StaffMe, type StaffSale, type StaffTagihan, type TagihanLoan } from '@/lib/services/staffService';
import { kindOf } from '@/lib/usaha/jenis';
import { hitungDenda, statusPinjaman } from '@/lib/usaha/pinjaman';
import { setLoanApiRoot, type Borrower, type Loan } from '@/lib/services/shopLoanService';
import { KartuPinjaman } from '@/components/usahaku/KartuPinjaman';
import { DendaIsian } from '@/components/usahaku/Denda';
import { IngatkanUrut } from '@/components/usahaku/IngatkanUrut';
import { BarisTagihan, EMAS, Inisial, KartuPegang, KepalaTagihan, Kosong, NAVY_BG, PanelUtama } from '@/components/usahaku/PinjamanUi';
import type { ShopBook } from '@/lib/services/shopBookService';
import { PinjamanView, type PinjamanTab } from '@/components/usahaku/PinjamanView';
import { PetugasCtx } from '@/components/usahaku/petugas';
import { ExpenseForm } from '@/components/ladang/ExpenseForm';
import { StockView } from '@/components/ladang/StockView';
import { fmtQty, isLow, type StockData, type StockMaterial } from '@/lib/services/stockService';
import type { Shop, ShopProduct } from '@/lib/services/shopService';
import { Catalog, Struk, lineKey, type Line } from '@/components/ladang/KasirView';
import { CustomKasirFrame } from '@/components/ladang/CustomKasirFrame';
import { KASIR_THEME } from '@/components/ladang/kasirTheme';
import { fieldCls, labelCls } from '@/components/ladang/UsahaView';
import { cn, formatIDR } from '@/lib/utils';
import { useTeks, type AlatTeks, type Teks } from '@/lib/bahasa/teks';
import { DAFTAR_BAHASA } from '@/lib/bahasaDepan';
import { usePendek } from '@/lib/usaha/pendek';
import { PilihBahasa } from '@/components/settings/PilihBahasa';
import { Tebal } from '@/components/peta/Tebal';

// Halaman akun TIM — /tim. Terpisah dari akun pemilik: login username "toko-nama",
// lalu hanya: Ringkas (penjualan & biaya hari ini), Kasir (usaha yang diberikan:
// jual, catat pengeluaran) dan Stok (lihat, tambah bahan, masuk/pakai/hitung, beli).
// Tanpa saldo, rekening (selain nama tujuan yang dikunci pemilik), transaksi lain,
// Tagih, atau Jual barang. Semua yang dicatat tim bertanda "oleh <nama>".
// Jabatan Penagih (3.40): hanya Tagihan — daftar angsuran usaha pinjaman yang diberikan, terima angsuran
// ke kas usaha yang ditentukan pemilik. Tanpa alamat, KTP, atau jaminan.
// Jabatan Petugas (3.41): tampilan pinjaman yang sama dengan pemilik (Tagihan · Pinjaman · Anggota) lewat
// /api/staff/shops/:id/pinjaman — cairkan pinjaman, hapus, geser jadwal, jaminan, kas & laporan tetap khusus pemilik.
// Usaha pinjaman tidak pernah tampil di Kasir/Stok.

type Tab = 'ringkas' | 'kasir' | 'stok' | 'tagih' | 'p-tagihan' | 'p-pinjaman' | 'p-peminjam';
const isLoanShop = (s: Shop) => kindOf(s.kind)?.id === 'pinjaman';
const noteText = (n: string | null) => (n ?? '').replace(/^\[[^\]]*\]\s*/, '') || 'Penjualan';
const isCost = (t: StaffSale) => t.type === 'pengeluaran';
const sumOf = (list: StaffSale[]) => list.reduce((a, t) => a + Number(t.amount || 0), 0);
const themeHeader = (s: Shop) => (KASIR_THEME[s.style.theme] ?? KASIR_THEME.ungu).header;
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '?';
const card = 'rounded-[26px] bg-white ring-1 ring-slate-100';
const JABATAN: Record<string, Teks> = { kasir: 'Kasir', petugas: 'Petugas', penagih: 'Penagih' };
const MENU_PETUGAS = [
  ['p-tagihan', 'Tagihan', ReceiptText],
  ['p-pinjaman', 'Pinjaman', NotebookPen],
  ['p-peminjam', 'Anggota', Users],
] as const;
const MENU_KASIR = [
  ['ringkas', 'Ringkas', LayoutGrid],
  ['kasir', 'Kasir', Store],
  ['stok', 'Stok', Package],
] as const;

/** Nama menu di bahasa lain: beberapa kata pendeknya sudah berarti lain di kamus. */
const NAMA_LAIN: Partial<Record<Tab, Teks>> = { ringkas: 'Ringkasan', 'p-tagihan': 'Perlu ditagih' };
const namaMenu = (id: Tab, label: Teks, { b, tr }: AlatTeks) => (b === 'id' ? label : tr(NAMA_LAIN[id] ?? label));

/** Menu aplikasi Tim: bilah bawah di HP/tablet, tab di kepala halaman pada layar lebar. */
function Menu({ items, tab, go, low, bawah }: { items: typeof MENU_PETUGAS | typeof MENU_KASIR; tab: Tab; go: (t: Tab) => void; low: number; bawah?: boolean }) {
  const teks = useTeks();
  const { tr } = teks;
  return (
    <nav
      aria-label={tr('Menu tim')}
      className={
        bawah
          ? 'fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden'
          : 'hidden rounded-2xl bg-slate-100 p-1 lg:flex'
      }
    >
      <ul className={bawah ? 'mx-auto flex max-w-lg px-2 py-1.5' : 'flex gap-1'}>
        {items.map(([id, nama, Icon]) => {
          const label = namaMenu(id, nama, teks);
          const on = tab === id;
          const n = id === 'stok' ? low : 0;
          return (
            <li key={id} className={bawah ? 'min-w-0 flex-1' : undefined}>
              <button
                type="button"
                onClick={() => go(id)}
                aria-label={n > 0 ? tr('{a}, {n} hampir habis', { a: label, n }) : label}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  bawah ? 'flex w-full flex-col items-center gap-0.5 rounded-xl py-1.5 fs-11 font-bold' : 'flex h-10 items-center gap-2 rounded-xl px-4 fs-13 font-bold',
                  on ? (bawah ? 'text-emerald-700' : 'bg-white text-slate-900 shadow-sm') : 'text-slate-600 hover:text-slate-900',
                )}
              >
                <span className="relative">
                  <Icon size={bawah ? 22 : 17} strokeWidth={on ? 2.3 : 1.9} />
                  {n > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-amber-400 px-1 text-center fs-10 font-extrabold tabular-nums text-slate-900">{n}</span>
                  )}
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function TodayList({ list, title, empty }: { list: StaffSale[]; title: string; empty?: string }) {
  const { tr, trBebas } = useTeks();
  if (!list.length) return empty ? <p className={cn(card, 'p-5 text-center fs-13 text-slate-400')}>{empty}</p> : null;
  return (
    <section className={cn(card, 'px-4 pb-2 pt-4 md:px-5')}>
      <h2 className="fs-15 font-extrabold text-slate-900">{title}</h2>
      <ul className="mt-1 divide-y divide-slate-100">
        {list.slice(0, 30).map((t) => {
          const cost = isCost(t);
          const [teks, oleh] = noteText(t.note).split(/ · oleh (?=[^·]*$)/);
          return (
            <li key={t.id} className="flex items-center gap-3 py-3">
              <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', cost ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-700')}>
                {cost ? <ArrowUpRight size={17} /> : <ArrowDownLeft size={17} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate fs-14 font-semibold text-slate-800">{trBebas(teks)}</span>
                <span className="block truncate fs-12 text-slate-500">{[cost ? tr('Biaya') : tr('Penjualan'), oleh ? tr('oleh {a}', { a: oleh }) : ''].filter(Boolean).join(' · ')}</span>
              </span>
              <span className={cn('shrink-0 fs-14 font-extrabold tabular-nums', cost ? 'text-rose-600' : 'text-emerald-700')}>
                {cost ? '−' : '+'}
                {formatIDR(Number(t.amount || 0))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ShopChips({
  shops,
  value,
  onChange,
  lowBy,
}: {
  shops: Shop[];
  value: string;
  onChange: (id: string) => void;
  lowBy: Record<string, number>;
}) {
  if (shops.length < 2) return null;
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
      {shops.map((s) => {
        const on = s.id === value;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onChange(s.id)}
            aria-pressed={on}
            className={cn(
              'web-keep flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 fs-13 font-bold transition-all',
              on ? cn(themeHeader(s), 'text-white shadow-md') : 'bg-white text-slate-600 ring-1 ring-slate-200',
            )}
          >
            <LogoUsaha src={s.style.logoUrl} alt="" fallback={s.emoji || '🏪'} className="h-7 w-7 rounded-full fs-14" />
            {s.name}
            {lowBy[s.id] > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 fs-10 font-extrabold text-slate-900">
                {lowBy[s.id]}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Akun tim tidak punya halaman Pengaturan, jadi pilihan bahasanya ada di layar masuk dan di bawah tiap halaman. */
function TombolBahasa({ className }: { className?: string }) {
  const { b, tr } = useTeks();
  const [buka, setBuka] = useState(false);
  return (
    <div className={cn('flex justify-center', className)}>
      <button
        type="button"
        onClick={() => setBuka(true)}
        aria-label={tr('Bahasa')}
        className="flex h-10 items-center gap-2 rounded-xl px-4 fs-13 font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
      >
        <Globe size={16} /> {DAFTAR_BAHASA.find((x) => x.kode === b)?.nama}
      </button>
      <BottomSheet isOpen={buka} onClose={() => setBuka(false)} title={tr('Bahasa')}>
        <PilihBahasa onPilih={() => setBuka(false)} />
      </BottomSheet>
    </div>
  );
}

export function StaffApp() {
  const { b, tr, trBebas, tgl } = useTeks();
  const [me, setMe] = useState<(StaffMe & { hiddenLoanShops?: boolean }) | null>(null);
  const [state, setState] = useState<'loading' | 'login' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('kasir');
  const [shopId, setShopId] = useState('');
  const [pw, setPw] = useState(false);
  const [flash, setFlash] = useState('');
  const say = (m: string) => {
    setFlash(m);
    window.setTimeout(() => setFlash(''), 3500);
  };

  const load = useCallback(async () => {
    try {
      const r = await staffService.me();
      const role = r.staff.role;
      const loanRole = role === 'penagih' || role === 'petugas';
      const list = r.shops.filter((s) => (loanRole ? isLoanShop(s) : !isLoanShop(s)));
      if (role === 'petugas') setLoanApiRoot('/api/staff/shops');
      setMe({ ...r, shops: list, hiddenLoanShops: !loanRole && list.length < r.shops.length });
      setState('ready');
      setTab((t) => (role === 'penagih' ? 'tagih' : role === 'petugas' ? (t.startsWith('p-') ? t : 'p-tagihan') : t === 'tagih' || t.startsWith('p-') ? 'kasir' : t));
      setShopId((cur) => (list.some((s) => s.id === cur) ? cur : (list[0]?.id ?? '')));
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      if (/Unauthorized/i.test(m)) setState('login');
      else {
        setError(m || 'Gagal memuat.');
        setState('error');
      }
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat sesi tim sekali saat halaman dibuka
    void load();
  }, [load]);

  if (state === 'loading')
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-slate-400" />
      </div>
    );
  if (state === 'login') return <StaffLogin onDone={load} />;
  if (state === 'error' || !me)
    return <div className="mx-auto max-w-sm p-8 text-center fs-14 text-rose-600">{trBebas(error)}</div>;

  const shop = me.shops.find((s) => s.id === shopId) ?? null;
  const logout = async () => {
    await staffService.logout().catch(() => undefined);
    setMe(null);
    setShopId('');
    setState('login');
  };
  const lowBy: Record<string, number> = {};
  for (const m of me.materials ?? []) if (isLow(m)) lowBy[m.shop_id] = (lowBy[m.shop_id] ?? 0) + 1;
  const lowAll = Object.values(lowBy).reduce((a, b) => a + b, 0);
  const today = tgl(new Date(), { weekday: 'long', day: 'numeric', month: 'long' });
  const keluar = b === 'id' ? 'Keluar' : tr('Keluar dari akun');
  const go = (t: Tab, id?: string) => {
    if (id) setShopId(id);
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  const menu = me.staff.role === 'penagih' || me.shops.length === 0 ? null : me.staff.role === 'petugas' ? MENU_PETUGAS : MENU_KASIR;

  return (
    <div className="min-h-screen">
      {flash && (
        <div
          role="status"
          className="fixed inset-x-4 top-4 z-[95] mx-auto max-w-sm rounded-2xl bg-slate-900 px-4 py-3 text-center fs-13 font-semibold text-white shadow-lg"
        >
          {trBebas(flash)}
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:px-8">
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl fs-15 font-extrabold text-white" style={{ background: NAVY_BG }}>
            {initials(me.staff.name)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate fs-16 font-extrabold text-slate-900">{tr('Halo, {a}', { a: me.staff.name })}</h1>
            <p className="truncate fs-12 text-slate-500">
              <b className="font-bold text-slate-700">{tr(JABATAN[me.staff.role] ?? 'Kasir')}</b> · {today}
              {me.owner ? ` · ${tr('tim {a}', { a: me.owner })}` : ''}
            </p>
          </div>
          {menu && <Menu items={menu} tab={tab} go={go} low={lowAll} />}
          <button
            type="button"
            onClick={() => setPw(true)}
            aria-label={tr('Ganti sandi')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
          >
            <KeyRound size={17} />
          </button>
          <button
            type="button"
            onClick={logout}
            aria-label={keluar}
            className="flex h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl fs-13 font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 sm:px-3"
          >
            <LogOut size={17} /> <span className="hidden sm:inline">{keluar}</span>
          </button>
        </div>
      </header>

      <main className={cn('mx-auto max-w-6xl px-4 pt-4 md:px-8 md:pt-6 lg:pb-16', tab === 'kasir' ? 'pb-48' : 'pb-28')}>
      {me.shops.length === 0 ? (
        <div className={cn(card, 'p-8 text-center')}>
          <Store size={28} className="mx-auto text-slate-300" />
          <p className="mt-2 fs-15 font-bold text-slate-900">{tr('Belum ada usaha untukmu')}</p>
          <p className="mt-1 fs-13 text-slate-500">
            {me.hiddenLoanShops
              ? tr('Usaha pinjaman tidak punya kasir atau stok. Minta pemilik mengubah jabatanmu jadi Petugas atau Penagih di Usahaku › Tim.')
              : me.staff.role === 'kasir'
                ? tr('Minta pemilik usaha memberi akses di Usahaku › Tim.')
                : tr('Jabatanmu khusus usaha pinjaman. Minta pemilik mencentang usaha pinjamannya di Usahaku › Tim.')}
          </p>
        </div>
      ) : me.staff.role === 'petugas' ? (
        <div className="space-y-4">
          {me.shops.length > 1 && <ShopChips shops={me.shops} value={shopId} onChange={setShopId} lowBy={{}} />}
          {shop && (
            <PetugasCtx.Provider value={{ kasName: me.kasNames[shop.id] ?? null }}>
              <PinjamanView
                key={shop.id}
                shop={shop}
                book={{ accounts: [], range: { from: me.date, to: me.date } } as unknown as ShopBook}
                variant="app"
                view={tab.slice(2) as PinjamanTab}
                onNav={(v) => v !== 'kas' && v !== 'ringkasan' && go(`p-${v}` as Tab)}
                onToast={say}
              />
            </PetugasCtx.Provider>
          )}
        </div>
      ) : me.staff.role === 'penagih' ? (
        <div className="space-y-4">
          {me.shops.length > 1 && <ShopChips shops={me.shops} value={shopId} onChange={setShopId} lowBy={{}} />}
          {shop && <StaffTagih key={shop.id} shop={shop} say={say} />}
        </div>
      ) : (
        <div className="space-y-4">
          {tab !== 'ringkas' && <ShopChips shops={me.shops} value={shopId} onChange={setShopId} lowBy={lowBy} />}
          {tab === 'ringkas' && <StaffRingkas me={me} lowBy={lowBy} go={go} />}
          {tab === 'kasir' && shop && (
            <StaffKasir
              key={shop.id}
              shop={shop}
              me={me}
              low={lowBy[shop.id] ?? 0}
              onStock={() => go('stok')}
              onSold={(m) => {
                say(m);
                void load();
              }}
              say={say}
            />
          )}
          {tab === 'stok' && shop && <StaffStock key={shop.id} shop={shop} me={me} say={say} onChanged={load} />}
        </div>
      )}

      <TombolBahasa className="mt-8" />
      </main>
      {menu && <Menu items={menu} tab={tab} go={go} low={lowAll} bawah />}

      <Modal isOpen={pw} onClose={() => setPw(false)} title={tr('Ganti sandi')} maxWidth="max-w-sm">
        <ChangePassword
          onDone={(m) => {
            setPw(false);
            say(m);
          }}
        />
      </Modal>
    </div>
  );
}

function StaffLogin({ onDone }: { onDone: () => void }) {
  const { b, tr, trBebas } = useTeks();
  const masuk = b === 'id' ? 'Masuk' : tr('Masuk ke akun');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await staffService.login(username, password);
      onDone();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Gagal masuk.');
      setBusy(false);
    }
  };
  return (
    <div className="flex min-h-screen flex-col bg-white lg:grid lg:grid-cols-2">
      <div className="relative overflow-hidden px-6 pb-16 pt-[calc(env(safe-area-inset-top)+56px)] text-white lg:flex lg:flex-col lg:justify-center lg:px-16 lg:py-16" style={{ background: NAVY_BG }}>
        {/* Pita emas, sama dengan kepala Kartu Pinjaman */}
        <span aria-hidden className="absolute -right-14 top-0 h-full w-20 -skew-x-[24deg] lg:-right-20 lg:w-36" style={{ background: EMAS }} />
        <div className="relative pr-12">
          {/* eslint-disable-next-line @next/next/no-img-element -- ikon statis kecil */}
          <img src="/images/ikon/tim-192.png" alt="" width={64} height={64} className="h-16 w-16 rounded-[18px] ring-1 ring-white/20 lg:h-20 lg:w-20" />
          <h1 className="mt-5 fsh-28 font-extrabold leading-tight tracking-tight lg:fsh-38">Leosiqra Tim</h1>
          <p className="mt-1 max-w-sm fs-14 text-white/80 lg:fs-16">{tr('Tempat kasir, petugas, dan penagih mencatat kerjaan hari ini.')}</p>
        </div>
      </div>
      <div className="relative -mt-7 flex flex-1 justify-center rounded-t-[28px] bg-white px-6 pb-10 pt-8 lg:mt-0 lg:items-center lg:rounded-none lg:p-16">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <div>
            <h2 className="fsh-22 font-extrabold tracking-tight text-slate-900">{masuk}</h2>
            <p className="fs-13 text-slate-500">{tr('Pakai username dan sandi dari pemilik usaha.')}</p>
          </div>
          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600">
              {trBebas(error)}
            </p>
          )}
          <label className="block">
            <span className={labelCls}>{tr('Username')}</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              placeholder={tr('mis. cxa-rina')}
              className={fieldCls}
            />
          </label>
          <label className="block">
            <span className={labelCls}>{tr('Sandi')}</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={fieldCls} />
          </label>
          <button
            type="submit"
            disabled={busy || !username.trim() || !password}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 fs-15 font-bold text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500"
          >
            {busy && <Loader2 size={16} className="animate-spin" />} {masuk}
          </button>
          <p className="fs-13 text-slate-500">
            {tr('Pemilik usaha? Masuk di')}{' '}
            <a href="/auth/login" className="font-bold text-emerald-700">
              {tr('halaman login biasa')}
            </a>
            {b === 'zh' ? '。' : '.'}
          </p>
          <TombolBahasa className="pt-2" />
        </form>
      </div>
    </div>
  );
}

function ChangePassword({ onDone }: { onDone: (m: string) => void }) {
  const { tr, trBebas } = useTeks();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await staffService.changePassword(cur, next);
      onDone('Sandi diganti.');
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal.');
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="fs-12 font-semibold text-rose-600">
          {trBebas(error)}
        </p>
      )}
      <label className="block">
        <span className={labelCls}>{tr('Sandi lama')}</span>
        <input type="password" value={cur} onChange={(e) => setCur(e.target.value)} className={fieldCls} />
      </label>
      <label className="block">
        <span className={labelCls}>{tr('Sandi baru (min 8)')}</span>
        <input type="password" value={next} onChange={(e) => setNext(e.target.value)} className={fieldCls} />
      </label>
      <button
        type="button"
        onClick={save}
        disabled={busy || !cur || next.length < 8}
        className="h-12 w-full rounded-xl bg-emerald-600 fs-14 font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
      >
        {tr('Simpan')}
      </button>
    </div>
  );
}

function StaffRingkas({
  me,
  lowBy,
  go,
}: {
  me: StaffMe;
  lowBy: Record<string, number>;
  go: (t: Tab, id?: string) => void;
}) {
  const { tr } = useTeks();
  const short = usePendek();
  const sales = me.today.filter((t) => !isCost(t));
  const costs = me.today.filter(isCost);
  const mine = sales.filter((t) => (t.note ?? '').endsWith(` · oleh ${me.staff.name}`));
  const low = (me.materials ?? []).filter(isLow);
  return (
    <section className="space-y-4">
      <PanelUtama className="p-5 pb-6 md:p-6 md:pb-7">
        <p className="fs-13 font-semibold text-white/75">{tr('Penjualan hari ini, semua kasir')}</p>
        <p className="mt-1 fsh-32 font-extrabold leading-none tracking-tight tabular-nums md:fsh-38">{formatIDR(sumOf(sales))}</p>
        <dl className="mt-5 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-3">
          {[
            [tr('Transaksi'), String(sales.length)],
            [tr('Oleh kamu'), short(sumOf(mine))],
            [tr('Biaya'), short(-sumOf(costs))],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0 px-3 first:pl-0">
              <dt className="fs-12 text-white/75">{k}</dt>
              <dd className="break-words fs-16 font-extrabold tabular-nums tracking-tight">{v}</dd>
            </div>
          ))}
        </dl>
      </PanelUtama>

      {low.length > 0 && (
        <button
          type="button"
          onClick={() => go('stok', low[0].shop_id)}
          className="flex w-full items-center gap-3 rounded-[22px] bg-amber-50 px-4 py-3.5 text-left ring-1 ring-amber-100"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-400/90 text-slate-900">
            <AlertTriangle size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block fs-14 font-extrabold text-amber-900">{tr('{n} stok hampir habis', { n: low.length })}</span>
            <span className="block truncate fs-12 text-amber-800">
              {low.map((m) => `${m.name} (${fmtQty(m.stock)} ${m.unit})`).join(', ')}
            </span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-amber-700" />
        </button>
      )}

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {me.shops.map((s) => {
          const list = sales.filter((t) => t.shop_id === s.id);
          const c = sumOf(costs.filter((t) => t.shop_id === s.id));
          return (
            <li key={s.id} className={cn(card, 'overflow-hidden')}>
              <div className="flex items-center gap-3 px-4 pb-1 pt-4">
                <LogoUsaha src={s.style.logoUrl} alt={tr('Logo {a}', { a: s.name })} fallback={s.emoji || '🏪'} className="h-12 w-12 rounded-2xl fsh-22" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate fs-16 font-extrabold text-slate-900">{s.name}</span>
                  <span className="block fs-12 text-slate-500">{tr('{n} produk', { n: s.products.length })}</span>
                </span>
                <button
                  type="button"
                  onClick={() => go('kasir', s.id)}
                  className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 fs-13 font-bold text-white hover:bg-emerald-700"
                >
                  <Store size={15} /> {tr('Buka kasir')}
                </button>
              </div>
              <div className="grid grid-cols-3 divide-x divide-slate-100 py-3">
                {[
                  [tr('Hari ini'), short(sumOf(list)), ''],
                  [tr('Transaksi'), String(list.length), ''],
                  [tr('Biaya'), short(-c), c ? 'text-rose-600' : ''],
                ].map(([k, v, cls]) => (
                  <span key={k} className="min-w-0 px-2 text-center">
                    <span className="block truncate fs-12 text-slate-500">{k}</span>
                    <span className={cn('block truncate fs-15 font-extrabold tabular-nums text-slate-900', cls)}>
                      {v}
                    </span>
                  </span>
                ))}
              </div>
              {(lowBy[s.id] ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => go('stok', s.id)}
                  className="flex w-full items-center justify-between border-t border-slate-100 px-4 py-2.5 fs-12 font-bold text-amber-700 hover:bg-amber-50/60"
                >
                  <span className="flex items-center gap-1.5">
                    <Package size={14} /> {tr('{n} stok hampir habis', { n: lowBy[s.id] })}
                  </span>
                  <ChevronRight size={14} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <TodayList list={me.today} title={tr('Transaksi hari ini')} empty={tr('Belum ada transaksi hari ini.')} />
    </section>
  );
}

function StaffKasir({
  shop,
  me,
  low,
  onStock,
  onSold,
  say,
}: {
  shop: Shop;
  me: StaffMe;
  low: number;
  onStock: () => void;
  onSold: (m: string) => void;
  say: (m: string) => void;
}) {
  const { b, tr } = useTeks();
  const short = usePendek();
  const [lines, setLines] = useState<Line[]>([]);
  const [sheet, setSheet] = useState(false);
  const [spending, setSpending] = useState(false);
  const [closing, setClosing] = useState(false);
  const bisaTutup = Boolean(me.kasNames[shop.id]);
  const add = (p: ShopProduct) =>
    setLines((l) => {
      const k = lineKey(p);
      return l.some((x) => x.key === k)
        ? l.map((x) => (x.key === k ? { ...x, qty: Math.min(9999, x.qty + 1) } : x))
        : [...l, { key: k, name: p.name, group: p.group, price: p.price, qty: 1 }];
    });
  const setQty = (k: string, q: number) =>
    setLines((l) =>
      q < 1 ? l.filter((x) => x.key !== k) : l.map((x) => (x.key === k ? { ...x, qty: Math.min(9999, q) } : x)),
    );
  const sum = lines.reduce((s, x) => s + x.price * x.qty, 0);
  const count = lines.reduce((s, x) => s + x.qty, 0);
  const todayShop = me.today.filter((t) => t.shop_id === shop.id);
  const todaySales = todayShop.filter((t) => !isCost(t));
  const todayCost = sumOf(todayShop.filter(isCost));
  const mine = todaySales.filter((t) => (t.note ?? '').endsWith(` · oleh ${me.staff.name}`));
  const materials = (me.materials ?? []).filter((m) => m.shop_id === shop.id);
  const custom = shop.style.mode === 'bebas' && shop.style.customHtml.trim().length > 0;
  const cart: Record<number, number> = {};
  shop.products.forEach((p, i) => {
    const q = lines.find((l) => l.key === lineKey(p))?.qty;
    if (q) cart[i] = q;
  });
  const staffProps = {
    accountName: me.account,
    sell: (input: Parameters<typeof staffService.sale>[1]) => staffService.sale(shop.id, input),
  };
  const struk = (inSheet: boolean) => (
    <Struk
      key={`${shop.id}-${inSheet}`}
      shop={shop}
      lines={lines}
      sum={sum}
      onAdd={add}
      setQty={setQty}
      clear={() => setLines([])}
      // Selain dua pesan salin struk, semuanya berarti penjualan baru tercatat (teksnya ikut bahasa, jadi tidak dicek dari katanya).
      onDone={(m) => (/^(Struk tersalin|Tidak bisa menyalin)/.test(m) ? say(m) : onSold(m))}
      inSheet={inSheet}
      onNew={() => setSheet(false)}
      staff={staffProps}
    />
  );
  const actBtn =
    'relative flex min-w-0 items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 py-2 fs-12 font-bold hover:bg-white/20';

  return (
    <div className="space-y-4">
      <section className={cn('web-keep rounded-[28px] p-4 text-white md:p-5', themeHeader(shop))}>
        <div className="flex items-center gap-3">
          <LogoUsaha src={shop.style.logoUrl} alt={tr('Logo {a}', { a: shop.name })} fallback={shop.emoji || '🏪'} className="h-12 w-12 rounded-2xl fsh-26" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 fs-11 font-bold uppercase tracking-wider text-white/50">
              <Store size={12} /> {tr('Kasir')}
            </p>
            <h1 className="truncate fsh-20 font-extrabold leading-tight md:fsh-24">{shop.name}</h1>
            {shop.style.greeting && <p className="truncate fs-12 text-white/70">{shop.style.greeting}</p>}
          </div>
          <div className="hidden shrink-0 gap-1.5 sm:flex">
            <button type="button" onClick={() => setSpending(true)} className={actBtn}>
              <Wallet size={15} /> {tr('Biaya')}
            </button>
            {bisaTutup && (
              <button type="button" onClick={() => setClosing(true)} className={actBtn}>
                <Calculator size={15} /> {tr('Tutup kasir')}
              </button>
            )}
            <button type="button" onClick={onStock} className={actBtn}>
              <Package size={15} /> {tr('Stok')}
              {low > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 fs-10 font-extrabold text-slate-900">{low}</span>
              )}
            </button>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:hidden">
          <button type="button" onClick={() => setSpending(true)} className={cn(actBtn, 'rounded-2xl py-2.5')}>
            <Wallet size={15} /> {tr('Catat biaya')}
          </button>
          <button type="button" onClick={onStock} className={cn(actBtn, 'rounded-2xl py-2.5')}>
            <Package size={15} /> {tr('Stok')}
            {low > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 fs-10 font-extrabold text-slate-900">{low}</span>
            )}
          </button>
          {bisaTutup && (
            <button type="button" onClick={() => setClosing(true)} className={cn(actBtn, 'col-span-2 rounded-2xl py-2.5')}>
              <Calculator size={15} /> {tr('Tutup kasir')}
            </button>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 min-[380px]:grid-cols-3">
          {[
            [tr('Omzet hari ini'), short(sumOf(todaySales))],
            [tr('Oleh kamu'), short(sumOf(mine))],
            [tr('Biaya hari ini'), short(-todayCost)],
          ].map(([k, v]) => (
            <div
              key={k}
              className="min-w-0 rounded-2xl last:col-span-2 min-[380px]:last:col-span-1 bg-white/[0.07] px-2.5 py-2.5 ring-1 ring-white/10 min-[380px]:px-3"
            >
              <p className={cn('fs-10 text-white/55 min-[380px]:fs-11', b === 'id' ? 'truncate' : 'leading-tight')}>{k}</p>
              <p className="truncate fs-14 font-extrabold tabular-nums tracking-tight min-[380px]:fs-16">{v}</p>
            </div>
          ))}
        </div>
      </section>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_360px]">
        {custom ? (
          <CustomKasirFrame
            shop={shop}
            products={shop.products}
            cart={cart}
            onAdd={(i) => add(shop.products[i])}
            onRemove={(i) => {
              const k = lineKey(shop.products[i]);
              const q = lines.find((l) => l.key === k)?.qty ?? 0;
              if (q) setQty(k, q - 1);
            }}
            onCheckout={() => setSheet(true)}
          />
        ) : (
          <Catalog products={shop.products} style={shop.style} lines={lines} onAdd={add} />
        )}
        <aside aria-label={tr('Struk')} className="hidden lg:sticky lg:top-24 lg:block">
          {struk(false)}
        </aside>
      </div>
      <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+72px)] z-40 mx-auto max-w-md lg:hidden">
        <button
          type="button"
          onClick={() => setSheet(true)}
          className={cn(
            'flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-white shadow-xl',
            count ? 'bg-emerald-600' : 'bg-slate-900',
          )}
        >
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <ReceiptText size={18} />
            {count > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 fs-11 font-extrabold text-emerald-700">
                {count}
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block fs-11 text-white/70">{count ? tr('{n} item di struk', { n: count }) : tr('Struk kosong')}</span>
            <span className="block fs-16 font-extrabold tabular-nums">
              {count ? formatIDR(sum) : tr('Ketuk produk untuk mulai')}
            </span>
          </span>
          {count > 0 && (
            <span className="shrink-0 rounded-full bg-white px-3.5 py-2 fs-13 font-extrabold text-emerald-700">
              {tr('Bayar')}
            </span>
          )}
        </button>
      </div>
      <BottomSheet isOpen={sheet} onClose={() => setSheet(false)} title={tr('Struk')}>
        <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">{struk(true)}</div>
      </BottomSheet>
      <BottomSheet isOpen={spending} onClose={() => setSpending(false)} title={tr('Catat pengeluaran')}>
        <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
          <ExpenseForm
            key={String(spending)}
            shop={shop}
            materials={materials}
            locked={{ accountName: me.account }}
            onSave={(input) => staffService.expense(shop.id, input)}
              onNota={me.kasNames[shop.id] ? (id, foto) => staffService.nota(shop.id, id, foto) : undefined}
            onDone={(m) => {
              setSpending(false);
              onSold(m);
            }}
            onCancel={() => setSpending(false)}
          />
        </div>
      </BottomSheet>
      <BottomSheet isOpen={closing} onClose={() => setClosing(false)} title={tr('Tutup kasir')}>
        <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
          {closing && <TutupTim shopId={shop.id} onClose={() => setClosing(false)} />}
        </div>
      </BottomSheet>
      <TodayList list={todayShop} title={tr('Hari ini')} />
    </div>
  );
}

// Kasir menghitung laci tanpa melihat saldo yang seharusnya; hasilnya (pas/kurang/lebih) baru muncul setelah disimpan.
function TutupTim({ shopId, onClose }: { shopId: string; onClose: () => void }) {
  const teks = useTeks();
  const { tr, trBebas } = teks;
  const [info, setInfo] = useState<{ kas_name: string | null; alasan: string | null } | null>(null);
  const [counted, setCounted] = useState('');
  const [diff, setDiff] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  useEffect(() => {
    staffService
      .tutupInfo(shopId)
      .then(setInfo)
      .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat.'));
  }, [shopId]);
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      setDiff((await staffService.tutup(shopId, requestId, Number(counted))).diff);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal menyimpan.');
    }
    setBusy(false);
  };
  const btn = 'w-full rounded-full bg-emerald-600 py-3.5 fs-14 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50';
  if (diff !== null)
    return (
      <div className="space-y-4 text-center">
        <p className={cn('fsh-26 font-black tabular-nums', diff === 0 ? 'text-emerald-700' : diff < 0 ? 'text-rose-600' : 'text-amber-600')}>{teksSelisih(diff, teks)}</p>
        <p className="fs-13 text-slate-500">{tr('Hitunganmu tersimpan dan bisa dilihat pemilik usaha.')}</p>
        <button type="button" onClick={onClose} className={btn}>
          {tr('Selesai')}
        </button>
      </div>
    );
  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600">
          {trBebas(error)}
        </p>
      )}
      {!info ? (
        !error && <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
      ) : info.alasan ? (
        <p className="fs-14 leading-relaxed text-slate-600">{trBebas(info.alasan)}</p>
      ) : (
        <>
          <label className="block">
            <span className="mb-1 block fs-13 font-bold text-slate-700">{tr('Uang tunai di {a} sekarang', { a: info.kas_name ?? '' })}</span>
            <input
              value={counted === '' ? '' : Number(counted).toLocaleString('id-ID')}
              onChange={(e) => setCounted(e.target.value.replace(/\D/g, '').slice(0, 10))}
              inputMode="numeric"
              placeholder="Rp 0"
              className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-4 fsh-22 font-extrabold tabular-nums text-slate-900 outline-none focus:border-emerald-500"
            />
          </label>
          <p className="fs-12 text-slate-500">{tr('Hitung uang tunai saja. QRIS dan transfer tidak ikut.')}</p>
          <button type="button" onClick={save} disabled={busy || counted === ''} className={btn}>
            {busy ? tr('Menyimpan…') : tr('Simpan hitungan')}
          </button>
        </>
      )}
    </div>
  );
}

// Tab Stok (tim): data stok lewat /api/staff (tanpa harga beli). "Beli" → catat pengeluaran
// dengan bahan terpilih → uang keluar dari rekening kunci & stok masuk sekaligus.
function StaffStock({
  shop,
  me,
  say,
  onChanged,
}: {
  shop: Shop;
  me: StaffMe;
  say: (m: string) => void;
  onChanged: () => Promise<void>;
}) {
  const { tr, trBebas } = useTeks();
  const [data, setData] = useState<StockData | null>(null);
  const [buy, setBuy] = useState<StockMaterial | null>(null);
  const [loadError, setLoadError] = useState('');
  const reload = useCallback(async () => {
    try {
      setData(await staffStockService.get(shop.id));
      setLoadError('');
    } catch (e) {
      setData((p) => p ?? { materials: [], recipes: [], moves: [] });
      setLoadError(e instanceof Error && e.message ? e.message : 'Gagal memuat stok.');
    }
  }, [shop.id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat stok saat tab dibuka
    void reload();
  }, [reload]);
  const refresh = async () => {
    await reload();
    await onChanged();
  };
  const mats = (data?.materials ?? []).filter((m) => !m.archived_at);
  return (
    <section className="space-y-3">
      <div className={cn('web-keep flex items-center gap-3 rounded-[24px] px-4 py-3.5 text-white', themeHeader(shop))}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
          <Package size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="fs-11 font-bold uppercase tracking-wider text-white/55">{tr('Stok')}</p>
          <p className="truncate fs-18 font-extrabold">{shop.name}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="fs-11 text-white/55">{tr('Bahan / barang')}</p>
          <p className="fs-18 font-extrabold tabular-nums">{mats.length}</p>
        </div>
      </div>
      {loadError && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 fs-13 font-semibold text-rose-600">
          {trBebas(loadError)}
        </p>
      )}
      <p className="px-1 fs-12 text-slate-500">
        <Tebal
          teks={tr(
            'Catat bahan yang **dipakai**, **masuk**, atau **hitung fisik**. Beli pakai uang toko → tombol **Beli** di tiap bahan (pengeluaran & stok tercatat sekaligus). Semua tercatat atas namamu.',
          )}
        />
      </p>
      <div className={cn(card, 'p-3 md:p-4')}>
        <StockView
          shop={shop}
          data={data}
          reload={refresh}
          onToast={say}
          api={staffStockService}
          staff
          actor={me.staff.name}
          onBuy={(m) => setBuy(m)}
        />
      </div>
      <BottomSheet isOpen={Boolean(buy)} onClose={() => setBuy(null)} title={tr('Catat pengeluaran')}>
        <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
          {buy && (
            <ExpenseForm
              key={buy.id}
              shop={shop}
              materials={mats}
              initialMaterialId={buy.id}
              locked={{ accountName: me.account }}
              onSave={(input) => staffService.expense(shop.id, input)}
              onNota={me.kasNames[shop.id] ? (id, foto) => staffService.nota(shop.id, id, foto) : undefined}
              onDone={(m) => {
                setBuy(null);
                say(m);
                void refresh();
              }}
              onCancel={() => setBuy(null)}
            />
          )}
        </div>
      </BottomSheet>
    </section>
  );
}

const waLink = (wa: string | null, text: string) => {
  const n = (wa ?? '').replace(/\D/g, '').replace(/^0/, '62');
  return `https://wa.me/${n.length >= 9 ? n : ''}?text=${encodeURIComponent(text)}`;
};
const asLoan = (l: TagihanLoan): Loan => ({
  id: l.id,
  borrowerId: '',
  principal: l.principal,
  adminFee: l.adminFee,
  adminMode: l.adminMode,
  installment: l.installment,
  count: l.count,
  total: l.total,
  frequency: l.frequency,
  disbursedOn: l.disbursedOn,
  dueDates: l.dueDates,
  accountId: null,
  status: 'aktif',
  note: null,
  createdAt: '',
  closedAt: null,
  paid: l.paid,
  lastPaid: null,
  savings: l.savings,
  savingsPolicy: l.savingsPolicy,
  savingsUsed: l.savingsUsed,
  discount: l.discount,
  collateral: null,
});
// Kartu Pinjaman untuk penagih: nama, WA & nomor anggota saja (tanpa alamat).
const asBorrower = (l: TagihanLoan): Borrower => ({
  id: '',
  name: l.name,
  wa: l.wa,
  note: null,
  archived: false,
  memberNo: l.memberNo,
  address: null,
  job: null,
  registered: Boolean(l.memberNo),
  registeredAt: null,
  hasPhoto: false,
  hasKtp: false,
  updatedAt: '',
  savings: 0,
  savingsLocked: 0,
});

/** Penagih: siapa yang perlu ditagih hari ini + terima angsuran (masuk ke kas usaha yang ditentukan pemilik). */
function StaffTagih({ shop, say }: { shop: Shop; say: (m: string) => void }) {
  const { tr, trBebas } = useTeks();
  const [data, setData] = useState<StaffTagihan | null>(null);
  const [error, setError] = useState('');
  const [pay, setPay] = useState<TagihanLoan | null>(null);
  const [kartu, setKartu] = useState<TagihanLoan | null>(null);
  const [ingat, setIngat] = useState(false);
  const [q, setQ] = useState('');
  const load = useCallback(async () => {
    try {
      setData(await staffService.tagihan(shop.id));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat tagihan.');
    }
  }, [shop.id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat tagihan saat usaha dipilih
    void load();
  }, [load]);

  if (error && !data)
    return (
      <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 fs-13 font-semibold text-rose-600">
        {trBebas(error)}
      </p>
    );
  if (!data) return <div className="h-40 animate-pulse rounded-[22px] bg-slate-100" />;

  const rows = data.loans
    .map((l) => ({ l, st: statusPinjaman(asLoan(l), data.today) }))
    .filter(({ l }) => !q.trim() || `${l.name} ${l.memberNo ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  const perlu = rows.filter((r) => r.st.tagihan > 0).sort((a, b) => b.st.telat - a.st.telat || a.l.name.localeCompare(b.l.name));
  const aman = rows.filter((r) => r.st.tagihan <= 0);
  const telat = perlu.filter((r) => r.st.telat > 0);
  const pesan = (nama: string, tagihan: number) => `Halo ${nama}, mengingatkan angsuran ${shop.name} hari ini ${formatIDR(tagihan)}. Terima kasih 🙏`;
  const target = perlu.reduce((a, r) => a + r.st.tagihan, 0);
  const masuk = data.loans.reduce((a, l) => a + l.paidByMeToday, 0);

  const kartuBtn = (l: TagihanLoan) => (
    <button
      type="button"
      onClick={() => setKartu(l)}
      aria-label={tr('Kartu pinjaman {a}', { a: l.name })}
      className="flex h-10 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
    >
      <IdCard size={17} />
    </button>
  );
  const kelompok = [
    { judul: tr('Telat, dahulukan'), list: perlu.filter((r) => r.st.telat > 0) },
    { judul: tr('Jadwal hari ini'), list: perlu.filter((r) => r.st.telat === 0) },
  ].filter((g) => g.list.length > 0);

  return (
    <div className="space-y-4">
      <KepalaTagihan
        kiri={{ label: tr('Perlu ditagih'), nilai: formatIDR(target), ket: tr('{n} orang', { n: perlu.length }) }}
        kanan={{ label: tr('Kamu terima hari ini'), nilai: formatIDR(masuk), ket: data.kasName ? tr('masuk ke {a}', { a: data.kasName }) : tr('kas usaha belum disiapkan') }}
      />
      {!data.kasName && (
        <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 fs-13 font-semibold text-amber-800">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />{' '}
          {tr('Pemilik usaha belum menyiapkan kas usaha. Angsuran belum bisa dicatat.')}
        </p>
      )}
      {data.pegang && <KartuPegang p={data.pegang} />}
      {telat.length > 1 && !q.trim() && (
        <button type="button" onClick={() => setIngat(true)} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white fs-13 font-bold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50 md:w-auto md:px-4">
          <MessageCircle size={16} /> {tr('Ingatkan semua yang telat ({n})', { n: telat.length })}
        </button>
      )}
      {data.loans.length > 6 && (
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label={tr('Cari nama atau nomor anggota')}
          placeholder={tr('Cari nama atau nomor anggota')}
          className={cn(fieldCls, 'bg-white ring-1 ring-slate-200 focus:ring-2 focus:ring-emerald-600')}
        />
      )}
      {kelompok.length === 0 && <Kosong>{q.trim() ? tr('Tidak ada tagihan dengan nama itu.') : tr('Semua sudah beres untuk hari ini.')}</Kosong>}
      {kelompok.map((g) => (
        <section key={g.judul} className={cn(card, 'overflow-hidden')}>
          <h2 className="flex items-baseline justify-between gap-3 px-4 pt-4 fs-15 font-extrabold text-slate-900 md:px-5">
            {g.judul} <span className="fs-12 font-semibold text-slate-500">{tr('{n} orang', { n: g.list.length })}</span>
          </h2>
          <ul className="divide-y divide-slate-100">
            {g.list.map(({ l, st }) => (
              <BarisTagihan
                key={l.id}
                avatar={<Inisial nama={l.name} className="h-11 w-11" />}
                nama={l.name}
                ket={`${l.memberNo ? `${l.memberNo} · ` : ''}${tr('ke-{n} dari {m}', { n: st.ke, m: l.count })} · ${trBebas(l.frequency)}`}
                st={st}
                hariIni={0}
                wa={l.wa ? waLink(l.wa, pesan(l.name, st.tagihan)) : null}
                onBuka={() => setKartu(l)}
                onTerima={() => setPay(l)}
                aksi={kartuBtn(l)}
              />
            ))}
          </ul>
        </section>
      ))}
      {aman.length > 0 && (
        <section className={cn(card, 'px-4 pb-1 pt-4 md:px-5')}>
          <h2 className="fs-15 font-extrabold text-slate-900">{tr('Peminjam lain')}</h2>
          <ul className="mt-1 divide-y divide-slate-100">
            {aman.map(({ l, st }) => (
              <li key={l.id} className="flex items-center gap-2 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate fs-14 font-bold text-slate-900">{l.name}</p>
                  <p className="fs-12 leading-snug text-slate-500">
                    {l.memberNo ? `${l.memberNo} · ` : ''}{tr('ke-{n} dari {m}', { n: st.ke, m: l.count })} · {tr('sisa {a}', { a: formatIDR(st.sisa) })}
                  </p>
                  <p className="fs-12 font-semibold text-emerald-700">
                    {l.paidByMeToday > 0 ? tr('Sudah bayar {a} hari ini', { a: formatIDR(l.paidByMeToday) }) : st.diMuka > 0 ? tr('Lebih bayar {a}', { a: formatIDR(st.diMuka) }) : tr('Tidak ada tagihan hari ini')}
                  </p>
                </div>
                {kartuBtn(l)}
                <button type="button" onClick={() => setPay(l)} className="h-10 shrink-0 rounded-xl bg-slate-100 px-3.5 fs-13 font-bold text-slate-700 hover:bg-slate-200">
                  {tr('Terima')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <BottomSheet isOpen={ingat} onClose={() => setIngat(false)} title={tr('Ingatkan yang telat')}>
        {ingat && (
          <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
            <IngatkanUrut
              kunci={`${shop.id}:${data.today}`}
              list={telat.map(({ l, st }) => ({ id: l.id, nama: l.name, wa: l.wa, ket: tr('telat {n} hari', { n: st.telat }), tagihan: st.tagihan, pesan: pesan(l.name, st.tagihan) }))}
              onDone={() => setIngat(false)}
            />
          </div>
        )}
      </BottomSheet>
      <BottomSheet isOpen={!!kartu} onClose={() => setKartu(null)} title={kartu ? `${tr('Kartu pinjaman')} · ${kartu.name}` : tr('Kartu pinjaman')}>
        {kartu && (
          <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
            <KartuPinjaman shop={shop} loan={asLoan(kartu)} borrower={asBorrower(kartu)} payments={data.payments} today={data.today} />
          </div>
        )}
      </BottomSheet>
      <BottomSheet isOpen={!!pay} onClose={() => setPay(null)} title={pay ? `${tr('Terima angsuran')} · ${pay.name}` : tr('Terima angsuran')}>
        {pay && (
          <TerimaForm
            key={pay.id}
            loan={pay}
            st={statusPinjaman(asLoan(pay), data.today)}
            saranDenda={hitungDenda(asLoan(pay), data.denda, data.dendas, data.today)}
            kasName={data.kasName}
            onSave={async (amount, requestId, denda) => {
              const r = await staffService.terima(shop.id, pay.id, { requestId, amount, denda });
              setPay(null);
              say(
                r.lunas
                  ? tr('{a} lunas. 🎉', { a: pay.name })
                  : denda
                    ? tr('Angsuran {a} + denda {b} dari {c} tercatat.', { a: formatIDR(amount), b: formatIDR(denda), c: pay.name })
                    : tr('Angsuran {a} dari {c} tercatat.', { a: formatIDR(amount), c: pay.name }),
              );
              await load();
            }}
          />
        )}
      </BottomSheet>
    </div>
  );
}

function TerimaForm({
  loan,
  st,
  saranDenda,
  kasName,
  onSave,
}: {
  saranDenda: ReturnType<typeof hitungDenda>;
  loan: TagihanLoan;
  st: ReturnType<typeof statusPinjaman>;
  kasName: string | null;
  onSave: (amount: number, requestId: string, denda: number) => Promise<void>;
}) {
  const { tr, trBebas } = useTeks();
  const [denda, setDenda] = useState(saranDenda.nominal);
  const [amount, setAmount] = useState(String(Math.min(st.sisa, st.tagihan > 0 ? st.tagihan : loan.installment)));
  const [requestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const n = Math.round(Number(amount.replace(/\D/g, '')) || 0);
  const pilihan = Array.from(new Set([st.tagihan, loan.installment].filter((v) => v > 0 && v <= st.sisa)));
  const submit = async () => {
    if (n < 1) return setError('Isi nominal yang diterima.');
    if (n > st.sisa) return setError(tr('Melebihi sisa pinjaman ({a}).', { a: formatIDR(st.sisa) }));
    setBusy(true);
    setError('');
    try {
      await onSave(n, requestId, denda);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mencatat. Coba lagi.');
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3 pb-[calc(env(safe-area-inset-bottom)+16px)]">
      <p className="fs-12 text-slate-500">
        {tr('Tagihan hari ini {a} · sisa pinjaman {b}', { a: formatIDR(st.tagihan), b: formatIDR(st.sisa) })}
      </p>
      <label className="block">
        <span className={labelCls}>{tr('Uang yang diterima')}</span>
        <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} className={fieldCls} />
      </label>
      {pilihan.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {pilihan.map((v) => (
            <button key={v} type="button" onClick={() => setAmount(String(v))} className="rounded-full bg-slate-100 px-3 py-1.5 fs-12 font-bold text-slate-700">
              {formatIDR(v)}
            </button>
          ))}
        </div>
      )}
      {saranDenda.nominal > 0 && <DendaIsian saran={saranDenda} nilai={denda} onUbah={setDenda} />}
      <p className="fs-11 text-slate-500">{tr('Masuk ke {a} · dicatat atas namamu, tanggal hari ini.', { a: kasName ?? tr('kas usaha') })}</p>
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600">
          {trBebas(error)}
        </p>
      )}
      <button
        type="button"
        disabled={busy || !kasName}
        onClick={submit}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 fs-15 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Wallet size={18} />} {tr('Terima')} {n > 0 ? formatIDR(n + denda) : ''}
      </button>
    </div>
  );
}

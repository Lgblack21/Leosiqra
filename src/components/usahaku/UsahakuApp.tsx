'use client';

import { LogoUsaha } from '@/components/usahaku/LogoUsaha';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  Calculator,
  FileText,
  HandCoins,
  LayoutDashboard,
  Menu,
  NotebookPen,
  Package,
  ReceiptText,
  Settings,
  Store,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { KasirView } from '@/components/ladang/KasirView';
import { LaporanUsaha } from '@/components/ladang/LaporanUsaha';
import { StockView } from '@/components/ladang/StockView';
import { ExpenseForm } from '@/components/ladang/ExpenseForm';
import { ShopDetail, UsahaView } from '@/components/ladang/UsahaView';
import { TeamManager } from '@/components/ladang/TeamManager';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { shopService, type Shop } from '@/lib/services/shopService';
import { shopBookService, type ShopBook } from '@/lib/services/shopBookService';
import { stockService, type StockData } from '@/lib/services/stockService';
import { kindOf } from '@/lib/usaha/jenis';
import { cn } from '@/lib/utils';
import { BerandaUsaha, MulaiBukuUsaha, type BerandaView } from './BerandaUsaha';
import { PinjamanView, type PinjamanTab } from './PinjamanView';
import { PinjamanLaporan } from './PinjamanLaporan';
import { SetoranTim } from './SetoranTim';
import { PengaturanDenda } from './Denda';
import { PengaturanUsaha } from './PengaturanUsaha';
import { UsahaSheet } from './UsahaSheet';
import { TutupKasir } from './TutupKasir';
import { ArusKas } from './ArusKas';
import { Pelanggan } from './Pelanggan';
import { DaftarInvoice } from './Invoice';
import { shopSalesService } from '@/lib/services/shopSalesService';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

// Usahaku — layar penuh sendiri (keluar dari Ladangku, keputusan Bos 2026-11-10).
// Tanpa ?id: daftar toko (tanpa angka uang). Dengan ?id: menu samping (bagian di hash); Kasir = layar penuh sendiri.
// Rancangan: docs/rancangan/usahaku-pembukuan.md.
const TABS = [
  { id: 'beranda', label: 'Ringkasan', icon: LayoutDashboard, group: 'Toko', desc: 'Omzet, laba, dan yang perlu ditindaklanjuti' },
  { id: 'kasir', label: 'Kasir', icon: Store, group: 'Toko', desc: 'Catat penjualan' },
  { id: 'tagihan', label: 'Pesanan & Bon', icon: NotebookPen, group: 'Toko', desc: 'Pesanan, bon pelanggan, dan uang marketplace yang belum cair', book: true },
  { id: 'pelanggan', label: 'Pelanggan', icon: Users, group: 'Toko', desc: 'Kontak, riwayat belanja, dan bon tiap pelanggan', book: true },
  { id: 'invoice', label: 'Invoice', icon: FileText, group: 'Toko', desc: 'Invoice bernomor yang sudah dibuat, lunas atau belum', book: true },
  { id: 'tutup', label: 'Tutup kasir', icon: Calculator, group: 'Toko', desc: 'Hitung uang di laci, langsung ketahuan pas atau tidak', book: true },
  { id: 'biaya', label: 'Biaya', icon: ReceiptText, group: 'Keuangan', desc: 'Pengeluaran usaha dan utang ke supplier', book: true },
  { id: 'kas', label: 'Kas', icon: Wallet, group: 'Keuangan', desc: 'Saldo kas usaha, setor modal, ambil uang, pindah kas', book: true },
  { id: 'arus', label: 'Arus kas', icon: ArrowLeftRight, group: 'Keuangan', desc: 'Uang masuk dan keluar kas usaha tiap bulan', book: true },
  { id: 'stok', label: 'Stok', icon: Package, group: 'Keuangan', desc: 'Bahan, resep, dan pergerakan stok' },
  { id: 'laporan', label: 'Laporan', icon: BarChart3, group: 'Analisis', desc: 'Laporan usaha per periode, bisa diunduh Excel' },
  { id: 'tim', label: 'Tim', icon: UserCog, group: 'Analisis', desc: 'Akun kasir, petugas, dan penagih yang membantu usahamu' },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings, group: 'Analisis', desc: 'Profil toko, kas, dan katalog' },
] as const;
// Jenis usaha Pinjaman: menu sendiri (tanpa kasir/stok) — docs/rancangan/usahaku-pinjaman.md.
const LOAN_TABS = [
  { id: 'beranda', label: 'Ringkasan', icon: LayoutDashboard, group: 'Toko', desc: 'Uang beredar, pendapatan, dan kelancaran pembayaran', book: true },
  { id: 'tagihan', label: 'Tagihan hari ini', icon: HandCoins, group: 'Toko', desc: 'Siapa yang harus bayar hari ini, sudah termasuk tunggakan', book: true },
  { id: 'pinjaman', label: 'Pinjaman', icon: NotebookPen, group: 'Toko', desc: 'Semua pinjaman aktif dan yang sudah lunas', book: true },
  { id: 'peminjam', label: 'Anggota', icon: Users, group: 'Toko', desc: 'Daftar anggota, data diri, dan kartu anggota', book: true },
  { id: 'kas', label: 'Kas', icon: Wallet, group: 'Keuangan', desc: 'Saldo kas, setor modal, ambil uang, pindah kas', book: true },
  { id: 'setoran', label: 'Setoran tim', icon: HandCoins, group: 'Keuangan', desc: 'Uang tunai yang dipegang tim, setoran, dan rekap tagihan tiap orang', book: true },
  { id: 'laporan', label: 'Laporan', icon: BarChart3, group: 'Analisis', desc: 'Pendapatan, angsuran, dan uang beredar per periode, bisa diunduh Excel', book: true },
  { id: 'tim', label: 'Tim', icon: UserCog, group: 'Analisis', desc: 'Akun kasir, petugas, dan penagih yang membantu usahamu' },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings, group: 'Analisis', desc: 'Profil usaha dan kas' },
] as const;
type TabId = (typeof TABS)[number]['id'] | (typeof LOAN_TABS)[number]['id'];
const ALL_TAB_IDS = new Set<string>([...TABS, ...LOAN_TABS].map((t) => t.id));
const VIEW_OF: Partial<Record<TabId, BerandaView>> = { beranda: 'ringkasan', tagihan: 'tagihan', biaya: 'biaya', kas: 'kas' };
const LOAN_VIEW_OF: Partial<Record<TabId, PinjamanTab>> = { beranda: 'ringkasan', tagihan: 'tagihan', pinjaman: 'pinjaman', peminjam: 'peminjam' };

export function UsahakuApp({ variant }: { variant: 'web' | 'app' }) {
  const { tr, trBebas } = useTeks();
  const app = variant === 'app';
  const base = app ? '/app' : '';
  const router = useRouter();
  // ?id dibaca lewat useSearchParams supaya pindah usaha (Link di daftar) langsung terbaca tanpa muat ulang.
  const params = useSearchParams();
  const id = params.get('id') ?? '';
  const [tab, setTab] = useState<TabId>('beranda');
  const [shops, setShops] = useState<Shop[] | null>(null);
  const [error, setError] = useState('');
  const [book, setBook] = useState<ShopBook | null>(null);
  const [stock, setStock] = useState<StockData | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [buyMat, setBuyMat] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const say = useCallback((m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(''), 3500);
  }, []);

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1);
      setTab(ALL_TAB_IDS.has(h) ? (h as TabId) : 'beranda');
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [id]);

  useEffect(() => {
    let alive = true;
    const load = () =>
      shopService
        .list()
        .then((r) => {
          if (alive) {
            setShops(r);
            setError('');
          }
        })
        .catch((e) => {
          if (alive) {
            setShops((p) => p ?? []);
            setError(e instanceof Error ? e.message : 'Gagal memuat usaha.');
          }
        });
    void load();
    const u = subscribeToCollectionChanges('shops', load);
    return () => {
      alive = false;
      u();
    };
  }, []);

  const shop = id ? shops?.find((s) => s.id === id) : undefined;
  const bookOn = Boolean(shop?.bookOn);
  // Rentang data Beranda (tarik per tanggal/bulan). null = bulan ini (bawaan server).
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const loadBook = useCallback(async () => {
    if (!id || !bookOn) return setBook(null);
    try {
      setBook(await shopBookService.get(id, range ?? undefined));
    } catch (e) {
      say(e instanceof Error ? e.message : 'Gagal memuat buku usaha.');
    }
  }, [id, bookOn, say, range]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat buku saat usaha dibuka
    void loadBook();
    return subscribeToCollectionChanges('shop_book', loadBook);
  }, [loadBook]);
  const loadStock = useCallback(async () => {
    if (!id) return;
    try {
      setStock(await stockService.get(id));
    } catch {
      setStock((p) => p ?? { materials: [], recipes: [], moves: [] });
    }
  }, [id]);
  useEffect(() => {
    if (tab !== 'stok') return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat stok saat tab Stok dibuka
    void loadStock();
    return subscribeToCollectionChanges('shop_stock', loadStock);
  }, [tab, loadStock]);

  useEffect(() => {
    if (!drawer) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [drawer]);

  const go = (t: TabId) => {
    setTab(t);
    setDrawer(false);
    window.scrollTo(0, 0);
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${t}`);
    } catch {
      /* abaikan */
    }
  };

  const wrap = cn(
    'mx-auto min-h-screen max-w-6xl px-4 md:px-8',
    app ? 'pt-[calc(env(safe-area-inset-top)+16px)]' : 'pt-4 md:pt-6',
  );
  // HP: latar gelap sendiri (halaman ini di luar grup tab /app yang sudah punya latar).
  const latar = app ? 'min-h-screen dark:bg-slate-950' : 'min-h-screen';
  const toastEl = toast ? (
    <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+96px)] z-[90] flex justify-center px-4">
      <div role="status" className="rounded-full bg-slate-900 px-4 py-2.5 fs-13 font-semibold text-white shadow-xl dark:bg-white dark:text-slate-900">
        {trBebas(toast)}
      </div>
    </div>
  ) : null;

  // ── Tim (dari daftar usaha, /usahaku#tim) ──
  if (!id && tab === 'tim')
    return (
      <div className={latar}>
        <div className={cn(wrap, 'pb-32')}>
          <header className="mb-5 md:mb-6">
            <button
              type="button"
              onClick={() => {
                setTab('beranda');
                window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 fs-13 font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <ArrowLeft size={15} /> {tr('Usahaku')}
            </button>
            <h1 className="mt-3 fsh-28 font-black tracking-tight text-slate-900 md:fsh-32 dark:text-white">{tr('Tim')}</h1>
            <p className="mt-1 fs-14 text-slate-500 dark:text-slate-400">{tr('Akun kasir, petugas, dan penagih yang membantu usahamu.')}</p>
          </header>
          {shops === null ? (
            <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />
          ) : (
            <TeamManager variant={variant} shops={shops} onToast={say} />
          )}
          {toastEl}
        </div>
      </div>
    );

  // ── Daftar usaha ──
  if (!id) {
    return (
      <div className={latar}>
      <div className={cn(wrap, 'pb-32')}>
        <header className="mb-6 md:mb-8">
          <Link
            href={app ? '/app/more' : '/dashboard'}
            className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 fs-13 font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <ArrowLeft size={15} /> {app ? tr('Kembali') : tr('Ringkasan')}
          </Link>
          <h1 className="mt-3 fsh-28 font-black tracking-tight text-slate-900 md:fsh-32 dark:text-white">{tr('Usahaku')}</h1>
          <p className="mt-1 fs-14 text-slate-500 dark:text-slate-400">{tr('Toko & pembukuan usaha, terpisah dari uang pribadi.')}</p>
        </header>
        <UsahaView variant={variant} onToast={say} />
        {toastEl}
      </div>
      </div>
    );
  }

  if (shops === null) return <div className={wrap}><div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" /></div>;
  if (!shop)
    return (
      <div className={wrap}>
        <div className="rounded-[28px] bg-white p-8 text-center ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
          <p className="fs-15 font-bold text-slate-900 dark:text-white">{trBebas(error || 'Usaha tidak ditemukan.')}</p>
          <Link href={`${base}/usahaku`} className="mt-3 inline-flex items-center gap-1 fs-13 font-bold text-violet-600">
            <ArrowLeft size={15} /> {tr('Semua usaha')}
          </Link>
        </div>
      </div>
    );

  const kind = kindOf(shop.kind);
  const loanShop = kind?.id === 'pinjaman';
  const tabs = (loanShop ? LOAN_TABS : TABS).filter(
    (t) => (t.id !== 'stok' || !kind || kind.stok) && (!('book' in t) || bookOn || (loanShop && t.id === 'beranda')),
  );
  const kasList = book?.accounts.filter((a) => !a.archived).map((a) => ({ id: a.id, name: a.name }));
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];
  const loanView = loanShop ? LOAN_VIEW_OF[current.id] : undefined;
  const view = loanShop ? (current.id === 'kas' ? 'kas' : undefined) : VIEW_OF[current.id];
  // Lencana angka di menu: yang menunggu tindakan (bukan nominal uang).
  const badge: Partial<Record<TabId, number>> = book && !loanShop
    ? {
        tagihan: book.pending.filter((e) => !(e.type === 'biaya' && e.payMethod === 'tempo')).length,
        biaya: book.pending.filter((e) => e.type === 'biaya' && e.payMethod === 'tempo').length,
      }
    : {};

  const buySheet = (
    <UsahaSheet variant={variant} open={buyMat !== null} onClose={() => setBuyMat(null)} title={tr('Beli bahan / stok')}>
      {buyMat !== null && (
        <ExpenseForm
          shop={shop}
          materials={(stock?.materials ?? []).filter((m) => !m.archived_at)}
          initialMaterialId={buyMat}
          kasList={kasList}
          onSave={(input) => shopService.expense(shop.id, { ...input, accountId: input.accountId ?? '', book: Boolean(kasList) })}
          onNota={kasList && !loanShop ? (entryId, foto) => shopSalesService.simpanNota(shop.id, entryId, foto) : undefined}
          onDone={(m) => {
            setBuyMat(null);
            say(m);
            void loadStock();
          }}
          onCancel={() => setBuyMat(null)}
        />
      )}
    </UsahaSheet>
  );

  // ── Kasir: layar penuh, hanya kasir ──
  if (current.id === 'kasir')
    return (
      <div className={cn(wrap, 'max-w-7xl')}>
        <KasirView variant={variant} onToast={say} embedded onExit={() => go('beranda')} />
        {toastEl}
      </div>
    );

  const navList = (
    <nav aria-label={tr('Menu {a}', { a: shop.name })} className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {(['Toko', 'Keuangan', 'Analisis'] as const).map((g) => {
        const items = tabs.filter((t) => t.group === g);
        if (!items.length) return null;
        return (
          <div key={g}>
            <p className="px-3 pb-1.5 fs-11 font-bold uppercase tracking-[0.12em] text-slate-400">{tr(loanShop && g === 'Toko' ? 'Usaha' : g)}</p>
            <ul className="space-y-0.5">
              {items.map((t) => {
                const active = t.id === current.id;
                const n = badge[t.id] ?? 0;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => go(t.id)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left fs-14 font-semibold transition-colors',
                        active
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
                      )}
                    >
                      <t.icon size={18} strokeWidth={active ? 2.3 : 1.9} className="shrink-0" />
                      <span className="flex-1 truncate">{tr(t.label)}</span>
                      {t.id === 'kasir' && (
                        <span className={cn('fs-10 font-bold uppercase', active ? 'text-white/60' : 'text-emerald-600 dark:text-emerald-400')}>
                          {tr('Buka')}
                        </span>
                      )}
                      {n > 0 && (
                        <span
                          className={cn(
                            'min-w-5 rounded-full px-1.5 text-center fs-11 font-bold tabular-nums',
                            active ? 'bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
                          )}
                        >
                          {n}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
  const sidebar = (
    <>
      <div className="border-b border-slate-200/80 px-4 pb-4 pt-4 dark:border-slate-800">
        <Link
          href={`${base}/usahaku`}
          className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 fs-12 font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <ArrowLeft size={14} /> {loanShop ? tr('Semua usaha') : tr('Semua toko')}
        </Link>
        <div className="mt-3 flex items-center gap-3 px-1">
          <LogoUsaha src={shop.style.logoUrl} alt="" fallback={shop.emoji || kind?.emoji || '🏪'} className="h-11 w-11 rounded-xl fsh-22" />
          <span className="min-w-0">
            <span className="block truncate fs-15 font-extrabold tracking-tight text-slate-900 dark:text-white">{shop.name}</span>
            <span className="block truncate fs-12 text-slate-500 dark:text-slate-400">{tr(kind ? kind.label : 'Usaha')}</span>
          </span>
        </div>
      </div>
      {navList}
      <div className="border-t border-slate-200/80 px-4 py-3 dark:border-slate-800">
        <p className="flex items-center gap-2 fs-12 text-slate-500 dark:text-slate-400">
          <span className={cn('h-2 w-2 shrink-0 rounded-full', bookOn ? 'bg-emerald-500' : 'bg-amber-500')} />
          {bookOn ? tr('Buku usaha terpisah') : tr('Masih tercatat di keuangan pribadi')}
        </p>
      </div>
    </>
  );
  const asideCls = 'flex flex-col bg-white dark:bg-slate-900';

  return (
    <div className={latar}>
      {/* Desktop: menu samping tetap */}
      <aside className={cn(asideCls, 'fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200/80 lg:flex dark:border-slate-800 print:hidden')}>
        {sidebar}
      </aside>
      {/* HP/tablet: laci */}
      {drawer && (
        <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label={tr('Menu {a}', { a: shop.name })}>
          <button type="button" aria-label={tr('Tutup menu')} onClick={() => setDrawer(false)} className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" />
          <aside
            className={cn(
              asideCls,
              'absolute inset-y-0 left-0 w-[min(18rem,85vw)] shadow-2xl',
              app && 'pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]',
            )}
          >
            <button
              type="button"
              onClick={() => setDrawer(false)}
              aria-label={tr('Tutup menu')}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              style={app ? { marginTop: 'env(safe-area-inset-top)' } : undefined}
            >
              <X size={18} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header
          className={cn(
            'sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85 print:hidden',
            app && 'pt-[env(safe-area-inset-top)]',
          )}
        >
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:px-8">
            <Link
              href={`${base}/usahaku`}
              aria-label={loanShop ? tr('Semua usaha') : tr('Semua toko')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800"
            >
              <ArrowLeft size={18} />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="truncate fs-12 font-semibold text-slate-400 lg:hidden">{shop.name}</p>
              <h1 className="truncate fsh-20 font-extrabold tracking-tight text-slate-900 md:fsh-22 dark:text-white">{tr(current.label)}</h1>
              <p className="hidden truncate fs-12 text-slate-500 md:block dark:text-slate-400">{tr(current.desc)}</p>
            </div>
            {loanShop ? (
              bookOn &&
              current.id !== 'tagihan' && (
                <button
                  type="button"
                  onClick={() => go('tagihan')}
                  className="hidden h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 fs-13 font-bold text-white hover:bg-emerald-700 lg:flex"
                >
                  <HandCoins size={16} /> {tr('Tagihan hari ini')}
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => go('kasir')}
                className="hidden h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 fs-13 font-bold text-white hover:bg-emerald-700 lg:flex"
              >
                <Store size={16} /> {tr('Buka kasir')}
              </button>
            )}
          </div>
        </header>

        <main className={"mx-auto max-w-6xl px-4 pb-[calc(env(safe-area-inset-bottom)+112px)] pt-5 md:px-8 md:pt-6 lg:pb-24"}>
          {loanView &&
            (bookOn && book ? (
              <PinjamanView shop={shop} book={book} variant={variant} view={loanView} onNav={(v) => go(v === 'ringkasan' ? 'beranda' : v)} onToast={say} />
            ) : bookOn ? (
              <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />
            ) : shop.bookReady ? (
              <MulaiBukuUsaha shop={shop} onDone={say} />
            ) : (
              <p className="rounded-[26px] bg-amber-50 p-5 fs-14 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                {tr('Buku usaha sedang disiapkan di server. Coba lagi sebentar lagi.')}
              </p>
            ))}
          {view &&
            (bookOn && book ? (
              <BerandaUsaha
                shop={shop}
                book={book}
                variant={variant}
                view={view}
                onNav={go}
                onToast={say}
                onOpenKasir={() => go('kasir')}
                onRange={setRange}
              />
            ) : bookOn ? (
              <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />
            ) : shop.bookReady ? (
              <MulaiBukuUsaha shop={shop} onDone={say} />
            ) : (
              <p className="rounded-[26px] bg-amber-50 p-5 fs-14 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                {tr('Buku usaha sedang disiapkan di server. Sementara ini kasir tetap jalan seperti biasa (penjualan masuk rekening pribadi).')}
              </p>
            ))}
          {(current.id === 'tutup' || current.id === 'arus') &&
            (!book ? (
              <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />
            ) : current.id === 'tutup' ? (
              <TutupKasir shop={shop} book={book} onToast={say} onKas={() => go('pengaturan')} />
            ) : (
              <ArusKas shopId={shop.id} book={book} />
            ))}
          {current.id === 'pelanggan' && <Pelanggan shop={shop} variant={variant} onToast={say} onTagihan={() => go('tagihan')} />}
          {current.id === 'invoice' && <DaftarInvoice shop={shop} variant={variant} onToast={say} onKasir={() => go('kasir')} />}
          {current.id === 'stok' && (
            <div className="rounded-[28px] bg-white p-4 ring-1 ring-slate-100 md:p-5 dark:bg-slate-900 dark:ring-slate-800">
              <StockView shop={shop} data={stock} reload={loadStock} onToast={say} onBuy={(m) => setBuyMat(m.id)} />
            </div>
          )}
          {current.id === 'laporan' && (loanShop ? <PinjamanLaporan shop={shop} /> : <LaporanUsaha variant={variant} embedded />)}
          {current.id === 'setoran' &&
            (book ? <SetoranTim shop={shop} book={book} variant={variant} onToast={say} onTim={() => go('tim')} /> : <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />)}
          {current.id === 'tim' && <TeamManager variant={variant} shops={shops} shopId={shop.id} onToast={say} />}
          {current.id === 'pengaturan' && (
            <PengaturanToko
              shop={shop}
              accounts={book?.accounts ?? null}
              onToast={say}
              onLeave={() => go('beranda')}
              onDeleted={() => router.push(`${base}/usahaku`)}
            />
          )}
        </main>
      </div>

      <MenuBawah
        urutan={loanShop ? BAWAH_PINJAMAN : BAWAH}
        tabs={tabs}
        current={current.id}
        badge={badge}
        go={(t) => go(t as TabId)}
        drawer={drawer}
        openDrawer={() => setDrawer(true)}
      />
      {buySheet}
      {toastEl}
    </div>
  );
}

// ── HP/tablet: menu bawah ──
// 4 bagian tersering, yang pertama jadi tombol utama di tengah (Kasir / Tagihan) + Menu (laci).
// Toko tanpa buku usaha diisi Stok/Laporan.
const BAWAH = ['kasir', 'beranda', 'tagihan', 'biaya', 'laporan', 'stok'];
const BAWAH_PINJAMAN = ['tagihan', 'beranda', 'pinjaman', 'peminjam', 'laporan', 'tim', 'pengaturan'];
function MenuBawah({
  urutan,
  tabs,
  current,
  badge,
  go,
  drawer,
  openDrawer,
}: {
  urutan: string[];
  tabs: readonly { id: string; label: Teks; icon: typeof Store }[];
  current: string;
  badge: Partial<Record<string, number>>;
  go: (t: string) => void;
  drawer: boolean;
  openDrawer: () => void;
}) {
  const { b, tr } = useTeks();
  const [utamaTab, ...lain] = urutan.flatMap((x) => tabs.filter((t) => t.id === x)).slice(0, 4);
  const items = [...lain.slice(0, 2), utamaTab, ...lain.slice(2)];
  const tone = (on: boolean) => (on ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400');
  const btn = 'flex w-full flex-col items-center gap-0.5 rounded-xl py-1 fs-11 font-bold';
  return (
    <nav
      aria-label={tr('Menu bawah')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden dark:border-slate-800 dark:bg-slate-900/95 print:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-end px-2 py-1.5">
        {items.map((t) => {
          const utama = t.id === utamaTab.id;
          const active = t.id === current;
          const n = badge[t.id] ?? 0;
          return (
            <li key={t.id} className="min-w-0 flex-1">
              <button type="button" onClick={() => go(t.id)} aria-current={active ? 'page' : undefined} className={cn(btn, tone(active || utama))}>
                <span
                  className={cn(
                    'relative flex items-center justify-center',
                    utama ? '-mt-6 h-12 w-12 rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25' : 'h-6',
                  )}
                >
                  <t.icon size={utama ? 23 : 21} strokeWidth={active || utama ? 2.3 : 1.9} />
                  {n > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-rose-600 px-1 text-center fs-10 font-bold tabular-nums text-white">
                      {n}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{tr(t.id === 'tagihan' ? (utama ? (b === 'id' ? 'Tagihan' : 'Tagihan hari ini') : 'Pesanan') : t.label)}</span>
              </button>
            </li>
          );
        })}
        <li className="min-w-0 flex-1">
          <button type="button" onClick={openDrawer} aria-expanded={drawer} className={cn(btn, tone(!items.some((t) => t.id === current)))}>
            <span className="flex h-6 items-center">
              <Menu size={21} />
            </span>
            {tr('Menu')}
          </button>
        </li>
      </ul>
    </nav>
  );
}

// ── Pengaturan toko, dipecah per bagian supaya tidak satu halaman panjang ──
const BAGIAN = [
  { id: 'toko', label: 'Toko' },
  { id: 'produk', label: 'Produk' },
  { id: 'kas', label: 'Kas' },
  { id: 'website', label: 'Website' },
  { id: 'denda', label: 'Denda' },
] as const;
function PengaturanToko({
  shop,
  accounts,
  onToast,
  onLeave,
  onDeleted,
}: {
  shop: Shop;
  accounts: ShopBook['accounts'] | null;
  onToast: (m: string) => void;
  onLeave: () => void;
  onDeleted: () => void;
}) {
  const { tr } = useTeks();
  const [bagian, setBagian] = useState<(typeof BAGIAN)[number]['id']>('toko');
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div role="tablist" aria-label={tr('Bagian pengaturan')} className="flex gap-1 rounded-2xl bg-slate-200 p-1 dark:bg-slate-800">
        {BAGIAN.filter((b) => (b.id !== 'kas' || accounts) && (b.id !== 'denda' || (shop.kind === 'pinjaman' && accounts))).map((b) => (
          <button
            key={b.id}
            type="button"
            role="tab"
            aria-selected={bagian === b.id}
            onClick={() => setBagian(b.id)}
            className={cn(
              'min-w-0 flex-1 truncate rounded-xl px-2 py-2 fs-13 font-bold',
              bagian === b.id ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300',
            )}
          >
            {tr(b.id === 'toko' && shop.kind === 'pinjaman' ? 'Usaha' : b.label)}
          </button>
        ))}
      </div>
      <div className="space-y-4 rounded-[28px] bg-white p-3 ring-1 ring-slate-100 md:p-5 dark:bg-slate-900 dark:ring-slate-800">
        {(bagian === 'toko' || bagian === 'kas') && (
          <PengaturanUsaha shop={shop} accounts={accounts} onToast={onToast} bagian={bagian} />
        )}
        {bagian === 'denda' && <PengaturanDenda shopId={shop.id} onToast={onToast} />}
        {bagian !== 'kas' && bagian !== 'denda' && (
          <ShopDetail key={bagian} shop={shop} sales={[]} onToast={onToast} onLeave={onLeave} onDeleted={onDeleted} bagian={bagian} />
        )}
      </div>
    </div>
  );
}

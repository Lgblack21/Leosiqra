'use client';

import { LogoUsaha } from '@/components/usahaku/LogoUsaha';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BadgeDollarSign,
  Check,
  Copy,
  FileText,
  Loader2,
  Minus,
  Palette,
  Plus,
  ReceiptText,
  ScanBarcode,
  Search,
  Settings2,
  Package,
  ShoppingBag,
  Store,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { BottomSheet } from '@/components/ui/BottomSheet';
import {
  shopService,
  groupProducts,
  type KasirStyle,
  type Shop,
  type ShopExpenseInput,
  type ShopProduct,
} from '@/lib/services/shopService';
import { KasirStyleEditor } from './KasirStyleEditor';
import { KASIR_THEME } from './kasirTheme';
import { CustomKasirFrame } from './CustomKasirFrame';
import { CatalogImage } from './CatalogImage';
import { PriceEditor } from './PriceEditor';
import { ExpenseForm } from './ExpenseForm';
import { StockView } from './StockView';
import { isLow, stockService, type StockData } from '@/lib/services/stockService';
import { usePendek } from '@/lib/usaha/pendek';
import { usePlan } from '@/lib/usePlan';
import { transactionService, type Transaction } from '@/lib/services/transactionService';
import { accountService } from '@/lib/services/accountService';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { isCreditAccountType } from '@/lib/creditCard';
import { cn, formatIDR, toLocalDateString } from '@/lib/utils';
import { shopBookService, type ShopAccount, type ShopBook } from '@/lib/services/shopBookService';
import { shopSalesService, type Pelanggan } from '@/lib/services/shopSalesService';
import { InvoiceSheet } from '@/components/usahaku/Invoice';
import { PindaiBarcode } from '@/components/usahaku/PindaiBarcode';
import { UsahaSheet } from '@/components/usahaku/UsahaSheet';
import { CalendarClock, History, MoreHorizontal } from 'lucide-react';
import { FEE_CHIPS, PAY_METHODS, accountEmoji, channelsOf } from '@/lib/usaha/jenis';
import { ShopDetail, amt, fieldCls, initials, labelCls, monthKey, productLabel, toneOf } from './UsahaView';
import { useTeks } from '@/lib/bahasa/teks';

// Struk → satu transaksi pemasukan atomik di server (request_id anti dobel).

export type Line = { key: string; name: string; group?: string; price: number; qty: number };
export const lineKey = (p: ShopProduct) => `${p.group ?? ''}|${p.name}`;
const ACC_KEY = 'leosiqra-kasir-acc-v1';

const themeOf = (s: KasirStyle) => KASIR_THEME[s.theme] ?? KASIR_THEME.ungu;

export function KasirView({
  variant,
  onToast,
  embedded = false,
  onExit,
}: {
  variant: 'web' | 'app';
  onToast?: (m: string) => void;
  /** Di dalam layar Usahaku (tab Kasir): tanpa tombol kembali sendiri. */
  embedded?: boolean;
  /** Kasir penuh di Usahaku (layar POS): hanya jualan; tombol keluar kembali ke menu toko. */
  onExit?: () => void;
}) {
  const { b, tr, trBebas, tgl } = useTeks();
  const short = usePendek();
  const app = variant === 'app';
  const router = useRouter();
  const back = `${app ? '/app' : ''}/usahaku`;
  const [id, setId] = useState<string | null>(null);
  const [shops, setShops] = useState<Shop[] | null>(null);
  const [tx, setTx] = useState<Transaction[]>([]);
  const [error, setError] = useState('');
  const [manage, setManage] = useState(false);
  const [styling, setStyling] = useState(false);
  const [pricing, setPricing] = useState(false);
  const [spending, setSpending] = useState(false);
  const [buyMat, setBuyMat] = useState<string | undefined>(undefined); // Stok › Beli → bahan terpilih
  const [stocking, setStocking] = useState(false);
  const [stock, setStock] = useState<StockData | null>(null);
  const [sheet, setSheet] = useState(false); // HP: struk
  const [flash, setFlash] = useState('');
  const [more, setMore] = useState(false); // kasir penuh: menu ⋯
  const [recentOpen, setRecentOpen] = useState(false);
  const [invoice, setInvoice] = useState<string | null>(null);
  const say = (m: string) => {
    if (onToast) onToast(m);
    else {
      setFlash(m);
      window.setTimeout(() => setFlash(''), 3500);
    }
  };

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- query string baru terbaca di klien (static export)
      setId(new URLSearchParams(window.location.search).get('id'));
    } catch {
      setId('');
    }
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
    const loadTx = () =>
      transactionService
        .getUserTransactions('session')
        .then((v) => alive && setTx(v))
        .catch(() => undefined);
    void load();
    void loadTx();
    const u1 = subscribeToCollectionChanges('shops', load);
    const u2 = subscribeToCollectionChanges('transactions', loadTx);
    // AI-mu menyimpan lewat MCP di tab lain → muat ulang saat kembali ke tab ini.
    const onFocus = () => {
      if (document.visibilityState === 'visible') void load();
    };
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      alive = false;
      u1();
      u2();
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  const shop = shops?.find((s) => s.id === id);
  // Stok bahan usaha ini (kosong kalau belum dipakai / migrasi belum jalan).
  const loadStock = useCallback(async () => {
    if (!id) return;
    try {
      setStock(await stockService.get(id));
    } catch {
      setStock((p) => p ?? { materials: [], recipes: [], moves: [] });
    }
  }, [id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat stok saat usaha dibuka
    void loadStock();
    const u1 = subscribeToCollectionChanges('shop_stock', loadStock);
    const u2 = subscribeToCollectionChanges('transactions', loadStock); // penjualan → stok berkurang (resep)
    return () => {
      u1();
      u2();
    };
  }, [loadStock]);
  // Buku usaha (kas usaha terpisah) — hanya untuk usaha yang sudah punya kas usaha.
  const [book, setBook] = useState<ShopBook | null>(null);
  const bookOn = Boolean(shops?.find((s) => s.id === id)?.bookOn);
  const loadBook = useCallback(async () => {
    if (!id || !bookOn) return;
    try {
      setBook(await shopBookService.get(id));
    } catch {
      /* tetap tampilkan data terakhir */
    }
  }, [id, bookOn]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat buku saat usaha dibuka
    void loadBook();
    return subscribeToCollectionChanges('shop_book', loadBook);
  }, [loadBook]);
  const [reseller, setReseller] = useState(false);
  const activeMaterials = (stock?.materials ?? []).filter((m) => !m.archived_at);
  const lowCount = activeMaterials.filter(isLow).length;
  // Setor/ambil (type transfer) bukan penjualan/biaya — tidak ikut dihitung.
  const shopTx = useMemo(
    () => tx.filter((t) => t.relatedType === 'shop' && t.relatedId === id && t.type !== 'transfer'),
    [tx, id],
  );
  const sales = useMemo(() => shopTx.filter((t) => t.type === 'pemasukan'), [shopTx]);
  const today = toLocalDateString();
  const isToday = (t: Transaction) => toLocalDateString(new Date(t.date)) === today;
  const todaySales = sales.filter(isToday);
  const todayCosts = shopTx.filter((t) => t.type === 'pengeluaran' && isToday(t));
  const monthTx = shopTx.filter((t) => monthKey(t.date) === today.slice(0, 7));
  const monthNet = Math.round(monthTx.reduce((x, t) => x + (t.type === 'pengeluaran' ? -amt(t) : amt(t)), 0));

  const [lines, setLines] = useState<Line[]>([]);
  // Harga reseller: dipakai kalau sakelar "Pembeli reseller" menyala dan produk punya harga reseller.
  const priceFor = (p: ShopProduct, r: boolean) => (r && p.resellerPrice ? p.resellerPrice : p.price);
  const add = (p: ShopProduct) =>
    setLines((l) => {
      const k = lineKey(p);
      return l.some((x) => x.key === k)
        ? l.map((x) => (x.key === k ? { ...x, qty: Math.min(9999, x.qty + 1) } : x))
        : [...l, { key: k, name: p.name, group: p.group, price: priceFor(p, reseller), qty: 1 }];
    });
  const toggleReseller = (on: boolean) => {
    setReseller(on);
    const list = shops?.find((s) => s.id === id)?.products ?? [];
    setLines((l) =>
      l.map((x) => {
        const p = list.find((q) => lineKey(q) === x.key);
        return p ? { ...x, price: priceFor(p, on) } : x;
      }),
    );
  };
  const setQty = (k: string, q: number) =>
    setLines((l) =>
      q < 1 ? l.filter((x) => x.key !== k) : l.map((x) => (x.key === k ? { ...x, qty: Math.min(9999, q) } : x)),
    );
  const count = lines.reduce((s, x) => s + x.qty, 0);
  const sum = lines.reduce((s, x) => s + x.price * x.qty, 0);

  if (shops === null || id === null)
    return <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />;
  if (!shop) {
    return (
      <div className="rounded-[28px] bg-white p-8 text-center ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
        <p className="fs-15 font-bold text-slate-900 dark:text-white">{error ? trBebas(error) : tr('Usaha tidak ditemukan.')}</p>
        <Link
          href={back}
          className="mt-3 inline-flex items-center gap-1 fs-13 font-bold text-violet-600 dark:text-violet-300"
        >
          <ArrowLeft size={15} /> {tr('Kembali ke Usahaku')}
        </Link>
      </div>
    );
  }

  // inSheet: di dalam sheet/modal (judul dari sheet, tanpa kartu) — "Transaksi baru" menutup sheet.
  const compactHead = shop.style.header === 'ringkas';
  const custom = shop.style.mode === 'bebas' && shop.style.customHtml.trim().length > 0;
  const cartByIndex: Record<number, number> = {};
  shop.products.forEach((p, i) => {
    const q = lines.find((l) => l.key === lineKey(p))?.qty;
    if (q) cartByIndex[i] = q;
  });
  // Desain bebas menekan "Bayar": layar lebar → panel struk di samping; selain itu → sheet struk.
  const openStruk = () => {
    const aside =
      (onExit || !app) && window.matchMedia(onExit ? '(min-width: 768px)' : '(min-width: 1024px)').matches
        ? document.querySelector('aside[data-struk]')
        : null;
    if (aside) aside.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else setSheet(true);
  };
  const todayTotal = book ? book.today.omzet : Math.round(todaySales.reduce((x, t) => x + amt(t), 0));
  const todayCost = book
    ? book.today.biaya + book.today.fee
    : Math.round(todayCosts.reduce((x, t) => x + amt(t), 0));
  const monthNetShown = book ? book.month.omzet - book.month.fee - book.month.biaya : monthNet;
  const todayBook = (book?.entries ?? [])
    .filter((e) => e.date === today && (e.type === 'jual' || e.type === 'biaya'))
    .map((e) => ({
      id: e.id,
      type: e.type === 'jual' ? 'pemasukan' : 'pengeluaran',
      amount: e.amount,
      note: [e.product || e.note || tr(e.type === 'jual' ? 'Penjualan' : 'Biaya'), e.channel && trBebas(e.channel), e.status === 'menunggu' ? tr('belum cair') : '']
        .filter(Boolean)
        .join(' · '),
      createdAt: e.createdAt,
    }));
  // HP: ikon di atas label (5 tombol muat satu baris); layar lebar: pil sebaris.
  const actBtn =
    'relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl bg-white/10 px-1.5 py-2 fs-11 font-bold hover:bg-white/20 sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-3 sm:fs-12';
  const actions = (
    <>
      <button
        type="button"
        onClick={() => {
          setBuyMat(undefined);
          setSpending(true);
        }}
        aria-label={tr('Catat pengeluaran usaha')}
        className={actBtn}
      >
        <Wallet size={15} className="shrink-0" /> <span className="truncate">{tr('Biaya')}</span>
      </button>
      <button
        type="button"
        onClick={() => setStocking(true)}
        aria-label={lowCount ? tr('Stok, {n} hampir habis', { n: lowCount }) : tr('Stok')}
        className={actBtn}
      >
        <Package size={15} className="shrink-0" /> <span className="truncate">{tr('Stok')}</span>
        {lowCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 fs-10 font-extrabold text-slate-900 sm:static">
            {lowCount}
          </span>
        )}
      </button>
      {shop.products.length > 0 && (
        <button type="button" onClick={() => setPricing(true)} aria-label={tr(b === 'id' ? 'Perbarui harga' : 'Perbarui harga produk')} className={actBtn}>
          <BadgeDollarSign size={15} className="shrink-0" /> <span className="truncate">{tr('Harga')}</span>
        </button>
      )}
      <button type="button" onClick={() => setStyling(true)} aria-label={tr('Tampilan kasir')} className={actBtn}>
        <Palette size={15} className="shrink-0" /> <span className="truncate sm:hidden">{tr('Tema')}</span>
        <span className="hidden truncate sm:inline">{tr('Tampilan')}</span>
      </button>
      <button type="button" onClick={() => setManage(true)} aria-label={tr('Kelola usaha')} className={actBtn}>
        <Settings2 size={15} className="shrink-0" /> <span className="truncate">{tr('Kelola')}</span>
      </button>
    </>
  );
  const openBuy = (m: { id: string }) => {
    setStocking(false);
    setBuyMat(m.id);
    setSpending(true);
  };
  const saveExpense = (input: ShopExpenseInput & { accountId?: string; date?: string }) =>
    shopService.expense(shop.id, { ...input, accountId: input.accountId ?? '', book: Boolean(book) });
  const saveNota = book ? (entryId: string, foto: string) => shopSalesService.simpanNota(shop.id, entryId, foto) : undefined;
  const kasList = book ? book.accounts.filter((a) => !a.archived).map((a) => ({ id: a.id, name: a.name })) : undefined;
  const strukLeft = shop.style.strukSide === 'kiri';
  const strukFor = (inSheet: boolean, panel = false) => (
    <Struk
      key={`${shop.id}-${inSheet}`}
      shop={shop}
      lines={lines}
      sum={sum}
      onAdd={add}
      setQty={setQty}
      clear={() => setLines([])}
      onDone={say}
      inSheet={inSheet}
      panel={panel}
      onNew={() => setSheet(false)}
      onSaved={() => setLines([])}
      onInvoice={
        book?.bonReady
          ? (entryId) => {
              setSheet(false);
              setInvoice(entryId);
            }
          : undefined
      }
      book={book ? { accounts: book.accounts.filter((a) => !a.archived), bonReady: book.bonReady } : undefined}
      reseller={shop.products.some((p) => p.resellerPrice) ? { on: reseller, set: toggleReseller } : undefined}
    />
  );

  const overlays = (
    <>
    <InvoiceSheet shop={shop} entryId={invoice} variant={variant} onClose={() => setInvoice(null)} onToast={say} />
    {app ? (
      <>
        <BottomSheet isOpen={sheet} onClose={() => setSheet(false)} title={onExit ? tr('Pembayaran') : tr('Struk')}>
          <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">{strukFor(true)}</div>
        </BottomSheet>
        <BottomSheet isOpen={pricing} onClose={() => setPricing(false)} title={tr(b === 'id' ? 'Perbarui harga' : 'Perbarui harga produk')}>
          <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
            <PriceEditor
              key={shop.updatedAt}
              shop={shop}
              onDone={(m) => {
                setPricing(false);
                say(m);
              }}
              onToast={say}
              onLeave={() => setPricing(false)}
            />
          </div>
        </BottomSheet>
        <BottomSheet isOpen={spending} onClose={() => setSpending(false)} title={tr('Catat pengeluaran')}>
          <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
            <ExpenseForm
              key={`exp-${buyMat ?? ''}-${spending}`}
              shop={shop}
              materials={activeMaterials}
              initialMaterialId={buyMat}
              kasList={kasList}
              onSave={saveExpense}
              onNota={saveNota}
              onDone={(m) => {
                setSpending(false);
                say(m);
                void loadStock();
              }}
              onCancel={() => setSpending(false)}
            />
          </div>
        </BottomSheet>
        <BottomSheet isOpen={stocking} onClose={() => setStocking(false)} title={tr('Stok')}>
          <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
            <StockView shop={shop} data={stock} reload={loadStock} onToast={say} onBuy={openBuy} />
          </div>
        </BottomSheet>
        <BottomSheet isOpen={styling} onClose={() => setStyling(false)} title={tr('Tampilan kasir')}>
          <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
            <KasirStyleEditor
              shop={shop}
              onDone={(m) => {
                setStyling(false);
                say(m);
              }}
              onToast={say}
              onLeave={() => setStyling(false)}
            />
          </div>
        </BottomSheet>
        <BottomSheet isOpen={manage} onClose={() => setManage(false)} title={tr('Kelola {a}', { a: shop.name })}>
          <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
            <ShopDetail
              shop={shop}
              sales={sales}
              onToast={say}
              onLeave={() => setManage(false)}
              onDeleted={() => router.replace(back)}
            />
          </div>
        </BottomSheet>
      </>
    ) : (
      <>
        <Modal isOpen={sheet} onClose={() => setSheet(false)} title={onExit ? tr('Pembayaran') : tr('Struk')} maxWidth="max-w-md">
          {strukFor(true)}
        </Modal>
        <Modal isOpen={pricing} onClose={() => setPricing(false)} title={tr(b === 'id' ? 'Perbarui harga' : 'Perbarui harga produk')} maxWidth="max-w-lg">
          <PriceEditor
            key={shop.updatedAt}
            shop={shop}
            onDone={(m) => {
              setPricing(false);
              say(m);
            }}
            onToast={say}
            onLeave={() => setPricing(false)}
          />
        </Modal>
        <Modal isOpen={spending} onClose={() => setSpending(false)} title={tr('Catat pengeluaran')} maxWidth="max-w-md">
          <ExpenseForm
            key={`exp-${buyMat ?? ''}-${spending}`}
            shop={shop}
            materials={activeMaterials}
            initialMaterialId={buyMat}
            kasList={kasList}
            onSave={saveExpense}
            onNota={saveNota}
            onDone={(m) => {
              setSpending(false);
              say(m);
              void loadStock();
            }}
            onCancel={() => setSpending(false)}
          />
        </Modal>
        <Modal isOpen={stocking} onClose={() => setStocking(false)} title={tr('Stok')} maxWidth="max-w-xl">
          <StockView shop={shop} data={stock} reload={loadStock} onToast={say} onBuy={openBuy} />
        </Modal>
        <Modal isOpen={styling} onClose={() => setStyling(false)} title={tr('Tampilan kasir')} maxWidth="max-w-lg">
          <KasirStyleEditor
            shop={shop}
            onDone={(m) => {
              setStyling(false);
              say(m);
            }}
            onToast={say}
            onLeave={() => setStyling(false)}
          />
        </Modal>
        <Modal isOpen={manage} onClose={() => setManage(false)} title={tr('Kelola {a}', { a: shop.name })} maxWidth="max-w-xl">
          <ShopDetail
            shop={shop}
            sales={sales}
            onToast={say}
            onLeave={() => setManage(false)}
            onDeleted={() => router.replace(back)}
          />
        </Modal>
      </>
    )}
    </>
  );
  const recentRows = [
    ...todayBook,
    ...[...todaySales, ...todayCosts].map((t) => ({
      id: t.id ?? '',
      type: t.type,
      amount: amt(t),
      note: t.note,
      createdAt: String(new Date(t.createdAt ?? t.date).getTime() || 0),
    })),
  ];
  const cartBar = (
    <button
      type="button"
      onClick={() => setSheet(true)}
      className={cn(
        'flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left shadow-xl transition-transform active:scale-[0.99]',
        count ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white dark:bg-slate-800',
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
        <span className="block fs-11 font-semibold text-white/70">
          {count ? tr('{n} item di struk', { n: count }) : tr('Struk kosong')}
        </span>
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
  );
  const emptyCatalog = (
    <section className="rounded-[26px] bg-white p-8 text-center ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
        <ShoppingBag size={26} />
      </span>
      <p className="mt-3 fs-16 font-extrabold text-slate-900 dark:text-white">{tr('Katalog masih kosong')}</p>
      <p className="mx-auto mt-1 max-w-sm fs-13 text-slate-500 dark:text-slate-400">
        {tr('Tambahkan produk & harga, atau ambil otomatis dari website tokomu — kategorinya langsung jadi kategori kasir.')}
      </p>
      <button
        type="button"
        onClick={() => setManage(true)}
        className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-5 py-2.5 fs-13 font-bold text-white hover:bg-violet-700"
      >
        <Settings2 size={15} /> {tr('Isi katalog')}
      </button>
    </section>
  );
  const customFrame = (
    <div className="min-w-0 space-y-1.5">
      <CustomKasirFrame
        shop={shop}
        products={shop.products}
        cart={cartByIndex}
        onAdd={(i) => add(shop.products[i])}
        onRemove={(i) => {
          const k = lineKey(shop.products[i]);
          const q = lines.find((l) => l.key === k)?.qty ?? 0;
          if (q) setQty(k, q - 1);
        }}
        onCheckout={openStruk}
      />
      <p className="px-2 fs-11 text-slate-400">
        {tr('Desain buatanmu (mode bebas) · data uang & pembeli tetap diisi di struk Leosiqra — jangan ketik PIN/password di dalam desain.')}
      </p>
    </div>
  );

  // ── Kasir penuh (Usahaku): layar POS — bar atas tipis, katalog, panel struk tetap di kanan (tablet/desktop) ──
  if (onExit) {
    const nota = book ? book.today.nota : todaySales.length;
    const dateLabel = tgl(new Date(), { weekday: 'long', day: 'numeric', month: 'long' });
    const has = shop.products.length > 0;
    const menuBtn = (Icon: typeof Plus, label: string, onClick: () => void) => (
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMore(false);
          onClick();
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left fs-13 font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Icon size={16} className="shrink-0 text-slate-400" /> {label}
      </button>
    );
    return (
      <div className="fixed inset-0 flex flex-col bg-slate-100 dark:bg-slate-950">
        {flash && (
          <div
            role="status"
            className="fixed inset-x-4 top-4 z-[95] mx-auto max-w-sm rounded-2xl bg-slate-900 px-4 py-3 text-center fs-13 font-semibold text-white shadow-lg"
          >
            {trBebas(flash)}
          </div>
        )}
        <header
          className={cn(
            'flex shrink-0 items-center gap-2.5 border-b border-slate-200 bg-white px-3 pb-2.5 md:gap-3 md:px-5 dark:border-slate-800 dark:bg-slate-900',
            app ? 'pt-[calc(env(safe-area-inset-top)+10px)]' : 'pt-2.5',
          )}
        >
          <button
            type="button"
            onClick={onExit}
            aria-label={tr('Keluar dari kasir')}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-2.5 fs-13 font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
          >
            <ArrowLeft size={16} /> <span className="hidden sm:inline">{b === 'id' ? tr('Keluar') : tr('Keluar layar kasir')}</span>
          </button>
          <LogoUsaha src={shop.style.logoUrl} alt="" fallback={shop.emoji || '🏪'} className="h-10 w-10 rounded-xl fsh-20" />
          <div className="min-w-0 flex-1">
            <p className="truncate fs-15 font-extrabold leading-tight text-slate-900 dark:text-white">{shop.name}</p>
            <p className="truncate fs-12 text-slate-500 dark:text-slate-400">
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{tr('Kasir')}</span> · {dateLabel}
            </p>
          </div>
          {shop.style.showStats && (
            <button
              type="button"
              onClick={() => setRecentOpen(true)}
              className="hidden shrink-0 flex-col items-end rounded-xl px-3 py-1 text-right hover:bg-slate-50 md:flex dark:hover:bg-slate-800"
            >
              <span className="fs-11 font-semibold text-slate-500 dark:text-slate-400">{tr('Hari ini · {n} transaksi', { n: nota })}</span>
              <span className="fs-16 font-extrabold tabular-nums text-slate-900 dark:text-white">{formatIDR(todayTotal)}</span>
            </button>
          )}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMore((v) => !v)}
              aria-label={tr('Menu kasir')}
              aria-expanded={more}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
            >
              <MoreHorizontal size={18} />
            </button>
            {more && (
              <>
                <button type="button" aria-label={tr('Tutup menu')} tabIndex={-1} onClick={() => setMore(false)} className="fixed inset-0 z-40 cursor-default" />
                <div role="menu" className="absolute right-0 top-12 z-50 w-60 rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
                  {menuBtn(History, tr('Transaksi hari ini ({n})', { n: nota }), () => setRecentOpen(true))}
                  {has && menuBtn(BadgeDollarSign, tr(b === 'id' ? 'Perbarui harga' : 'Perbarui harga produk'), () => setPricing(true))}
                  {menuBtn(Palette, tr('Tampilan kasir'), () => setStyling(true))}
                  {menuBtn(Settings2, tr('Katalog & produk'), () => setManage(true))}
                </div>
              </>
            )}
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <main className={cn('min-w-0 flex-1 overflow-y-auto p-3 md:p-5', has ? 'pb-28 md:pb-5' : '')}>
            {!has ? emptyCatalog : custom ? customFrame : <Catalog products={shop.products} style={shop.style} lines={lines} onAdd={add} variant={variant} />}
          </main>
          {has && (
            // Keranjang: hanya item + total. Detail bayar (cara bayar, kas, pembeli) & struk muncul setelah "Bayar".
            <aside
              aria-label={tr('Keranjang')}
              className={cn(
                'hidden w-[340px] shrink-0 flex-col border-slate-200 bg-white md:flex lg:w-[380px] dark:border-slate-800 dark:bg-slate-900',
                strukLeft ? 'order-first border-r' : 'border-l',
              )}
            >
              <div className="flex items-center justify-between px-4 pb-2 pt-4">
                <p className="flex items-center gap-1.5 fs-15 font-extrabold text-slate-900 dark:text-white">
                  <ReceiptText size={17} className="text-emerald-600" /> {b === 'id' ? tr('Pesanan') : tr('Keranjang')}
                  {count > 0 && <span className="fs-12 font-semibold text-slate-400">· {tr('{n} item', { n: count })}</span>}
                </p>
                {count > 0 && (
                  <button
                    type="button"
                    onClick={() => setLines([])}
                    className="flex items-center gap-1 fs-12 font-bold text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 size={13} /> {tr('Kosongkan')}
                  </button>
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-4">
                {count === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 pb-10 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                      <ShoppingBag size={24} />
                    </span>
                    <p className="fs-13 text-slate-400">{tr('Ketuk produk di katalog untuk mulai.')}</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {lines.map((l) => (
                      <li key={l.key} className="flex items-center gap-2 py-2.5">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate fs-14 font-bold text-slate-900 dark:text-white">{l.name}</span>
                          <span className="block fs-12 tabular-nums text-slate-500 dark:text-slate-400">
                            {formatIDR(l.price)} × {l.qty} = <b className="text-slate-700 dark:text-slate-200">{formatIDR(l.price * l.qty)}</b>
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-slate-100 p-1 dark:bg-slate-800">
                          <button
                            type="button"
                            onClick={() => setQty(l.key, l.qty - 1)}
                            aria-label={tr('Kurangi {a}', { a: l.name })}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                          >
                            {l.qty === 1 ? <Trash2 size={13} /> : <Minus size={13} />}
                          </button>
                          <span className="w-6 text-center fs-13 font-extrabold tabular-nums text-slate-900 dark:text-white">{l.qty}</span>
                          <button
                            type="button"
                            onClick={() => setQty(l.key, l.qty + 1)}
                            aria-label={tr('Tambah {a}', { a: l.name })}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                          >
                            <Plus size={13} />
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="space-y-3 border-t border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-baseline justify-between">
                  <span className="fs-14 font-bold text-slate-500 dark:text-slate-400">{tr('Total')}</span>
                  <span className="fsh-28 font-black tabular-nums text-slate-900 dark:text-white">{formatIDR(sum)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSheet(true)}
                  disabled={!count}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 fs-16 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-40"
                >
                  <Check size={19} /> {tr('Bayar')}
                </button>
              </div>
            </aside>
          )}
        </div>

        {has && (
          <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-40 mx-auto max-w-md md:hidden">{cartBar}</div>
        )}
        {overlays}
        {app ? (
          <BottomSheet isOpen={recentOpen} onClose={() => setRecentOpen(false)} title={tr('Transaksi hari ini')}>
            <div className="pb-[calc(env(safe-area-inset-bottom)+16px)]">
              {recentRows.length ? <RecentSales sales={recentRows} /> : <p className="py-6 text-center fs-13 text-slate-400">{tr('Belum ada transaksi hari ini.')}</p>}
            </div>
          </BottomSheet>
        ) : (
          <Modal isOpen={recentOpen} onClose={() => setRecentOpen(false)} title={tr('Transaksi hari ini')} maxWidth="max-w-md">
            {recentRows.length ? <RecentSales sales={recentRows} /> : <p className="py-6 text-center fs-13 text-slate-400">{tr('Belum ada transaksi hari ini.')}</p>}
          </Modal>
        )}
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', app || embedded ? 'pb-44' : 'pb-28 lg:pb-0')}>
      {flash && (
        <div
          role="status"
          className="fixed inset-x-4 top-4 z-[95] mx-auto max-w-sm rounded-2xl bg-slate-900 px-4 py-3 text-center fs-13 font-semibold text-white shadow-lg"
        >
          {trBebas(flash)}
        </div>
      )}

      <section
        className={cn(
          'web-keep relative overflow-hidden text-white',
          compactHead ? 'rounded-[22px] px-3 py-2.5' : 'rounded-[28px] p-4 md:p-5',
          themeOf(shop.style).header,
        )}
      >
        <div className="flex items-center gap-3">
          {!embedded && (
            <Link
              href={back}
              aria-label={tr('Kembali ke Usahaku')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <ArrowLeft size={17} />
            </Link>
          )}
          {!compactHead && (
            <LogoUsaha src={shop.style.logoUrl} alt={tr('Logo {a}', { a: shop.name })} fallback={shop.emoji || '🏪'} className="h-12 w-12 rounded-2xl fsh-26" />
          )}
          <div className="min-w-0 flex-1">
            {!compactHead && (
              <p className="flex items-center gap-1.5 fs-11 font-bold uppercase tracking-wider text-white/50">
                <Store size={12} /> {tr('Kasir')}
              </p>
            )}
            <h1 className={cn('truncate font-extrabold leading-tight', compactHead ? 'fs-16' : 'fsh-20 md:fsh-24')}>
              {compactHead && `${shop.emoji || '🏪'} `}
              {shop.name}
            </h1>
            {compactHead && shop.style.showStats ? (
              <p className="truncate fs-11 text-white/70">
                {tr('Hari ini {a} · {n} transaksi', { a: short(todayTotal), n: book ? book.today.nota : todaySales.length })}
                {todayCost ? ` · ${tr('biaya {a}', { a: short(todayCost) })}` : ''}
              </p>
            ) : (
              shop.style.greeting && <p className="truncate fs-12 text-white/70">{shop.style.greeting}</p>
            )}
          </div>
          <div className="hidden shrink-0 items-center gap-1.5 sm:flex">{actions}</div>
        </div>
        {/* HP: tombol aksi di baris sendiri supaya nama toko tidak terpotong */}
        <div className={cn('mt-3 grid gap-1.5 sm:hidden', shop.products.length > 0 ? 'grid-cols-5' : 'grid-cols-4')}>
          {actions}
        </div>
        {!compactHead && shop.style.showStats && (
          <div className="mt-4 grid grid-cols-2 gap-2 min-[380px]:grid-cols-3">
            {[
              [tr('Omzet hari ini'), short(todayTotal)],
              [tr('Biaya hari ini'), short(-todayCost)],
              [tr('Bersih bulan ini'), short(monthNetShown)],
            ].map(([k, v]) => (
              <div
                key={k}
                className="min-w-0 rounded-2xl last:col-span-2 min-[380px]:last:col-span-1 bg-white/[0.07] px-2.5 py-2.5 ring-1 ring-white/10 min-[380px]:px-3"
              >
                <p className="truncate fs-10 text-white/55 min-[380px]:fs-11">{k}</p>
                <p className="truncate fs-14 font-extrabold tabular-nums tracking-tight min-[380px]:fs-16 md:fs-18">
                  {v}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {shop.products.length === 0 ? (
        emptyCatalog
      ) : (
        <div
          className={cn('grid items-start gap-4', strukLeft ? 'lg:grid-cols-[360px_1fr]' : 'lg:grid-cols-[1fr_360px]')}
        >
          {custom ? (
            customFrame
          ) : (
            <Catalog products={shop.products} style={shop.style} lines={lines} onAdd={add} variant={variant} />
          )}
          {!app && (
            <aside
              data-struk
              aria-label={tr('Struk')}
              className={cn('hidden lg:sticky lg:top-4 lg:block', strukLeft && 'lg:order-first')}
            >
              {strukFor(false)}
            </aside>
          )}
        </div>
      )}

      {shop.products.length > 0 && (
        <div
          className={cn(
            'fixed inset-x-3 z-40 mx-auto max-w-md',
            app ? 'bottom-[calc(env(safe-area-inset-bottom)+88px)]' : embedded ? 'bottom-[calc(env(safe-area-inset-bottom)+88px)] lg:hidden' : 'bottom-4 lg:hidden',
          )}
        >
          {cartBar}
        </div>
      )}

      {overlays}

      {shop.style.showRecent && <RecentSales sales={recentRows} />}
    </div>
  );
}

// ── Katalog: chip kategori + cari + kartu produk (ketuk = +1 di struk) ─────────
const COLS: Record<number, string> = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-3 xl:grid-cols-4' };
const COLS_COMPACT: Record<number, string> = {
  2: 'grid-cols-2 sm:grid-cols-3',
  3: 'grid-cols-3 sm:grid-cols-4',
  4: 'grid-cols-3 sm:grid-cols-4 xl:grid-cols-5',
};
const CARD: Record<string, string> = {
  soft: 'bg-slate-50 ring-1 ring-slate-100 hover:bg-white hover:ring-violet-300 dark:bg-slate-800/60 dark:ring-slate-800 dark:hover:bg-slate-800',
  outline: 'bg-white ring-2 ring-slate-200 hover:ring-slate-400 dark:bg-slate-900 dark:ring-slate-700',
  solid:
    'bg-white shadow-md shadow-slate-200/70 ring-1 ring-slate-100 hover:shadow-lg dark:bg-slate-800 dark:shadow-none dark:ring-slate-700',
};
export const KATALOG_LANGSUNG_MAX = 40;
const samaKode = (p: ShopProduct, kode: string) => {
  const k = kode.trim().toLowerCase();
  return Boolean(k) && (p.barcode?.toLowerCase() === k || p.sku?.toLowerCase() === k);
};
// Satu kartu kasir: produk biasa, atau beberapa varian dari induk yang sama (opsi).
type Kartu = { p: ShopProduct; i: number; opsi?: ShopProduct[] };
const jadikanKartu = (items: { p: ShopProduct; i: number }[]): Kartu[] => {
  const induk = (p: ShopProduct) => (p.base && p.variant ? p.base.toLowerCase() : '');
  const out: Kartu[] = [];
  const at = new Map<string, Kartu>();
  for (const { p, i } of items) {
    const k = induk(p);
    const ada = k ? at.get(k) : undefined;
    if (ada) {
      ada.opsi!.push(p);
      continue;
    }
    const kartu: Kartu = k ? { p, i, opsi: [p] } : { p, i };
    if (k) at.set(k, kartu);
    out.push(kartu);
  }
  return out.map((c) =>
    !c.opsi || c.opsi.length < 2
      ? { p: c.p, i: c.i }
      : { ...c, p: { ...c.p, name: c.p.base!, image: c.opsi.find((o) => o.image)?.image, price: Math.min(...c.opsi.map((o) => o.price)) } },
  );
};

export function Catalog({
  products,
  style,
  lines,
  onAdd,
  variant = 'app',
}: {
  variant?: 'web' | 'app';
  products: ShopProduct[];
  style: KasirStyle;
  lines: Line[];
  onAdd: (p: ShopProduct) => void;
}) {
  const { tr, kat } = useTeks();
  const short = usePendek();
  const groups = useMemo(() => {
    const g = groupProducts(products);
    const rank = (name: string) => {
      const k = style.categoryOrder.indexOf(name);
      return k < 0 ? 1000 : k;
    };
    return g
      .map((x, k) => ({ x, k }))
      .sort((a, b) => rank(a.x.group) - rank(b.x.group) || a.k - b.k)
      .map(({ x }) => x);
  }, [products, style.categoryOrder]);
  const named = groups.length > 1 || Boolean(groups[0]?.group);
  const [active, setActive] = useState<string | null>(null); // null = semua
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const qtyOf = (p: ShopProduct) => lines.find((l) => l.key === lineKey(p))?.qty ?? 0;
  const qtyKartu = (c: Kartu) => (c.opsi ?? [c.p]).reduce((a, p) => a + qtyOf(p), 0);
  const bedaHarga = (c: Kartu) => Boolean(c.opsi?.some((o) => o.price !== c.opsi![0].price));
  const [pilih, setPilih] = useState<Kartu | null>(null); // varian yang sedang dipilih
  const ketuk = (c: Kartu) => (c.opsi ? setPilih(c) : onAdd(c.p));
  // Barcode / SKU: kamera, alat scan USB/Bluetooth (mengetik lalu Enter), atau ketik manual.
  const adaKode = products.some((p) => p.barcode || p.sku);
  const [kamera, setKamera] = useState(false);
  const [kabar, setKabar] = useState('');
  const terimaKode = (kode: string) => {
    const p = products.find((x) => samaKode(x, kode));
    if (p) onAdd(p);
    setPilih(null);
    const pesan = p ? tr('{a} masuk struk', { a: p.name }) : tr('Kode {a} belum ada di produk', { a: kode.trim().slice(0, 48) });
    setKabar(pesan);
    return pesan;
  };
  const terima = useRef(terimaKode);
  const pilihBuka = useRef(false);
  useEffect(() => {
    terima.current = terimaKode;
    pilihBuka.current = pilih !== null;
  });
  // Alat scan tanpa kolom aktif: ketikannya sangat cepat dan ditutup Enter. Ketikan orang diabaikan.
  useEffect(() => {
    if (!adaKode) return;
    let buf = '';
    let last = 0;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || el?.closest?.('input, textarea, select')) return;
      const cepat = e.timeStamp - last < 60;
      last = e.timeStamp;
      if (e.key === 'Enter') {
        if (cepat && buf.length >= 4) {
          e.preventDefault(); // jangan ikut menekan tombol yang sedang aktif
          e.stopPropagation();
          // Jendela pembayaran/biaya terbuka: pindaian ditelan saja, struk jangan berubah diam-diam.
          if (!document.querySelector('[role="dialog"]') || pilihBuka.current) terima.current(buf);
        }
        buf = '';
      } else if (e.key.length === 1) buf = cepat ? buf + e.key : e.key;
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [adaKode]);
  const shown = groups
    .filter((g) => active === null || g.group === active)
    .map((g) => ({
      ...g,
      items: q
        ? g.items.filter(({ p }) => `${g.group} ${p.name} ${p.sku ?? ''} ${p.barcode ?? ''}`.toLowerCase().includes(q))
        : g.items,
    }))
    .filter((g) => g.items.length)
    // Saat mencari, varian tampil satu-satu supaya langsung bisa diketuk.
    .map((g) => ({ ...g, kartu: q ? (g.items as Kartu[]) : jadikanKartu(g.items) }));
  const enterCari = () => {
    if (!q) return;
    const hasil = shown.flatMap((g) => g.items);
    if (products.some((p) => samaKode(p, query))) terimaKode(query);
    else if (hasil.length === 1) {
      onAdd(hasil[0].p);
      setKabar(tr('{a} masuk struk', { a: hasil[0].p.name }));
    } else return;
    setQuery('');
  };
  // Mode katalog: kotak kategori dulu → ketuk = halaman daftar harga (+ Kembali ke katalog).
  // Katalog kecil langsung tampil semua (hemat satu ketukan); kotak kategori hanya untuk katalog panjang.
  const folder = named && style.browse === 'katalog' && products.length > KATALOG_LANGSUNG_MAX;
  const top = useRef<HTMLElement>(null);
  const open = (g: string | null) => {
    setActive(g);
    window.setTimeout(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  };
  const big = style.size === 'besar';
  // Foto produk: kalau ada minimal satu produk berfoto, semua kartu dapat kotak gambar (yang belum = inisial) supaya rata.
  const withPics = products.some((p) => p.image);
  const pic = (p: ShopProduct, cls: string, text: string) => (
    <span className={cn('flex shrink-0 items-center justify-center overflow-hidden font-extrabold', cls, !p.image && toneOf(p.group || p.name))}>
      <CatalogImage
        src={p.image}
        alt={p.name}
        fallback={<span className={text}>{initials(p.name)}</span>}
        className="h-full w-full bg-white object-cover"
      />
    </span>
  );
  const avatar = (g: string, cls: string, text: string) => (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden font-extrabold',
        cls,
        toneOf(g || 'Lainnya'),
      )}
    >
      <CatalogImage
        src={style.categoryImages[g]}
        alt={g || kat('Lainnya')}
        fallback={<span className={text}>{initials(g || kat('Lainnya'))}</span>}
        className="h-full w-full bg-white"
      />
    </span>
  );
  const TILE_COLS: Record<number, string> = {
    2: 'grid-cols-2',
    3: 'grid-cols-2 sm:grid-cols-3',
    4: 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4',
  };

  return (
    <section ref={top} className="min-w-0 scroll-mt-4 space-y-3">
      {style.showSearch && (
        <div className="flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 ring-1 ring-slate-100 focus-within:ring-2 focus-within:ring-violet-500 dark:bg-slate-900 dark:ring-slate-800">
          <Search size={16} className="shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setKabar('');
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              enterCari();
            }}
            placeholder={adaKode ? tr('Cari nama, SKU, atau barcode…') : tr('Cari produk…')}
            aria-label={tr('Cari produk')}
            className="min-w-0 flex-1 bg-transparent fs-14 font-semibold text-slate-900 outline-none placeholder:font-medium placeholder:text-slate-400 dark:text-white"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label={tr('Hapus pencarian')} className="text-slate-400">
              <X size={15} />
            </button>
          )}
          {adaKode && (
            <button type="button" onClick={() => setKamera(true)} aria-label={tr('Pindai barcode dengan kamera')} title={tr('Pindai barcode')} className="-my-1 -mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200">
              <ScanBarcode size={18} />
            </button>
          )}
        </div>
      )}
      {!style.showSearch && adaKode && (
        <button type="button" onClick={() => setKamera(true)} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3 fs-14 font-bold text-slate-700 ring-1 ring-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800">
          <ScanBarcode size={18} /> {tr('Pindai barcode')}
        </button>
      )}
      {adaKode && kabar && (
        <p role="status" className="px-1 fs-13 font-semibold text-slate-600 dark:text-slate-300">
          {kabar}
        </p>
      )}
      {kamera && <PindaiBarcode beruntun onKode={terimaKode} onClose={() => setKamera(false)} />}
      <UsahaSheet variant={variant} open={pilih !== null} onClose={() => setPilih(null)} title={pilih?.p.name ?? tr('Pilih varian')}>
        <ul className="grid grid-cols-2 gap-2">
          {pilih?.opsi?.map((o) => {
            const n = qtyOf(o);
            return (
              <li key={lineKey(o)}>
                <button
                  type="button"
                  onClick={() => {
                    onAdd(o);
                    setPilih(null);
                    (document.activeElement as HTMLElement | null)?.blur(); // Enter dari alat scan jangan menekan tombol ini lagi
                  }}
                  className={cn(
                    'relative flex h-full w-full flex-col items-start rounded-2xl p-3 text-left active:scale-[0.98]',
                    n ? 'bg-emerald-50 ring-2 ring-emerald-500 dark:bg-emerald-500/10' : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700',
                  )}
                >
                  <span className="fs-15 font-bold text-slate-900 dark:text-white">{o.variant}</span>
                  <span className="fs-14 font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">{formatIDR(o.price)}</span>
                  {n > 0 && <span className="absolute right-2 top-2 rounded-full bg-emerald-600 px-1.5 fs-11 font-extrabold text-white">×{n}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </UsahaSheet>

      {folder && active !== null && !q && (
        <div className="flex items-center gap-3 rounded-2xl bg-white p-2 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
          <button
            type="button"
            onClick={() => open(null)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 fs-13 font-bold',
              themeOf(style).chip,
            )}
          >
            <ArrowLeft size={15} /> {tr('Kembali ke katalog')}
          </button>
          {avatar(active, 'h-9 w-9 rounded-xl', 'fs-12')}
          <span className="min-w-0 truncate fs-16 font-extrabold text-slate-900 dark:text-white">
            {active || kat('Lainnya')}
          </span>
        </div>
      )}

      {folder && active === null && !q ? (
        <ul className={cn('grid gap-2.5', TILE_COLS[style.columns] ?? TILE_COLS[3])}>
          {groups.map(({ group, items }) => {
            const inCart = items.reduce((a, { p }) => a + qtyOf(p), 0);
            const min = Math.min(...items.map(({ p }) => p.price));
            return (
              <li key={group || 'lain'}>
                <button
                  type="button"
                  onClick={() => open(group)}
                  aria-label={tr('Buka daftar harga {a}', { a: group || kat('Lainnya') })}
                  className={cn(
                    'relative flex h-full w-full flex-col items-start rounded-[22px] bg-white text-left ring-1 ring-slate-100 transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] dark:bg-slate-900 dark:ring-slate-800',
                    big ? 'gap-3 p-5' : 'gap-2.5 p-4',
                  )}
                >
                  {inCart > 0 && (
                    <span className="absolute right-3 top-3 flex h-6 min-w-6 items-center justify-center rounded-full bg-emerald-600 px-1.5 fs-11 font-extrabold text-white">
                      ×{inCart}
                    </span>
                  )}
                  {avatar(group, cn('rounded-2xl', big ? 'h-16 w-16' : 'h-12 w-12'), big ? 'fsh-20' : 'fs-15')}
                  <span className="w-full min-w-0">
                    <span
                      className={cn(
                        'line-clamp-2 font-extrabold leading-snug text-slate-900 dark:text-white',
                        big ? 'fs-18' : 'fs-15',
                      )}
                    >
                      {group || kat('Lainnya')}
                    </span>
                    <span className="mt-0.5 block fs-12 text-slate-500 dark:text-slate-400">
                      {tr('{n} pilihan', { n: items.length })} · {tr('mulai')}{' '}
                      <b className="whitespace-nowrap text-emerald-700 dark:text-emerald-300">{short(min)}</b>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <>
          {named && !folder && (
            <div
              role="tablist"
              aria-label={tr('Kategori')}
              className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
            >
              {[
                { group: null as string | null, n: products.length },
                ...groups.map((g) => ({ group: g.group as string | null, n: g.items.length })),
              ].map(({ group, n }) => {
                const on = active === group;
                const label = group === null ? tr('Semua') : group || kat('Lainnya');
                return (
                  <button
                    key={label}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setActive(group)}
                    className={cn(
                      'flex shrink-0 items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-3 fs-13 font-bold transition-colors',
                      on
                        ? themeOf(style).chip
                        : 'bg-white text-slate-700 ring-1 ring-slate-100 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800',
                    )}
                  >
                    {group === null ? (
                      <span
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-xl fs-10 font-extrabold',
                          on
                            ? 'bg-white/15 text-current'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                        )}
                      >
                        ✦
                      </span>
                    ) : (
                      avatar(group, 'h-7 w-7 rounded-xl', 'fs-10')
                    )}
                    {label}
                    <span className={cn('fs-11 font-semibold', on ? 'text-white/60' : 'text-slate-400')}>{n}</span>
                  </button>
                );
              })}
            </div>
          )}

          {shown.length === 0 && (
            <p className="rounded-2xl bg-white py-8 text-center fs-13 text-slate-500 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
              {tr('Tidak ada yang cocok dengan “{a}”.', { a: query })}
            </p>
          )}
          {shown.map(({ group, items, kartu }) => (
            <div
              key={group || 'lain'}
              className="rounded-[26px] bg-white p-3 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800 md:p-4"
            >
              {named && !(folder && active !== null && !q) && (
                <p className="mb-2.5 flex items-center gap-2 px-1">
                  {avatar(group, 'h-8 w-8 rounded-xl', 'fs-11')}
                  <span className="fs-15 font-extrabold text-slate-900 dark:text-white">{group || kat('Lainnya')}</span>
                  <span className="fs-12 font-semibold text-slate-400">{tr('{n} pilihan', { n: items.length })}</span>
                </p>
              )}
              {style.layout === 'list' ? (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {kartu.map((c) => {
                    const { p, i } = c;
                    const n = qtyKartu(c);
                    return (
                      <li key={i}>
                        <button
                          type="button"
                          onClick={() => ketuk(c)}
                          aria-label={c.opsi ? tr('Pilih varian {a}', { a: productLabel(p) }) : tr('Tambah {a} ke struk', { a: productLabel(p) })}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-xl px-2 text-left transition-colors',
                            style.size === 'besar' ? 'py-4 fs-16' : 'py-3',
                            n ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60',
                          )}
                        >
                          {withPics && pic(p, 'h-11 w-11 rounded-xl', 'fs-12')}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate fs-14 font-bold text-slate-900 dark:text-white">
                              {p.name}
                            </span>
                            {c.opsi ? (
                              <span className="block fs-11 text-slate-500 dark:text-slate-400">{tr('{n} varian', { n: c.opsi.length })}</span>
                            ) : style.showUnit && p.unit && (
                              <span className="block fs-11 text-slate-500 dark:text-slate-400">{p.unit}</span>
                            )}
                          </span>
                          <span className="shrink-0 fs-14 font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                            {bedaHarga(c) && <span className="fs-11 font-semibold">{tr('mulai')} </span>}
                            {formatIDR(p.price)}
                          </span>
                          <span
                            className={cn(
                              'flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-1.5 fs-11 font-extrabold',
                              n ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800',
                            )}
                          >
                            {n ? `×${n}` : <Plus size={14} />}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <ul
                  className={cn(
                    'grid gap-2',
                    style.layout === 'compact' ? COLS_COMPACT[style.columns] : cn('grid-cols-2', COLS[style.columns]),
                  )}
                >
                  {kartu.map((c) => {
                    const { p, i } = c;
                    const n = qtyKartu(c);
                    const compact = style.layout === 'compact';
                    const big = style.size === 'besar' && !compact;
                    return (
                      <li key={i}>
                        <button
                          type="button"
                          onClick={() => ketuk(c)}
                          aria-label={c.opsi ? tr('Pilih varian {a}', { a: productLabel(p) }) : tr('Tambah {a} ke struk', { a: productLabel(p) })}
                          className={cn(
                            'relative flex h-full w-full flex-col items-start rounded-2xl text-left transition-all active:scale-[0.97]',
                            compact ? 'p-2' : big ? 'min-h-[104px] p-4' : 'p-3',
                            n
                              ? 'bg-emerald-50 ring-2 ring-emerald-500 dark:bg-emerald-500/10'
                              : (CARD[style.card] ?? CARD.soft),
                          )}
                        >
                          {withPics &&
                            pic(
                              p,
                              cn('rounded-xl', compact ? 'mb-1.5 h-10 w-10' : big ? 'mb-2.5 h-20 w-20' : 'mb-2 h-16 w-16'),
                              compact ? 'fs-11' : 'fs-15',
                            )}
                          {n > 0 && (
                            <span
                              className={cn(
                                'absolute z-10 flex min-w-6 items-center justify-center rounded-full bg-emerald-600 px-1.5 font-extrabold text-white shadow',
                                compact ? 'right-1 top-1 h-5 fs-10' : 'right-2 top-2 h-6 fs-11',
                              )}
                            >
                              ×{n}
                            </span>
                          )}
                          <span
                            className={cn(
                              'line-clamp-2 font-bold leading-snug text-slate-900 dark:text-white',
                              compact ? 'pr-5 fs-12' : big ? 'pr-7 fs-17' : 'pr-6 fs-14',
                            )}
                          >
                            {p.name}
                          </span>
                          {c.opsi && <span className="mt-0.5 fs-11 text-slate-500 dark:text-slate-400">{tr('{n} varian', { n: c.opsi.length })}</span>}
                          {!c.opsi && style.showUnit && p.unit && !compact && (
                            <span className="mt-0.5 fs-11 text-slate-500 dark:text-slate-400">{p.unit}</span>
                          )}
                          <span
                            className={cn(
                              'mt-auto font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300',
                              compact ? 'pt-1 fs-12' : big ? 'pt-3 fs-19' : 'pt-2 fs-15',
                            )}
                          >
                            {bedaHarga(c) && <span className="fs-11 font-semibold">{tr('mulai')} </span>}
                            {formatIDR(p.price)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </>
      )}
    </section>
  );
}

// ── Struk: item, pembeli, total, rekening → catat; lalu tampil struk siap salin ──
// staff = mode akun tim: rekening dikunci pemilik (hanya nama), tanggal selalu hari ini,
// penyimpanan lewat /api/staff/shops/:id/sale.
export type StaffSell = (input: {
  requestId: string;
  amount: number;
  qty: number;
  product: string;
  buyer: string;
  items: { name: string; price: number; qty: number }[];
}) => Promise<void>;
export function Struk({
  shop,
  lines,
  sum,
  onAdd,
  setQty,
  clear,
  onDone,
  inSheet,
  panel = false,
  onNew,
  onSaved,
  onInvoice,
  staff,
  book,
  reseller,
}: {
  shop: Shop;
  lines: Line[];
  sum: number;
  onAdd: (p: ShopProduct) => void;
  setQty: (k: string, q: number) => void;
  clear: () => void;
  onDone: (m: string) => void;
  inSheet: boolean;
  /** Panel struk di kasir penuh: tanpa kartu (panelnya sudah jadi wadah). */
  panel?: boolean;
  onNew: () => void;
  /** Dipanggil setelah penjualan tercatat: keranjang langsung dikosongkan supaya tidak bisa tercatat dua kali
   *  (mis. jendela pembayaran ditutup pakai × lalu dibuka lagi). Struk yang tampil sudah disimpan di `done`. */
  onSaved?: () => void;
  /** Buku usaha: buka invoice penjualan yang baru dicatat. */
  onInvoice?: (entryId: string) => void;
  staff?: { accountName: string | null; sell: StaffSell };
  /** Usaha dengan kas usaha: pilih jalur jualan (langsung / marketplace + biaya), cara bayar, kas tujuan. */
  book?: { accounts: ShopAccount[]; bonReady?: boolean };
  /** Sakelar harga reseller (hanya kalau ada produk berharga reseller). */
  reseller?: { on: boolean; set: (on: boolean) => void };
}) {
  const { tr, trBebas } = useTeks();
  const channels = channelsOf(shop);
  const [chType, setChType] = useState<'langsung' | 'marketplace'>('langsung');
  const [channel, setChannel] = useState(channels.langsung[0] ?? 'Offline');
  const [payMethod, setPayMethod] = useState<string>('tunai');
  const [kasId, setKasId] = useState('');
  const [fees, setFees] = useState<{ label: string; amount: string }[]>([]);
  const [settled, setSettled] = useState(false);
  // Modal pesanan ini (PRO, buku usaha, pemilik): harga beli ke supplier untuk top up/dropship dsb.
  const isPro = usePlan();
  const [modalOpen, setModalOpen] = useState(false);
  const [modal, setModal] = useState('');
  // Bon / bayar nanti (R3): nama pelanggan wajib, WA & jatuh tempo opsional.
  const [bon, setBon] = useState({ party: '', wa: '', due: '' });
  const isBon = Boolean(book) && chType === 'langsung' && payMethod === 'bon';
  // Pesanan (R3, PRO): diambil nanti, DP opsional. Belum omzet sampai diambil.
  const [order, setOrder] = useState({ on: false, party: '', wa: '', pickup: '', dp: '' });
  const isOrder = Boolean(book) && order.on;
  const kasDefault = book?.accounts.find((a) => a.isDefault)?.id ?? book?.accounts[0]?.id ?? '';
  const kas = kasId && book?.accounts.some((a) => a.id === kasId) ? kasId : kasDefault;
  const feeTotal = fees.reduce((a, f) => a + (Number(f.amount) || 0), 0);
  const pickType = (t: 'langsung' | 'marketplace') => {
    setChType(t);
    setChannel((t === 'langsung' ? channels.langsung[0] : channels.marketplace[0]) ?? (t === 'langsung' ? 'Offline' : 'Shopee'));
    setFees([]);
    setSettled(false);
  };
  const needBuyer = shop.style.buyer === 'wajib'; // Tampilan › Data pembeli (mis. ID game / no. HP)
  const [buyer, setBuyer] = useState('');
  const [override, setOverride] = useState<string | null>(null); // total diketik manual (diskon)
  const [accounts, setAccounts] = useState<{ id: string; name: string }[] | null>(null);
  const [accountId, setAccountId] = useState('');
  const [date, setDate] = useState(toLocalDateString());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [done, setDone] = useState<{ text: string; amount: number; buyer: string; entryId?: string } | null>(null);
  const [manual, setManual] = useState<{ name: string; price: string } | null>(null);
  // Saran nama pelanggan (pemilik saja): namanya sama persis → riwayat & bon terkumpul di satu orang.
  const [kenalan, setKenalan] = useState<Pelanggan[]>([]);
  const adaBuku = Boolean(book?.bonReady);
  useEffect(() => {
    if (!adaBuku) return;
    let alive = true;
    shopSalesService
      .pelanggan(shop.id)
      .then((r) => alive && setKenalan(r.items))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [shop.id, adaBuku]);
  const saranId = `pelanggan-${shop.id}-${inSheet}`;
  const waOrang = (nama: string) => kenalan.find((c) => c.name.toLowerCase() === nama.trim().toLowerCase())?.wa ?? '';
  /** Ganti nama → WA ikut pelanggan itu, kecuali WA-nya diketik sendiri. */
  const waIkut = (lama: { party: string; wa: string }, nama: string) => (!lama.wa || lama.wa === waOrang(lama.party) ? waOrang(nama) : lama.wa);

  useEffect(() => {
    if (staff) return; // akun tim tidak memilih rekening
    accountService
      .getUserAccounts('')
      .then((list) => {
        const ok = list
          .filter((a) => a.id && !isCreditAccountType(a.type) && (a.currency || 'IDR') === 'IDR')
          .map((a) => ({ id: String(a.id), name: a.name }));
        setAccounts(ok);
        let saved = '';
        try {
          saved = localStorage.getItem(`${ACC_KEY}:${shop.id}`) ?? '';
        } catch {
          /* abaikan */
        }
        setAccountId(ok.some((a) => a.id === saved) ? saved : (ok[0]?.id ?? ''));
      })
      .catch(() => setAccounts([]));
  }, [shop.id, staff]);

  const total = override !== null ? Number(override || '0') : sum;
  const allLines = lines;
  const label =
    allLines.length === 1
      ? allLines[0].group
        ? `${allLines[0].group} · ${allLines[0].name}`
        : allLines[0].name
      : allLines.map((l) => `${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''}`).join(', ');

  const save = async () => {
    if (!allLines.length) {
      setError('Pilih produk dulu.');
      return;
    }
    if (total < 1) {
      setError('Total belum diisi.');
      return;
    }
    if (needBuyer && !buyer.trim()) {
      setError('Isi data pembeli dulu.');
      return;
    }
    if (!staff && !book && !accountId) {
      setError('Pilih rekening tujuan.');
      return;
    }
    if (isOrder) {
      if (!order.party.trim()) return setError('Isi nama pemesan.');
      if (!order.pickup) return setError('Isi tanggal ambil.');
      if (Number(order.dp || 0) > total) return setError('DP lebih besar dari total pesanan.');
      if (Number(order.dp || 0) > 0 && !kas) return setError('Pilih kas yang menerima DP.');
    }
    if (isBon && !bon.party.trim()) {
      setError('Isi nama pelanggan untuk bon.');
      return;
    }
    if (book && !isBon && !isOrder && (chType === 'langsung' || settled) && !kas) {
      setError('Pilih kas usaha tujuan.');
      return;
    }
    if (book && chType === 'marketplace' && feeTotal > total) {
      setError('Total biaya lebih besar dari harga jual.');
      return;
    }
    if (staff && !staff.accountName) {
      setError('Pemilik usaha belum menentukan rekening tujuan untuk akunmu.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const base = {
        requestId,
        amount: total,
        qty: allLines.length === 1 ? allLines[0].qty : 1,
        product: label.slice(0, 80),
        buyer: buyer.trim(),
        items: allLines.map((l) => ({
          name: l.group ? `${l.group} · ${l.name}` : l.name,
          price: l.price,
          qty: l.qty,
          key: l.key,
        })),
      };
      let entryId = '';
      if (staff) await staff.sell(base);
      else if (book && isOrder) {
        const r = await shopBookService.createOrder(shop.id, {
          requestId,
          amount: total,
          party: order.party.trim(),
          ...(order.wa.trim() ? { wa: order.wa.trim() } : {}),
          pickup: order.pickup,
          product: base.product,
          items: base.items,
          dp: Number(order.dp || 0),
          accountId: Number(order.dp || 0) > 0 ? kas : null,
        });
        entryId = r.id;
      } else if (book) {
        const r = await shopService.sale(shop.id, {
          ...base,
          accountId: '',
          date,
          book: {
            channel,
            channelType: chType,
            payMethod: chType === 'langsung' ? payMethod : null,
            fees: chType === 'marketplace'
              ? fees
                  .filter((f) => Number(f.amount) > 0)
                  .map((f) => ({ label: f.label.trim() || `Biaya admin ${channel}`, amount: Number(f.amount) }))
              : [],
            reseller: Boolean(reseller?.on),
            settled: !isBon && (chType === 'langsung' || settled),
            accountId: !isBon && (chType === 'langsung' || settled) ? kas : null,
            ...(isBon
              ? { bon: { party: bon.party.trim(), ...(bon.wa.trim() ? { wa: bon.wa.trim() } : {}), ...(bon.due ? { due: bon.due } : {}) } }
              : {}),
          },
          modal: isPro && modalOpen && modal !== '' ? Number(modal) : null,
        });
        entryId = r.id;
      } else {
        await shopService.sale(shop.id, { ...base, accountId, date });
        try {
          localStorage.setItem(`${ACC_KEY}:${shop.id}`, accountId);
        } catch {
          /* abaikan */
        }
      }
      const text = [
        `🧾 *${shop.name}*`,
        new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
        ...(buyer.trim() ? [`Pembeli: ${buyer.trim()}`] : []),
        '',
        ...allLines.map(
          (l) =>
            `• ${l.group && !l.name.toLowerCase().includes(l.group.toLowerCase()) ? `${l.group} ` : ''}${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''} — ${formatIDR(l.price * l.qty)}`,
        ),
        ...(total !== sum ? [`Potongan: −${formatIDR(Math.max(0, sum - total))}`] : []),
        `*Total: ${formatIDR(total)}*`,
        '',
        shop.style.receiptFooter || 'Terima kasih sudah belanja! 🙏',
      ].join('\n');
      setDone({ text, amount: total, buyer: buyer.trim() || (isBon ? bon.party.trim() : isOrder ? order.party.trim() : ''), entryId });
      onSaved?.();
      onDone(
        book
          ? isOrder
            ? `${tr('Pesanan {a} {b} tersimpan · ambil {t}', { a: order.party.trim(), b: formatIDR(total), t: order.pickup })}${Number(order.dp || 0) ? ` · ${tr('DP {a}', { a: formatIDR(Number(order.dp)) })}` : ''}.`
            : isBon
            ? tr('Bon {a} {b} tercatat · belum dibayar.', { a: bon.party.trim(), b: formatIDR(total) })
            : chType === 'marketplace' && !settled
            ? tr('Penjualan {a} {b} tercatat · menunggu cair.', { a: trBebas(channel), b: formatIDR(total) })
            : tr('Penjualan {a} tercatat di kas usaha.', { a: formatIDR(total) })
          : tr('Penjualan {a} tercatat & masuk rekening.', { a: formatIDR(total) }),
      );
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal mencatat.');
    }
    setBusy(false);
  };
  const next = () => {
    clear();
    setBuyer('');
    setOverride(null);
    setDone(null);
    setError('');
    setFees([]);
    setSettled(false);
    setModal('');
    setModalOpen(false);
    setBon({ party: '', wa: '', due: '' });
    setOrder({ on: false, party: '', wa: '', pickup: '', dp: '' });
    setPayMethod('tunai');
    setRequestId(crypto.randomUUID());
    if (inSheet) onNew();
  };
  const card = inSheet || panel ? '' : 'rounded-[26px] bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800';

  if (done) {
    return (
      <div className={cn(card, 'space-y-3 text-center')}>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
          <Check size={28} strokeWidth={3} />
        </span>
        <div>
          <p className="fs-13 font-semibold text-slate-500 dark:text-slate-400">
            {tr('Tercatat')}{done.buyer ? ` · ${done.buyer}` : ''}
          </p>
          <p className="fsh-28 font-extrabold tabular-nums text-slate-900 dark:text-white">{formatIDR(done.amount)}</p>
        </div>
        <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-2xl bg-slate-50 p-3 text-left font-sans fs-12 leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
          {done.text}
        </pre>
        <div className="grid grid-cols-2 gap-2">
          {onInvoice && done.entryId && (
            <button
              type="button"
              onClick={() => onInvoice(done.entryId!)}
              className="col-span-2 flex items-center justify-center gap-1.5 rounded-full bg-slate-900 py-3 fs-13 font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
            >
              <FileText size={14} /> {tr('Buat invoice')}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(done.text).then(
                () => onDone('Struk tersalin — kirim ke pembeli.'),
                () => onDone('Tidak bisa menyalin otomatis.'),
              );
            }}
            className="flex items-center justify-center gap-1.5 rounded-full bg-slate-100 py-3 fs-13 font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
          >
            <Copy size={14} /> {tr('Salin struk')}
          </button>
          <button
            type="button"
            onClick={next}
            className="flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 py-3 fs-13 font-bold text-white hover:bg-emerald-700"
          >
            <Plus size={14} /> {tr('Transaksi baru')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(card, 'space-y-3', panel && 'flex min-h-full flex-col')}>
      <div className={cn('flex items-center', inSheet ? 'justify-end' : 'justify-between')}>
        {!inSheet && (
          <p className="flex items-center gap-1.5 fs-15 font-extrabold text-slate-900 dark:text-white">
            <ReceiptText size={17} className="text-emerald-600" /> {tr('Struk')}
          </p>
        )}
        {allLines.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clear();
              setOverride(null);
            }}
            className="flex items-center gap-1 fs-12 font-bold text-slate-400 hover:text-rose-500"
          >
            <Trash2 size={13} /> {tr('Kosongkan')}
          </button>
        )}
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
        >
          {trBebas(error)}
        </p>
      )}

      {allLines.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-slate-200 px-4 py-6 text-center fs-13 text-slate-400 dark:border-slate-700">
          {tr('Ketuk produk di katalog untuk memasukkan ke struk.')}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {allLines.map((l) => (
            <li key={l.key} className="flex items-center gap-2 py-2">
              <span className="min-w-0 flex-1">
                {l.group && <span className="block truncate fs-11 font-semibold text-slate-400">{l.group}</span>}
                <span className="block truncate fs-14 font-bold text-slate-900 dark:text-white">{l.name}</span>
                <span className="block fs-12 tabular-nums text-slate-500 dark:text-slate-400">
                  {formatIDR(l.price)}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setQty(l.key, l.qty - 1);
                    setOverride(null);
                  }}
                  aria-label={tr('Kurangi {a}', { a: l.name })}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                >
                  {l.qty === 1 ? <Trash2 size={13} /> : <Minus size={13} />}
                </button>
                <span className="w-6 text-center fs-13 font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {l.qty}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setQty(l.key, l.qty + 1);
                    setOverride(null);
                  }}
                  aria-label={tr('Tambah {a}', { a: l.name })}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                >
                  <Plus size={13} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {manual ? (
        <div className="grid grid-cols-[1fr_100px_auto] gap-1.5">
          <input
            value={manual.name}
            onChange={(e) => setManual({ ...manual, name: e.target.value })}
            maxLength={60}
            placeholder={tr('Item lain')}
            aria-label={tr('Nama item')}
            className={cn(fieldCls, 'px-3 py-2 fs-13')}
          />
          <input
            value={manual.price ? Number(manual.price).toLocaleString('id-ID') : ''}
            onChange={(e) => setManual({ ...manual, price: e.target.value.replace(/\D/g, '').slice(0, 10) })}
            inputMode="numeric"
            placeholder={tr('Harga')}
            aria-label={tr('Harga item')}
            className={cn(fieldCls, 'px-3 py-2 fs-13 tabular-nums')}
          />
          <button
            type="button"
            disabled={!manual.name.trim() || !Number(manual.price)}
            onClick={() => {
              onAdd({ name: manual.name.trim(), price: Number(manual.price), unit: '' });
              setManual(null);
              setOverride(null);
            }}
            aria-label={tr('Masukkan item')}
            className="rounded-full bg-emerald-600 px-3 text-white disabled:opacity-40"
          >
            <Check size={15} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setManual({ name: '', price: '' })}
          className="flex items-center gap-1 fs-12 font-bold text-violet-600 dark:text-violet-300"
        >
          <Plus size={13} /> {tr('Item di luar katalog')}
        </button>
      )}

      <datalist id={saranId}>
        {kenalan.slice(0, 300).map((c) => (
          <option key={c.name} value={c.name} />
        ))}
      </datalist>
      <label className="block">
        <span className={labelCls}>{needBuyer ? tr('Data pembeli') : tr('Pembeli (opsional)')}</span>
        <input
          value={buyer}
          list={saranId}
          autoComplete="off"
          onChange={(e) => {
            setBuyer(e.target.value);
            setError('');
          }}
          maxLength={60}
          placeholder={needBuyer ? tr('mis. nama, no. HP, atau ID pelanggan') : tr('Nama / no. HP pembeli')}
          className={fieldCls}
        />
      </label>
      {reseller && (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-amber-50 px-3 py-2.5 dark:bg-amber-500/10">
          <span>
            <span className="block fs-13 font-bold text-amber-900 dark:text-amber-200">{tr('Pembeli reseller')}</span>
            <span className="block fs-11 text-amber-800/70 dark:text-amber-300/70">{tr('Harga pindah ke harga reseller')}</span>
          </span>
          <input
            type="checkbox"
            checked={reseller.on}
            onChange={(e) => {
              reseller.set(e.target.checked);
              setOverride(null);
            }}
            className="h-5 w-5 accent-amber-600"
          />
        </label>
      )}
      {staff ? (
        <p className="rounded-2xl bg-slate-50 px-3 py-2.5 fs-12 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          {tr('Masuk ke')} <b>{staff.accountName ?? tr('— belum ditentukan pemilik')}</b> {tr('· hari ini')}
        </p>
      ) : book && isOrder ? (
        <div className="space-y-2 rounded-2xl bg-violet-50 p-3 ring-1 ring-violet-200 dark:bg-violet-500/10 dark:ring-violet-500/30">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 fs-13 font-extrabold text-violet-900 dark:text-violet-200">
              <CalendarClock size={15} /> {tr('Pesanan · diambil nanti')}
            </p>
            <button type="button" onClick={() => setOrder({ ...order, on: false })} className="fs-12 font-bold text-violet-700 dark:text-violet-300">
              {tr('Jual sekarang saja')}
            </button>
          </div>
          <p className="fs-11 text-violet-900/80 dark:text-violet-200/80">
            {tr('Belum masuk omzet sampai diambil. DP (kalau ada) langsung masuk kas.')}
          </p>
          <label className="block">
            <span className={labelCls}>{tr('Nama pemesan')}</span>
            <input value={order.party} list={saranId} autoComplete="off" onChange={(e) => setOrder({ ...order, party: e.target.value, wa: waIkut(order, e.target.value) })} maxLength={60} placeholder={tr('Mis. Bu Ani')} className={fieldCls} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className={labelCls}>{tr('Tanggal ambil')}</span>
              <input type="date" value={order.pickup} min={toLocalDateString()} onChange={(e) => setOrder({ ...order, pickup: e.target.value })} className={fieldCls} />
            </label>
            <label className="block">
              <span className={labelCls}>{tr('WA (opsional)')}</span>
              <input
                value={order.wa}
                onChange={(e) => setOrder({ ...order, wa: e.target.value.replace(/[^\d+\s-]/g, '').slice(0, 20) })}
                inputMode="tel"
                placeholder="08…"
                className={fieldCls}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className={labelCls}>{tr('DP (opsional)')}</span>
              <input
                value={order.dp ? Number(order.dp).toLocaleString('id-ID') : ''}
                onChange={(e) => setOrder({ ...order, dp: e.target.value.replace(/\D/g, '').slice(0, 12) })}
                inputMode="numeric"
                placeholder={tr('Rp')}
                className={cn(fieldCls, 'tabular-nums')}
              />
            </label>
            {Number(order.dp || 0) > 0 && (
              <label className="block">
                <span className={labelCls}>{tr('DP masuk ke')}</span>
                <select value={kas} onChange={(e) => setKasId(e.target.value)} className={fieldCls}>
                  {book.accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {accountEmoji(a.kind)} {a.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      ) : book ? (
        <BookSaleFields
          channels={channels}
          chType={chType}
          pickType={pickType}
          channel={channel}
          setChannel={setChannel}
          payMethod={payMethod}
          setPayMethod={setPayMethod}
          accounts={book.accounts}
          kas={kas}
          setKas={setKasId}
          fees={fees}
          setFees={setFees}
          feeTotal={feeTotal}
          total={total}
          settled={settled}
          setSettled={setSettled}
          date={date}
          setDate={setDate}
          bonReady={Boolean(book.bonReady)}
          bon={bon}
          setBon={(b) => setBon(b.party !== bon.party ? { ...b, wa: waIkut(bon, b.party) } : b)}
          saranId={saranId}
          extra={
            <>
            {isPro && book.bonReady && (
              <button
                type="button"
                onClick={() => setOrder({ ...order, on: true, party: order.party || bon.party })}
                className="flex items-center gap-1 fs-12 font-bold text-violet-600 dark:text-violet-300"
              >
                <CalendarClock size={13} /> {tr('Jadikan pesanan (diambil nanti, bisa DP)')}
              </button>
            )}
            {isPro ? (
              modalOpen ? (
                <label className="block">
                  <span className={labelCls}>{tr('Modal pesanan ini (harga beli ke supplier)')}</span>
                  <input
                    value={modal ? Number(modal).toLocaleString('id-ID') : ''}
                    onChange={(e) => setModal(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    inputMode="numeric"
                    placeholder={tr('Rp')}
                    autoFocus
                    className={cn(fieldCls, 'tabular-nums')}
                  />
                  <span className="mt-1 block fs-11 text-slate-500 dark:text-slate-400">
                    {tr('Dipakai untuk laba pesanan ini, menggantikan harga modal produk. Tidak dilihat akun tim.')}
                  </span>
                </label>
              ) : (
                <button type="button" onClick={() => setModalOpen(true)} className="fs-12 font-bold text-violet-600 dark:text-violet-300">
                  {tr('+ Isi modal pesanan ini (top up, dropship)')}
                </button>
              )
            ) : null}
            </>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={labelCls}>{tr('Masuk ke')}</span>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              disabled={accounts === null}
              className={fieldCls}
            >
              {(accounts ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>{tr('Tanggal')}</span>
            <input
              type="date"
              value={date}
              max={toLocalDateString()}
              onChange={(e) => setDate(e.target.value)}
              className={fieldCls}
            />
          </label>
        </div>
      )}
      {/* Panel kasir penuh: total + tombol bayar menempel di bawah panel (tidak perlu gulir). */}
      <div
        className={cn(
          'space-y-3',
          panel &&
            'sticky bottom-0 -mx-4 -mb-4 !mt-auto border-t border-slate-200 bg-white/95 p-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95',
        )}
      >
      <div className="rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
        <label className="flex items-center justify-between gap-3">
          <span className="fs-13 font-bold text-emerald-900 dark:text-emerald-200">
            {isOrder ? tr('Total pesanan') : book && chType === 'marketplace' ? tr('Harga jual') : isBon ? tr('Total bon') : tr('Total diterima')}
          </span>
          <span className="flex min-w-0 items-center gap-1 fsh-22 font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
            <span className="fs-14">{tr('Rp')}</span>
            <input
              value={total ? total.toLocaleString('id-ID') : ''}
              onChange={(e) => setOverride(e.target.value.replace(/\D/g, '').slice(0, 11))}
              inputMode="numeric"
              aria-label={tr('Total diterima')}
              className="w-36 min-w-0 bg-transparent text-right outline-none"
            />
          </span>
        </label>
        {override !== null && total !== sum && (
          <p className="mt-1 flex items-center justify-between fs-11 text-emerald-800/70 dark:text-emerald-300/70">
            <span>
              {tr('Harga katalog {a}', { a: formatIDR(sum) })}
              {total < sum ? ` · ${tr('potongan {a}', { a: formatIDR(sum - total) })}` : ''}
            </span>
            <button type="button" onClick={() => setOverride(null)} className="font-bold underline">
              {tr('Pakai harga katalog')}
            </button>
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={save}
        disabled={busy || !allLines.length}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 fs-15 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-40"
      >
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} {isOrder ? tr('Simpan pesanan') : isBon ? tr('Catat bon') : tr('Bayar & catat')}
      </button>
      </div>
      <p className="text-center fs-11 text-slate-400">
        {book
          ? tr('Masuk ke buku usaha — terpisah dari keuangan pribadimu.')
          : tr('Masuk sebagai pemasukan Usaha & Freelance › Penjualan.')}
      </p>
    </div>
  );
}

// Kasir buku usaha: Langsung (tanpa biaya: pilih cara bayar & kas) atau Marketplace (biaya diisi sendiri per
// baris, ditotal; uang bisa "belum cair" dulu). Keputusan Bos 2026-11-10.
function BookSaleFields(p: {
  channels: { langsung: string[]; marketplace: string[] };
  chType: 'langsung' | 'marketplace';
  pickType: (t: 'langsung' | 'marketplace') => void;
  channel: string;
  setChannel: (v: string) => void;
  payMethod: string;
  setPayMethod: (v: string) => void;
  accounts: ShopAccount[];
  kas: string;
  setKas: (v: string) => void;
  fees: { label: string; amount: string }[];
  setFees: (f: { label: string; amount: string }[]) => void;
  feeTotal: number;
  total: number;
  settled: boolean;
  setSettled: (v: boolean) => void;
  date: string;
  setDate: (v: string) => void;
  /** Isian tambahan di bawah (mis. modal pesanan, PRO). */
  extra?: React.ReactNode;
  bonReady: boolean;
  bon: { party: string; wa: string; due: string };
  setBon: (b: { party: string; wa: string; due: string }) => void;
  /** Id datalist nama pelanggan. */
  saranId: string;
}) {
  const { b, tr, trBebas, kat } = useTeks();
  const list = p.chType === 'langsung' ? p.channels.langsung : p.channels.marketplace;
  const chip = (on: boolean) =>
    cn(
      'rounded-full px-3 py-1.5 fs-12 font-bold transition-colors',
      on
        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300',
    );
  const kasSelect = (
    <label className="block">
      <span className={labelCls}>{tr('Masuk ke kas')}</span>
      <select value={p.kas} onChange={(e) => p.setKas(e.target.value)} className={fieldCls}>
        {p.accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {accountEmoji(a.kind)} {a.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="space-y-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/50">
      <div>
        <span className={labelCls}>{tr('Jual lewat')}</span>
        <div className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
          {(['langsung', 'marketplace'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => p.pickType(t)}
              aria-pressed={p.chType === t}
              className={cn(
                'rounded-full py-2 fs-13 font-bold',
                p.chType === t
                  ? t === 'langsung'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-orange-500 text-white'
                  : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {t === 'langsung' ? tr('Langsung') : tr('Marketplace')}
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(list.length ? list : [p.chType === 'langsung' ? 'Offline' : 'Shopee']).map((c) => (
            <button key={c} type="button" onClick={() => p.setChannel(c)} className={chip(p.channel === c)}>
              {trBebas(c)}
            </button>
          ))}
        </div>
      </div>
      {p.chType === 'langsung' ? (
        <>
          <div>
            <span className={labelCls}>{tr(b === 'id' ? 'Cara bayar' : 'Metode pembayaran')}</span>
            <div className="flex flex-wrap gap-1.5">
              {PAY_METHODS.map((m) => (
                <button key={m.id} type="button" onClick={() => p.setPayMethod(m.id)} className={chip(p.payMethod === m.id)}>
                  {m.id === 'lainnya' ? kat(m.label) : tr(m.label)}
                </button>
              ))}
              {p.bonReady && (
                <button type="button" onClick={() => p.setPayMethod('bon')} className={chip(p.payMethod === 'bon')}>
                  {tr('Bon · bayar nanti')}
                </button>
              )}
            </div>
          </div>
          {p.payMethod === 'bon' ? (
            <div className="space-y-2 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:ring-amber-500/30">
              <p className="fs-12 text-amber-900 dark:text-amber-200">
                {tr('Barang keluar sekarang, uangnya nanti. Masuk omzet hari ini, kas bertambah saat pelanggan bayar (bisa dicicil).')}
              </p>
              <label className="block">
                <span className={labelCls}>{tr('Nama pelanggan')}</span>
                <input
                  value={p.bon.party}
                  list={p.saranId}
                  autoComplete="off"
                  onChange={(e) => p.setBon({ ...p.bon, party: e.target.value })}
                  maxLength={60}
                  placeholder={tr('Mis. Bu Rina warung sebelah')}
                  className={fieldCls}
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className={labelCls}>{tr('WA (opsional)')}</span>
                  <input
                    value={p.bon.wa}
                    onChange={(e) => p.setBon({ ...p.bon, wa: e.target.value.replace(/[^\d+\s-]/g, '').slice(0, 20) })}
                    inputMode="tel"
                    placeholder="08…"
                    className={fieldCls}
                  />
                </label>
                <label className="block">
                  <span className={labelCls}>{tr('Jatuh tempo (opsional)')}</span>
                  <input type="date" value={p.bon.due} min={toLocalDateString()} onChange={(e) => p.setBon({ ...p.bon, due: e.target.value })} className={fieldCls} />
                </label>
              </div>
              <label className="block">
                <span className={labelCls}>{tr('Tanggal')}</span>
                <input type="date" value={p.date} max={toLocalDateString()} onChange={(e) => p.setDate(e.target.value)} className={fieldCls} />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {kasSelect}
              <label className="block">
                <span className={labelCls}>{tr('Tanggal')}</span>
                <input type="date" value={p.date} max={toLocalDateString()} onChange={(e) => p.setDate(e.target.value)} className={fieldCls} />
              </label>
            </div>
          )}
        </>
      ) : (
        <>
          <div>
            <span className={labelCls}>{tr('Biaya {a} (isi sendiri)', { a: trBebas(p.channel) })}</span>
            <ul className="space-y-1.5">
              {p.fees.map((f, i) => (
                <li key={i} className="grid grid-cols-[1fr_110px_auto] gap-1.5">
                  <input
                    value={f.label}
                    onChange={(e) => p.setFees(p.fees.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    maxLength={60}
                    aria-label={tr('Nama biaya')}
                    className={cn(fieldCls, 'px-3 py-2 fs-13')}
                  />
                  <input
                    value={f.amount ? Number(f.amount).toLocaleString('id-ID') : ''}
                    onChange={(e) =>
                      p.setFees(p.fees.map((x, j) => (j === i ? { ...x, amount: e.target.value.replace(/\D/g, '').slice(0, 10) } : x)))
                    }
                    inputMode="numeric"
                    placeholder={tr('Rp')}
                    aria-label={tr('Nominal {a}', { a: f.label || tr('biaya') })}
                    className={cn(fieldCls, 'px-3 py-2 fs-13 tabular-nums')}
                  />
                  <button
                    type="button"
                    onClick={() => p.setFees(p.fees.filter((_, j) => j !== i))}
                    aria-label={tr('Hapus {a}', { a: f.label || tr('biaya') })}
                    className="flex w-9 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X size={15} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {FEE_CHIPS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() =>
                    p.setFees([...p.fees, { label: c === 'Biaya admin' ? `Biaya admin ${p.channel}` : c, amount: '' }].slice(0, 12))
                  }
                  className="flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 fs-11 font-bold text-orange-700 hover:bg-orange-100 dark:bg-orange-500/10 dark:text-orange-300"
                >
                  <Plus size={11} /> {trBebas(c)}
                </button>
              ))}
            </div>
          </div>
          <dl className="space-y-1 rounded-xl bg-white p-2.5 fs-13 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <dt>{tr('Total potongan')}</dt>
              <dd className="font-bold tabular-nums text-rose-600 dark:text-rose-400">−{formatIDR(p.feeTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-bold text-slate-700 dark:text-slate-200">{tr('Uang diterima')}</dt>
              <dd className="font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                {formatIDR(Math.max(0, p.total - p.feeTotal))}
              </dd>
            </div>
          </dl>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="block fs-13 font-bold text-slate-800 dark:text-slate-100">{tr('Uang sudah cair')}</span>
              <span className="block fs-11 text-slate-500 dark:text-slate-400">
                {tr('Belum? Biarkan mati — tandai cair nanti di Beranda.')}
              </span>
            </span>
            <input type="checkbox" checked={p.settled} onChange={(e) => p.setSettled(e.target.checked)} className="h-5 w-5 accent-emerald-600" />
          </label>
          <div className={cn('grid gap-2', p.settled ? 'grid-cols-2' : 'grid-cols-1')}>
            {p.settled && kasSelect}
            <label className="block">
              <span className={labelCls}>{tr('Tanggal')}</span>
              <input type="date" value={p.date} max={toLocalDateString()} onChange={(e) => p.setDate(e.target.value)} className={fieldCls} />
            </label>
          </div>
        </>
      )}
      {p.extra}
    </div>
  );
}

type RecentRow = { id: string; type: string; amount: number; note?: string | null; createdAt: string };
function RecentSales({ sales }: { sales: RecentRow[] }) {
  const { tr } = useTeks();
  if (!sales.length) return null;
  // createdAt: ISO (buku usaha) atau epoch ms dalam string (transaksi lama).
  const ms = (v: string) => (/^\d+$/.test(v) ? Number(v) : new Date(v).getTime() || 0);
  const list = [...sales].sort((a, b) => ms(b.createdAt) - ms(a.createdAt)).slice(0, 10);
  return (
    <section className="rounded-[26px] bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
      <p className="fs-14 font-extrabold text-slate-900 dark:text-white">{tr('Hari ini')}</p>
      <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
        {list.map((t) => {
          const out = t.type === 'pengeluaran';
          return (
            <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex min-w-0 items-center gap-1.5 fs-13 text-slate-700 dark:text-slate-200">
                {out && (
                  <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 fs-10 font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                    {tr('Biaya')}
                  </span>
                )}
                {(t.note ?? '').endsWith(' · via website') && (
                  <span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 fs-10 font-bold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                    {tr('🌐 Website')}
                  </span>
                )}
                <span className="truncate">
                  {(t.note ?? '').replace(/^\[[^\]]*\]\s*/, '').replace(/ · via website$/, '') || tr('Penjualan')}
                </span>
              </span>
              <span
                className={cn(
                  'shrink-0 fs-13 font-extrabold tabular-nums',
                  out ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-300',
                )}
              >
                {out ? '−' : '+'}
                {formatIDR(Math.round(t.amount))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

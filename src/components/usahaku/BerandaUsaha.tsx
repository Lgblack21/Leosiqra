'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Camera,
  Check,
  Clock,
  FileText,
  Loader2,
  CalendarClock,
  ChevronRight,
  MessageCircle,
  NotebookPen,
  Plus,
  ReceiptText,
  Trash2,
  Undo2,
  Wallet,
} from 'lucide-react';
import { accountService } from '@/lib/services/accountService';
import { isCreditAccountType } from '@/lib/creditCard';
import { shopService, type Shop } from '@/lib/services/shopService';
import { shopBookService, type BookEntry, type ShopBook } from '@/lib/services/shopBookService';
import { stockService, type StockMaterial } from '@/lib/services/stockService';
import { ACCOUNT_KINDS, SHOP_KINDS, accountEmoji, kindOf, payLabel } from '@/lib/usaha/jenis';
import { cn, formatIDR, toLocalDateString } from '@/lib/utils';
import { ExpenseForm } from '@/components/ladang/ExpenseForm';
import { fieldCls, labelCls } from '@/components/ladang/UsahaView';
import { UsahaSheet } from './UsahaSheet';
import { BiayaRutin } from './BiayaRutin';
import { ReturForm } from './ReturForm';
import { InvoiceSheet } from './Invoice';
import { PanelUtama } from './PinjamanUi';
import { LihatNota } from './FotoNota';
import { shopSalesService } from '@/lib/services/shopSalesService';
import { GrafikOmzet, ProdukTerlaris, useRingkasanToko } from './RingkasanGrafik';
import { reminderText } from '@/components/ladang/TagihView';
import { fmtDay as fmtDayId, useFmtDay } from '@/lib/usaha/tanggal';
import { usePlan } from '@/lib/usePlan';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

const money = (v: string) => Number(v.replace(/\D/g, '').slice(0, 11) || '0');
const moneyText = (n: number) => (n ? n.toLocaleString('id-ID') : '');

// ── Aktivasi: pilih jenis toko + kas usaha pertama ────────────────────────────
export function MulaiBukuUsaha({ shop, onDone }: { shop: Shop; onDone: (m: string) => void }) {
  const { tr, trBebas } = useTeks();
  const [kind, setKind] = useState(shop.kind ?? '');
  const [name, setName] = useState(() => tr('Kas toko'));
  const [accKind, setAccKind] = useState('kas');
  const [opening, setOpening] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());

  const save = async () => {
    if (!kind) return setError('Pilih jenis usahamu dulu.');
    if (!name.trim()) return setError('Beri nama kas, mis. Kas toko.');
    setBusy(true);
    setError('');
    try {
      const k = kindOf(kind);
      await shopService.update(shop.id, { kind, ...(k ? { channels: k.channels } : {}) });
      await shopBookService.createAccount(shop.id, { name: name.trim(), kind: accKind, opening, requestId });
      onDone('Buku usaha aktif. Penjualan & biaya sekarang masuk kas usaha.');
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal menyimpan.');
    }
    setBusy(false);
  };

  return (
    <section className="space-y-5 rounded-[28px] bg-white p-5 ring-1 ring-slate-100 md:p-7 dark:bg-slate-900 dark:ring-slate-800">
      <div>
        <p className="fsh-22 font-black tracking-tight text-slate-900 dark:text-white">{tr('Pisahkan uang usaha')}</p>
        <p className="mt-1 fs-14 leading-relaxed text-slate-500 dark:text-slate-400">
          {tr(
            'Sekarang penjualan {a} masih masuk rekening pribadimu. Aktifkan buku usaha supaya uang usaha punya kas sendiri dan tidak tercampur dengan keuangan pribadi. Data lama tetap aman, tidak dipindah.',
            { a: shop.name },
          )}
        </p>
      </div>

      <div>
        <p className="mb-2 fs-14 font-extrabold text-slate-900 dark:text-white">{tr('1. Jenis usahamu')}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SHOP_KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setKind(k.id)}
              aria-pressed={kind === k.id}
              className={cn(
                'rounded-2xl p-3 text-left ring-1 transition-colors',
                kind === k.id
                  ? 'bg-emerald-50 ring-2 ring-emerald-500 dark:bg-emerald-500/10'
                  : 'bg-slate-50 ring-slate-100 hover:bg-white dark:bg-slate-800/60 dark:ring-slate-800',
              )}
            >
              <span className="fsh-22">{k.emoji}</span>
              <span className="mt-1 block fs-13 font-extrabold text-slate-900 dark:text-white">{tr(k.label)}</span>
              <span className="mt-0.5 block fs-11 leading-snug text-slate-500 dark:text-slate-400">{tr(k.contoh)}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 fs-14 font-extrabold text-slate-900 dark:text-white">{tr('2. Kas usaha pertama')}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="block">
            <span className={labelCls}>{tr('Nama kas')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className={fieldCls} />
          </label>
          <label className="block">
            <span className={labelCls}>{tr('Jenis')}</span>
            <select value={accKind} onChange={(e) => setAccKind(e.target.value)} className={fieldCls}>
              {ACCOUNT_KINDS.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.emoji} {tr(k.label)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>{tr('Saldo sekarang (opsional)')}</span>
            <input
              value={moneyText(opening)}
              onChange={(e) => setOpening(money(e.target.value))}
              inputMode="numeric"
              placeholder={tr('Rp 0')}
              className={cn(fieldCls, 'tabular-nums')}
            />
          </label>
        </div>
        <p className="mt-2 fs-12 text-slate-500 dark:text-slate-400">
          {tr('Kas lain (rekening bank usaha, saldo Shopee, deposit supplier) bisa ditambah nanti di ⚙️ Pengaturan.')}
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">
          {trBebas(error)}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 fs-15 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} {tr('Aktifkan buku usaha')}
      </button>
    </section>
  );
}

// ── Beranda: ringkasan, kas, belum cair, riwayat ─────────────────────────────
type Form =
  | { k: 'biaya' }
  | { k: 'setor' }
  | { k: 'ambil' }
  | { k: 'pindah' }
  | { k: 'cair' | 'retur' | 'nota'; entry: BookEntry }
  | { k: 'bon' | 'utang'; entry: BookEntry; sisa: number }
  | { k: 'o_dp' | 'o_ambil' | 'o_batal'; entry: BookEntry; dp: number };
export type BerandaView = 'ringkasan' | 'kas' | 'biaya' | 'tagihan';
const KAS_TYPES = new Set(['setor', 'ambil', 'pindah', 'saldo_awal', 'pinjam_cair', 'pinjam_admin', 'angsuran', 'simpanan_tarik', 'pinjam_bunga', 'pinjam_denda', 'tutup_kas']);
// Setoran tim masuk riwayat Kas hanya kalau uangnya benar-benar pindah kas.
const masukKas = (e: ShopBook['entries'][number]) => KAS_TYPES.has(e.type) || (e.type === 'setor_tim' && Boolean(e.accountId));
// Filter riwayat Kas per jenis uang (usaha simpan pinjam): admin, cicilan, simpanan dipisah.
type KasEntry = ShopBook['entries'][number];
const KAS_FILTER: [string, Teks, (e: KasEntry) => boolean][] = [
  ['semua', 'Semua', () => true],
  ['cair', 'Pencairan', (e) => e.type === 'pinjam_cair'],
  ['admin', 'Admin', () => false], // dirender RincianUang (nama + nominal)
  ['cicilan', 'Cicilan', (e) => e.type === 'angsuran' || e.type === 'pinjam_bunga' || e.type === 'pinjam_denda'],
  ['simpanan', 'Simpanan', () => false], // dirender RincianUang
  ['modal', 'Modal & pindah', (e) => e.type === 'setor' || e.type === 'ambil' || e.type === 'pindah' || e.type === 'setor_tim' || e.type === 'saldo_awal'],
];
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
// WA pelanggan → nomor internasional untuk wa.me (08… → 628…). Tanpa nomor: pilih kontak di WA.
const waLink = (wa: string | null, text: string) => {
  const n = (wa ?? '').replace(/\D/g, '').replace(/^0/, '62');
  return `https://wa.me/${n.length >= 9 ? n : ''}?text=${encodeURIComponent(text)}`;
};

export function BerandaUsaha({
  shop,
  book,
  variant,
  onToast,
  onOpenKasir,
  onRange,
  view = 'ringkasan',
  onNav,
}: {
  shop: Shop;
  book: ShopBook;
  variant: 'web' | 'app';
  onToast: (m: string) => void;
  onOpenKasir: () => void;
  /** Tarik data per tanggal/bulan (null = bulan ini). */
  onRange: (r: { from: string; to: string } | null) => void;
  /** Bagian yang ditampilkan (menu samping Usahaku). */
  view?: BerandaView;
  onNav?: (v: Exclude<BerandaView, 'ringkasan'> | 'laporan') => void;
}) {
  const { b, tr, trBebas, kat } = useTeks();
  const fmtDay = useFmtDay();
  const [form, setForm] = useState<Form | null>(null);
  const [invoice, setInvoice] = useState<string | null>(null);
  const [kasFilter, setKasFilter] = useState('semua');
  const [materials, setMaterials] = useState<StockMaterial[]>([]);
  const kas = book.accounts.filter((a) => !a.archived);
  const totalKas = kas.reduce((a, k) => a + k.balance, 0);
  // Menunggu = marketplace belum cair + bon pelanggan belum lunas (dipisah tampilannya).
  const marketPending = book.pending.filter((e) => e.payMethod !== 'bon' && e.payMethod !== 'tempo' && e.type !== 'pesanan');
  const utangs = book.pending.filter((e) => e.type === 'biaya' && e.payMethod === 'tempo').sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'));
  const sisaUtang = (e: BookEntry) => Math.max(0, e.amount - (book.paid[e.id] ?? 0));
  const utangTotal = utangs.reduce((a, e) => a + sisaUtang(e), 0);
  // Retur, invoice, dan foto nota hanya untuk toko; usaha pinjaman tidak ikut.
  const toko = book.bonReady && shop.kind !== 'pinjaman';
  const isPro = usePlan();
  const orders = book.pending.filter((e) => e.type === 'pesanan').sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  const dpOf = (e: BookEntry) => book.paid[e.id] ?? 0;
  const bons = book.pending.filter((e) => e.payMethod === 'bon');
  const sisaBon = (e: BookEntry) => Math.max(0, e.amount - (book.paid[e.id] ?? 0));
  const bonTotal = bons.reduce((a, e) => a + sisaBon(e), 0);
  const today = toLocalDateString();
  const pendingTotal = marketPending.reduce((a, e) => a + e.net, 0);
  const label = usePeriodLabel()(book.range);
  const usahaPinjam = book.entries.some((e) => e.type === 'pinjam_cair' || e.type === 'angsuran');
  const uang = useMemo(() => uangPinjaman(book.entries), [book.entries]);
  const kind = kindOf(shop.kind);
  const accName = (id: string | null) => kas.find((a) => a.id === id)?.name ?? book.accounts.find((a) => a.id === id)?.name ?? '—';

  useEffect(() => {
    stockService
      .get(shop.id)
      .then((d) => setMaterials(d.materials.filter((m) => !m.archived_at)))
      .catch(() => setMaterials([]));
  }, [shop.id]);

  const remove = async (e: BookEntry) => {
    const what: Teks =
      e.type === 'jual' ? 'penjualan' : e.type === 'biaya' ? 'biaya' : e.type === 'setor' ? 'setoran' : e.type === 'ambil' ? 'pengambilan' : e.type === 'bayar_piutang' ? 'pembayaran bon' : e.type === 'bayar_utang' ? 'pembayaran utang' : e.type === 'pesanan' ? 'pesanan' : e.type === 'dp' ? 'DP' : e.type === 'retur' ? 'retur' : e.type === 'tutup_kas' ? 'tutup kasir' : 'catatan';
    if (!window.confirm(
        tr(
          e.type === 'setor' || e.type === 'ambil'
            ? 'Hapus {a} {b}? Saldo kas & rekening pribadi ikut kembali.'
            : 'Hapus {a} {b}? Saldo kas ikut kembali.',
          { a: tr(what), b: formatIDR(e.amount) },
        ),
      )) return;
    try {
      await shopBookService.removeEntry(shop.id, e.id);
      onToast('Catatan dihapus, saldo dikembalikan.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menghapus.');
    }
  };

  const stat = (label: string, value: string, tone = 'text-slate-900 dark:text-white', hint?: string) => (
    <div className="min-w-0 rounded-3xl bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
      <p className="truncate fs-12 font-semibold text-slate-500 dark:text-slate-400">{label}</p>
      <p className={cn('truncate fsh-22 font-black tabular-nums tracking-tight', tone)}>{value}</p>
      {hint && <p className="truncate fs-11 text-slate-400">{hint}</p>}
    </div>
  );
  const action = (k: Form['k'], label: Teks, Icon: typeof Wallet, tone: string) => (
    <button
      type="button"
      onClick={() => setForm({ k } as Form)}
      className="flex flex-col items-center gap-1.5 rounded-2xl bg-white p-3 fs-12 font-bold text-slate-700 ring-1 ring-slate-100 hover:ring-slate-300 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
    >
      <span className={cn('flex h-10 w-10 items-center justify-center rounded-2xl', tone)}>
        <Icon size={19} />
      </span>
      {tr(label)}
    </button>
  );

  return (
    <div className="space-y-4">
      {view === 'ringkasan' && (
        <>
          <PeriodPicker range={book.range} onRange={onRange} />
          <RingkasanAngka shop={shop} book={book} label={label} isPro={isPro} stat={stat} onLaporan={onNav && (() => onNav('laporan'))}>
            {stat(tr('Total kas usaha'), formatIDR(totalKas))}
            {bonTotal > 0 && !pendingTotal
              ? stat(tr('Bon belum dibayar'), formatIDR(bonTotal), 'text-amber-600', tr('{n} bon pelanggan', { n: bons.length }))
              : stat(
                  tr('Belum cair'),
                  formatIDR(pendingTotal),
                  pendingTotal ? 'text-orange-600' : undefined,
                  `${tr('{n} pesanan marketplace', { n: marketPending.length })}${bonTotal ? ` · ${tr('bon {a}', { a: formatIDR(bonTotal) })}` : ''}`,
                )}
          </RingkasanAngka>

          <div className="grid grid-cols-4 gap-2">
            {action('biaya', 'Catat biaya', ReceiptText, 'bg-rose-50 text-rose-600 dark:bg-rose-500/10')}
            {action('setor', 'Setor modal', ArrowDownLeft, 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10')}
            {action('ambil', 'Ambil uang', ArrowUpRight, 'bg-amber-50 text-amber-600 dark:bg-amber-500/10')}
            {action('pindah', 'Pindah kas', ArrowLeftRight, 'bg-sky-50 text-sky-600 dark:bg-sky-500/10')}
          </div>

          {(orders.length > 0 || bons.length > 0 || utangs.length > 0 || marketPending.length > 0) && onNav && (
            <section className="rounded-[26px] bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
              <p className="fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Perlu ditindaklanjuti')}</p>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {(
                  [
                    orders.length > 0 && ['tagihan', CalendarClock, 'Pesanan belum diambil', tr('{n} pesanan', { n: orders.length }), 'text-violet-600'],
                    bons.length > 0 && ['tagihan', NotebookPen, 'Bon pelanggan', formatIDR(bonTotal), 'text-amber-600'],
                    marketPending.length > 0 && ['tagihan', Clock, 'Menunggu cair', formatIDR(pendingTotal), 'text-orange-600'],
                    utangs.length > 0 && ['biaya', ReceiptText, 'Utang ke supplier', formatIDR(utangTotal), 'text-rose-600'],
                  ].filter(Boolean) as [Exclude<BerandaView, 'ringkasan'>, typeof Wallet, Teks, string, string][]
                ).map(([to, Icon, t, v, tone]) => (
                  <li key={t}>
                    <button
                      type="button"
                      onClick={() => onNav(to)}
                      className="flex w-full items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2.5 text-left hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800"
                    >
                      <Icon size={18} className={tone} />
                      <span className="min-w-0 flex-1 truncate fs-13 font-semibold text-slate-700 dark:text-slate-200">{tr(t)}</span>
                      <span className="fs-13 font-extrabold tabular-nums text-slate-900 dark:text-white">{v}</span>
                      <ChevronRight size={16} className="text-slate-400" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Riwayat
            entries={book.entries}
            accName={accName}
            onRemove={remove}
            onRetur={toko ? (entry) => setForm({ k: 'retur', entry }) : undefined}
            onInvoice={toko ? (entry) => setInvoice(entry.id) : undefined}
            onNota={toko ? (entry) => setForm({ k: 'nota', entry }) : undefined}
            label={label}
            truncated={book.truncated}
            perHari
          />
          {kind && (
            <p className="rounded-2xl bg-slate-50 px-4 py-3 fs-12 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
              {kind.emoji} <b>{tr('Tips {a}:', { a: tr(kind.label) })}</b> {tr(kind.tip)}
            </p>
          )}
        </>
      )}

      {view === 'kas' && (
        <>
          <section className="rounded-[26px] bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
            <p className="fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Kas usaha')}</p>
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {kas.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-2.5">
                  <span className="fsh-20">{accountEmoji(a.kind)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate fs-14 font-bold text-slate-800 dark:text-slate-100">{a.name}</span>
                    {a.isDefault && <span className="block fs-11 text-slate-400">{tr('Kas utama (kasir tim & website)')}</span>}
                  </span>
                  <span className={cn('fs-15 font-extrabold tabular-nums', a.balance < 0 ? 'text-rose-600' : 'text-slate-900 dark:text-white')}>
                    {formatIDR(a.balance)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid grid-cols-3 gap-2">
            {action('setor', 'Setor modal', ArrowDownLeft, 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10')}
            {action('ambil', 'Ambil uang', ArrowUpRight, 'bg-amber-50 text-amber-600 dark:bg-amber-500/10')}
            {action('pindah', 'Pindah kas', ArrowLeftRight, 'bg-sky-50 text-sky-600 dark:bg-sky-500/10')}
          </div>
          <PeriodPicker range={book.range} onRange={onRange} />
          {usahaPinjam && (
            <PanelUtama className="p-4 pb-5 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-center md:gap-6 md:p-6">
              <div>
                <p className="fs-13 font-semibold text-white/75">{tr('Uang kas kita')} · {label}</p>
                <p className="fsh-26 font-extrabold tabular-nums tracking-tight md:fsh-28">{formatIDR(uang.adminTotal + uang.cicilan + uang.denda)}</p>
              </div>
              <dl className="mt-3 divide-y divide-white/10 border-t border-white/10 md:mt-0 md:border-l md:border-t-0 md:pl-6">
                {[
                  [tr('Admin'), uang.adminTotal],
                  [uang.adaBunga ? tr('Cicilan & bunga') : tr('Cicilan'), uang.cicilan],
                  ...(uang.denda > 0 ? [[tr('Denda telat'), uang.denda]] : []),
                  [tr('Simpanan peminjam (titipan, terpisah)'), uang.simpananTotal],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-3 py-2 fs-13">
                    <dt className="text-white/75">{k}</dt>
                    <dd className="shrink-0 font-extrabold tabular-nums">{formatIDR(Number(v))}</dd>
                  </div>
                ))}
              </dl>
            </PanelUtama>
          )}
          {usahaPinjam && (
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 no-scrollbar" role="tablist" aria-label={tr('Jenis uang')}>
              {KAS_FILTER.map(([id, l]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={kasFilter === id}
                  onClick={() => setKasFilter(id)}
                  className={cn(
                    'shrink-0 rounded-full px-3.5 py-1.5 fs-12 font-bold',
                    kasFilter === id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700',
                  )}
                >
                  {tr(l)}
                </button>
              ))}
            </div>
          )}
          {usahaPinjam && kasFilter === 'admin' ? (
            <RincianUang judul="admin" baris={uang.admin} total={uang.adminTotal} label={label} />
          ) : usahaPinjam && kasFilter === 'simpanan' ? (
            <RincianUang judul="simpanan" baris={uang.simpanan} total={uang.simpananTotal} label={label} />
          ) : (
            <Riwayat
              entries={book.entries.filter((e) => (masukKas(e) || (usahaPinjam && e.type === 'biaya' && e.category === 'Hadiah anggota')) && (KAS_FILTER.find(([id]) => id === kasFilter)?.[2] ?? (() => true))(e))}
              accName={accName}
              onRemove={remove}
              label={label}
              truncated={book.truncated}
              perHari
            />
          )}
        </>
      )}

      {view === 'biaya' && (
        <>
          <button
            type="button"
            onClick={() => setForm({ k: 'biaya' })}
            className="flex w-full items-center gap-3 rounded-[26px] bg-white p-4 text-left ring-1 ring-slate-100 hover:ring-slate-300 dark:bg-slate-900 dark:ring-slate-800"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/10">
              <ReceiptText size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block fs-16 font-extrabold text-slate-900 dark:text-white">{tr('Catat biaya')}</span>
              <span className="block truncate fs-12 text-slate-500 dark:text-slate-400">
                {tr('Belanja bahan, ongkir, sewa, gaji')}
                {isPro && book.bonReady ? ` · ${tr('bisa tempo (bayar nanti)')}` : ''}
              </span>
            </span>
            <Plus size={20} className="text-slate-400" />
          </button>
          {utangs.length > 0 && (
            <section className="rounded-[26px] bg-rose-50 p-4 ring-1 ring-rose-100 dark:bg-rose-500/10 dark:ring-rose-500/20">
              <p className="flex items-center justify-between gap-2 fs-15 font-extrabold text-rose-900 dark:text-rose-200">
                <span className="flex items-center gap-1.5">
                  <ReceiptText size={16} /> {tr('Utang ke supplier')}
                </span>
                <span className="tabular-nums">{formatIDR(utangTotal)}</span>
              </p>
              <ul className="mt-2 space-y-2">
                {utangs.map((e) => {
                  const sisa = sisaUtang(e);
                  const d = e.dueDate ?? '';
                  const telat = Boolean(d && d < today);
                  const dekat = Boolean(d && !telat && d <= addDays(today, 3));
                  return (
                    <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 dark:bg-slate-900">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate fs-13 font-bold text-slate-800 dark:text-slate-100">
                          {e.buyer || e.party || tr('Supplier')} · {e.note || (e.category && (e.category === 'Lainnya' ? kat(e.category) : trBebas(e.category))) || tr('Pembelian')}
                        </span>
                        <span className="block fs-11 text-slate-500">
                          {fmtDay(e.date)} · {formatIDR(e.amount)}
                          {book.paid[e.id] ? ` · ${tr('sudah dibayar {a}', { a: formatIDR(book.paid[e.id]) })}` : ''}
                          {d && (
                            <span className={cn(telat ? 'font-bold text-rose-600' : dekat && 'font-bold text-amber-600')}>
                              {' '}
                              · {tr(telat ? 'lewat jatuh tempo {t}' : 'jatuh tempo {t}', { t: fmtDay(d) })}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="fs-14 font-extrabold tabular-nums text-rose-700 dark:text-rose-300">{formatIDR(sisa)}</span>
                      <button
                        type="button"
                        onClick={() => setForm({ k: 'utang', entry: e, sisa })}
                        className="rounded-full bg-slate-900 px-3 py-1.5 fs-12 font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                      >
                        {tr('Bayar')}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <BiayaRutin shop={shop} book={book} variant={variant} onToast={onToast} />
          <PeriodPicker range={book.range} onRange={onRange} />
          <Riwayat entries={book.entries.filter((e) => e.type === 'biaya' || e.type === 'bayar_utang')} accName={accName} onRemove={remove} label={label} truncated={book.truncated} perHari onNota={toko ? (entry) => setForm({ k: 'nota', entry }) : undefined} />
        </>
      )}

      {view === 'tagihan' && (
        <>
          {orders.length > 0 && (
            <section className="rounded-[26px] bg-violet-50 p-4 ring-1 ring-violet-100 dark:bg-violet-500/10 dark:ring-violet-500/20">
              <p className="flex items-center justify-between gap-2 fs-15 font-extrabold text-violet-900 dark:text-violet-200">
                <span className="flex items-center gap-1.5">
                  <CalendarClock size={16} /> {tr('Pesanan')}
                </span>
                <span className="fs-12 font-bold">{tr('{n} belum diambil', { n: orders.length })}</span>
              </p>
              <ul className="mt-2 space-y-2">
                {orders.map((e) => {
                  const dp = dpOf(e);
                  const d = e.dueDate ?? '';
                  const when = !d ? '' : d < today ? tr('telat ({t})', { t: fmtDay(d) }) : d === today ? tr('hari ini') : d === addDays(today, 1) ? tr('besok') : fmtDay(d);
                  return (
                    <li key={e.id} className="rounded-2xl bg-white p-3 dark:bg-slate-900">
                      <div className="flex items-start gap-3">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate fs-13 font-bold text-slate-800 dark:text-slate-100">
                            {e.buyer || e.party || tr('Pemesan')} · {e.product || e.note || tr('Pesanan')}
                          </span>
                          <span className="block fs-11 text-slate-500">
                            {tr('Ambil')} <b className={cn(d && d <= today ? 'text-rose-600' : 'text-slate-700 dark:text-slate-200')}>{when || '—'}</b> ·{' '}
                            {tr('DP {a} · sisa {b}', { a: formatIDR(dp), b: formatIDR(Math.max(0, e.amount - dp)) })}
                          </span>
                        </span>
                        <span className="fs-14 font-extrabold tabular-nums text-violet-700 dark:text-violet-300">{formatIDR(e.amount)}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setForm({ k: 'o_batal', entry: e, dp })}
                          className="rounded-full px-3 py-1.5 fs-12 font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {tr('Batal')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setInvoice(e.id)}
                          className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 fs-12 font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <FileText size={13} /> {b === 'en' ? 'Invoice' : tr('Invoice')}
                        </button>
                        {dp < e.amount && (
                          <button
                            type="button"
                            onClick={() => setForm({ k: 'o_dp', entry: e, dp })}
                            className="rounded-full bg-slate-100 px-3 py-1.5 fs-12 font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                          >
                            {tr('+ DP')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setForm({ k: 'o_ambil', entry: e, dp })}
                          className="rounded-full bg-violet-600 px-3 py-1.5 fs-12 font-bold text-white hover:bg-violet-700"
                        >
                          {tr('Diambil')}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {bons.length > 0 && (
            <section className="rounded-[26px] bg-amber-50 p-4 ring-1 ring-amber-100 dark:bg-amber-500/10 dark:ring-amber-500/20">
              <p className="flex items-center justify-between gap-2 fs-15 font-extrabold text-amber-900 dark:text-amber-200">
                <span className="flex items-center gap-1.5">
                  <NotebookPen size={16} /> {tr('Bon pelanggan')}
                </span>
                <span className="tabular-nums">{formatIDR(bonTotal)}</span>
              </p>
              <ul className="mt-2 space-y-2">
                {bons.map((e) => {
                  const sisa = sisaBon(e);
                  const telat = Boolean(e.dueDate && e.dueDate < today);
                  const who = e.buyer || e.party || tr('Pelanggan');
                  return (
                    <li key={e.id} className="rounded-2xl bg-white p-3 dark:bg-slate-900">
                      <div className="flex items-start gap-3">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate fs-13 font-bold text-slate-800 dark:text-slate-100">
                            {who} · {e.product || e.note || tr('Penjualan')}
                          </span>
                          <span className="block fs-11 text-slate-500">
                            {fmtDay(e.date)} · {formatIDR(e.amount)}
                            {book.paid[e.id] ? ` · ${tr('sudah dibayar {a}', { a: formatIDR(book.paid[e.id]) })}` : ''}
                            {e.dueDate && (
                              <span className={cn(telat && 'font-bold text-rose-600')}>
                                {' '}
                                · {tr(telat ? 'lewat jatuh tempo {t}' : 'jatuh tempo {t}', { t: fmtDay(e.dueDate) })}
                              </span>
                            )}
                          </span>
                        </span>
                        <span className="fs-14 font-extrabold tabular-nums text-amber-700 dark:text-amber-300">{formatIDR(sisa)}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setInvoice(e.id)}
                          className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 fs-12 font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <FileText size={13} /> {b === 'en' ? 'Invoice' : tr('Invoice')}
                        </button>
                        <a
                          href={waLink(e.wa, reminderText('sopan', e.buyer || e.party || 'Pelanggan', sisa, e.product || undefined))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 fs-12 font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <MessageCircle size={13} /> {tr('Ingatkan')}
                        </a>
                        <button
                          type="button"
                          onClick={() => setForm({ k: 'bon', entry: e, sisa })}
                          className="rounded-full bg-emerald-600 px-3 py-1.5 fs-12 font-bold text-white hover:bg-emerald-700"
                        >
                          {tr('Terima bayaran')}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {marketPending.length > 0 && (
            <section className="rounded-[26px] bg-orange-50 p-4 ring-1 ring-orange-100 dark:bg-orange-500/10 dark:ring-orange-500/20">
              <p className="flex items-center gap-1.5 fs-15 font-extrabold text-orange-900 dark:text-orange-200">
                <Clock size={16} /> {tr('Menunggu cair')}
              </p>
              <ul className="mt-2 space-y-2">
                {marketPending.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 dark:bg-slate-900">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate fs-13 font-bold text-slate-800 dark:text-slate-100">
                        {e.channel && trBebas(e.channel)} · {e.product || e.note || tr('Penjualan')}
                      </span>
                      <span className="block fs-11 text-slate-500">
                        {fmtDay(e.date)} · {tr('jual {a} · potongan {b}', { a: formatIDR(e.amount), b: formatIDR(e.fee) })}
                      </span>
                    </span>
                    <span className="fs-14 font-extrabold tabular-nums text-orange-700 dark:text-orange-300">{formatIDR(e.net)}</span>
                    <button
                      type="button"
                      onClick={() => setForm({ k: 'cair', entry: e })}
                      className="rounded-full bg-emerald-600 px-3 py-1.5 fs-12 font-bold text-white hover:bg-emerald-700"
                    >
                      {tr('Cair')}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!orders.length && !bons.length && !marketPending.length && (
            <p className="rounded-[26px] border-2 border-dashed border-slate-200 p-8 text-center fs-13 text-slate-400 dark:border-slate-800">
              {tr('Tidak ada pesanan, bon, atau uang marketplace yang menunggu. Catat dari kasir: pilih')} <b>{tr('Bon')}</b> {tr('atau')}{' '}
              <b>{tr('Jadikan pesanan')}</b>.
            </p>
          )}
        </>
      )}

      <UsahaSheet
        variant={variant}
        open={form !== null}
        onClose={() => setForm(null)}
        title={
          form?.k === 'biaya'
            ? tr('Catat biaya usaha')
            : form?.k === 'setor'
              ? tr('Setor modal')
              : form?.k === 'ambil'
                ? tr('Ambil uang usaha')
                : form?.k === 'pindah'
                  ? tr('Pindah antar kas')
                  : form?.k === 'bon'
                    ? tr('Terima bayaran bon')
                    : form?.k === 'utang'
                      ? tr('Bayar utang ke supplier')
                    : form?.k === 'o_dp'
                      ? tr('Tambah DP pesanan')
                      : form?.k === 'o_ambil'
                        ? tr('Pesanan diambil')
                        : form?.k === 'o_batal'
                          ? tr('Batalkan pesanan')
                          : form?.k === 'retur'
                            ? tr('Retur barang')
                          : form?.k === 'nota'
                            ? tr('Foto nota')
                          : tr('Uang sudah cair')
        }
      >
        {form?.k === 'biaya' && (
          <ExpenseForm
            shop={shop}
            materials={materials}
            kasList={kas.map((a) => ({ id: a.id, name: a.name }))}
            onSave={(input) => shopService.expense(shop.id, { ...input, accountId: input.accountId ?? '', book: true })}
            onNota={toko ? (entryId, foto) => shopSalesService.simpanNota(shop.id, entryId, foto) : undefined}
            allowTempo={Boolean(isPro && book.bonReady)}
            onDone={(m) => {
              setForm(null);
              onToast(m);
            }}
            onCancel={() => setForm(null)}
          />
        )}
        {(form?.k === 'setor' || form?.k === 'ambil' || form?.k === 'pindah') && (
          <TransferForm
            shop={shop}
            direction={form.k}
            book={book}
            onDone={(m) => {
              setForm(null);
              onToast(m);
            }}
            onOpenKasir={() => {
              setForm(null);
              onOpenKasir();
            }}
          />
        )}
        {(form?.k === 'o_dp' || form?.k === 'o_ambil' || form?.k === 'o_batal') && (
          <OrderForm
            shop={shop}
            mode={form.k}
            entry={form.entry}
            dp={form.dp}
            book={book}
            onDone={(m) => {
              setForm(null);
              onToast(m);
            }}
          />
        )}
        {(form?.k === 'bon' || form?.k === 'utang') && (
          <PayBonForm
            mode={form.k}
            shop={shop}
            entry={form.entry}
            sisa={form.sisa}
            book={book}
            onDone={(m) => {
              setForm(null);
              onToast(m);
            }}
          />
        )}
        {form?.k === 'retur' && (
          <ReturForm
            shop={shop}
            entry={form.entry}
            book={book}
            onDone={(m) => {
              setForm(null);
              onToast(m);
            }}
          />
        )}
        {form?.k === 'nota' && (
          <LihatNota
            shopId={shop.id}
            entry={form.entry}
            onDone={(m) => {
              setForm(null);
              onToast(m);
            }}
          />
        )}
        {form?.k === 'cair' && (
          <SettleForm
            shop={shop}
            entry={form.entry}
            book={book}
            onDone={(m) => {
              setForm(null);
              onToast(m);
            }}
          />
        )}
      </UsahaSheet>
      {toko && <InvoiceSheet shop={shop} entryId={invoice} variant={variant} onClose={() => setInvoice(null)} onToast={onToast} />}
    </div>
  );
}

const ENTRY_LABEL: Record<string, Teks> = {
  jual: 'Jual',
  biaya: 'Biaya',
  setor: 'Setor modal',
  ambil: 'Ambil uang',
  pindah: 'Pindah kas',
  saldo_awal: 'Saldo awal',
  bayar_piutang: 'Terima bon',
  bayar_utang: 'Bayar utang',
  pesanan: 'Pesanan',
  dp: 'DP',
  pinjam_cair: 'Pinjaman keluar',
  pinjam_admin: 'Admin pinjaman',
  pinjam_bunga: 'Bayar bunga',
  pinjam_denda: 'Denda telat',
  setor_tim: 'Setoran tim',
  simpanan_tarik: 'Simpanan diambil',
  angsuran: 'Angsuran',
  retur: 'Retur',
  tutup_kas: 'Tutup kasir',
};
type BarisUang = { id: string; nama: string; nominal: number; ket?: Teks };
// Uang usaha simpan pinjam per jenis (periode terpilih). Admin + cicilan = uang kas kita; simpanan = titipan peminjam.
function uangPinjaman(entries: BookEntry[]) {
  const admin: BarisUang[] = [];
  const simpanan: BarisUang[] = [];
  let cicilan = 0;
  let adaBunga = false;
  let denda = 0;
  for (const e of entries) {
    if (e.status === 'batal') continue;
    const nama = e.buyer || e.party || e.note || '';
    if (e.type === 'pinjam_admin') admin.push({ id: e.id, nama, nominal: e.amount });
    else if (e.type === 'pinjam_cair') {
      // Pinjaman lama tanpa rincian fees: seluruh potongan = admin (simpanan baru ada belakangan, selalu punya fees).
      const adm = e.fees.length ? (e.fees.find((x) => x.label === 'admin')?.amount ?? 0) : e.fee;
      if (adm > 0) admin.push({ id: `${e.id}:admin`, nama, nominal: adm });
    } else if (e.type === 'angsuran' || e.type === 'pinjam_bunga') {
      cicilan += e.amount;
      if (e.type === 'pinjam_bunga') adaBunga = true;
    }
    else if (e.type === 'pinjam_denda') denda += e.amount;
    else if (e.type === 'simpanan_masuk') simpanan.push({ id: e.id, nama, nominal: e.amount });
    else if (e.type === 'simpanan_tarik') simpanan.push({ id: e.id, nama, nominal: -e.amount, ket: 'diambil' });
    else if (e.type === 'simpanan_pakai') simpanan.push({ id: e.id, nama, nominal: -e.amount, ket: 'bayar cicilan' });
  }
  const sum = (l: BarisUang[]) => l.reduce((a, b) => a + b.nominal, 0);
  return { admin, simpanan, cicilan, adaBunga, denda, adminTotal: sum(admin), simpananTotal: sum(simpanan) };
}

function RincianUang({ judul, baris, total, label }: { judul: 'admin' | 'simpanan'; baris: BarisUang[]; total: number; label: string }) {
  const { tr } = useTeks();
  if (!baris.length)
    return (
      <p className="rounded-[26px] border-2 border-dashed border-slate-200 p-6 text-center fs-13 text-slate-400 dark:border-slate-800">
        {tr('Belum ada {a} {b}.', { a: tr(judul), b: label })}
      </p>
    );
  return (
    <section className="rounded-[26px] bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {baris.map((b) => (
          <li key={b.id} className="flex items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1 truncate fs-14 font-semibold text-slate-800 dark:text-slate-100">
              {b.nama || tr('Peminjam')}
              {b.ket && <span className="ml-1.5 fs-11 font-normal text-slate-400">{tr(b.ket)}</span>}
            </span>
            <span className={cn('shrink-0 fs-14 font-extrabold tabular-nums', b.nominal < 0 ? 'text-rose-600' : 'text-emerald-700 dark:text-emerald-300')}>
              {b.nominal < 0 ? '−' : '+'}
              {formatIDR(Math.abs(b.nominal))}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-1 flex items-center justify-between border-t-2 border-slate-900 pt-2.5 fs-14 font-extrabold text-slate-900 dark:border-white dark:text-white">
        <span>{tr('Total {a}', { a: tr(judul) })}</span>
        <span className="tabular-nums">{formatIDR(total)}</span>
      </p>
    </section>
  );
}

// Angka utama + grafik Ringkasan. Laba = laba bersih Laporan (sudah dipotong modal barang) kalau modalnya
// tercatat & paket PRO; selain itu laba dasar kas, dan diberi tahu apa yang belum dipotong.
function RingkasanAngka({
  shop,
  book,
  label,
  isPro,
  stat,
  onLaporan,
  children,
}: {
  shop: Shop;
  book: ShopBook;
  label: string;
  isPro: boolean | null;
  stat: (label: string, value: string, tone?: string, hint?: string) => React.ReactNode;
  onLaporan?: () => void;
  children: React.ReactNode;
}) {
  const { tr } = useTeks();
  const { sum, loading } = useRingkasanToko(shop.id, book);
  const omzet = sum?.omzet ?? book.period.omzet;
  const nota = sum?.trx ?? book.period.nota;
  const bersih = Boolean(isPro && sum?.hppInfo.hasAny);
  const laba = bersih && sum ? sum.hppInfo.labaBersih : (sum?.laba ?? book.period.omzet - book.period.fee - book.period.biaya + book.period.selisih);
  const cakupan = Math.floor((sum?.hppInfo.coverage ?? 0) * 100);
  const hint = !bersih
    ? tr('belum dipotong modal barang')
    : cakupan < 100
      ? tr('modal baru tercatat {n}% omzet', { n: cakupan })
      : tr('setelah modal & biaya');
  const wait = <div className="h-[92px] animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800" />;
  return (
    <>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {loading ? wait : stat(tr('Omzet {a}', { a: label }), formatIDR(omzet), undefined, tr('{n} nota', { n: nota }))}
        {loading
          ? wait
          : stat(tr(bersih ? 'Laba bersih {a}' : 'Laba kas {a}', { a: label }), formatIDR(laba), laba < 0 ? 'text-rose-600' : 'text-emerald-700 dark:text-emerald-300', hint)}
        {children}
      </div>
      {sum && sum.omzet > 0 && (
        <div className={cn('grid gap-4', sum.buckets.length > 1 && 'lg:grid-cols-[3fr_2fr]')}>
          {sum.buckets.length > 1 && <GrafikOmzet key={`${book.range.from}${book.range.to}`} sum={sum} label={label} />}
          <ProdukTerlaris sum={sum} onLaporan={onLaporan} />
        </div>
      )}
    </>
  );
}

function Riwayat({
  entries,
  accName,
  onRemove,
  onRetur,
  onInvoice,
  onNota,
  label,
  truncated,
  perHari = false,
}: {
  entries: BookEntry[];
  accName: (id: string | null) => string;
  onRemove: (e: BookEntry) => void;
  /** Penjualan punya tombol Retur (toko dengan buku usaha). */
  onRetur?: (e: BookEntry) => void;
  onInvoice?: (e: BookEntry) => void;
  onNota?: (e: BookEntry) => void;
  label: string;
  truncated: boolean;
  /** Dikelompokkan per tanggal & ringkas. */
  perHari?: boolean;
}) {
  const { b, tr, trBebas, kat } = useTeks();
  const fmtDay = useFmtDay();
  const [all, setAll] = useState(false);
  const full = entries.filter((e) => !(e.type === 'saldo_awal' && e.amount === 0));
  const diretur = new Set(full.filter((e) => e.type === 'retur' && e.refId).map((e) => e.refId));
  const list = all ? full : full.slice(0, perHari ? 12 : 40);
  if (!full.length)
    return (
      <p className="rounded-[26px] border-2 border-dashed border-slate-200 p-6 text-center fs-13 text-slate-400 dark:border-slate-800">
        {tr('Belum ada catatan {a}.', { a: label })}
      </p>
    );
  return (
    <section className="rounded-[26px] bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
      <p className="fs-15 font-extrabold text-slate-900 dark:text-white">
        {tr('Riwayat {a}', { a: label })}{' '}
        <span className="fs-12 font-semibold text-slate-400">· {tr('{n} catatan', { n: full.length })}</span>
      </p>
      <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
        {list.map((e, i) => {
          const plus = e.type === 'jual' || e.type === 'setor' || e.type === 'saldo_awal' || e.type === 'bayar_piutang' || e.type === 'dp' || e.type === 'angsuran' || e.type === 'pinjam_admin' || e.type === 'pinjam_bunga' || e.type === 'pinjam_denda' || (e.type === 'tutup_kas' && e.net > 0);
          const cair = e.type === 'pinjam_cair'; // kas keluar = uang diserahkan (net), admin dipotong ada di fee
          const neutral = e.type === 'pindah' || e.type === 'setor_tim' || e.type === 'pesanan' || (e.type === 'tutup_kas' && e.net === 0); // pesanan belum menyentuh kas
          const detail = [
            perHari ? '' : e.date,
            e.type === 'jual' ? [e.channel && trBebas(e.channel), e.channelType === 'langsung' ? trBebas(payLabel(e.payMethod)) : '', e.reseller ? tr('reseller') : ''] : [],
            e.type === 'biaya' ? e.category && (e.category === 'Lainnya' ? kat(e.category) : trBebas(e.category)) : '',
            e.type === 'pindah' || e.type === 'setor_tim' ? `${accName(e.accountId)} → ${accName(e.toAccountId)}` : e.accountId ? accName(e.accountId) : '',
            e.byName ? tr('oleh {a}', { a: e.byName }) : '',
          ]
            .flat()
            .filter(Boolean)
            .join(' · ');
          return (
            <li key={e.id} className={cn('flex items-center gap-3 py-2.5', perHari && 'flex-wrap')}>
              {perHari && list[i - 1]?.date !== e.date && (
                <span className="basis-full pt-1 fs-12 font-bold text-slate-500 dark:text-slate-400">{fmtDay(e.date)}</span>
              )}
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 fs-10 font-bold',
                      e.type === 'jual'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : e.type === 'biaya'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                    )}
                  >
                    {e.type === 'jual' && b !== 'id' ? tr('Penjualan') : ENTRY_LABEL[e.type] ? tr(ENTRY_LABEL[e.type]) : e.type}
                  </span>
                  {e.status === 'menunggu' && (
                    <span className="shrink-0 rounded-full bg-orange-50 px-2 py-0.5 fs-10 font-bold text-orange-700">
                      {e.type === 'pesanan' ? tr('belum diambil') : e.payMethod === 'bon' ? tr('bon') : e.payMethod === 'tempo' ? tr('utang') : tr('belum cair')}
                    </span>
                  )}
                  {diretur.has(e.id) && (
                    <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 fs-10 font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">{tr('ada retur')}</span>
                  )}
                  {e.status === 'batal' && (
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 fs-10 font-bold text-slate-500">{tr('batal')}</span>
                  )}
                  <span className="truncate fs-13 font-semibold text-slate-800 dark:text-slate-100">
                    {(e.type === 'retur' ? e.note : e.product) || e.note || e.buyer || (e.type === 'jual' && b !== 'id' ? tr('Penjualan') : ENTRY_LABEL[e.type] && tr(ENTRY_LABEL[e.type]))}
                  </span>
                </span>
                <span className="block truncate fs-11 text-slate-400">{detail}</span>
                {cair && e.fee > 0 ? (
                  <span className="block truncate fs-11 text-slate-500">
                    {tr('Pinjaman {a} · dipotong {b}', {
                      a: formatIDR(e.amount),
                      b: e.fees.length
                        ? e.fees.map((f) => `${trBebas(f.label)} ${formatIDR(f.amount)}`).join(', ')
                        : `${tr('admin')} ${formatIDR(e.fee)}`,
                    })}
                  </span>
                ) : e.fee > 0 && (
                  <span className="block truncate fs-11 text-orange-600">
                    {tr('Potongan {a}', { a: formatIDR(e.fee) })}
                    {e.fees.length ? ` (${e.fees.map((f) => trBebas(f.label)).join(', ')})` : ''} ·{' '}
                    {tr('diterima {a}', { a: formatIDR(e.net) })}
                  </span>
                )}
              </span>
              <span
                className={cn(
                  'shrink-0 fs-14 font-extrabold tabular-nums',
                  neutral ? 'text-slate-600 dark:text-slate-300' : plus ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600',
                )}
              >
                {neutral ? '' : plus ? '+' : '−'}
                {formatIDR(cair ? e.net : e.type === 'tutup_kas' ? Math.abs(e.net) : e.amount)}
              </span>
              {onNota && e.type === 'biaya' && (
                <button
                  type="button"
                  onClick={() => onNota(e)}
                  aria-label={tr(e.nota ? 'Lihat foto nota {a}' : 'Tambah foto nota {a}', { a: e.note || tr('biaya') })}
                  title={e.nota ? tr('Lihat foto nota') : tr('Tambah foto nota')}
                  className={cn(
                    '-mr-2 shrink-0 rounded-full p-1.5',
                    e.nota
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800',
                  )}
                >
                  <Camera size={15} />
                </button>
              )}
              {onInvoice && (e.type === 'jual' || (e.type === 'pesanan' && e.status !== 'batal')) && (
                <button
                  type="button"
                  onClick={() => onInvoice(e)}
                  aria-label={tr('Invoice {a}', { a: e.product || e.note || tr('penjualan') })}
                  title={b === 'en' ? 'Invoice' : tr('Invoice')}
                  className="-mr-2 shrink-0 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                >
                  <FileText size={15} />
                </button>
              )}
              {onRetur && e.type === 'jual' && e.payMethod !== 'dp' && (
                <button
                  type="button"
                  onClick={() => onRetur(e)}
                  aria-label={tr('Retur {a}', { a: e.product || e.note || tr('penjualan') })}
                  title={tr('Retur barang')}
                  className="-mr-2 shrink-0 rounded-full p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-700 dark:hover:bg-amber-500/15"
                >
                  <Undo2 size={15} />
                </button>
              )}
              {e.type !== 'saldo_awal' && !cair && e.type !== 'pinjam_admin' && e.type !== 'pinjam_bunga' && (
                <button
                  type="button"
                  onClick={() => onRemove(e)}
                  aria-label={tr('Hapus catatan')}
                  className="shrink-0 rounded-full p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {!all && full.length > list.length && (
        <button type="button" onClick={() => setAll(true)} className="mt-2 w-full rounded-full bg-slate-100 py-2.5 fs-13 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {tr('Tampilkan semua ({n})', { n: full.length })}
        </button>
      )}
      {truncated && (
        <p className="mt-2 fs-11 text-slate-400">{tr('Ditampilkan 1.000 catatan terbaru — persempit rentang tanggal atau pakai Laporan untuk unduhan lengkap.')}</p>
      )}
    </section>
  );
}

// ── Pilih rentang: hari ini, kemarin, bulan ini, bulan lalu, pilih bulan, rentang tanggal ──
const ymd = (d: Date) => toLocalDateString(d);
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const lastDay = (y: number, m: number) => new Date(y, m, 0).getDate();
const presets = () => {
  const now = new Date();
  const today = ymd(now);
  const yest = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const m0 = `${today.slice(0, 8)}01`;
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const pm = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
  return [
    { id: 'hari', label: 'Hari ini', r: { from: today, to: today } },
    { id: 'kemarin', label: 'Kemarin', r: { from: yest, to: yest } },
    { id: 'bulan', label: 'Bulan ini', r: { from: m0, to: today } },
    { id: 'lalu', label: 'Bulan lalu', r: { from: `${pm}-01`, to: `${pm}-${lastDay(prev.getFullYear(), prev.getMonth() + 1)}` } },
  ] as const;
};
export const periodLabel = (r: { from: string; to: string }) => {
  if (!r.from) return 'bulan ini';
  const p = presets().find((x) => x.r.from === r.from && x.r.to === r.to);
  if (p) return p.label.toLowerCase();
  const [y, m] = r.from.split('-').map(Number);
  if (r.from.endsWith('-01') && r.to === `${r.from.slice(0, 8)}${lastDay(y, m)}`) return `${BULAN[m - 1]} ${y}`;
  return r.from === r.to ? fmtDayId(r.from) : `${fmtDayId(r.from)} – ${fmtDayId(r.to)}`;
};
const PRESET_KECIL = { hari: 'hari ini', kemarin: 'kemarin', bulan: 'bulan ini', lalu: 'bulan lalu' } as const;
/** periodLabel mengikuti bahasa aktif. */
export function usePeriodLabel(): (r: { from: string; to: string }) => string {
  const { b, tr, tgl } = useTeks();
  const fmt = useFmtDay();
  if (b === 'id') return periodLabel;
  return (r) => {
    if (!r.from) return tr('bulan ini');
    const p = presets().find((x) => x.r.from === r.from && x.r.to === r.to);
    if (p) return tr(PRESET_KECIL[p.id]);
    const [y, m] = r.from.split('-').map(Number);
    if (r.from.endsWith('-01') && r.to === `${r.from.slice(0, 8)}${lastDay(y, m)}`)
      return tgl(new Date(y, m - 1, 1), { month: 'short', year: 'numeric' });
    return r.from === r.to ? fmt(r.from) : `${fmt(r.from)} – ${fmt(r.to)}`;
  };
}
export function PeriodPicker({
  range,
  onRange,
}: {
  range: { from: string; to: string };
  onRange: (r: { from: string; to: string } | null) => void;
}) {
  const { tr } = useTeks();
  const labelRentang = usePeriodLabel();
  const [mode, setMode] = useState<'' | 'bulan' | 'rentang'>('');
  const [from, setFrom] = useState(range.from);
  const [to, setTo] = useState(range.to);
  const today = ymd(new Date());
  const list = presets();
  const active = list.find((p) => p.r.from === range.from && p.r.to === range.to)?.id ?? (range.from ? 'lain' : 'bulan');
  const chip = (on: boolean) =>
    cn(
      'shrink-0 rounded-full px-3.5 py-2 fs-12 font-bold',
      on ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700',
    );
  return (
    <div className="space-y-2">
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {list.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setMode('');
              onRange(p.id === 'bulan' ? null : p.r);
            }}
            className={chip(active === p.id && !mode)}
          >
            {tr(p.label)}
          </button>
        ))}
        <button type="button" onClick={() => setMode(mode === 'bulan' ? '' : 'bulan')} className={chip(mode === 'bulan')}>
          {tr('Pilih bulan')}
        </button>
        <button type="button" onClick={() => setMode(mode === 'rentang' ? '' : 'rentang')} className={chip(mode === 'rentang' || (active === 'lain' && !mode))}>
          {active === 'lain' && !mode ? labelRentang(range) : tr('Pilih tanggal')}
        </button>
      </div>
      {mode === 'bulan' && (
        <input
          type="month"
          max={today.slice(0, 7)}
          defaultValue={range.from.slice(0, 7)}
          onChange={(e) => {
            const v = e.target.value;
            if (!/^\d{4}-\d{2}$/.test(v)) return;
            const [y, m] = v.split('-').map(Number);
            const end = `${v}-${String(lastDay(y, m)).padStart(2, '0')}`;
            onRange({ from: `${v}-01`, to: end > today ? today : end });
            setMode('');
          }}
          aria-label={tr('Pilih bulan')}
          className={fieldCls}
        />
      )}
      {mode === 'rentang' && (
        <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <label className="block">
            <span className={labelCls}>{tr('Dari')}</span>
            <input type="date" value={from} max={to || today} onChange={(e) => setFrom(e.target.value)} className={fieldCls} />
          </label>
          <label className="block">
            <span className={labelCls}>{tr('Sampai')}</span>
            <input type="date" value={to} min={from} max={today} onChange={(e) => setTo(e.target.value)} className={fieldCls} />
          </label>
          <button
            type="button"
            disabled={!from || !to || from > to}
            onClick={() => {
              onRange({ from, to });
              setMode('');
            }}
            className="h-12 rounded-full bg-emerald-600 px-4 fs-13 font-bold text-white disabled:opacity-40"
          >
            {tr('Tarik')}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Setor modal / ambil uang / pindah kas ────────────────────────────────────
function TransferForm({
  shop,
  direction,
  book,
  onDone,
  onOpenKasir,
}: {
  shop: Shop;
  direction: 'setor' | 'ambil' | 'pindah';
  book: ShopBook;
  onDone: (m: string) => void;
  onOpenKasir: () => void;
}) {
  const { tr, trBebas } = useTeks();
  const kas = book.accounts.filter((a) => !a.archived);
  const [amount, setAmount] = useState(0);
  const [kasId, setKasId] = useState(kas.find((a) => a.isDefault)?.id ?? kas[0]?.id ?? '');
  const [toId, setToId] = useState(kas.find((a) => a.id !== kasId)?.id ?? '');
  const [personal, setPersonal] = useState<{ id: string; name: string; balance: number }[] | null>(null);
  const [personalId, setPersonalId] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(toLocalDateString());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());

  useEffect(() => {
    if (direction === 'pindah') return;
    accountService
      .getUserAccounts('')
      .then((list) => {
        const ok = list
          .filter((a) => a.id && !isCreditAccountType(a.type) && (a.currency || 'IDR') === 'IDR')
          .map((a) => ({ id: String(a.id), name: a.name, balance: Number(a.balance) || 0 }));
        setPersonal(ok);
        setPersonalId(ok[0]?.id ?? '');
      })
      .catch(() => setPersonal([]));
  }, [direction]);

  const fromKas = kas.find((a) => a.id === kasId);
  // Kas tunai tidak bisa minus (server juga menolak). Bank/e-wallet/marketplace boleh, cukup diperingatkan.
  const cashShort = direction !== 'setor' && fromKas?.kind === 'kas' && amount > fromKas.balance;
  const save = async () => {
    if (amount < 1) return setError('Isi nominalnya.');
    if (cashShort) return;
    if (!kasId) return setError('Pilih kas usaha.');
    if (direction === 'pindah' && (!toId || toId === kasId)) return setError('Pilih kas tujuan yang berbeda.');
    if (direction !== 'pindah' && !personalId) return setError('Pilih rekening pribadi.');
    setBusy(true);
    setError('');
    try {
      await shopBookService.transfer(shop.id, {
        direction,
        amount,
        shopAccountId: kasId,
        toAccountId: direction === 'pindah' ? toId : undefined,
        personalAccountId: direction === 'pindah' ? undefined : personalId,
        note: note.trim() || undefined,
        date,
        requestId,
      });
      onDone(
        direction === 'setor'
          ? tr('Modal {a} masuk kas usaha.', { a: formatIDR(amount) })
          : direction === 'ambil'
            ? tr('{a} diambil ke rekening pribadi.', { a: formatIDR(amount) })
            : tr('{a} dipindah antar kas.', { a: formatIDR(amount) }),
      );
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal menyimpan.');
    }
    setBusy(false);
  };

  const kasSelect = (label: Teks, value: string, set: (v: string) => void, except?: string) => (
    <label className="block">
      <span className={labelCls}>{tr(label)}</span>
      <select value={value} onChange={(e) => set(e.target.value)} className={fieldCls}>
        {kas
          .filter((a) => a.id !== except)
          .map((a) => (
            <option key={a.id} value={a.id}>
              {accountEmoji(a.kind)} {a.name} · {formatIDR(a.balance)}
            </option>
          ))}
      </select>
    </label>
  );
  const personalSelect = (label: Teks) => (
    <label className="block">
      <span className={labelCls}>{tr(label)}</span>
      <select value={personalId} onChange={(e) => setPersonalId(e.target.value)} disabled={!personal?.length} className={fieldCls}>
        {personal === null ? (
          <option>{tr('Memuat…')}</option>
        ) : personal.length ? (
          personal.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} · {formatIDR(a.balance)}
            </option>
          ))
        ) : (
          <option value="">{tr('Belum ada rekening Rupiah')}</option>
        )}
      </select>
    </label>
  );

  return (
    <div className="space-y-3">
      <p className="rounded-2xl bg-slate-50 px-3 py-2.5 fs-12 leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
        {direction === 'setor'
          ? tr('Uang pribadi dipakai untuk usaha. Di keuangan pribadi tercatat sebagai transfer keluar, bukan pengeluaran.')
          : direction === 'ambil'
            ? tr('Uang usaha diambil untuk pribadi (prive). Di keuangan pribadi tercatat sebagai transfer masuk, bukan pemasukan.')
            : tr('Mis. tarik saldo Shopee ke rekening usaha, atau isi deposit supplier dari kas.')}
      </p>
      {direction === 'setor' && (
        <>
          {personalSelect('Dari rekening pribadi')}
          {kasSelect('Ke kas usaha', kasId, setKasId)}
        </>
      )}
      {direction === 'ambil' && (
        <>
          {kasSelect('Dari kas usaha', kasId, setKasId)}
          {personalSelect('Ke rekening pribadi')}
        </>
      )}
      {direction === 'pindah' && (
        <>
          {kasSelect('Dari kas', kasId, (v) => {
            setKasId(v);
            if (v === toId) setToId(kas.find((a) => a.id !== v)?.id ?? '');
          })}
          {kas.length < 2 ? (
            <p className="fs-12 text-amber-700">{tr('Tambah kas kedua dulu di ⚙️ Pengaturan.')}</p>
          ) : (
            kasSelect('Ke kas', toId, setToId, kasId)
          )}
        </>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={labelCls}>{tr('Nominal')}</span>
          <input
            value={moneyText(amount)}
            onChange={(e) => setAmount(money(e.target.value))}
            inputMode="numeric"
            placeholder={tr('Rp')}
            className={cn(fieldCls, 'tabular-nums')}
          />
        </label>
        <label className="block">
          <span className={labelCls}>{tr('Tanggal')}</span>
          <input type="date" value={date} max={toLocalDateString()} onChange={(e) => setDate(e.target.value)} className={fieldCls} />
        </label>
      </div>
      {cashShort && fromKas ? (
        <div className="space-y-2 rounded-xl bg-rose-50 px-3 py-2.5 dark:bg-rose-500/10">
          <p className="fs-12 font-semibold text-rose-700 dark:text-rose-300">
            {tr('Saldo {a} cuma {b}. Kas tunai tidak bisa minus — kalau ada penjualan yang belum dicatat, catat dulu.', { a: fromKas.name, b: formatIDR(fromKas.balance) })}
          </p>
          <button type="button" onClick={onOpenKasir} className="rounded-full bg-rose-600 px-3 py-1.5 fs-12 font-bold text-white hover:bg-rose-700">
            {tr('Catat penjualan yang lupa')}
          </button>
        </div>
      ) : (
        direction !== 'setor' &&
        fromKas &&
        amount > fromKas.balance && <p className="fs-12 font-semibold text-amber-700">{tr('Saldo {a} cuma {b} — kas akan minus.', { a: fromKas.name, b: formatIDR(fromKas.balance) })}</p>
      )}
      <label className="block">
        <span className={labelCls}>{tr('Catatan (opsional)')}</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} className={fieldCls} />
      </label>
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600">
          {trBebas(error)}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy || cashShort}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-3.5 fs-14 font-extrabold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} {tr('Simpan')}
      </button>
    </div>
  );
}

// ── Pesanan: tambah DP · diambil (bayar sisa sekarang / jadi bon) · batal (DP kembali/ditahan) ──
function OrderForm({
  shop,
  mode,
  entry,
  dp,
  book,
  onDone,
}: {
  shop: Shop;
  mode: 'o_dp' | 'o_ambil' | 'o_batal';
  entry: BookEntry;
  dp: number;
  book: ShopBook;
  onDone: (m: string) => void;
}) {
  const { tr, trBebas } = useTeks();
  const fmtDay = useFmtDay();
  const kas = useMemo(() => book.accounts.filter((a) => !a.archived), [book.accounts]);
  const sisa = Math.max(0, entry.amount - dp);
  const [kasId, setKasId] = useState(kas.find((a) => a.isDefault)?.id ?? kas[0]?.id ?? '');
  const [amount, setAmount] = useState(mode === 'o_dp' ? 0 : sisa);
  const [due, setDue] = useState('');
  const [dpAction, setDpAction] = useState<'kembalikan' | 'tahan'>('kembalikan');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  const who = entry.buyer || entry.party || tr('Pemesan');
  const save = async () => {
    setError('');
    if (mode === 'o_dp' && (amount < 1 || amount > sisa)) return setError(amount < 1 ? 'Isi nominal DP.' : tr('Melebihi sisa ({a}).', { a: formatIDR(sisa) }));
    if (mode === 'o_ambil' && amount > sisa) return setError(tr('Melebihi sisa ({a}).', { a: formatIDR(sisa) }));
    if ((mode === 'o_dp' || (mode === 'o_ambil' && amount > 0)) && !kasId) return setError('Pilih kas.');
    setBusy(true);
    try {
      if (mode === 'o_dp') {
        await shopBookService.orderDp(shop.id, entry.id, { amount, accountId: kasId, requestId });
        onDone(tr('DP {a} dari {b} masuk kas.', { a: formatIDR(amount), b: who }));
      } else if (mode === 'o_ambil') {
        const r = await shopBookService.orderAmbil(shop.id, entry.id, { payNow: amount, accountId: amount > 0 ? kasId : null, ...(due ? { due } : {}), requestId });
        onDone(r.sisa > 0 ? tr('Pesanan {a} diambil · sisa {b} jadi bon.', { a: who, b: formatIDR(r.sisa) }) : tr('Pesanan {a} diambil & lunas.', { a: who }));
      } else {
        const r = await shopBookService.orderBatal(shop.id, entry.id, { dpAction, requestId });
        onDone(r.dp ? (r.tahan ? tr('Pesanan dibatalkan · DP {a} ditahan jadi pendapatan.', { a: formatIDR(r.dp) }) : tr('Pesanan dibatalkan · DP {a} dikembalikan.', { a: formatIDR(r.dp) })) : 'Pesanan dibatalkan.');
      }
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };
  const kasSelect = (label: Teks) => (
    <label className="block">
      <span className={labelCls}>{tr(label)}</span>
      <select value={kasId} onChange={(e) => setKasId(e.target.value)} className={fieldCls}>
        {kas.map((a) => (
          <option key={a.id} value={a.id}>
            {accountEmoji(a.kind)} {a.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="space-y-3">
      <p className="rounded-2xl bg-slate-50 px-3 py-2.5 fs-13 text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
        <b>{who}</b> · {entry.product || entry.note || tr('Pesanan')}
        <br />
        {tr('Total {a} · DP {b} · sisa', { a: formatIDR(entry.amount), b: formatIDR(dp) })} <b>{formatIDR(sisa)}</b>
        {entry.dueDate ? ` · ${tr('ambil {t}', { t: fmtDay(entry.dueDate) })}` : ''}
      </p>
      {mode === 'o_batal' ? (
        dp > 0 ? (
          <div className="space-y-2">
            <span className={labelCls}>{tr('DP {a}', { a: formatIDR(dp) })}</span>
            {(
              [
                ['kembalikan', 'Kembalikan ke pemesan', 'Uangnya keluar dari kas.'],
                ['tahan', 'Tahan (tidak dikembalikan)', 'Dicatat sebagai pendapatan "DP hangus".'],
              ] as const
            ).map(([id, t, d]) => (
              <label key={id} className={cn('flex cursor-pointer items-start gap-2 rounded-2xl p-3 ring-1', dpAction === id ? 'ring-violet-400 bg-violet-50 dark:bg-violet-500/10' : 'ring-slate-200 dark:ring-slate-700')}>
                <input type="radio" name="dp" checked={dpAction === id} onChange={() => setDpAction(id)} className="mt-1" />
                <span>
                  <span className="block fs-13 font-bold text-slate-800 dark:text-slate-100">{tr(t)}</span>
                  <span className="block fs-11 text-slate-500">{tr(d)}</span>
                </span>
              </label>
            ))}
          </div>
        ) : (
          <p className="fs-13 text-slate-600 dark:text-slate-300">{tr('Belum ada DP. Pesanan dibatalkan tanpa mengubah kas.')}</p>
        )
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className={labelCls}>{mode === 'o_dp' ? tr('DP tambahan') : tr('Dibayar sekarang')}</span>
              <input
                value={amount ? amount.toLocaleString('id-ID') : ''}
                onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, '').slice(0, 12)) || 0)}
                inputMode="numeric"
                placeholder={tr('Rp 0')}
                className={cn(fieldCls, 'tabular-nums')}
              />
            </label>
            {(mode === 'o_dp' || amount > 0) && kasSelect('Masuk ke kas')}
          </div>
          {mode === 'o_ambil' && amount < sisa && (
            <div className="space-y-2 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:ring-amber-500/30">
              <p className="fs-12 text-amber-900 dark:text-amber-200">
                {tr('Sisa {a} jadi bon {b} — muncul di kartu Bon pelanggan.', { a: formatIDR(sisa - amount), b: who })}
              </p>
              <label className="block">
                <span className={labelCls}>{tr('Jatuh tempo bon (opsional)')}</span>
                <input type="date" value={due} min={toLocalDateString()} onChange={(e) => setDue(e.target.value)} className={fieldCls} />
              </label>
            </div>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600">
          {trBebas(error)}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className={cn(
          'flex w-full items-center justify-center gap-2 rounded-full py-3.5 fs-14 font-extrabold text-white disabled:opacity-50',
          mode === 'o_batal' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-violet-600 hover:bg-violet-700',
        )}
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}{' '}
        {mode === 'o_dp' ? tr('Simpan DP') : mode === 'o_ambil' ? (amount >= sisa ? tr('Diambil & lunas') : tr('Diambil')) : tr('Batalkan pesanan')}
      </button>
    </div>
  );
}

// ── Bon pelanggan: terima bayaran (sebagian/lunas) ke kas usaha ──────────────
function PayBonForm({ mode = 'bon', shop, entry, sisa, book, onDone }: { mode?: 'bon' | 'utang'; shop: Shop; entry: BookEntry; sisa: number; book: ShopBook; onDone: (m: string) => void }) {
  const { tr, trBebas } = useTeks();
  const utang = mode === 'utang';
  const kas = useMemo(() => book.accounts.filter((a) => !a.archived), [book.accounts]);
  const [kasId, setKasId] = useState(kas.find((a) => a.isDefault)?.id ?? kas[0]?.id ?? '');
  const [amount, setAmount] = useState(sisa);
  const [date, setDate] = useState(toLocalDateString());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  const who = entry.buyer || entry.party || (utang ? tr('Supplier') : tr('Pelanggan'));
  const save = async () => {
    if (amount < 1) return setError('Isi nominal yang dibayar.');
    if (amount > sisa) return setError(tr(utang ? 'Melebihi sisa utang ({a}).' : 'Melebihi sisa bon ({a}).', { a: formatIDR(sisa) }));
    if (!kasId) return setError(utang ? 'Pilih kas yang dipakai bayar.' : tr('Pilih kas yang menerima uangnya.'));
    setBusy(true);
    setError('');
    try {
      const r = await shopBookService.payBon(shop.id, entry.id, { amount, accountId: kasId, date, requestId });
      onDone(
        utang
          ? r.lunas
            ? tr('Utang ke {a} lunas.', { a: who })
            : tr('{a} dibayar ke {b}, sisa {c}.', { a: formatIDR(amount), b: who, c: formatIDR(sisa - amount) })
          : r.lunas
            ? tr('Bon {a} lunas. {b} masuk kas.', { a: who, b: formatIDR(amount) })
            : tr('{a} diterima dari {b}, sisa {c}.', { a: formatIDR(amount), b: who, c: formatIDR(sisa - amount) }),
      );
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      <p className="rounded-2xl bg-slate-50 px-3 py-2.5 fs-13 text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
        <b>{who}</b> · {entry.product || entry.note || tr(utang ? 'Pembelian' : 'Penjualan')}
        <br />
        {tr(utang ? 'Utang {a} · sisa' : 'Bon {a} · sisa', { a: formatIDR(entry.amount) })} <b>{formatIDR(sisa)}</b>
      </p>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={labelCls}>{tr('Dibayar')}</span>
          <input
            value={amount ? amount.toLocaleString('id-ID') : ''}
            onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, '').slice(0, 12)) || 0)}
            inputMode="numeric"
            className={cn(fieldCls, 'tabular-nums')}
          />
        </label>
        <label className="block">
          <span className={labelCls}>{tr('Tanggal')}</span>
          <input type="date" value={date} max={toLocalDateString()} onChange={(e) => setDate(e.target.value)} className={fieldCls} />
        </label>
      </div>
      <label className="block">
        <span className={labelCls}>{utang ? tr('Bayar dari kas') : tr('Masuk ke kas')}</span>
        <select value={kasId} onChange={(e) => setKasId(e.target.value)} className={fieldCls}>
          {kas.map((a) => (
            <option key={a.id} value={a.id}>
              {accountEmoji(a.kind)} {a.name}
              {utang ? ` · ${formatIDR(a.balance)}` : ''}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600">
          {trBebas(error)}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 fs-14 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}{' '}
        {utang ? (amount >= sisa ? tr('Bayar & lunas') : tr('Bayar sebagian')) : amount >= sisa ? tr('Terima & lunas') : tr('Terima sebagian')}
      </button>
    </div>
  );
}

// ── Marketplace cair: pilih kas, sesuaikan nominal cair kalau beda ──────────
function SettleForm({ shop, entry, book, onDone }: { shop: Shop; entry: BookEntry; book: ShopBook; onDone: (m: string) => void }) {
  const { tr, trBebas } = useTeks();
  const kas = useMemo(() => book.accounts.filter((a) => !a.archived), [book.accounts]);
  const preferred = kas.find((a) => a.kind === 'marketplace' && entry.channel && a.name.toLowerCase().includes(entry.channel.toLowerCase()));
  const [kasId, setKasId] = useState(preferred?.id ?? kas.find((a) => a.isDefault)?.id ?? kas[0]?.id ?? '');
  const [net, setNet] = useState(entry.net);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async () => {
    if (net > entry.amount) return setError('Uang cair tidak boleh lebih besar dari harga jual.');
    setBusy(true);
    setError('');
    try {
      await shopBookService.settle(shop.id, entry.id, { accountId: kasId, net });
      onDone(tr('{a} masuk kas usaha.', { a: formatIDR(net) }));
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Gagal menyimpan.');
    }
    setBusy(false);
  };
  return (
    <div className="space-y-3">
      <p className="rounded-2xl bg-slate-50 px-3 py-2.5 fs-13 text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
        <b>{entry.channel && trBebas(entry.channel)}</b> · {entry.product || entry.note || tr('Penjualan')}
        <br />
        {tr('Harga jual {a} · perkiraan potongan {b}', { a: formatIDR(entry.amount), b: formatIDR(entry.fee) })}
      </p>
      <label className="block">
        <span className={labelCls}>{tr('Masuk ke kas')}</span>
        <select value={kasId} onChange={(e) => setKasId(e.target.value)} className={fieldCls}>
          {kas.map((a) => (
            <option key={a.id} value={a.id}>
              {accountEmoji(a.kind)} {a.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={labelCls}>{tr('Uang yang benar-benar cair')}</span>
        <input
          value={moneyText(net)}
          onChange={(e) => setNet(money(e.target.value))}
          inputMode="numeric"
          className={cn(fieldCls, 'tabular-nums')}
        />
      </label>
      {net !== entry.net && net <= entry.amount && (
        <p className="fs-12 text-slate-500">{tr('Potongan jadi {a} (selisih dari perkiraan dicatat otomatis).', { a: formatIDR(entry.amount - net) })}</p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600">
          {trBebas(error)}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy || !kasId}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 fs-14 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} {tr('Tandai sudah cair')}
      </button>
    </div>
  );
}

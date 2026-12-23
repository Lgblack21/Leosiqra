'use client';

import { useEffect, useRef, useState } from 'react';
import { FileText, Loader2, MessageCircle, Printer, Search, Share2 } from 'lucide-react';
import { fieldCls, labelCls } from '@/components/ladang/UsahaView';
import { prettyWa, type Shop } from '@/lib/services/shopService';
import { shopSalesService, type Invoice, type InvoiceRingkas } from '@/lib/services/shopSalesService';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { cn, formatIDR, toLocalDateString } from '@/lib/utils';
import { useFmtDay } from '@/lib/usaha/tanggal';
import { LogoUsaha } from './LogoUsaha';
import { UsahaSheet } from './UsahaSheet';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

const tglPanjang = (s: string) =>
  new Date(`${s.slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const statusOf = (v: { batal: boolean; sisa: number; dibayar?: number }): Teks =>
  v.batal ? 'Batal' : v.sisa <= 0 ? 'Lunas' : v.dibayar ? 'Dibayar sebagian' : 'Belum dibayar';
const TONE: Record<string, string> = {
  Batal: 'bg-slate-100 text-slate-600',
  Lunas: 'bg-emerald-100 text-emerald-800',
  'Dibayar sebagian': 'bg-amber-100 text-amber-800',
  'Belum dibayar': 'bg-rose-100 text-rose-700',
};
// Isi kertas (dicetak/dikirim ke pelanggan) sengaja tetap Bahasa Indonesia, sama dengan teks WhatsApp-nya.
// Kertas invoice selalu terang: warna aslinya dipasang lagi karena mode gelap web membalik skala slate dan warna pastel.
const KERTAS = {
  backgroundColor: '#ffffff',
  colorScheme: 'light',
  '--color-slate-50': '#f8fafc',
  '--color-slate-100': '#f1f5f9',
  '--color-slate-200': '#e2e8f0',
  '--color-slate-500': '#64748b',
  '--color-slate-600': '#475569',
  '--color-slate-800': '#1e293b',
  '--color-slate-900': '#0f172a',
  '--color-emerald-100': '#d1fae5',
  '--color-emerald-800': '#065f46',
  '--color-amber-100': '#fef3c7',
  '--color-amber-800': '#92400e',
  '--color-rose-100': '#ffe4e6',
  '--color-rose-700': '#be123c',
} as React.CSSProperties;
/** Nomor lokal → format wa.me. */
const waHref = (wa: string | null, text: string) =>
  `https://wa.me/${(wa ?? '').replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(text)}`;

// Satu invoice: pratinjau → beri nomor → cetak/PDF, kirim gambar, atau kirim teks lewat WhatsApp.
export function InvoiceSheet({
  shop,
  entryId,
  variant,
  onClose,
  onToast,
}: {
  shop: Shop;
  entryId: string | null;
  variant: 'web' | 'app';
  onClose: () => void;
  onToast: (m: string) => void;
}) {
  const { b, tr } = useTeks();
  return (
    <UsahaSheet variant={variant} open={entryId !== null} onClose={onClose} title={b === 'en' ? 'Invoice' : tr('Invoice')} wide>
      {entryId && <IsiInvoice key={entryId} shop={shop} entryId={entryId} onToast={onToast} />}
    </UsahaSheet>
  );
}

function IsiInvoice({ shop, entryId, onToast }: { shop: Shop; entryId: string; onToast: (m: string) => void }) {
  const { tr, trBebas } = useTeks();
  const [inv, setInv] = useState<Invoice | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<'' | 'buat' | 'gambar'>('');
  const [error, setError] = useState('');
  const kertas = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    shopSalesService
      .invoice(shop.id, entryId)
      .then((d) => {
        if (!alive) return;
        setInv(d);
        setNote(d.note ?? '');
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'Gagal memuat invoice.'));
    return () => {
      alive = false;
    };
  }, [shop.id, entryId]);

  const errorEl = error && (
    <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
      {trBebas(error)}
    </p>
  );
  if (!inv) return errorEl || <div className="h-72 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />;

  const subtotal = inv.items.reduce((a, x) => a + x.price * x.qty, 0);
  const beda = inv.amount - subtotal;
  const status = statusOf(inv);
  const buat = async () => {
    setBusy('buat');
    setError('');
    try {
      const d = await shopSalesService.buatInvoice(shop.id, entryId, note.trim());
      setInv(d);
      onToast(inv.number ? 'Catatan invoice disimpan.' : tr('Invoice {a} dibuat.', { a: d.number ?? '' }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal membuat invoice.');
    }
    setBusy('');
  };
  const cetak = () => {
    const el = kertas.current;
    const w = el && window.open('', '_blank', 'noopener=no');
    if (!el || !w) {
      setError('Jendela cetak diblokir browser. Izinkan pop-up, atau pakai Kirim gambar.');
      return;
    }
    const css = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((n) => n.outerHTML)
      .join('');
    // Judul dokumen = nama file PDF. Hanya nomor invoice (angka), jadi aman disisipkan.
    w.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>${(inv.number ?? 'Invoice').replace(/\//g, '-')}</title>${css}<style>@page{size:A4;margin:14mm}body{background:#fff;margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${el.outerHTML}<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>`,
    );
    w.document.close();
  };
  const kirimGambar = async () => {
    if (!kertas.current) return;
    setBusy('gambar');
    setError('');
    try {
      const { toBlob } = await import('html-to-image');
      const blob = await toBlob(kertas.current, { pixelRatio: 2, backgroundColor: '#ffffff', skipFonts: false });
      if (!blob) throw new Error('kosong');
      const file = new File([blob], `${(inv.number ?? 'invoice').replace(/\//g, '-')}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `Invoice ${inv.number}` });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 5000);
        onToast('Gambar invoice diunduh.');
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) setError('Gambar invoice gagal dibuat. Coba lagi atau pakai Cetak.');
    }
    setBusy('');
  };
  const teks = [
    `Halo${inv.party ? ` ${inv.party}` : ''}, ini invoice dari *${shop.name}*.`,
    '',
    `*${inv.number}* · ${tglPanjang(inv.date)}`,
    ...inv.items.map((x) => `• ${x.name}${x.qty > 1 ? ` ×${x.qty}` : ''}: ${formatIDR(x.price * x.qty)}`),
    ...(beda < 0 ? [`Potongan: −${formatIDR(-beda)}`] : []),
    ...(inv.retur ? [`Retur: −${formatIDR(inv.retur)}`] : []),
    `*Total: ${formatIDR(inv.total)}*`,
    ...(inv.sisa > 0
      ? [`Sudah dibayar: ${formatIDR(inv.dibayar)}`, `*Sisa: ${formatIDR(inv.sisa)}*`, ...(shop.paymentNote ? [`Pembayaran: ${shop.paymentNote}`] : [])]
      : ['Lunas. Terima kasih!']),
  ].join('\n');

  const baris = (label: string, value: string, tebal = false) => (
    <p className={cn('flex justify-between gap-4 py-0.5', tebal ? 'fs-15 font-extrabold text-slate-900' : 'fs-13 text-slate-600')}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </p>
  );
  const tombol = 'flex items-center justify-center gap-1.5 rounded-full py-3 fs-13 font-bold disabled:opacity-50';

  return (
    <div className="space-y-3">
      {errorEl}
      {/* Kertas invoice selalu terang, juga di mode gelap: yang dilihat = yang dicetak/dikirim. */}
      <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200 dark:ring-slate-700">
        <div ref={kertas} style={KERTAS} className="p-5 text-slate-900">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <LogoUsaha src={shop.style.logoUrl} alt="" fallback={shop.emoji || '🏪'} className="h-12 w-12 rounded-xl fsh-24 dark:bg-slate-50 dark:ring-slate-200" />
              <div className="min-w-0">
                <p className="fs-16 font-extrabold leading-tight">{shop.name}</p>
                <p className="fs-12 text-slate-500">{[shop.area, prettyWa(shop.contactWa)].filter(Boolean).join(' · ')}</p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="fs-12 font-bold uppercase tracking-wider text-slate-500">Invoice</p>
              <p className="fs-14 font-extrabold tabular-nums">{inv.number ?? 'belum bernomor'}</p>
              <span className={cn('mt-1 inline-block rounded-full px-2 py-0.5 fs-11 font-bold', TONE[status])}>{status}</span>
            </div>
          </div>
          <div className="flex justify-between gap-4 py-4 fs-13">
            <div className="min-w-0">
              <p className="fs-11 font-semibold text-slate-500">Untuk</p>
              <p className="font-bold">{inv.party || 'Pelanggan'}</p>
              {inv.wa && <p className="text-slate-600">{prettyWa(inv.wa)}</p>}
              {inv.address && <p className="break-words text-slate-600">{inv.address}</p>}
            </div>
            <div className="shrink-0 text-right">
              <p className="fs-11 font-semibold text-slate-500">Tanggal</p>
              <p className="font-bold">{tglPanjang(inv.date)}</p>
              {inv.due && (inv.order || inv.sisa > 0) && (
                <p className="text-slate-600">
                  {inv.order ? 'Diambil' : 'Jatuh tempo'} {tglPanjang(inv.due)}
                </p>
              )}
            </div>
          </div>
          <table className="w-full fs-13">
            <thead>
              <tr className="border-y border-slate-200 text-left fs-11 text-slate-500">
                <th className="py-2 pr-2 font-semibold">Barang</th>
                <th className="py-2 pr-2 text-right font-semibold">Jumlah</th>
                <th className="py-2 pr-2 text-right font-semibold">Harga</th>
                <th className="py-2 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {inv.items.map((x, i) => (
                <tr key={i} className="border-b border-slate-100 align-top">
                  <td className="break-words py-2 pr-2 font-semibold">{x.name}</td>
                  <td className="py-2 pr-2 text-right tabular-nums">{x.qty}</td>
                  <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums">{x.price.toLocaleString('id-ID')}</td>
                  <td className="whitespace-nowrap py-2 text-right font-semibold tabular-nums">{(x.price * x.qty).toLocaleString('id-ID')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ml-auto mt-3 w-full max-w-[260px]">
            {(beda !== 0 || inv.retur > 0) && baris('Subtotal', formatIDR(subtotal))}
            {beda < 0 && baris('Potongan', `−${formatIDR(-beda)}`)}
            {beda > 0 && baris('Tambahan', formatIDR(beda))}
            {inv.retur > 0 && baris('Retur', `−${formatIDR(inv.retur)}`)}
            {baris('Total', formatIDR(inv.total), true)}
            {inv.sisa > 0 && baris(inv.order ? 'DP' : 'Sudah dibayar', formatIDR(inv.dibayar))}
            {inv.sisa > 0 && baris('Sisa', formatIDR(inv.sisa), true)}
          </div>
          {(inv.note || (inv.sisa > 0 && shop.paymentNote)) && (
            <div className="mt-4 space-y-1 border-t border-slate-200 pt-3 fs-12 text-slate-600">
              {inv.sisa > 0 && shop.paymentNote && (
                <p>
                  <b className="text-slate-800">Pembayaran:</b> {shop.paymentNote}
                </p>
              )}
              {inv.note && <p className="break-words">{inv.note}</p>}
            </div>
          )}
        </div>
      </div>

      {!inv.batal && (
        <label className="block">
          <span className={labelCls}>{tr('Catatan di invoice (opsional)')}</span>
          <span className="flex gap-2">
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={tr('mis. Barang yang sudah dibeli bisa ditukar 3 hari')} className={cn(fieldCls, 'min-w-0 flex-1')} />
            {inv.number && note.trim() !== (inv.note ?? '') && (
              <button type="button" onClick={buat} disabled={busy !== ''} className="shrink-0 rounded-2xl bg-slate-900 px-4 fs-13 font-bold text-white disabled:opacity-50 dark:bg-white dark:text-slate-900">
                {tr('Simpan')}
              </button>
            )}
          </span>
        </label>
      )}
      {!inv.number ? (
        !inv.batal && (
          <>
            <button type="button" onClick={buat} disabled={busy !== ''} className={cn(tombol, 'w-full bg-emerald-600 text-white hover:bg-emerald-700')}>
              {busy === 'buat' ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />} {tr('Buat invoice bernomor')}
            </button>
            <p className="text-center fs-11 text-slate-500 dark:text-slate-400">{tr('Nomornya urut per tahun dan tidak dipakai ulang.')}</p>
          </>
        )
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <a href={waHref(inv.wa, teks)} target="_blank" rel="noopener noreferrer" className={cn(tombol, 'col-span-2 bg-emerald-600 text-white hover:bg-emerald-700')}>
            <MessageCircle size={16} /> {tr('Kirim lewat WhatsApp')}
          </a>
          <button type="button" onClick={kirimGambar} disabled={busy !== ''} className={cn(tombol, 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200')}>
            {busy === 'gambar' ? <Loader2 size={16} className="animate-spin" /> : <Share2 size={16} />} {tr('Kirim gambar')}
          </button>
          <button type="button" onClick={cetak} className={cn(tombol, 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200')}>
            <Printer size={16} /> {tr('Cetak / PDF')}
          </button>
        </div>
      )}
    </div>
  );
}

// Semua invoice yang pernah dibuat, terbaru di atas.
export function DaftarInvoice({ shop, variant, onToast, onKasir }: { shop: Shop; variant: 'web' | 'app'; onToast: (m: string) => void; onKasir: () => void }) {
  const { b, tr, trBebas } = useTeks();
  const fmtDay = useFmtDay();
  const [list, setList] = useState<InvoiceRingkas[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [buka, setBuka] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      shopSalesService
        .daftarInvoice(shop.id)
        .then((r) => {
          if (!alive) return;
          setList(r);
          setError('');
        })
        .catch((e) => alive && setError(e instanceof Error ? e.message : 'Gagal memuat invoice.'));
    void load();
    const u = subscribeToCollectionChanges('shop_book', load);
    return () => {
      alive = false;
      u();
    };
  }, [shop.id, buka]);
  const cari = q.trim().toLowerCase();
  const shown = (list ?? []).filter((x) => !cari || `${x.number} ${x.party ?? ''}`.toLowerCase().includes(cari));
  const belum = (list ?? []).filter((x) => !x.batal && x.sisa > 0);
  if (error) return <p className="rounded-[26px] bg-amber-50 p-5 fs-14 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">{trBebas(error)}</p>;
  if (!list) return <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {!list.length ? (
        <div className="rounded-[26px] bg-white p-6 text-center ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
          <FileText size={26} className="mx-auto text-slate-400" />
          <p className="mt-2 fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Belum ada invoice')}</p>
          <p className="mx-auto mt-1 max-w-sm fs-13 text-slate-500 dark:text-slate-400">
            {tr('Buat dari struk setelah mencatat penjualan, atau ketuk ikon kertas di Riwayat, pesanan, dan bon.')}
          </p>
          <button type="button" onClick={onKasir} className="mt-3 rounded-full bg-emerald-600 px-5 py-2.5 fs-13 font-bold text-white hover:bg-emerald-700">
            {tr('Buka kasir')}
          </button>
        </div>
      ) : (
        <section className="rounded-[26px] bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
          {belum.length > 0 && (
            <p className="mb-3 flex justify-between gap-3 fs-13 text-slate-600 dark:text-slate-300">
              <span>{tr('{n} invoice belum lunas', { n: belum.length })}</span>
              <b className="tabular-nums text-slate-900 dark:text-white">{formatIDR(belum.reduce((a, x) => a + x.sisa, 0))}</b>
            </p>
          )}
          <label className="flex items-center gap-2 rounded-2xl bg-slate-100 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-violet-500 dark:bg-slate-800">
            <Search size={16} className="shrink-0 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Cari nomor atau nama')} aria-label={tr('Cari invoice')} className="min-w-0 flex-1 bg-transparent fs-14 font-semibold text-slate-900 outline-none dark:text-white" />
          </label>
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {shown.map((x) => {
              const st = statusOf({ ...x, dibayar: x.sisa < x.amount ? 1 : 0 });
              return (
                <li key={x.entry_id}>
                  <button
                    type="button"
                    disabled={x.batal}
                    onClick={() => setBuka(x.entry_id)}
                    className="flex w-full items-center gap-3 rounded-xl px-1 py-3 text-left enabled:hover:bg-slate-50 disabled:opacity-60 dark:enabled:hover:bg-slate-800/60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate fs-14 font-bold text-slate-900 dark:text-white">{x.party || tr('Pelanggan')}</span>
                      <span className="block truncate fs-12 text-slate-500 dark:text-slate-400">
                        {x.number} · {fmtDay(toLocalDateString(new Date(x.created_at)))}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block fs-14 font-extrabold tabular-nums text-slate-900 dark:text-white">{formatIDR(x.amount)}</span>
                      <span className={cn('inline-block rounded-full px-2 py-0.5 fs-11 font-bold', TONE[st])}>{tr(b === 'id' ? st : st === 'Batal' ? 'Dibatalkan' : st === 'Lunas' ? 'Sudah lunas' : st)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {!shown.length && <p className="py-6 text-center fs-13 text-slate-500">{tr('Tidak ada yang cocok.')}</p>}
        </section>
      )}
      <InvoiceSheet shop={shop} entryId={buka} variant={variant} onClose={() => setBuka(null)} onToast={onToast} />
    </div>
  );
}

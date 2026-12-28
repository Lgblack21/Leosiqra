'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight, FileText, Loader2, MessageCircle, Pencil, Plus, Search, Users } from 'lucide-react';
import { fieldCls, initials, labelCls, toneOf } from '@/components/ladang/UsahaView';
import { reminderText } from '@/components/ladang/TagihView';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { prettyWa, type Shop } from '@/lib/services/shopService';
import { shopSalesService, type Pelanggan as Orang, type RiwayatPelanggan } from '@/lib/services/shopSalesService';
import { cn, formatIDR } from '@/lib/utils';
import { useFmtDay } from '@/lib/usaha/tanggal';
import { InvoiceSheet } from './Invoice';
import { UsahaSheet } from './UsahaSheet';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

const URUT = [
  { id: 'terbaru', label: 'Terbaru' },
  { id: 'belanja', label: 'Belanja terbanyak' },
  { id: 'bon', label: 'Punya bon' },
] as const satisfies readonly { id: string; label: Teks }[];
const waUrl = (wa: string, text = '') => `https://wa.me/${wa.replace(/\D/g, '').replace(/^0/, '62')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
const kartu = 'rounded-[26px] bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800';

// Pelanggan toko: dikumpulkan dari nama di penjualan & pesanan, kontaknya bisa dilengkapi.
export function Pelanggan({ shop, variant, onToast, onTagihan }: { shop: Shop; variant: 'web' | 'app'; onToast: (m: string) => void; onTagihan: () => void }) {
  const { tr, trBebas } = useTeks();
  const fmtDay = useFmtDay();
  const [data, setData] = useState<{ ready: boolean; items: Orang[] } | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [urut, setUrut] = useState<(typeof URUT)[number]['id']>('terbaru');
  const [banyak, setBanyak] = useState(50);
  const [buka, setBuka] = useState<string | null>(null); // nama (huruf kecil)
  const [ubah, setUbah] = useState<Orang | 'baru' | null>(null);
  const [invoice, setInvoice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await shopSalesService.pelanggan(shop.id));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat pelanggan.');
    }
  }, [shop.id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat daftar saat halaman dibuka
    void load();
    return subscribeToCollectionChanges('shop_book', load);
  }, [load]);

  const cari = q.trim().toLowerCase();
  const angka = cari.replace(/\D/g, '');
  const list = useMemo(() => {
    const f = (data?.items ?? []).filter(
      (c) => (!cari || c.name.toLowerCase().includes(cari) || (angka.length > 3 && (c.wa ?? '').replace(/\D/g, '').includes(angka))) && (urut !== 'bon' || c.bon > 0),
    );
    return f.sort((a, b) =>
      urut === 'belanja' ? b.belanja - a.belanja : urut === 'bon' ? b.bon - a.bon : (b.last ?? '9').localeCompare(a.last ?? '9') || a.name.localeCompare(b.name),
    );
  }, [data, cari, angka, urut]);
  const orang = data?.items.find((c) => c.name.toLowerCase() === buka) ?? null;

  if (error && !data) return <p className="rounded-[26px] bg-amber-50 p-5 fs-14 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">{trBebas(error)}</p>;
  if (!data) return <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {!data.ready && (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 fs-13 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
          {tr('Menyimpan kontak menunggu pembaruan database. Daftar dan riwayatnya sudah bisa dilihat.')}
        </p>
      )}
      <section className={kartu}>
        <div className="flex gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-slate-100 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-violet-500 dark:bg-slate-800">
            <Search size={16} className="shrink-0 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Cari nama atau nomor')} aria-label={tr('Cari pelanggan')} className="min-w-0 flex-1 bg-transparent fs-14 font-semibold text-slate-900 outline-none dark:text-white" />
          </label>
          {data.ready && (
            <button type="button" onClick={() => setUbah('baru')} className="flex shrink-0 items-center gap-1 rounded-2xl bg-emerald-600 px-4 fs-13 font-bold text-white hover:bg-emerald-700">
              <Plus size={16} /> {tr('Tambah')}
            </button>
          )}
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar" role="group" aria-label={tr('Urutkan pelanggan')}>
          {URUT.map((u) => (
            <button
              key={u.id}
              type="button"
              aria-pressed={urut === u.id}
              onClick={() => setUrut(u.id)}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 fs-12 font-bold',
                urut === u.id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              {tr(u.label)}
            </button>
          ))}
        </div>
        {!list.length ? (
          <div className="py-8 text-center">
            <Users size={26} className="mx-auto text-slate-400" />
            <p className="mx-auto mt-2 max-w-xs fs-13 text-slate-500 dark:text-slate-400">
              {data.items.length ? tr('Tidak ada yang cocok.') : tr('Isi nama pembeli di kasir, nanti orangnya muncul di sini bersama riwayat belanjanya.')}
            </p>
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {list.slice(0, banyak).map((c) => (
              <li key={c.name.toLowerCase()}>
                <button type="button" onClick={() => setBuka(c.name.toLowerCase())} className="flex w-full items-center gap-3 rounded-xl px-1 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60">
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full fs-13 font-extrabold', toneOf(c.name))}>{initials(c.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate fs-14 font-bold text-slate-900 dark:text-white">{c.name}</span>
                    <span className="block truncate fs-12 text-slate-500 dark:text-slate-400">
                      {c.nota ? tr('{n}× belanja', { n: c.nota }) : tr('belum pernah belanja')}
                      {c.last ? ` · ${tr('terakhir {t}', { t: fmtDay(c.last) })}` : ''}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block fs-14 font-extrabold tabular-nums text-slate-900 dark:text-white">{formatIDR(c.belanja)}</span>
                    {c.bon > 0 && <span className="block fs-12 font-bold tabular-nums text-amber-700 dark:text-amber-300">{tr('bon {a}', { a: formatIDR(c.bon) })}</span>}
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-slate-400" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {list.length > banyak && (
          <button type="button" onClick={() => setBanyak((n) => n + 100)} className="mt-2 w-full rounded-full bg-slate-100 py-2.5 fs-13 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {tr('Tampilkan lagi ({n})', { n: list.length - banyak })}
          </button>
        )}
      </section>

      <UsahaSheet variant={variant} open={orang !== null && ubah === null && invoice === null} onClose={() => setBuka(null)} title={orang?.name ?? tr('Pelanggan')} wide>
        {orang && (
          <Rincian
            key={orang.name}
            shop={shop}
            orang={orang}
            bisaUbah={data.ready}
            onUbah={() => setUbah(orang)}
            onInvoice={setInvoice}
            onTagihan={onTagihan}
          />
        )}
      </UsahaSheet>
      <UsahaSheet variant={variant} open={ubah !== null} onClose={() => setUbah(null)} title={ubah === 'baru' ? tr('Pelanggan baru') : tr('Ubah pelanggan')}>
        {ubah && (
          <FormPelanggan
            shop={shop}
            awal={ubah === 'baru' ? null : ubah}
            onDone={async (m, nama) => {
              await load();
              setBuka(nama ? nama.toLowerCase() : null);
              setUbah(null);
              onToast(m);
            }}
          />
        )}
      </UsahaSheet>
      <InvoiceSheet shop={shop} entryId={invoice} variant={variant} onClose={() => setInvoice(null)} onToast={onToast} />
    </div>
  );
}

function Rincian({
  shop,
  orang,
  bisaUbah,
  onUbah,
  onInvoice,
  onTagihan,
}: {
  shop: Shop;
  orang: Orang;
  bisaUbah: boolean;
  onUbah: () => void;
  onInvoice: (entryId: string) => void;
  onTagihan: () => void;
}) {
  const { b, tr, trBebas } = useTeks();
  const fmtDay = useFmtDay();
  const [riwayat, setRiwayat] = useState<RiwayatPelanggan[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    shopSalesService
      .riwayat(shop.id, orang.name)
      .then((r) => alive && setRiwayat(r))
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'Gagal memuat riwayat.'));
    return () => {
      alive = false;
    };
  }, [shop.id, orang.name]);
  const angka = (label: Teks, value: string, tone = 'text-slate-900 dark:text-white') => (
    <div className="min-w-0">
      <p className="fs-12 text-slate-500 dark:text-slate-400">{tr(label)}</p>
      <p className={cn('truncate fs-16 font-extrabold tabular-nums', tone)}>{value}</p>
    </div>
  );
  const tombol = 'flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 fs-13 font-bold';
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {angka('Total belanja', formatIDR(orang.belanja))}
        {angka('Rata-rata', orang.nota ? formatIDR(Math.round(orang.belanja / orang.nota)) : '–')}
        {angka('Sisa bon', formatIDR(orang.bon), orang.bon ? 'text-amber-700 dark:text-amber-300' : undefined)}
      </div>
      {(orang.wa || orang.address || orang.note) && (
        <div className="space-y-0.5 fs-13 text-slate-600 dark:text-slate-300">
          {orang.wa && <p className="font-semibold tabular-nums">{prettyWa(orang.wa)}</p>}
          {orang.address && <p>{orang.address}</p>}
          {orang.note && <p className="text-slate-500 dark:text-slate-400">{orang.note}</p>}
        </div>
      )}
      <div className="flex gap-2">
        {orang.wa && (
          <a
            href={waUrl(orang.wa, orang.bon > 0 ? reminderText('sopan', orang.name, orang.bon) : '')}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(tombol, 'bg-emerald-600 text-white hover:bg-emerald-700')}
          >
            <MessageCircle size={15} /> {orang.bon > 0 ? tr('Ingatkan bon') : tr('WhatsApp')}
          </a>
        )}
        {orang.bon > 0 && (
          <button type="button" onClick={onTagihan} className={cn(tombol, 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900')}>
            {tr('Terima bayaran')}
          </button>
        )}
        {bisaUbah && (
          <button type="button" onClick={onUbah} className={cn(tombol, 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200')}>
            <Pencil size={14} /> {tr('Ubah')}
          </button>
        )}
      </div>
      <div>
        <p className="fs-14 font-extrabold text-slate-900 dark:text-white">{tr('Riwayat belanja')}</p>
        {error ? (
          <p role="alert" className="mt-2 fs-13 text-rose-600">{trBebas(error)}</p>
        ) : !riwayat ? (
          <div className="mt-2 h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
        ) : !riwayat.length ? (
          <p className="mt-2 fs-13 text-slate-500 dark:text-slate-400">{tr('Belum ada penjualan atas nama ini.')}</p>
        ) : (
          <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
            {riwayat.map((e) => {
              const sisa = e.payMethod === 'bon' && e.status === 'menunggu' ? Math.max(0, e.amount - e.paid) : 0;
              return (
                <li key={e.id} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate fs-13 font-semibold text-slate-800 dark:text-slate-100">{e.product || e.note || tr('Penjualan')}</span>
                    <span className="block truncate fs-12 text-slate-500 dark:text-slate-400">
                      {[fmtDay(e.date), e.type === 'pesanan' ? tr('pesanan belum diambil') : e.channel && trBebas(e.channel), e.retur ? tr('retur {a}', { a: formatIDR(e.retur) }) : ''].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block fs-13 font-extrabold tabular-nums text-slate-900 dark:text-white">{formatIDR(e.amount)}</span>
                    {sisa > 0 && <span className="block fs-11 font-bold tabular-nums text-amber-700 dark:text-amber-300">{tr('sisa {a}', { a: formatIDR(sisa) })}</span>}
                  </span>
                  <button type="button" onClick={() => onInvoice(e.id)} aria-label={tr('Invoice {a}', { a: e.product || e.note || tr('penjualan') })} title={b === 'en' ? 'Invoice' : tr('Invoice')} className="shrink-0 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800">
                    <FileText size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {riwayat && riwayat.length >= 200 && <p className="mt-2 fs-12 text-slate-500">{tr('Ditampilkan 200 catatan terbaru.')}</p>}
      </div>
    </div>
  );
}

function FormPelanggan({ shop, awal, onDone }: { shop: Shop; awal: Orang | null; onDone: (m: string, nama: string | null) => Promise<void> }) {
  const { tr, trBebas } = useTeks();
  const [f, setF] = useState({ name: awal?.name ?? '', wa: prettyWa(awal?.wa ?? ''), address: awal?.address ?? '', note: awal?.note ?? '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [gabung, setGabung] = useState(''); // pertanyaan dari server: nama tujuan sudah dipakai
  const simpan = async (izin = false) => {
    if (!f.name.trim()) return setError('Isi nama pelanggan.');
    setBusy(true);
    setError('');
    try {
      const nama = await shopSalesService.simpanPelanggan(shop.id, { ...f, ...(awal ? { dari: awal.name } : {}), ...(izin ? { gabung: true } : {}) });
      await onDone(izin ? tr('Digabung ke {a}.', { a: nama }) : 'Pelanggan disimpan.', nama);
    } catch (e) {
      const m = e instanceof Error ? e.message : 'Gagal menyimpan.';
      if (/Gabungkan/.test(m)) setGabung(m);
      else setError(m);
      setBusy(false);
    }
  };
  const hapus = async () => {
    if (!awal?.id || !window.confirm(tr('Hapus kontak {a}? Riwayat penjualannya tetap ada.', { a: awal.name }))) return;
    setBusy(true);
    try {
      await shopSalesService.hapusKontak(shop.id, awal.id);
      await onDone('Kontak dihapus. Riwayat penjualannya tetap ada.', null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus.');
      setBusy(false);
    }
  };
  const isian = (k: keyof typeof f, label: Teks, placeholder: string, max: number, tel = false) => (
    <label className="block">
      <span className={labelCls}>{tr(label)}</span>
      <input
        value={f[k]}
        onChange={(e) => {
          setF({ ...f, [k]: tel ? e.target.value.replace(/[^\d+\s-]/g, '') : e.target.value });
          setGabung('');
        }}
        inputMode={tel ? 'tel' : undefined}
        maxLength={max}
        placeholder={placeholder}
        className={fieldCls}
      />
    </label>
  );
  return (
    <div className="space-y-3">
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">{trBebas(error)}</p>}
      {isian('name', 'Nama', tr('mis. Bu Ani'), 60)}
      {isian('wa', 'WhatsApp (opsional)', '08…', 20, true)}
      {isian('address', 'Alamat (opsional)', tr('Tampil di invoice'), 200)}
      {isian('note', 'Catatan (opsional)', tr('mis. langganan tiap Jumat'), 200)}
      {gabung ? (
        <div className="space-y-2 rounded-2xl bg-amber-50 p-3 dark:bg-amber-500/10">
          <p className="fs-13 font-semibold text-amber-900 dark:text-amber-200">{trBebas(gabung)} {tr('Ini tidak bisa dipisah lagi.')}</p>
          <button type="button" disabled={busy} onClick={() => simpan(true)} className="w-full rounded-full bg-amber-600 py-2.5 fs-13 font-bold text-white disabled:opacity-50">
            {tr('Ya, gabungkan')}
          </button>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={() => simpan()} className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3 fs-14 font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
          {busy && <Loader2 size={16} className="animate-spin" />} {tr('Simpan')}
        </button>
      )}
      {awal?.id && (
        <button type="button" disabled={busy} onClick={hapus} className="w-full py-1 fs-13 font-semibold text-rose-600">
          {tr('Hapus kontak')}
        </button>
      )}
    </div>
  );
}

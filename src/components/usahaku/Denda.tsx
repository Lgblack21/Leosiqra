'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { fieldCls, labelCls } from '@/components/ladang/UsahaView';
import { DENDA_MATI, shopLoanService, type DendaSetting } from '@/lib/services/shopLoanService';
import { cn, formatIDR } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

const angka = (v: string, max = 9) => Number(v.replace(/\D/g, '').slice(0, max) || '0');
const teks = (n: number) => (n ? n.toLocaleString('id-ID') : '');

/** Baris denda di form terima angsuran (pemilik & tim): usulan yang boleh diubah atau dibebaskan. */
export function DendaIsian({ saran, nilai, onUbah }: { saran: { nominal: number; ket: string }; nilai: number; onUbah: (n: number) => void }) {
  const { b: bahasa, tr } = useTeks();
  // Keterangan hitungan datang jadi ("5 hari telat × 2.000, dibatasi maksimal"); hanya kata-katanya yang ganti bahasa.
  const urai = /^(\d+) (angsuran|hari) telat × ([\d.,]+)(, dibatasi maksimal)?$/.exec(saran.ket);
  const ket =
    bahasa === 'id' || !urai
      ? saran.ket
      : `${urai[2] === 'hari' ? tr('{n} hari telat', { n: Number(urai[1]) }) : tr('{n} angsuran telat', { n: Number(urai[1]) })} × ${urai[3]}${urai[4] ? tr(', dibatasi maksimal') : ''}`;
  return (
    <div className="rounded-2xl bg-amber-50 p-3 dark:bg-amber-500/10">
      <label className="block">
        <span className="mb-1 block fs-12 font-semibold text-amber-900 dark:text-amber-100">{tr('Denda telat (di luar angsuran)')}</span>
        <input value={teks(nilai)} onChange={(e) => onUbah(angka(e.target.value))} inputMode="numeric" placeholder={tr('Tanpa denda')} className={cn(fieldCls, 'bg-white tabular-nums dark:bg-slate-900')} />
      </label>
      <div className="mt-1.5 flex items-center justify-between gap-3 fs-12 text-amber-900 dark:text-amber-100">
        <span>{ket}</span>
        <button type="button" onClick={() => onUbah(nilai > 0 ? 0 : saran.nominal)} className="shrink-0 py-1 font-bold underline underline-offset-2">
          {nilai > 0 ? tr('Bebaskan') : tr('Pakai {a}', { a: formatIDR(saran.nominal) })}
        </button>
      </div>
    </div>
  );
}

/** Pengaturan › Denda (khusus pemilik). Mati sampai dinyalakan. */
export function PengaturanDenda({ shopId, onToast }: { shopId: string; onToast: (m: string) => void }) {
  const { tr, trBebas } = useTeks();
  const [d, setD] = useState<DendaSetting | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let hidup = true;
    shopLoanService
      .get(shopId)
      .then((r) => hidup && setD(r.denda))
      .catch((e) => {
        if (!hidup) return;
        setD(DENDA_MATI);
        setError(e instanceof Error ? e.message : 'Gagal memuat.');
      });
    return () => {
      hidup = false;
    };
  }, [shopId]);
  if (!d) return <div className="h-48 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />;
  const ubah = (x: Partial<DendaSetting>) => setD({ ...d, ...x });
  const simpan = async () => {
    if (d.on && !(d.nilai > 0)) return setError('Isi besar dendanya dulu.');
    setBusy(true);
    setError('');
    try {
      await shopLoanService.simpanDenda(shopId, { on: d.on, satuan: d.satuan, nilai: d.nilai, per: d.per, toleransi: d.toleransi, maks: d.maks });
      onToast(d.on ? 'Denda telat menyala.' : 'Denda telat dimatikan.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
    }
    setBusy(false);
  };
  const pilih = <T extends string>(nilai: T, opsi: [T, string][], onPilih: (v: T) => void) => (
    <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
      {opsi.map(([v, l]) => (
        <button
          key={v}
          type="button"
          aria-pressed={nilai === v}
          onClick={() => onPilih(v)}
          className={cn('rounded-xl px-2 py-2 fs-13 font-bold', nilai === v ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300')}
        >
          {l}
        </button>
      ))}
    </div>
  );
  // Contoh: angsuran Rp50.000 yang telat 5 hari, supaya aturannya langsung kebayang.
  const satu = d.satuan === 'persen' ? Math.round((50000 * d.nilai) / 100) : d.nilai;
  const contoh = d.toleransi >= 5 ? 0 : d.per === 'hari' ? (5 - d.toleransi) * satu : satu;
  return (
    <div className="space-y-4 p-1">
      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span>
          <span className="block fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Denda telat')}</span>
          <span className="block fs-13 text-slate-600 dark:text-slate-300">
            {d.on ? tr('Muncul saat menerima angsuran yang telat.') : tr('Sedang mati. Tidak ada pinjaman yang kena denda.')}
          </span>
        </span>
        <input type="checkbox" role="switch" checked={d.on} onChange={(e) => ubah({ on: e.target.checked })} disabled={!d.ready} className="h-6 w-6 shrink-0 accent-emerald-600" />
      </label>
      {!d.ready && !error && <p className="rounded-2xl bg-amber-50 px-4 py-3 fs-13 text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">{tr('Belum bisa dinyalakan, menunggu pembaruan database.')}</p>}
      {d.on && (
        <>
          <div>
            <span className={labelCls}>{tr('Dihitung')}</span>
            {pilih(d.per, [['hari', tr('Tiap hari telat')], ['angsuran', tr('Sekali per angsuran')]], (per) => ubah({ per }))}
          </div>
          <div>
            <span className={labelCls}>{tr('Besarnya')}</span>
            {pilih(d.satuan, [['rp', tr('Rupiah')], ['persen', tr('% dari angsuran')]], (satuan) => ubah({ satuan, nilai: 0 }))}
            <input
              key={d.satuan}
              defaultValue={d.satuan === 'persen' ? (d.nilai ? String(d.nilai).replace('.', ',') : '') : undefined}
              value={d.satuan === 'rp' ? teks(d.nilai) : undefined}
              onChange={(e) => ubah({ nilai: d.satuan === 'rp' ? angka(e.target.value) : Math.min(100, Number(e.target.value.replace(',', '.').replace(/[^\d.]/g, '')) || 0) })}
              inputMode={d.satuan === 'rp' ? 'numeric' : 'decimal'}
              aria-label={d.satuan === 'rp' ? tr('Denda dalam rupiah') : tr('Denda dalam persen')}
              placeholder={d.satuan === 'rp' ? tr('mis. 5.000') : tr('mis. 2')}
              className={cn(fieldCls, 'mt-2 tabular-nums')}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className={labelCls}>{tr('Toleransi (hari)')}</span>
              <input value={d.toleransi || ''} onChange={(e) => ubah({ toleransi: Math.min(60, angka(e.target.value, 2)) })} inputMode="numeric" placeholder="0" className={cn(fieldCls, 'tabular-nums')} />
            </label>
            <label className="block">
              <span className={labelCls}>{tr('Maksimal sekali bayar')}</span>
              <input value={teks(d.maks)} onChange={(e) => ubah({ maks: angka(e.target.value) })} inputMode="numeric" placeholder={tr('Tanpa batas')} className={cn(fieldCls, 'tabular-nums')} />
            </label>
          </div>
          {d.nilai > 0 && (
            <p className="rounded-2xl bg-slate-50 px-4 py-3 fs-13 text-slate-700 dark:bg-slate-800/50 dark:text-slate-200">
              {tr('Contoh: satu angsuran Rp 50.000 telat 5 hari kena denda')} <b className="tabular-nums">{formatIDR(d.maks > 0 ? Math.min(d.maks, contoh) : contoh)}</b>.
            </p>
          )}
          <p className="fs-12 leading-relaxed text-slate-500 dark:text-slate-400">
            {tr('Hari dihitung menurut kalender, termasuk hari libur. Pinjaman yang sekarang sedang telat ikut kena saat angsurannya diterima. Nominalnya masih bisa diubah atau dibebaskan, dan tidak menambah sisa pinjaman.')}
          </p>
        </>
      )}
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">{trBebas(error)}</p>}
      <button type="button" onClick={simpan} disabled={busy || !d.ready} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 fs-14 font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
        {busy && <Loader2 size={17} className="animate-spin" />} {tr('Simpan')}
      </button>
    </div>
  );
}

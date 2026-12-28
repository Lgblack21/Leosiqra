'use client';

import { useRef, useState } from 'react';
import { Camera, Loader2, Trash2, X } from 'lucide-react';
import { labelCls } from '@/components/ladang/UsahaView';
import { imageFileToBase64 } from '@/lib/quick/ai';
import type { BookEntry } from '@/lib/services/shopBookService';
import { shopSalesService } from '@/lib/services/shopSalesService';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

/** Foto diperkecil dulu di HP (sisi terpanjang 1600 px) supaya cepat terkirim dan tetap terbaca. */
const bacaFoto = (f: File) => imageFileToBase64(f, 1600, 0.75);

function TombolFoto({ onFoto, className, children }: { onFoto: (base64: string) => void; className?: string; children: React.ReactNode }) {
  const { tr, trBebas } = useTeks();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  return (
    <>
      <button type="button" onClick={() => input.current?.click()} className={className}>
        {children}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label={tr('Foto nota')}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setError('');
          bacaFoto(f).then(onFoto, () => setError('Foto tidak bisa dibaca. Coba foto lain.'));
        }}
      />
      {error && <p role="alert" className="fs-12 font-semibold text-rose-600">{trBebas(error)}</p>}
    </>
  );
}

/** Pilihan foto nota di form biaya: diunggah setelah biayanya tercatat. */
export function PilihNota({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const { tr } = useTeks();
  return (
    <div>
      <span className={labelCls}>{tr('Foto nota (opsional)')}</span>
      {value ? (
        <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2 dark:bg-slate-800/50">
          {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau lokal */}
          <img src={`data:image/jpeg;base64,${value}`} alt={tr('Pratinjau nota')} className="h-14 w-14 rounded-xl object-cover" />
          <span className="min-w-0 flex-1 fs-13 font-semibold text-slate-700 dark:text-slate-200">{tr('Nota siap disimpan')}</span>
          <button type="button" onClick={() => onChange(null)} aria-label={tr('Batalkan foto nota')} className="rounded-full p-2 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700">
            <X size={16} />
          </button>
        </div>
      ) : (
        <TombolFoto
          onFoto={onChange}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 py-3 fs-13 font-bold text-slate-600 hover:border-slate-400 dark:border-slate-600 dark:text-slate-300"
        >
          <Camera size={16} /> {tr('Foto atau pilih gambar')}
        </TombolFoto>
      )}
    </div>
  );
}

/** Lihat, tambah, ganti, atau hapus foto nota sebuah biaya. */
export function LihatNota({ shopId, entry, onDone }: { shopId: string; entry: BookEntry; onDone: (m: string) => void }) {
  const { tr, trBebas } = useTeks();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const jalan = async (kerja: () => Promise<void>, pesan: string) => {
    setBusy(true);
    setError('');
    try {
      await kerja();
      onDone(pesan);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan foto.');
      setBusy(false);
    }
  };
  const simpan = (b: string) => void jalan(() => shopSalesService.simpanNota(shopId, entry.id, b), 'Foto nota disimpan.');
  const url = entry.nota ? shopSalesService.notaUrl(shopId, entry.id, entry.nota.slice(-8)) : '';
  const tombol = 'flex flex-1 items-center justify-center gap-1.5 rounded-full py-3 fs-13 font-bold';
  return (
    <div className="space-y-3">
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-12 font-semibold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">{trBebas(error)}</p>}
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className="block">
          {/* eslint-disable-next-line @next/next/no-img-element -- foto privat dari API */}
          <img src={url} alt={tr('Nota {a}', { a: entry.note ?? (entry.category ? trBebas(entry.category) : tr('biaya')) })} onError={() => setError('Foto nota gagal dimuat.')} className="max-h-[60vh] w-full rounded-2xl bg-slate-100 object-contain dark:bg-slate-800" />
        </a>
      ) : (
        <p className="fs-13 text-slate-600 dark:text-slate-300">{tr('Simpan foto notanya di sini supaya gampang dicek lagi nanti.')}</p>
      )}
      {busy ? (
        <p role="status" className="flex items-center justify-center gap-2 py-3 fs-13 font-semibold text-slate-600 dark:text-slate-300">
          <Loader2 size={16} className="animate-spin" /> {tr('Menyimpan…')}
        </p>
      ) : (
        <div className="flex gap-2">
          <TombolFoto onFoto={simpan} className={cn(tombol, url ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200' : 'bg-emerald-600 text-white')}>
            <Camera size={15} /> {url ? tr('Ganti foto') : tr('Foto atau pilih gambar')}
          </TombolFoto>
          {url && (
            <button
              type="button"
              onClick={() => window.confirm(tr('Hapus foto nota ini? Catatan biayanya tetap ada.')) && void jalan(() => shopSalesService.hapusNota(shopId, entry.id), 'Foto nota dihapus.')}
              className={cn(tombol, 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300')}
            >
              <Trash2 size={15} /> {tr('Hapus')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

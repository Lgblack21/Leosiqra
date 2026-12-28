'use client';

import { useEffect, useRef, useState } from 'react';
import { ScanBarcode, X } from 'lucide-react';
import { useTeks } from '@/lib/bahasa/teks';

// Pindai barcode lewat kamera. Pembacanya (zxing) baru diunduh saat kamera dibuka; berjalan di HP, gambar tidak dikirim ke mana pun.
// beruntun = kamera tetap terbuka untuk barang berikutnya (kasir); selain itu tertutup setelah satu kode.
export function PindaiBarcode({
  onKode,
  onClose,
  beruntun = false,
}: {
  /** Kembalikan teks untuk ditampilkan di bawah kamera (mis. nama barang yang masuk). */
  onKode: (kode: string) => string | void;
  onClose: () => void;
  beruntun?: boolean;
}) {
  const { tr, trBebas } = useTeks();
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const cb = useRef({ onKode, onClose });
  useEffect(() => {
    cb.current = { onKode, onClose };
  });

  useEffect(() => {
    let mati = false;
    let stop: (() => void) | undefined;
    let akhir = { kode: '', at: 0 };
    void (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        if (mati || !video.current) return;
        const reader = new BrowserMultiFormatReader(undefined, { delayBetweenScanAttempts: 150 });
        const controls = await reader.decodeFromConstraints({ video: { facingMode: 'environment', width: { ideal: 1280 } } }, video.current, (hasil) => {
          const kode = hasil?.getText().trim();
          if (!kode || mati) return;
          const now = Date.now();
          // Barang yang sama masih di depan kamera → jangan terhitung berkali-kali.
          if (kode === akhir.kode && now - akhir.at < 2000) {
            akhir.at = now;
            return;
          }
          akhir = { kode, at: now };
          navigator.vibrate?.(60);
          setInfo(cb.current.onKode(kode) || kode);
          if (!beruntun) {
            mati = true;
            stop?.();
            cb.current.onClose();
          }
        });
        stop = () => controls.stop();
        if (mati) stop();
      } catch (e) {
        if (mati) return;
        const n = e instanceof Error ? e.name : '';
        setError(
          n === 'NotAllowedError'
            ? 'Izin kamera ditolak. Izinkan kamera untuk Leosiqra di pengaturan HP atau browser, lalu coba lagi.'
            : n === 'NotFoundError'
              ? 'Kamera tidak ditemukan. Ketik kodenya di kolom cari.'
              : 'Kamera tidak bisa dibuka. Ketik kodenya di kolom cari.',
        );
      }
    })();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && cb.current.onClose();
    window.addEventListener('keydown', esc);
    return () => {
      mati = true;
      stop?.();
      window.removeEventListener('keydown', esc);
    };
  }, [beruntun]);

  return (
    <div role="dialog" aria-modal="true" aria-label={tr('Pindai barcode')} className="web-keep fixed inset-0 z-[95] flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)]">
        <p className="flex items-center gap-2 fs-15 font-bold">
          <ScanBarcode size={18} /> {tr('Pindai barcode')}
        </p>
        <button type="button" onClick={onClose} aria-label={tr('Tutup kamera')} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
          <X size={18} />
        </button>
      </div>
      <div className="relative min-h-0 flex-1">
        <video ref={video} muted playsInline className="h-full w-full object-cover" />
        {!error && <span aria-hidden className="absolute left-1/2 top-1/2 h-36 w-72 max-w-[85vw] -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 border-white/80" />}
        {error && (
          <p role="alert" className="absolute inset-x-6 top-1/3 rounded-2xl bg-white p-4 text-center fs-14 font-semibold text-slate-900">
            {trBebas(error)}
          </p>
        )}
      </div>
      <div className="px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-3">
        <p role="status" className="min-h-6 text-center fs-14 font-semibold">
          {info || (error ? '' : tr('Arahkan barcode ke dalam kotak'))}
        </p>
        {beruntun && (
          <button type="button" onClick={onClose} className="mt-3 w-full rounded-full bg-emerald-600 py-3 fs-15 font-bold">
            {tr('Selesai')}
          </button>
        )}
      </div>
    </div>
  );
}

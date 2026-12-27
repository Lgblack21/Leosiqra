'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Flag, Loader2 } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { feedbackService, FEEDBACK_MAX_CHARS } from '@/lib/services/feedbackService';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Laporkan hasil AI yang tidak pantas atau salah, tanpa keluar dari aplikasi. Diwajibkan kebijakan
// AI-Generated Content Google Play (support.google.com/googleplay/android-developer/answer/13985936):
// setiap layar baru yang menampilkan teks/gambar buatan AI perlu tombol ini. Masuk ke Admin > Saran.
const ALASAN = ['Tidak pantas atau menyinggung', 'Berbahaya', 'Salah atau menyesatkan', 'Lainnya'] as const;

export function LaporAi({ sumber, isi, className }: { sumber: string; isi: string; className?: string }) {
  const { tr } = useTeks();
  const [buka, setBuka] = useState(false);
  const [alasan, setAlasan] = useState<(typeof ALASAN)[number] | null>(null);
  const [catatan, setCatatan] = useState('');
  const [status, setStatus] = useState<'' | 'kirim' | 'selesai'>('');
  const [galat, setGalat] = useState('');

  const kirim = async () => {
    if (!alasan || status) return;
    setStatus('kirim');
    setGalat('');
    try {
      const kepala = `Alasan: ${alasan}\nDari: ${sumber}${catatan.trim() ? `\nCatatan: ${catatan.trim()}` : ''}\n\n`;
      await feedbackService.send({
        category: 'ai',
        rating: null,
        message: (kepala + isi.trim()).slice(0, FEEDBACK_MAX_CHARS),
        page: window.location.pathname,
        platform: window.location.pathname.startsWith('/app') ? 'app' : 'web',
      });
      setStatus('selesai');
    } catch (e) {
      setGalat(e instanceof Error ? e.message : tr('Gagal mengirim. Coba lagi ya.'));
      setStatus('');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setBuka(true)}
        disabled={status === 'selesai'}
        className={cn('inline-flex min-h-8 items-center gap-1 rounded-lg px-1.5 fs-11 font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200', className)}
      >
        {status === 'selesai' ? <Check size={13} className="text-emerald-500" /> : <Flag size={13} />}
        {status === 'selesai' ? tr('Sudah dilaporkan') : tr('Laporkan')}
      </button>
      {typeof document !== 'undefined' &&
        createPortal(
          <BottomSheet isOpen={buka} onClose={() => setBuka(false)} title={tr('Laporkan hasil AI')}>
            {status === 'selesai' ? (
              <div className="pb-2">
                <p className="fs-14 leading-relaxed text-slate-600 dark:text-slate-300">
                  {tr('Terima kasih. Laporanmu sudah masuk ke tim Leosiqra dan dipakai untuk memperbaiki jawaban AI.')}
                </p>
                <button type="button" onClick={() => setBuka(false)} className="mt-4 h-12 w-full rounded-2xl bg-indigo-600 fs-15 font-bold text-white">
                  {tr('Tutup')}
                </button>
              </div>
            ) : (
              <div className="space-y-3 px-px pb-2 pt-1">
                <div role="radiogroup" aria-label={tr('Apa yang salah?')} className="space-y-2">
                  {ALASAN.map((a) => (
                    <button
                      key={a}
                      type="button"
                      role="radio"
                      aria-checked={alasan === a}
                      onClick={() => setAlasan(a)}
                      className={cn(
                        'flex min-h-12 w-full items-center justify-between rounded-2xl px-4 text-left fs-14 font-semibold ring-1',
                        alasan === a
                          ? 'bg-indigo-50 text-indigo-700 ring-indigo-300 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-500/40'
                          : 'text-slate-700 ring-slate-200 dark:text-slate-200 dark:ring-slate-700',
                      )}
                    >
                      {tr(a)}
                      {alasan === a && <Check size={16} />}
                    </button>
                  ))}
                </div>
                <textarea
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value.slice(0, 200))}
                  rows={2}
                  aria-label={tr('Catatan (opsional)')}
                  placeholder={tr('Catatan (opsional)')}
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 fs-15 text-slate-900 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <p className="fs-12 leading-relaxed text-slate-500 dark:text-slate-400">
                  {tr('Hasil AI yang kamu laporkan ikut terkirim supaya tim Leosiqra bisa memeriksanya.')}
                </p>
                {galat && <p role="alert" className="fs-13 font-semibold text-rose-600">{galat}</p>}
                <button
                  type="button"
                  onClick={kirim}
                  disabled={!alasan || status === 'kirim'}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 fs-15 font-bold text-white disabled:opacity-50"
                >
                  {status === 'kirim' && <Loader2 size={16} className="animate-spin" />}
                  {tr('Kirim laporan')}
                </button>
              </div>
            )}
          </BottomSheet>,
          document.body,
        )}
    </>
  );
}

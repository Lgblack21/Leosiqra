'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Camera as CameraIcon, Images, RotateCcw, Sparkles } from 'lucide-react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { TransactionReviewForm, ParsedTransactionSuggestion } from '@/components/app/assistant/TransactionReviewForm';
import { AppJudul } from '@/components/app/AppJudul';
import { lightTap } from '@/lib/haptics';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';

type ScanState = 'idle' | 'captured' | 'processing' | 'ready' | 'error';

export default function AssistantScanPage() {
  const { tr } = useTeks();
  const router = useRouter();
  const [state, setState] = useState<ScanState>('idle');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<ParsedTransactionSuggestion | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const capture = async (source: CameraSource) => {
    lightTap();
    try {
      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Base64,
        source,
        quality: 70,
        width: 1024,
      });
      if (!photo.base64String) return;
      setPhotoBase64(photo.base64String);
      setPhotoDataUrl(`data:image/${photo.format || 'jpeg'};base64,${photo.base64String}`);
      setState('captured');
    } catch {
    }
  };

  const process = async () => {
    if (!photoBase64) return;
    setState('processing');
    try {
      const result = await cloudflareApi<{
        ok: boolean;
        suggestion?: ParsedTransactionSuggestion;
        error?: string;
        attachmentId?: string | null;
      }>('/api/member/ai/parse-transaction', { method: 'POST', json: { imageBase64: photoBase64 } });
      if (result.ok && result.suggestion) {
        setSuggestion({ ...result.suggestion, attachment_id: result.attachmentId ?? null });
        setState('ready');
      } else {
        setErrorMsg(result.error || tr('AI tidak bisa membaca struk ini.'));
        setState('error');
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : tr('AI tidak bisa membaca struk ini.'));
      setState('error');
    }
  };

  const retake = () => {
    setPhotoDataUrl(null);
    setPhotoBase64(null);
    setState('idle');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <AppJudul judul={tr('AI Scan')} className="mt-0 ml-0 w-full shrink-0" />

      <div className="flex-1 flex flex-col overflow-y-auto px-5 py-6 pb-[calc(env(safe-area-inset-bottom)+24px)]">
        {state === 'idle' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="relative w-48 h-48 flex items-center justify-center">
              {[
                'top-0 left-0 border-t-2 border-l-2 rounded-tl-2xl',
                'top-0 right-0 border-t-2 border-r-2 rounded-tr-2xl',
                'bottom-0 left-0 border-b-2 border-l-2 rounded-bl-2xl',
                'bottom-0 right-0 border-b-2 border-r-2 rounded-br-2xl',
              ].map((cls) => (
                <span key={cls} className={`absolute w-8 h-8 border-indigo-200 ${cls}`} />
              ))}
              <div className="w-20 h-20 rounded-3xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <CameraIcon size={32} />
              </div>
            </div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white mt-6">{tr('Foto Struk / Nota')}</h2>
            <p className="text-sm font-medium text-slate-400 dark:text-slate-500 mt-1.5 max-w-xs">
              {tr('AI bakal baca nominal, kategori, dan catatan dari foto struk kamu.')}
            </p>
            <motion.button
              type="button"
              onClick={() => capture(CameraSource.Camera)}
              whileTap={{ scale: 0.97 }}
              className="mt-8 w-full max-w-xs py-4 rounded-2xl bg-indigo-600 text-white font-black text-sm shadow-lg shadow-indigo-200 dark:shadow-none"
            >
              {tr('Ambil Foto Struk')}
            </motion.button>
            <button
              type="button"
              onClick={() => capture(CameraSource.Photos)}
              className="mt-3 flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-3.5 text-sm font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <Images size={16} /> {tr('Pilih dari galeri')}
            </button>
          </div>
        )}

        {(state === 'captured' || state === 'processing') && photoDataUrl && (
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="relative w-full max-w-sm rounded-3xl overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoDataUrl} alt={tr('Struk')} className="w-full block" />
              {state === 'processing' && (
                <>
                  <div className="absolute inset-0 bg-indigo-950/10" />
                  <div className="absolute left-0 right-0 h-0.5 bg-indigo-400 shadow-[0_0_12px_2px_rgba(99,102,241,0.8)] animate-scan-sweep" />
                </>
              )}
            </div>
            <div className="w-full max-w-sm mt-5 space-y-3">
              <motion.button
                type="button"
                onClick={process}
                disabled={state === 'processing'}
                whileTap={{ scale: 0.97 }}
                className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-black text-sm shadow-lg shadow-indigo-200 dark:shadow-none disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <Sparkles size={16} />
                {state === 'processing' ? tr('Memproses...') : tr('Proses dengan AI')}
              </motion.button>
              <button
                type="button"
                onClick={retake}
                disabled={state === 'processing'}
                className="w-full py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <RotateCcw size={14} /> {tr('Ambil Ulang')}
              </button>
            </div>
          </div>
        )}

        {state === 'ready' && suggestion && (
          <TransactionReviewForm suggestion={suggestion} onSaved={() => router.push('/app')} />
        )}

        {state === 'error' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20 px-4 py-3 text-xs font-bold text-rose-600 dark:text-rose-400">
              <TeksBebas isi={errorMsg} />
            </div>
            <button
              type="button"
              onClick={retake}
              className="w-full py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-sm"
            >
              {tr('Coba Lagi')}
            </button>
            <button
              type="button"
              onClick={() => {
                setSuggestion(null);
                setState('ready');
              }}
              className="w-full py-3.5 rounded-2xl bg-slate-900 text-white font-bold text-sm"
            >
              {tr('Isi Manual')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

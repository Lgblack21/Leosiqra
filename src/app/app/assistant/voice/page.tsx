'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ChevronLeft, Mic, Square, Sparkles } from 'lucide-react';
import { startSpeech, type SpeechSession } from '@/lib/speech';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { TransactionReviewForm, ParsedTransactionSuggestion } from '@/components/app/assistant/TransactionReviewForm';
import { lightTap } from '@/lib/haptics';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';

type VoiceState = 'idle' | 'listening' | 'transcribed' | 'processing' | 'ready' | 'error';

const WAVE_DELAYS = [0, 0.12, 0.24, 0.12, 0];

// Dekoratif, bukan audio-reactive asli (plugin speech-recognition cuma
// ngasih transcript teks, gak ada level amplitudo) — lihat catatan di
// globals.css. Cukup buat kesan "lagi dengerin", bukan visualisasi asli.
function WaveformBars() {
  return (
    <div className="flex items-center gap-1.5 h-8">
      {WAVE_DELAYS.map((delay, i) => (
        <span
          key={i}
          className="w-1.5 h-8 rounded-full bg-white animate-voice-wave"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </div>
  );
}

export default function AssistantVoicePage() {
  const { tr } = useTeks();
  const router = useRouter();
  const [state, setState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState('');
  const [suggestion, setSuggestion] = useState<ParsedTransactionSuggestion | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const transcriptRef = useRef('');
  const sessionRef = useRef<SpeechSession | null>(null);

  useEffect(() => () => sessionRef.current?.stop(), []);

  // startSpeech: plugin native di aplikasi Android/iOS, Web Speech API di
  // browser/PWA (plugin native tidak punya implementasi web).
  const startListening = async () => {
    lightTap();
    transcriptRef.current = '';
    setTranscript('');
    setState('listening');
    const session = await startSpeech({
      onPartial: (text) => {
        transcriptRef.current = text;
        setTranscript(text);
      },
      onEnd: (text) => {
        sessionRef.current = null;
        if (text) {
          transcriptRef.current = text;
          setTranscript(text);
        }
        setState(transcriptRef.current.trim() ? 'transcribed' : 'idle');
      },
      onError: (message) => {
        sessionRef.current = null;
        setErrorMsg(message);
        setState('error');
      },
    });
    sessionRef.current = session;
  };

  const stopListening = () => {
    lightTap();
    sessionRef.current?.stop();
  };

  const process = async () => {
    if (!transcriptRef.current.trim()) return;
    setState('processing');
    try {
      const result = await cloudflareApi<{ ok: boolean; suggestion?: ParsedTransactionSuggestion; error?: string }>(
        '/api/member/ai/parse-transaction',
        { method: 'POST', json: { text: transcriptRef.current.trim() } },
      );
      if (result.ok && result.suggestion) {
        setSuggestion(result.suggestion);
        setState('ready');
      } else {
        setErrorMsg(result.error || tr('AI tidak bisa membaca transaksi dari ucapan ini.'));
        setState('error');
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : tr('AI tidak bisa membaca transaksi dari ucapan ini.'));
      setState('error');
    }
  };

  const reset = () => {
    transcriptRef.current = '';
    setTranscript('');
    setState('idle');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col pt-[env(safe-area-inset-top)]">
      <div className="flex items-center gap-2 px-4 py-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1.5 -ml-1.5 text-slate-500 dark:text-slate-400"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="text-sm font-black text-slate-900 dark:text-white">{tr('Voice')}</h1>
      </div>

      <div className="flex-1 flex flex-col overflow-y-auto px-5 py-6 pb-[calc(env(safe-area-inset-bottom)+24px)]">
        {state === 'idle' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="relative flex items-center justify-center">
              <span className="absolute w-32 h-32 rounded-full bg-indigo-200/60 blur-xl animate-ambient-pulse" />
              <div className="relative w-20 h-20 rounded-3xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <Mic size={32} />
              </div>
            </div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white mt-6">{tr('Catat via Suara')}</h2>
            <p className="text-sm font-medium text-slate-400 dark:text-slate-500 mt-1.5 max-w-xs">
              {tr('Contoh: "Beli kopi lima puluh ribu pakai Cash"')}
            </p>
            <motion.button
              type="button"
              onClick={startListening}
              whileTap={{ scale: 0.92 }}
              className="mt-8 w-20 h-20 rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-200 flex items-center justify-center"
            >
              <Mic size={28} />
            </motion.button>
            <div className="flex flex-wrap gap-2 justify-center mt-10 max-w-xs">
              {(['Beli kopi 25rb', 'Gajian 5jt', 'Bayar listrik 200rb'] as const).map((hint) => (
                <span
                  key={hint}
                  className="fs-11 font-bold text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-full px-3 py-1.5"
                >
                  {tr(hint)}
                </span>
              ))}
            </div>
          </div>
        )}

        {state === 'listening' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="relative flex items-center justify-center">
              <span className="absolute w-32 h-32 rounded-full bg-rose-300/50 blur-xl animate-ambient-pulse" />
              <div className="relative w-20 h-20 rounded-full bg-rose-500 flex items-center justify-center">
                <WaveformBars />
              </div>
            </div>
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mt-6 uppercase tracking-widest">
              {tr('Mendengarkan...')}
            </p>
            <p className="text-base font-bold text-slate-900 dark:text-white mt-3 max-w-xs min-h-[3lh]">
              {transcript || tr('Silakan bicara...')}
            </p>
            <motion.button
              type="button"
              onClick={stopListening}
              whileTap={{ scale: 0.92 }}
              className="mt-8 w-16 h-16 rounded-full bg-slate-900 text-white flex items-center justify-center"
            >
              <Square size={22} />
            </motion.button>
          </div>
        )}

        {state === 'transcribed' && (
          <div className="space-y-5 pt-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-5">
              <label className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                {tr('Hasil Ucapan')}
              </label>
              <p className="text-base font-bold text-slate-900 dark:text-white mt-2">{transcript}</p>
            </div>
            <button
              type="button"
              onClick={process}
              className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-black text-sm shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
            >
              <Sparkles size={16} /> {tr('Proses dengan AI')}
            </button>
            <button
              type="button"
              onClick={reset}
              className="w-full py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold text-sm"
            >
              {tr('Ulangi')}
            </button>
          </div>
        )}

        {state === 'processing' && (
          <div className="flex flex-col items-center pt-16">
            <div className="w-10 h-10 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-sm font-bold text-slate-400 dark:text-slate-500 mt-4">{tr('Memproses...')}</p>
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
              onClick={reset}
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

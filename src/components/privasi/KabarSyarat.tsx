'use client';

import { useSyncExternalStore } from 'react';
import { FileText } from 'lucide-react';
import { useTeksPrivasi } from '@/lib/legal/teksPrivasi';
import { KUNCI_DEMO } from '@/lib/demo/sesi';
import { VERSI_KETENTUAN } from '@/lib/persetujuan';

const KEY = 'leosiqra_kabar_syarat';
const EVENT = 'leosiqra:kabar-syarat';
const sudah = () => {
  try {
    return localStorage.getItem(KEY) === VERSI_KETENTUAN || Boolean(sessionStorage.getItem(KUNCI_DEMO));
  } catch {
    return true;
  }
};
const langganan = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};
/** Dipanggil sesudah daftar: pengguna baru sudah menyetujui versi ini, jadi kabarnya tidak perlu tampil. */
export function tandaiSyaratDibaca() {
  try {
    localStorage.setItem(KEY, VERSI_KETENTUAN);
  } catch {
    // penyimpanan diblokir: kabar bisa tampil lagi, tidak apa-apa
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Kabar di beranda kalau Syarat atau Kebijakan Privasi berganti versi. Sekali per perangkat, tidak menghalangi. */
export function KabarSyarat({ className = '' }: { className?: string }) {
  const tp = useTeksPrivasi();
  const tutup = useSyncExternalStore(langganan, sudah, () => true);
  if (tutup) return null;
  return (
    <section
      aria-label={tp('baruJudul')}
      className={`flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 ${className}`}
    >
      <FileText size={19} aria-hidden className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
      <div className="min-w-0 flex-1">
        <p className="fs-14 font-bold text-slate-900 dark:text-white">{tp('baruJudul')}</p>
        <p className="mt-0.5 fs-13 leading-relaxed text-slate-600 dark:text-slate-300">{tp('baruIsi')}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 fs-13 font-semibold text-indigo-600 dark:text-indigo-400">
          <a href="/terms" className="inline-flex min-h-9 items-center">
            {tp('dSyarat')}
          </a>
          <a href="/privacy" className="inline-flex min-h-9 items-center">
            {tp('dPrivasi')}
          </a>
          <button type="button" onClick={tandaiSyaratDibaca} className="min-h-9 text-slate-700 dark:text-slate-200">
            {tp('mengerti')}
          </button>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Mail, ShieldCheck, Smartphone, X } from 'lucide-react';
import { Kaya } from '@/components/situs/Kaya';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { useTeks } from '@/lib/bahasa/teks';

// Langkah tambahan setelah email & sandi benar, dari perangkat yang belum dikenal:
// - "persetujuan": tunggu disetujui di HP yang memakai aplikasi Leosiqra (angka pencocok).
// - "kode": masukkan 6 angka yang dikirim ke email terdaftar.
// - "cek": tanya server (dipakai sesudah login Google, ?kode=1).
// Server menyimpan login tertunda di cookie; sesi baru dibuat setelah lolos.
export type LoginTertunda =
  | { mode: 'persetujuan'; angka: number; target: 'web' | 'app'; email: string }
  | { mode: 'kode'; email: string }
  | { mode: 'cek' };

type Jawaban202 = { needsApproval?: boolean; needsEmailCode?: boolean; angka?: number; target?: 'web' | 'app'; email?: string };

/** Ubah jawaban 202 /api/auth/login jadi langkah lanjutan, atau null kalau login sudah selesai. */
export const lanjutanDari = (r: Jawaban202): LoginTertunda | null => {
  if (r.needsApproval && typeof r.angka === 'number') {
    return { mode: 'persetujuan', angka: r.angka, target: r.target === 'app' ? 'app' : 'web', email: r.email ?? '' };
  }
  if (r.needsEmailCode) return { mode: 'kode', email: r.email ?? '' };
  return null;
};

type Status = { ok?: boolean; destination?: string; mode?: 'persetujuan' | 'kode'; status?: string; angka?: number; target?: 'web' | 'app'; email?: string };
const statusOf = (e: unknown) => (e as { status?: number } | null)?.status ?? 0;
const JEDA_KIRIM_ULANG = 60;

export function LoginLanjutan({
  awal,
  onSelesai,
  onBatal,
}: {
  awal: LoginTertunda;
  onSelesai: (destination: string) => void;
  onBatal: () => void;
}) {
  const { b, tr, trBebas } = useTeks(true);
  const [langkah, setLangkah] = useState<LoginTertunda>(awal);
  const [error, setError] = useState('');
  const [habis, setHabis] = useState(false);
  const [kode, setKode] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [jeda, setJeda] = useState(awal.mode === 'kode' ? JEDA_KIRIM_ULANG : 0);
  const selesai = useRef(false);

  const tanya = useCallback(async () => {
    try {
      const r = await cloudflareApi<Status>('/api/auth/persetujuan', { cache: 'no-store' });
      if (r.ok && r.destination) {
        selesai.current = true;
        onSelesai(r.destination);
      } else if (r.mode === 'kode') {
        setLangkah({ mode: 'kode', email: r.email ?? '' });
      } else if (r.mode === 'persetujuan' && typeof r.angka === 'number') {
        setLangkah({ mode: 'persetujuan', angka: r.angka, target: r.target === 'app' ? 'app' : 'web', email: r.email ?? '' });
      }
    } catch (e) {
      const s = statusOf(e);
      if (s === 403 || s === 401 || s === 410) {
        selesai.current = true;
        if (s === 410) setHabis(true);
        setError(e instanceof Error ? e.message : 'Permintaan masuk berakhir.');
      }
      // Galat jaringan: coba lagi di putaran berikutnya.
    }
  }, [onSelesai]);

  // Menunggu persetujuan: tanya server berkala (juga langsung saat tab aktif lagi).
  useEffect(() => {
    if (langkah.mode === 'kode') return;
    const t = setInterval(() => {
      if (!selesai.current && document.visibilityState === 'visible') void tanya();
    }, 2500);
    const aktif = () => {
      if (!selesai.current && document.visibilityState === 'visible') void tanya();
    };
    document.addEventListener('visibilitychange', aktif);
    const awalCek = setTimeout(aktif, langkah.mode === 'cek' ? 0 : 1500);
    return () => {
      clearInterval(t);
      clearTimeout(awalCek);
      document.removeEventListener('visibilitychange', aktif);
    };
  }, [langkah.mode, tanya]);

  useEffect(() => {
    if (jeda <= 0) return;
    const t = setTimeout(() => setJeda((d) => d - 1), 1000);
    return () => clearTimeout(t);
  }, [jeda]);

  const pakaiKode = async () => {
    setSibuk(true);
    setError('');
    try {
      const r = await cloudflareApi<{ email?: string }>('/api/auth/kode', { method: 'POST', json: { resend: true } });
      selesai.current = true; // berhenti menunggu persetujuan
      setHabis(false);
      setLangkah({ mode: 'kode', email: r.email ?? ('email' in langkah ? langkah.email : '') });
      setJeda(JEDA_KIRIM_ULANG);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Kode belum terkirim. Coba lagi.');
    } finally {
      setSibuk(false);
    }
  };

  const kirimKode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kode.length !== 6 || sibuk) return;
    setSibuk(true);
    setError('');
    try {
      const r = await cloudflareApi<{ destination?: string }>('/api/auth/kode', { method: 'POST', json: { code: kode } });
      onSelesai(r.destination ?? '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kode salah.');
      setKode('');
    } finally {
      setSibuk(false);
    }
  };

  const kirimUlang = async () => {
    if (jeda > 0 || sibuk) return;
    await pakaiKode();
  };

  const sisaKode = /^Kode salah\. Sisa (\d+) kali coba\.$/.exec(error)?.[1];

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="relative w-full max-w-sm rounded-t-3xl bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl">
        <button
          type="button"
          onClick={onBatal}
          aria-label={tr('Batal')}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
        >
          <X size={18} />
        </button>

        {langkah.mode === 'cek' && !error && (
          <div className="flex flex-col items-center py-8 text-slate-500">
            <Loader2 className="animate-spin" size={28} />
            <p className="mt-3 fs-14">{tr('Memeriksa…')}</p>
          </div>
        )}

        {langkah.mode === 'persetujuan' && (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Smartphone size={24} />
            </div>
            <h2 className="mt-4 fs-18 font-extrabold text-slate-900">{tr('Setujui dari HP-mu')}</h2>
            <p className="mt-1.5 fs-14 leading-relaxed text-slate-600">
              {langkah.target === 'app'
                ? tr('Akun ini sedang dipakai di HP lain. Buka Leosiqra di HP lama, lalu pilih angka ini. HP lama akan keluar setelah kamu izinkan.')
                : tr('Buka aplikasi Leosiqra di HP-mu, lalu pilih angka yang sama dengan yang tampil di sini.')}
            </p>
            <div className="my-6 text-center text-6xl font-black tracking-wider text-slate-900" aria-label={tr('Angka {n}', { n: langkah.angka })}>
              {langkah.angka}
            </div>
            {!error && (
              <p className="flex items-center justify-center gap-2 fs-13 text-slate-500">
                <Loader2 size={14} className="animate-spin" /> {tr('Menunggu persetujuan…')}
              </p>
            )}
          </>
        )}

        {langkah.mode === 'kode' && (
          <form onSubmit={kirimKode}>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Mail size={24} />
            </div>
            <h2 className="mt-4 fs-18 font-extrabold text-slate-900">{tr('Masukkan kode dari email')}</h2>
            <p className="mt-1.5 fs-14 leading-relaxed text-slate-600">
              <Kaya
                teks={tr(
                  'Demi keamanan, masuk dari perangkat baru perlu kode yang kami kirim ke **{a}**. Cek juga folder Spam.',
                )}
                isi={{ a: langkah.email || tr('email terdaftar') }}
                tebal="font-bold text-slate-800"
              />
            </p>
            <input
              value={kode}
              onChange={(e) => setKode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              placeholder={tr('6 angka')}
              aria-label={tr('Kode dari email')}
              className="mt-5 w-full rounded-2xl border border-slate-200 px-4 py-3.5 text-center text-2xl font-bold tracking-[0.5em] text-slate-900 outline-none focus:border-indigo-400"
            />
            <button
              type="submit"
              disabled={kode.length !== 6 || sibuk}
              className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl bg-indigo-600 fs-15 font-bold text-white disabled:opacity-50"
            >
              {sibuk ? <Loader2 size={18} className="animate-spin" /> : b === 'id' ? 'Masuk' : tr('Masuk ke akun')}
            </button>
            <button
              type="button"
              onClick={kirimUlang}
              disabled={jeda > 0 || sibuk}
              className="mt-3 w-full py-1 fs-13 font-bold text-indigo-600 disabled:text-slate-400"
            >
              {jeda > 0 ? tr('Kirim ulang kode ({n} dtk)', { n: jeda }) : tr('Kirim ulang kode')}
            </button>
          </form>
        )}

        {error && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-rose-50 px-4 py-3 fs-13 font-semibold text-rose-600">
            <AlertCircle size={16} className="mt-px shrink-0" />{' '}
            {sisaKode ? tr('Kode salah. Sisa {n} kali coba.', { n: sisaKode }) : trBebas(error)}
          </div>
        )}

        {((langkah.mode === 'persetujuan' && !error) || habis) && (
          <button
            type="button"
            onClick={pakaiKode}
            disabled={sibuk}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 py-3 fs-14 font-bold text-slate-700 disabled:opacity-50"
          >
            {sibuk ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}{' '}
            {tr('HP tidak ada? Pakai kode email')}
          </button>
        )}

        <p className="mt-4 flex items-start gap-1.5 fs-12 leading-relaxed text-slate-400">
          <ShieldCheck size={14} className="mt-px shrink-0" />
          <span>
            <Kaya
              teks={tr('Tidak bisa buka email juga? [Hubungi admin](/hubungi-kami) untuk dibantu setelah cek identitas.')}
              tautan="font-bold text-slate-500 underline"
            />
          </span>
        </p>
      </div>
    </div>
  );
}

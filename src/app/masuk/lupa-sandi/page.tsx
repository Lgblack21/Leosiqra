'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Loader2, Mail, MailCheck } from 'lucide-react';
import { AppAuthLayout, appField, appInput, appLink, appPrimaryBtn } from '@/components/app/AppAuthLayout';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { sanitizeNext, withNext } from '@/lib/authNext';
import { useTeks } from '@/lib/bahasa/teks';

// Lupa sandi versi aplikasi — endpoint sama dengan /auth/forgot-password.
// Tautan reset di email tetap membuka halaman reset web (dibuka dari aplikasi email).
export default function AppLupaSandiPage() {
  const { tr, trBebas } = useTeks();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [next, setNext] = useState<string | null>(null);

  useEffect(() => {
    setNext(sanitizeNext(new URLSearchParams(window.location.search).get('next')));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const r = await cloudflareApi<{ ok: boolean; message?: string }>('/api/auth/password/forgot', {
        method: 'POST',
        json: { email: email.trim().toLowerCase() },
      });
      setSent(r.message ?? 'Kalau email tersebut terdaftar, link reset sandi sudah kami kirim.');
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Gagal mengirim permintaan. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const kembali = (
    <Link href={withNext('/masuk', next)} className={appLink}>
      {tr('Kembali ke Masuk')}
    </Link>
  );

  if (sent) {
    return (
      <AppAuthLayout backHref={withNext('/masuk', next)} title={tr('Cek email kamu')} subtitle={trBebas(sent)} bottom={kembali}>
        <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-4">
          <MailCheck size={20} className="mt-0.5 shrink-0 text-emerald-600" />
          <p className="fs-13 font-medium leading-relaxed text-emerald-800">
            {tr('Link berlaku 30 menit dan hanya bisa dipakai sekali. Belum masuk? Tunggu sekitar 2 menit, lalu kirim ulang.')}
          </p>
        </div>
        <button type="button" onClick={() => setSent('')} className="mt-3 w-full py-3 fs-14 font-bold text-slate-500">
          {tr('Kirim ulang')}
        </button>
      </AppAuthLayout>
    );
  }

  return (
    <AppAuthLayout
      backHref={withNext('/masuk', next)}
      title={tr('Lupa sandi')}
      subtitle={tr('Masukkan email akunmu. Kami kirim link untuk membuat sandi baru.')}
      bottom={kembali}
    >
      <form onSubmit={submit} className="space-y-3">
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-2xl bg-rose-50 px-4 py-3 fs-13 font-semibold text-rose-600">
            <AlertCircle size={16} className="mt-px shrink-0" /> {trBebas(error)}
          </div>
        )}
        <label className={appField}>
          <Mail size={18} className="shrink-0 text-slate-400" />
          <input
            type="email"
            inputMode="email"
            autoCapitalize="none"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={tr('Email')}
            aria-label={tr('Email')}
            className={appInput}
          />
        </label>
        <button type="submit" disabled={loading || !email.trim()} className={appPrimaryBtn}>
          {loading ? <Loader2 size={20} className="animate-spin" /> : tr('Kirim link reset')}
        </button>
      </form>
    </AppAuthLayout>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MailCheck, ArrowLeft, Mail } from 'lucide-react';
import { Button } from '@/components/Button';
import { AuthCard } from '@/components/auth/AuthCard';
import { authInput, authInputWrap, authLabel, authPrimaryBtn } from '@/components/auth/AuthLayout';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { isAppMode } from '@/lib/authNext';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  // Dibuka sebagai aplikasi (PWA/APK) → versi aplikasi.
  useEffect(() => {
    if (isAppMode()) window.location.replace('/masuk/lupa-sandi');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await cloudflareApi<{ ok: boolean; message?: string }>('/api/auth/password/forgot', {
        method: 'POST',
        json: { email: email.trim().toLowerCase() },
      });
      setSentMessage(result.message ?? 'Kalau email tersebut terdaftar, link reset password sudah kami kirim.');
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Gagal mengirim permintaan. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  if (sentMessage) {
    return (
      <AuthCard mood="happy" badge="Cek email kamu" title="Link reset terkirim" subtitle={sentMessage}>
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
          <MailCheck size={20} className="text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-sm text-emerald-800">
            Link berlaku 30 menit dan hanya bisa dipakai sekali. Tidak masuk? Tunggu sekitar 2 menit, lalu coba kirim
            ulang.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="secondary"
            className="w-full py-3 rounded-2xl"
            onClick={() => setSentMessage('')}
          >
            Kirim ulang
          </Button>
          <Link href="/auth/login" className="text-center text-sm font-bold text-indigo-600 hover:text-indigo-700 py-2">
            Kembali ke login
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      badge="Lupa password"
      title="Atur ulang password"
      subtitle="Masukkan email akunmu. Kami kirim link untuk membuat password baru."
    >
      {error && (
        <div
          role="alert"
          className="py-2.5 px-4 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 text-sm font-medium"
        >
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className={authLabel}>Email</span>
          <span className={authInputWrap}>
            <Mail size={18} className="shrink-0 text-slate-400 transition-colors group-focus-within:text-indigo-500" />
            <input
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              placeholder="nama@email.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={authInput}
            />
          </span>
        </label>
        <button type="submit" disabled={loading} className={authPrimaryBtn}>
          {loading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            'Kirim link reset'
          )}
        </button>
      </form>
      <p className="text-caption text-slate-400">
        Daftar pakai Google? Kamu tidak butuh password — cukup masuk dengan tombol &quot;Lanjutkan dengan Google&quot;.
      </p>
      <Link
        href="/auth/login"
        className="flex items-center justify-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft size={14} /> Kembali ke login
      </Link>
    </AuthCard>
  );
}

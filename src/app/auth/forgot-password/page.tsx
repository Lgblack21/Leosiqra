'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mail } from 'lucide-react';
import { AuthCard } from '@/components/auth/AuthCard';
import { KolomTeks, PesanGalat, TombolKirim } from '@/components/situs/FormAuth';
import { tombolGaris } from '@/components/situs/gaya';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { isAppMode } from '@/lib/authNext';

const KeLogin = () => (
  <Link
    href="/auth/login"
    className="mx-auto flex min-h-11 w-fit items-center gap-1.5 fs-14 font-bold text-brand-blue hover:underline"
  >
    <ArrowLeft size={15} /> Kembali ke halaman masuk
  </Link>
);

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

  // Kalimatnya dari server dan sama untuk email terdaftar maupun tidak.
  if (sentMessage) {
    return (
      <AuthCard nada="terkirim" title="Periksa email Anda" subtitle={sentMessage}>
        <p className="rounded-xl bg-brand-soft p-4 fs-14 leading-relaxed text-slate-600">
          Tautan berlaku 30 menit dan hanya bisa dipakai sekali. Belum masuk? Tunggu sekitar 2 menit, lalu kirim ulang.
        </p>
        <button type="button" className={`${tombolGaris} w-full`} onClick={() => setSentMessage('')}>
          Kirim ulang
        </button>
        <KeLogin />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Lupa Kata Sandi?"
      subtitle="Jangan khawatir. Masukkan email yang terhubung dengan akun Leosiqra Anda untuk menerima petunjuk pemulihan kata sandi."
    >
      <PesanGalat>{error}</PesanGalat>
      <form onSubmit={handleSubmit} className="space-y-5">
        <KolomTeks
          judul="Email"
          icon={Mail}
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          placeholder="nama@email.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TombolKirim sibuk={loading} teksSibuk="Mengirim…">
          Kirim Link Reset
        </TombolKirim>
      </form>
      <p className="text-center fs-13 leading-relaxed text-slate-500">
        Daftar pakai Google? Anda bisa langsung masuk dengan tombol &quot;Lanjutkan dengan Google&quot;.
      </p>
      <KeLogin />
    </AuthCard>
  );
}

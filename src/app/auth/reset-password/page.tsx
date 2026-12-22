'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AuthCard } from '@/components/auth/AuthCard';
import { KekuatanSandi, KolomSandi, PesanGalat, TombolKirim } from '@/components/situs/FormAuth';
import { tombolBiru } from '@/components/situs/gaya';
import { cloudflareApi } from '@/lib/cloudflare-api';

export default function ResetPasswordPage() {
  // Token dibaca dari query di client (halaman ini static export, tidak ada
  // server render yang bisa membaca searchParams), lalu dihapus dari address
  // bar supaya tidak ikut tersimpan di riwayat browser / terbagi lewat screenshot.
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Ditolak server: token salah, sudah dipakai, atau lewat 30 menit (jawabannya sama untuk ketiganya).
  const [ditolak, setDitolak] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('token');
    if (value) window.history.replaceState({}, '', '/auth/reset-password');
    setToken(value);
    setReady(true);
  }, []);

  const bedaSandi = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak sama.');
      return;
    }
    setLoading(true);
    try {
      await cloudflareApi('/api/auth/password/reset', {
        method: 'POST',
        json: { token, password },
      });
      setDone(true);
    } catch (err) {
      const pesan = err instanceof Error && err.message ? err.message : 'Gagal mengubah kata sandi. Coba lagi.';
      if (/^link reset/i.test(pesan)) setDitolak(true);
      else setError(pesan);
    } finally {
      setLoading(false);
    }
  };

  if (!ready) {
    return (
      <AuthCard title="Buat Kata Sandi Baru" subtitle="Menyiapkan halaman…">
        <div aria-hidden className="animate-pulse space-y-5 motion-reduce:animate-none">
          <div className="h-[52px] rounded-xl bg-slate-100" />
          <div className="h-[52px] rounded-xl bg-slate-100" />
          <div className="h-[52px] rounded-xl bg-indigo-100" />
        </div>
      </AuthCard>
    );
  }

  if (!token || ditolak) {
    return (
      <AuthCard
        nada="gagal"
        title={ditolak ? 'Tautan sudah tidak berlaku' : 'Tautan tidak lengkap'}
        subtitle={
          ditolak
            ? 'Tautan ini tidak valid, sudah dipakai, atau sudah lewat 30 menit. Kata sandi Anda belum berubah.'
            : 'Buka tautan langsung dari email pemulihan kata sandi, atau minta tautan baru.'
        }
      >
        <Link href="/auth/forgot-password" className={`${tombolBiru} w-full`}>
          Minta tautan baru
        </Link>
        <Link
          href="/auth/login"
          className="mx-auto flex min-h-11 w-fit items-center fs-14 font-bold text-brand-blue hover:underline"
        >
          Kembali ke halaman masuk
        </Link>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard
        nada="berhasil"
        title="Kata sandi sudah diganti"
        subtitle="Silakan masuk dengan kata sandi baru. Demi keamanan, semua perangkat yang sebelumnya masuk sudah dikeluarkan."
      >
        <p className="rounded-xl bg-brand-soft p-4 fs-14 leading-relaxed text-slate-600">
          Kalau akun Anda memakai verifikasi 2 langkah, kode Authenticator tetap diminta saat masuk.
        </p>
        <Link href="/auth/login" className={`${tombolBiru} w-full`}>
          Ke halaman masuk
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Buat Kata Sandi Baru" subtitle="Pilih kata sandi yang belum pernah Anda pakai di tempat lain.">
      <PesanGalat>{error}</PesanGalat>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <KolomSandi
            judul="Kata sandi baru"
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <KekuatanSandi sandi={password} />
        </div>
        <KolomSandi
          judul="Konfirmasi kata sandi baru"
          autoComplete="new-password"
          placeholder="Ketik ulang kata sandi"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          galat={bedaSandi ? 'Belum sama dengan kata sandi di atas.' : undefined}
        />
        <TombolKirim sibuk={loading} teksSibuk="Menyimpan…">
          Simpan Kata Sandi Baru
        </TombolKirim>
      </form>
    </AuthCard>
  );
}

'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { looksLikeStaffUsername, staffService } from '@/lib/services/staffService';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { TwoFactorModal } from '@/components/auth/TwoFactorModal';
import { LoginLanjutan, lanjutanDari, type LoginTertunda } from '@/components/auth/LoginLanjutan';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { isNativeApp } from '@/lib/pwaInstall';
import { isStandaloneDisplay } from '@/lib/pushNotifications';
import { loginScope, sanitizeNext, withNext } from '@/lib/authNext';
import { AppAuthLayout, appField, appInput, appLink, appPrimaryBtn } from '@/components/app/AppAuthLayout';
import { GoogleIcon } from '@/components/auth/AuthLayout';
import { googleAuthHref, readSignupSource } from '@/lib/signupSource';

const noSubscribe = () => () => {};

// Halaman masuk KHUSUS aplikasi (APK/iOS + PWA terpasang): latar sama dengan layar
// pembuka, logo di atas, lembar putih berisi email + sandi. Daftar & lupa sandi
// juga punya versi aplikasi (/masuk/daftar, /masuk/lupa-sandi) — aplikasi tidak
// lagi membuka halaman login/perkenalan website. Web di browser tetap /auth/login.
// Logika login sama persis (POST /api/auth/login, 2FA lewat TwoFactorModal).
export default function AppLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [show2FA, setShow2FA] = useState(false);
  const [next, setNext] = useState('/app');
  // HP/perangkat baru: tunggu persetujuan dari HP lama atau kode email.
  const [lanjutan, setLanjutan] = useState<LoginTertunda | null>(null);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) void SplashScreen.hide();
    const params = new URLSearchParams(window.location.search);
    const tujuan = sanitizeNext(params.get('next')) ?? '/app';
    setNext(tujuan);
    // Pesan gagal dari alur Google (diteruskan dari /auth/login).
    const oauthError = params.get('error');
    if (oauthError) setError(oauthError.slice(0, 200));
    if (params.get('kode') === '1') setLanjutan({ mode: 'cek' });
    // Sudah masuk (mis. tombol back) → langsung ke aplikasi.
    cloudflareApi<{ user?: { id?: string } | null }>('/api/auth/me')
      .then((r) => {
        if (r.user?.id) router.replace(tujuan);
      })
      .catch(() => undefined);
  }, [router]);

  // Google hanya di PWA: WebView APK diblokir Google, iOS wajib Sign in with Apple.
  const googleOk = useSyncExternalStore(noSubscribe, () => !Capacitor.isNativePlatform(), () => false);
  const googleHref = googleAuthHref(next, typeof window === 'undefined' ? null : readSignupSource());

  const go = (role?: string) => router.replace(role === 'admin' ? '/admin' : next);
  type Hasil = {
    needsTwoFactor?: boolean;
    needsApproval?: boolean;
    needsEmailCode?: boolean;
    angka?: number;
    target?: 'web' | 'app';
    email?: string;
    user?: { role?: string };
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      // Username "toko-nama" = akun tim Usahaku → login tim & ke /tim.
      if (looksLikeStaffUsername(email)) {
        await staffService.login(email, password);
        router.replace('/tim');
        return;
      }
      const r = await cloudflareApi<Hasil>('/api/auth/login', {
        method: 'POST',
        json: { email: email.trim().toLowerCase(), password, isPwa: isStandaloneDisplay() || isNativeApp(), scope: loginScope(next) },
      });
      const tunda = lanjutanDari(r);
      if (r.needsTwoFactor) setShow2FA(true);
      else if (tunda) setLanjutan(tunda);
      else go(r.user?.role);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Gagal masuk. Periksa email dan sandi.');
    } finally {
      setLoading(false);
    }
  };

  const verify2FA = async (token: string) => {
    const r = await cloudflareApi<Hasil>('/api/auth/login', {
      method: 'POST',
      json: {
        email: email.trim().toLowerCase(),
        password,
        twoFactorToken: token,
        isPwa: isStandaloneDisplay() || isNativeApp(),
          scope: loginScope(next),
      },
    });
    const tunda = lanjutanDari(r);
    if (tunda) {
      setShow2FA(false);
      setLanjutan(tunda);
    } else go(r.user?.role);
    return true;
  };

  return (
    <AppAuthLayout
      title="Selamat datang"
      subtitle="Masuk untuk lanjut mencatat keuanganmu."
      bottom={
        <>
          Belum punya akun?{' '}
          <Link href={withNext('/masuk/daftar', next)} className={appLink}>
            Daftar
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-2xl bg-rose-50 px-4 py-3 fs-13 font-semibold text-rose-600">
            <AlertCircle size={16} className="mt-px shrink-0" /> {error}
          </div>
        )}
        <label className={appField}>
          <Mail size={18} className="shrink-0 text-slate-400" />
          <input
            type="text"
            inputMode="email"
            autoCapitalize="none"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            aria-label="Email"
            className={appInput}
          />
        </label>
        <label className={appField}>
          <Lock size={18} className="shrink-0 text-slate-400" />
          <input
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Sandi"
            aria-label="Sandi"
            className={appInput}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
            className="shrink-0 p-1 text-slate-400"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </label>
        <div className="flex justify-end">
          <Link href={withNext('/masuk/lupa-sandi', next)} className={`py-1 fs-13 ${appLink}`}>
            Lupa sandi?
          </Link>
        </div>
        <button type="submit" disabled={loading || !email.trim() || !password} className={appPrimaryBtn}>
          {loading ? <Loader2 size={20} className="animate-spin" /> : 'Masuk'}
        </button>
      </form>

      {googleOk && (
        <>
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-100" />
            <span className="fs-12 font-medium text-slate-400">atau</span>
            <span className="h-px flex-1 bg-slate-100" />
          </div>
          <a
            href={googleHref}
            className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white fs-15 font-bold text-slate-700 active:scale-[0.99]"
          >
            <GoogleIcon size={19} /> Masuk dengan Google
          </a>
        </>
      )}

      <TwoFactorModal
        isOpen={show2FA}
        onClose={() => setShow2FA(false)}
        mode="verify"
        email={email}
        secret=""
        onVerify={verify2FA}
      />

      {lanjutan && (
        <LoginLanjutan
          awal={lanjutan}
          onBatal={() => setLanjutan(null)}
          onSelesai={(destination) => {
            setLanjutan(null);
            router.replace(destination === '/admin' ? '/admin' : next);
          }}
        />
      )}
    </AppAuthLayout>
  );
}

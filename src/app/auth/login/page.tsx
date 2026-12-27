'use client';

import { useEffect, useState } from 'react';
import { looksLikeStaffUsername, staffService } from '@/lib/services/staffService';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { Mail } from 'lucide-react';
import { Kaya } from '@/components/situs/Kaya';
import { AuthLayout, GoogleIcon } from '@/components/auth/AuthLayout';
import { KolomSandi, KolomTeks, PesanGalat, TombolGoogle, TombolKirim } from '@/components/situs/FormAuth';
import { TwoFactorModal } from '@/components/auth/TwoFactorModal';
import { LoginLanjutan, lanjutanDari, type LoginTertunda } from '@/components/auth/LoginLanjutan';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { isStandaloneDisplay } from '@/lib/pushNotifications';
import { isNativeApp } from '@/lib/pwaInstall';
import { isAppMode, loginScope, resolveNext, sanitizeNext, withNext } from '@/lib/authNext';
import { googleAuthHref, readSignupSource, type SignupSource } from '@/lib/signupSource';
import { useTeks } from '@/lib/bahasa/teks';

export default function LoginPage() {
  const { b, tr, trBebas } = useTeks();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [show2FA, setShow2FA] = useState(false);
  const [next, setNext] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // Login Google untuk akun ber-2FA: server meminta kode Authenticator dulu.
  const [google2fa, setGoogle2fa] = useState(false);
  // Perangkat baru: tunggu persetujuan dari HP aplikasi atau kode email.
  const [lanjutan, setLanjutan] = useState<LoginTertunda | null>(null);
  // Sumber kunjungan (UTM/referrer) — ikut ke login Google karena akun baru bisa terdaftar dari sini.
  const [signupSource, setSignupSource] = useState<SignupSource | null>(null);
  const router = useRouter();
  const reduce = useReducedMotion();
  const card = useAnimationControls();

  // Berhasil: tombol berubah jadi centang sebentar, lalu pindah halaman.
  const finish = (destination: string) => {
    setDone(true);
    setTimeout(() => router.push(destination), reduce ? 0 : 1100);
  };
  // Gagal: kartu bergoyang pelan supaya kesalahan langsung terasa.
  const shake = () => {
    if (!reduce) void card.start({ x: [0, -10, 9, -6, 5, -2, 0], transition: { duration: 0.5 } });
  };

  // Tampilkan pesan error yang dikirim balik dari alur OAuth Google (?error=...),
  // dan simpan `?next=` (kalau ada) supaya user yang datang dari /app kembali
  // ke sana setelah login, bukan ke dashboard web.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // Dibuka sebagai aplikasi (PWA/APK) → layar masuk aplikasi, bukan login website.
    // Kecuali langkah 2FA sesudah Google: modalnya hanya ada di sini.
    if (isAppMode() && params.get('google2fa') !== '1') {
      const q = new URLSearchParams();
      const n = sanitizeNext(params.get('next'));
      if (n) q.set('next', n);
      const err = params.get('error');
      if (err) q.set('error', err);
      if (params.get('kode') === '1') q.set('kode', '1');
      window.location.replace(q.size ? `/masuk?${q}` : '/masuk');
      return;
    }
    if (params.get('google2fa') === '1') {
      setGoogle2fa(true);
      setShow2FA(true);
      window.history.replaceState({}, '', '/auth/login');
    }
    if (params.get('kode') === '1') {
      setLanjutan({ mode: 'cek' });
      window.history.replaceState({}, '', '/auth/login');
    }
    const oauthError = params.get('error');
    if (oauthError) {
      setError(oauthError);
      window.history.replaceState({}, '', '/auth/login');
    }
    // PWA terpasang tanpa ?next= → tetap ke UI mobile, bukan dashboard web.
    setNext(resolveNext(params.get('next')));
    setSignupSource(readSignupSource());
  }, []);

  // Admin tidak pernah diarahkan ke /app — tidak ada UI admin di sana.
  const resolveDestination = (role?: 'admin' | 'user') => {
    if (role === 'admin') return '/admin';
    return next ?? '/dashboard';
  };

  const googleHref = googleAuthHref(next, signupSource);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Username "toko-nama" (pakai tanda hubung) = akun tim Usahaku → login tim & ke /tim.
      if (looksLikeStaffUsername(email)) {
        await staffService.login(email, password);
        router.replace('/tim');
        return;
      }
      const result = await cloudflareApi<{
        needsTwoFactor?: boolean;
        needsApproval?: boolean;
        needsEmailCode?: boolean;
        angka?: number;
        target?: 'web' | 'app';
        email?: string;
        user?: { role: 'admin' | 'user' };
      }>('/api/auth/login', {
        method: 'POST',
        json: {
          email: email.trim().toLowerCase(),
          password,
          // Sesi PWA ter-install dibuat permanen di backend (lihat handleLogin) —
          // tab browser biasa tetap pakai masa berlaku normal.
          isPwa: isStandaloneDisplay() || isNativeApp(),
          scope: loginScope(next),
        },
      });

      const tunda = lanjutanDari(result);
      if (result.needsTwoFactor) {
        setShow2FA(true);
      } else if (tunda) {
        setLanjutan(tunda);
      } else {
        finish(resolveDestination(result.user?.role));
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Gagal login. Periksa kembali email dan password Anda.');
      shake();
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (enteredToken: string) => {
    if (google2fa) {
      const result = await cloudflareApi<{ destination: string; needsApproval?: boolean; needsEmailCode?: boolean; angka?: number; email?: string }>(
        '/api/auth/google/2fa',
        {
          method: 'POST',
          json: { twoFactorToken: enteredToken, isPwa: isStandaloneDisplay() || isNativeApp() },
        }
      );
      const tunda = lanjutanDari(result);
      if (tunda) {
        setShow2FA(false);
        setLanjutan(tunda);
      } else finish(result.destination);
      return true;
    }
    const result = await cloudflareApi<{
      needsApproval?: boolean;
      needsEmailCode?: boolean;
      angka?: number;
      target?: 'web' | 'app';
      email?: string;
      user?: { role: 'admin' | 'user' };
    }>('/api/auth/login', {
      method: 'POST',
      json: {
        email: email.trim().toLowerCase(),
        password,
        twoFactorToken: enteredToken,
        isPwa: isStandaloneDisplay() || isNativeApp(),
          scope: loginScope(next),
      },
    });

    const tunda = lanjutanDari(result);
    if (tunda) {
      setShow2FA(false);
      setLanjutan(tunda);
    } else finish(resolveDestination(result.user?.role));
    return true;
  };

  return (
    <>
      <AuthLayout
        headline={tr('Kelola Keuangan Lebih Mudah')}
        sub={tr('Satu tempat untuk rekening, kartu kredit, tabungan, investasi, dan usaha Anda. Buka lagi, lanjutkan dari catatan terakhir.')}
        judul={tr('Selamat Datang Kembali')}
        deskripsi={tr('Masuk ke akun Leosiqra Anda.')}
      >
        <motion.div animate={card}>
          {error && (
            <div className="mb-5">
              <PesanGalat>{trBebas(error)}</PesanGalat>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Akun tim Usahaku masuk dengan username, jadi kolom ini bukan type="email". */}
            <KolomTeks
              judul={tr('Email atau username')}
              icon={Mail}
              type="text"
              inputMode="email"
              autoCapitalize="none"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
            />
            <KolomSandi
              judul={tr('Kata sandi')}
              samping={
                <Link href="/auth/forgot-password" className="-my-3 inline-flex min-h-11 items-center fs-14 font-bold text-brand-blue hover:underline">
                  {tr('Lupa Sandi?')}
                </Link>
              }
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tr('Masukkan kata sandi')}
            />
            <TombolKirim sibuk={loading} selesai={done} teksSibuk={tr('Memeriksa…')} teksSelesai={tr('Berhasil masuk')}>
              {b === 'id' ? 'Masuk' : tr('Masuk ke akun')}
            </TombolKirim>
          </form>

          <TombolGoogle href={googleHref}>
            <GoogleIcon size={19} /> {tr('Lanjutkan dengan Google')}
          </TombolGoogle>
          <p className="mt-3 text-center fs-13 leading-relaxed text-slate-500">
            <Kaya tabBaru teks={tr('Akun baru lewat Google berarti menyetujui [Syarat & Ketentuan](/terms), sudah membaca [Kebijakan Privasi](/privacy), dan berusia 18 tahun ke atas atau didampingi orang tua.')} />
          </p>

          <p className="mt-7 text-center fs-15 text-slate-600">
            {tr('Belum punya akun?')}{' '}
            <Link href={withNext('/auth/register', next)} className="font-bold text-brand-blue hover:underline">
              {tr('Daftar gratis')}
            </Link>
          </p>
        </motion.div>
      </AuthLayout>

      {/* Modal bersama (juga dipakai halaman member) ikut biru lewat .situs. */}
      <div className="situs">
      <TwoFactorModal
        isOpen={show2FA}
        onClose={() => setShow2FA(false)}
        mode="verify"
        email={email}
        onVerify={handleVerify2FA}
      />

      {lanjutan && (
        <LoginLanjutan
          awal={lanjutan}
          onBatal={() => setLanjutan(null)}
          onSelesai={(destination) => {
            setLanjutan(null);
            // Tujuan dari server sudah memperhitungkan admin & ?next= aplikasi; selain itu ikuti ?next= halaman ini.
            finish(destination === '/dashboard' ? resolveDestination() : destination);
          }}
        />
      )}
      </div>
    </>
  );
}

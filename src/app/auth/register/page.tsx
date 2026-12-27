'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { Check, Mail, Phone, Plus, User } from 'lucide-react';
import { AuthLayout, GoogleIcon } from '@/components/auth/AuthLayout';
import {
  KekuatanSandi,
  KolomSandi,
  KolomTeks,
  PesanGalat,
  TombolGoogle,
  TombolKirim,
} from '@/components/situs/FormAuth';
import { Kaya } from '@/components/situs/Kaya';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { tandaiSyaratDibaca } from '@/components/privasi/KabarSyarat';
import { isAppMode, resolveNext, sanitizeNext, withNext } from '@/lib/authNext';
import { googleAuthHref, readSignupSource, type SignupSource } from '@/lib/signupSource';
import { storeBuild } from '@/lib/storeBuild';
import { useTeks } from '@/lib/bahasa/teks';

const noopSubscribe = () => () => {};

// Daftar dibuat seringan mungkin: nama, email, kata sandi. WhatsApp opsional
// (bisa diisi nanti di Profil) dan verifikasi 2 langkah tidak lagi dipaksa di
// sini — bisa diaktifkan dari Profil › Keamanan setelah masuk. Server memang
// sudah memperlakukan keduanya sebagai opsional.
export default function RegisterPage() {
  const { b, tr, trBebas } = useTeks();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [showWhatsapp, setShowWhatsapp] = useState(false);
  const [password, setPassword] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [setuju, setSetuju] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [next, setNext] = useState<string | null>(null);
  const [signupSource, setSignupSource] = useState<SignupSource | null>(null);
  const router = useRouter();

  // Tampilkan pesan error dari alur OAuth Google (?error=...), dan simpan
  // `?next=` (kalau ada dan mengarah ke /app) supaya user yang daftar dari
  // /app kembali ke sana, bukan ke dashboard web — mirror dari auth/login.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // Dibuka sebagai aplikasi (PWA/APK) → layar daftar aplikasi, bukan halaman website.
    if (isAppMode()) {
      const q = new URLSearchParams();
      const n = sanitizeNext(params.get('next'));
      if (n) q.set('next', n);
      window.location.replace(q.size ? `/masuk/daftar?${q}` : '/masuk/daftar');
      return;
    }
    const oauthError = params.get('error');
    if (oauthError) {
      setError(oauthError);
      window.history.replaceState({}, '', '/auth/register');
    }
    setNext(resolveNext(params.get('next')));
    setSignupSource(readSignupSource());
  }, []);

  const googleHref = googleAuthHref(next, signupSource);
  const noGoogle = useSyncExternalStore(noopSubscribe, () => storeBuild() === 'appstore', () => false);

  const reduce = useReducedMotion();
  const card = useAnimationControls();
  const shake = () => {
    if (!reduce) void card.start({ x: [0, -10, 9, -6, 5, -2, 0], transition: { duration: 0.5 } });
  };

  const bedaSandi = konfirmasi.length > 0 && password !== konfirmasi;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      shake();
      return;
    }
    if (password !== konfirmasi) {
      setError('Konfirmasi kata sandi tidak sama.');
      shake();
      return;
    }
    setLoading(true);
    setError('');
    try {
      await cloudflareApi('/api/auth/register', {
        method: 'POST',
        json: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          whatsapp: whatsapp.trim() || undefined,
          password,
          source: signupSource,
        },
      });
      tandaiSyaratDibaca();
      setDone(true);
      setTimeout(() => router.push(next ?? '/dashboard'), reduce ? 0 : 1400);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Gagal mendaftar. Silakan periksa kembali data Anda.');
      shake();
    } finally {
      setLoading(false);
    }
  };

  const firstName = name.trim().split(/\s+/)[0];

  return (
    <AuthLayout
      headline={tr('Mulai Kelola Keuangan Anda')}
      sub={tr('Buat akun, masukkan saldo awal, lalu catat transaksi pertama. Coba gratis 14 hari, tanpa kartu kredit.')}
      judul={done ? (firstName ? tr('Halo, {a}!', { a: firstName }) : tr('Halo!')) : tr('Buat Akun Baru')}
      deskripsi={
        done
          ? tr('Akun Anda siap. Kami antar ke dashboard…')
          : tr('Isi data singkat di bawah untuk mulai memakai Leosiqra.')
      }
    >
      <motion.div animate={card}>
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div
              key="ok"
              role="status"
              initial={reduce ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex justify-center py-8"
            >
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                <Check size={38} aria-hidden />
                <span className="sr-only">{tr('Akun berhasil dibuat')}</span>
              </span>
            </motion.div>
          ) : (
            <motion.div key="form" exit={reduce ? undefined : { opacity: 0, y: -8 }}>
              {error && (
                <div className="mb-5">
                  <PesanGalat>{trBebas(error)}</PesanGalat>
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-5">
                <KolomTeks
                  judul={tr('Nama lengkap')}
                  icon={User}
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={tr('Nama Anda')}
                />
                <KolomTeks
                  judul={tr('Email')}
                  icon={Mail}
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                />
                <div>
                  <KolomSandi
                    judul={tr('Kata sandi')}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={tr('Minimal 8 karakter')}
                  />
                  <KekuatanSandi sandi={password} />
                </div>
                <KolomSandi
                  judul={tr('Konfirmasi kata sandi')}
                  autoComplete="new-password"
                  required
                  value={konfirmasi}
                  onChange={(e) => setKonfirmasi(e.target.value)}
                  placeholder={tr('Ketik ulang kata sandi')}
                  galat={bedaSandi ? tr('Belum sama dengan kata sandi di atas.') : undefined}
                />

                {showWhatsapp ? (
                  <KolomTeks
                    judul={tr('Nomor WhatsApp')}
                    opsional
                    icon={Phone}
                    type="tel"
                    autoComplete="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    autoFocus
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowWhatsapp(true)}
                    className="flex min-h-11 items-center gap-1.5 fs-14 font-semibold text-brand-blue hover:underline"
                  >
                    <Plus size={15} aria-hidden /> {tr('Tambah nomor WhatsApp (opsional)')}
                  </button>
                )}

                <label className="flex cursor-pointer items-start gap-3 fs-14 leading-relaxed text-slate-600">
                  <input
                    type="checkbox"
                    required
                    checked={setuju}
                    onChange={(e) => setSetuju(e.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-brand-blue"
                  />
                  <span>
                    <Kaya
                      tabBaru
                      teks={tr('Saya setuju dengan [Syarat & Ketentuan](/terms) dan sudah membaca [Kebijakan Privasi](/privacy). Saya berusia 18 tahun ke atas atau didampingi orang tua atau wali.')}
                    />
                  </span>
                </label>

                <TombolKirim sibuk={loading} teksSibuk={tr('Membuat akun…')}>
                  {tr('Daftar Gratis')}
                </TombolKirim>
              </form>

              {/* App Store: login Google wajib didampingi "Sign in with Apple" (Pedoman 4.8) → di
                  aplikasi iOS cukup daftar pakai email. Akun Google dari web tetap bisa masuk setelah
                  membuat sandi lewat "Lupa sandi". */}
              {!noGoogle && (
                <>
                  <TombolGoogle href={googleHref}>
                    <GoogleIcon size={19} /> {tr('Daftar dengan Google')}
                  </TombolGoogle>
                  <p className="mt-3 text-center fs-13 leading-relaxed text-slate-500">
                    {tr('Dengan mendaftar lewat Google, Anda menyetujui syarat yang sama dan menyatakan memenuhi syarat usianya.')}
                  </p>
                </>
              )}

              <p className="mt-7 text-center fs-15 text-slate-600">
                {tr('Sudah punya akun?')}{' '}
                <Link href={withNext('/auth/login', next)} className="font-bold text-brand-blue hover:underline">
                  {b === 'id' ? 'Masuk' : tr('Masuk ke akun')}
                </Link>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AuthLayout>
  );
}

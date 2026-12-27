'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Check, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { AppAuthLayout, appField, appInput, appLink, appPrimaryBtn } from '@/components/app/AppAuthLayout';
import { Kaya } from '@/components/situs/Kaya';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { tandaiSyaratDibaca } from '@/components/privasi/KabarSyarat';
import { sanitizeNext, withNext } from '@/lib/authNext';
import { readSignupSource } from '@/lib/signupSource';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Daftar versi aplikasi (PWA + APK): nama panggilan, email, sandi — sama dengan
// /auth/register (POST /api/auth/register, WhatsApp & 2FA opsional diisi nanti di
// Profil), tanpa panel Leo/website. Selesai → langsung masuk ke /app.
export default function AppDaftarPage() {
  const { b, tr, trBebas } = useTeks();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [next, setNext] = useState('/app');

  useEffect(() => {
    setNext(sanitizeNext(new URLSearchParams(window.location.search).get('next')) ?? '/app');
  }, []);

  const panjangOk = password.length >= 8;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!panjangOk) {
      setError('Sandi minimal 8 karakter.');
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
          password,
          source: readSignupSource(),
        },
      });
      tandaiSyaratDibaca();
      setDone(true);
      setTimeout(() => router.replace(next), 900);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Gagal mendaftar. Periksa lagi datamu.');
    } finally {
      setLoading(false);
    }
  };

  const firstName = name.trim().split(/\s+/)[0];

  if (done) {
    return (
      <AppAuthLayout 
        title={firstName ? tr('Halo, {a}! Akunmu siap.', { a: firstName }) : tr('Halo! Akunmu siap.')}
        subtitle={tr('Sebentar, aplikasinya dibuka…')}
      >
        <div className="flex justify-center py-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
            <Check size={30} />
          </span>
        </div>
      </AppAuthLayout>
    );
  }

  return (
    <AppAuthLayout
      compact
      backHref={withNext('/masuk', next)}
      title={tr('Buat akun')}
      subtitle={tr('Gratis. Cukup nama, email, dan sandi.')}
      bottom={
        <>
          {tr('Sudah punya akun?')}{' '}
          <Link href={withNext('/masuk', next)} className={appLink}>
            {b === 'id' ? 'Masuk' : tr('Masuk ke akun')}
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-2xl bg-rose-50 px-4 py-3 fs-13 font-semibold text-rose-600">
            <AlertCircle size={16} className="mt-px shrink-0" /> {trBebas(error)}
          </div>
        )}
        <label className={appField}>
          <User size={18} className="shrink-0 text-slate-400" />
          <input
            type="text"
            autoComplete="name"
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={tr('Nama panggilan')}
            aria-label={tr('Nama panggilan')}
            className={appInput}
          />
        </label>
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
        <div>
          <label className={appField}>
            <Lock size={18} className="shrink-0 text-slate-400" />
            <input
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tr('Sandi')}
              aria-label={tr('Sandi')}
              className={appInput}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? tr('Sembunyikan kata sandi') : tr('Tampilkan kata sandi')}
              className="shrink-0 p-1 text-slate-400"
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </label>
          <p className={cn('mt-1.5 pl-1 fs-12 font-semibold', panjangOk ? 'text-emerald-600' : 'text-slate-400')}>
            {panjangOk ? '✓ ' : ''}
            {tr('Minimal 8 karakter')}
          </p>
        </div>
        <button
          type="submit"
          disabled={loading || !name.trim() || !email.trim() || !password}
          className={cn(appPrimaryBtn, 'mt-2')}
        >
          {loading ? <Loader2 size={20} className="animate-spin" /> : b === 'id' ? 'Daftar' : tr('Daftar akun')}
        </button>
        <p className="pt-1 text-center fs-12 leading-relaxed text-slate-400">
          <Kaya
            teks={tr('Dengan mendaftar, kamu setuju dengan [Syarat & Ketentuan](/terms), sudah membaca [Kebijakan Privasi](/privacy), dan berusia 18 tahun ke atas atau didampingi orang tua.')}
            tautan="font-semibold text-slate-500 underline"
          />
        </p>
      </form>
    </AppAuthLayout>
  );
}

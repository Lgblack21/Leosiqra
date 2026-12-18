'use client';

import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LogOut, Mail, Moon, Star, Sun, Smartphone } from 'lucide-react';
import { auth } from '@/lib/cf-client';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { subscribeUserProfile, UserProfile } from '@/lib/services/userService';
import { FadeIn } from '@/components/app/FadeIn';
import { useTheme, ThemeMode } from '@/context/ThemeContext';
import { TEXT_SIZES, useTextSize } from '@/lib/textSize';
import { lightTap } from '@/lib/haptics';
import { McpConnectCard } from '@/components/profile/McpConnectCard';
import { APP_VERSION_LABEL } from '@/lib/version';
import { ApkUpdateCard } from '@/components/install/ApkUpdatePrompt';
import { UserAvatar } from '@/components/profile/LeoAvatar';
import { useMyAvatar } from '@/lib/useMyAvatar';

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Terang', icon: Sun },
  { value: 'dark', label: 'Gelap', icon: Moon },
  { value: 'system', label: 'Sistem', icon: Smartphone },
];

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const { theme, setTheme } = useTheme();
  const { size: textSize, setSize: setTextSize } = useTextSize();

  const user = auth.currentUser;
  const me = useMyAvatar();

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = subscribeUserProfile(user.uid, setProfile);
    return () => unsub();
  }, [user?.uid]);

  // Sisa masa aktif (PRO maupun masa coba gratis) — sama dengan Sidebar web.
  const remainingDays = (() => {
    if (profile?.status !== 'AKTIF' || !profile.expiredAt) return null;
    // Lewat lapisan cf-firestore, expiredAt jadi Timestamp (punya toDate), bukan string.
    const raw = profile.expiredAt as unknown;
    const end =
      raw && typeof (raw as { toDate?: unknown }).toDate === 'function'
        ? (raw as { toDate: () => Date }).toDate()
        : new Date(raw as string);
    const diff = Math.ceil((end.getTime() - Date.now()) / 86400e3);
    return Number.isFinite(diff) && diff >= 0 ? diff : null;
  })();

  const displayName = me?.name || profile?.name || user?.displayName || 'Pengguna';
  const initials = displayName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // Laporan keuangan bulanan via email (opt-in, default mati).
  const [report, setReport] = useState<{ enabled: boolean; available: boolean } | null>(null);
  const [reportSaving, setReportSaving] = useState(false);
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    cloudflareApi<{ enabled: boolean; available: boolean }>('/api/member/email-report')
      .then(setReport)
      .catch(() => setReport({ enabled: false, available: false }));
  }, []);

  const toggleReport = async () => {
    if (!report) return;
    lightTap();
    setReportError('');
    setReportSaving(true);
    try {
      const res = await cloudflareApi<{ enabled: boolean }>('/api/member/email-report', {
        method: 'PUT',
        json: { enabled: !report.enabled },
      });
      setReport({ ...report, enabled: res.enabled });
    } catch (e) {
      setReportError(e instanceof Error ? e.message : 'Gagal mengubah pengaturan.');
    } finally {
      setReportSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await cloudflareApi('/api/auth/logout', { method: 'POST' });
      router.push(Capacitor.isNativePlatform() ? '/masuk' : '/auth/login');
    } catch {
      setLoggingOut(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-8 space-y-6">
      <FadeIn className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-6 flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-indigo-600 to-blue-500 p-1">
          <div className="w-full h-full rounded-[20px] bg-white dark:bg-slate-900 flex items-center justify-center text-xl font-black text-indigo-600 overflow-hidden relative">
            {/* Foto/avatar Leo dari profil terkini — sama dengan web (Sidebar & Pengaturan). */}
            {me ? (
              <UserAvatar
                avatar={me.avatar}
                photoURL={me.photoURL}
                name={displayName}
                size={72}
                className="rounded-[20px]"
              />
            ) : (
              initials || 'U'
            )}
          </div>
        </div>
        <h1 className="text-lg font-black text-slate-900 dark:text-white mt-3">{displayName}</h1>
        <p className="text-xs font-medium text-slate-400 dark:text-slate-500">{user?.email}</p>
        {profile?.plan && (
          <div className="flex items-center gap-1.5 bg-amber-50 text-amber-600 rounded-full px-3 py-1.5 fs-11 font-black mt-3">
            <Star size={12} fill="currentColor" /> {profile.plan === 'PRO' ? 'Premium' : 'Free'}
          </div>
        )}
        {remainingDays !== null && (
          <p
            className={`mt-2 fs-12 font-bold ${remainingDays <= 3 ? 'text-rose-500' : 'text-slate-400 dark:text-slate-500'}`}
          >
            {remainingDays === 0 ? 'Masa aktif berakhir hari ini' : `Masa aktif sisa ${remainingDays} hari`}
          </p>
        )}
      </FadeIn>

      <FadeIn delay={0.05}>
        <h2 className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1 mb-2">
          Preferensi
        </h2>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-3">
          <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Tema</span>
          <div className="grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
              const active = theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    lightTap();
                    setTheme(value);
                  }}
                  className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border fs-11 font-bold transition-colors ${
                    active
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </button>
              );
            })}
          </div>
          <span className="block pt-1 text-sm font-bold text-slate-700 dark:text-slate-300">Ukuran teks</span>
          <div className="grid grid-cols-3 gap-2">
            {TEXT_SIZES.map((t) => {
              const active = textSize === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    lightTap();
                    setTextSize(t.id);
                  }}
                  className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border fs-11 font-bold transition-colors ${
                    active
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span
                    style={{ fontSize: t.id === 'kecil' ? 13 : t.id === 'sedang' ? 16 : 19 }}
                    className="font-black leading-none"
                  >
                    Aa
                  </span>
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
        {report && (report.available || report.enabled) && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 mt-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Mail size={16} className="text-indigo-600 shrink-0" />
                <div className="min-w-0">
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300 block">
                    Laporan bulanan via email
                  </span>
                  <span className="fs-11 font-medium text-slate-400 dark:text-slate-500 block">
                    Ringkasan keuangan tiap awal bulan
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleReport}
                disabled={reportSaving}
                aria-label="Laporan bulanan via email"
                aria-pressed={report.enabled}
                className={`w-11 h-6 rounded-full relative shrink-0 transition-colors disabled:opacity-50 ${
                  report.enabled ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${report.enabled ? 'right-1' : 'left-1'}`}
                />
              </button>
            </div>
            {reportError && <p className="fs-11 font-bold text-rose-500 mt-2">{reportError}</p>}
          </div>
        )}
      </FadeIn>

      <FadeIn delay={0.08}>
        <h2 className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1 mb-2">
          AI agent
        </h2>
        <McpConnectCard />
      </FadeIn>

      <FadeIn delay={0.09}>
        <ApkUpdateCard />
      </FadeIn>

      <FadeIn delay={0.1}>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-white dark:bg-slate-900 border border-rose-100 dark:border-rose-500/20 text-rose-500 font-bold text-sm disabled:opacity-50 active:scale-[0.98] transition-transform"
        >
          <LogOut size={16} />
          {loggingOut ? 'Keluar...' : 'Keluar'}
        </button>
      </FadeIn>
      <Link href="/app/versi" className="block pb-2 text-center fs-11 font-bold text-slate-400 dark:text-slate-500">
        Leosiqra {APP_VERSION_LABEL} · <span className="text-indigo-500 dark:text-indigo-400">Riwayat versi</span>
      </Link>
    </div>
  );
}

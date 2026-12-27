'use client';

import { TIER_LABEL, tierOfUser } from '@/lib/paket';
import { useEffect, useState } from 'react';
import { isAppMode } from '@/lib/authNext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BellRing,
  Fingerprint,
  ChevronRight,
  Coins,
  Globe,
  History,
  LogOut,
  Mail,
  Moon,
  Palette,
  ShieldCheck,
  Star,
  Sun,
  Send,
  Smartphone,
  Tags,
} from 'lucide-react';
import { auth } from '@/lib/cf-client';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { subscribeUserProfile, UserProfile } from '@/lib/services/userService';
import { FadeIn } from '@/components/app/FadeIn';
import { useTheme, ThemeMode } from '@/context/ThemeContext';
import { TEXT_SIZES, useTextSize } from '@/lib/textSize';
import { lightTap } from '@/lib/haptics';
import { McpConnectCard } from '@/components/profile/McpConnectCard';
import { useVersiPlatform } from '@/lib/useVersiPlatform';
import { ApkUpdateCard } from '@/components/install/ApkUpdatePrompt';
import { HapusAkunButton } from '@/components/settings/HapusAkun';
import { UserAvatar } from '@/components/profile/LeoAvatar';
import { useMyAvatar } from '@/lib/useMyAvatar';
import { useTema } from '@/lib/tema';
import { PilihBahasa } from '@/components/settings/PilihBahasa';
import { TemaStrip } from '@/components/settings/TemaPicker';
import { KirimDataEmail } from '@/components/settings/KirimDataEmail';
import { PRESET_RENTANG } from '@/lib/rentangEkspor';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

const THEME_OPTIONS: { value: ThemeMode; label: Teks; icon: typeof Sun }[] = [
  { value: 'light', label: 'Terang', icon: Sun },
  { value: 'dark', label: 'Gelap', icon: Moon },
  { value: 'system', label: 'Sistem', icon: Smartphone },
];

export default function ProfilePage() {
  const { tr, trBebas } = useTeks();
  const router = useRouter();
  const versi = useVersiPlatform();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const { theme, setTheme } = useTheme();
  const { size: textSize, setSize: setTextSize } = useTextSize();
  const { info: temaInfo } = useTema();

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

  const displayName = me?.name || profile?.name || user?.displayName || tr('Pengguna');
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

  // Kirim data transaksi ke email akun.
  const [rentangEmail, setRentangEmail] = useState(PRESET_RENTANG[0].id);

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
      setReportError(e instanceof Error ? e.message : tr('Gagal mengubah pengaturan.'));
    } finally {
      setReportSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await cloudflareApi('/api/auth/logout', { method: 'POST' });
      router.replace(isAppMode() ? '/masuk' : '/auth/login');
    } catch {
      setLoggingOut(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 pt-8 pb-8 space-y-6">
      <FadeIn className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 p-6 text-center text-white shadow-[0_18px_40px_-20px_rgba(15,23,42,0.6)]">
        <span aria-hidden className="tema-pola-overlay pointer-events-none absolute inset-0 opacity-90" />
        <span
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-white/10"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-16 -left-8 h-36 w-36 rounded-full bg-white/10"
        />
        <div className="relative mx-auto w-20 h-20 rounded-3xl bg-white/25 p-1 ring-2 ring-white/30">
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
        <h1 className="relative text-lg font-black mt-3">{displayName}</h1>
        <p className="relative text-xs font-medium text-white/75">{user?.email}</p>
        <div className="relative mt-3 flex flex-wrap items-center justify-center gap-2">
          {profile?.plan && (
            <span className="flex items-center gap-1.5 bg-amber-300 text-amber-950 rounded-full px-3 py-1.5 fs-11 font-black">
              <Star size={12} fill="currentColor" /> {trBebas(TIER_LABEL[tierOfUser(profile)])}
            </span>
          )}
          <span className="rounded-full bg-white/15 px-3 py-1.5 fs-11 font-bold text-white/90">
            {temaInfo.emoji} {tr('Tema {x}', { x: trBebas(temaInfo.nama) })}
          </span>
        </div>
        {remainingDays !== null && (
          <p className={`relative mt-2 fs-12 font-bold ${remainingDays <= 3 ? 'text-rose-200' : 'text-white/75'}`}>
            {remainingDays === 0
              ? tr('Masa aktif berakhir hari ini')
              : tr('Masa aktif sisa {a} hari', { a: remainingDays })}
          </p>
        )}
      </FadeIn>

      <ApkUpdateCard />

      <FadeIn delay={0.03} className="grid grid-cols-2 gap-3">
        <Link
          href="/app/koin"
          className="flex items-center gap-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3.5 active:scale-[0.98] transition-transform"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
            <Coins size={18} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">
              {tr('Koin LSQ')}
            </span>
            <span className="block truncate fs-11 text-slate-400 dark:text-slate-500">{tr('Saldo & top up')}</span>
          </span>
        </Link>
        <Link
          href="/app/versi"
          className="flex items-center gap-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3.5 active:scale-[0.98] transition-transform"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <History size={18} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-slate-800 dark:text-slate-100">
              {tr('Yang baru')}
            </span>
            <span className="block truncate fs-11 text-slate-400 dark:text-slate-500">{versi.label}</span>
          </span>
        </Link>
      </FadeIn>

      <FadeIn delay={0.05}>
        <h2 className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1 mb-2">
          {tr('Akun & data')}
        </h2>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {(
            [
              [
                '/app/keamanan',
                ShieldCheck,
                'Keamanan akun',
                'Kata sandi, verifikasi 2 langkah, sesi login',
                'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
              ],
              [
                '/app/privasi',
                Fingerprint,
                'Pusat Privasi',
                'Izin AI, data kesehatan, riwayat, dokumen',
                'bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
              ],
              [
                '/app/catat-otomatis',
                BellRing,
                'Notifikasi & email bank',
                'Sumber usulan transaksi di Kotak Masuk',
                'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
              ],
              [
                '/app/kategori',
                Tags,
                'Kategori',
                'Tambah & atur kategori, ikon, anggaran',
                'bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-500/15 dark:text-fuchsia-400',
              ],
            ] as const
          ).map(([href, Icon, t, d, tint]) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-4 py-3.5 active:bg-slate-50 dark:active:bg-slate-800"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tint}`}>
                <Icon size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-slate-800 dark:text-slate-100">{tr(t)}</span>
                <span className="block truncate fs-11 text-slate-400 dark:text-slate-500">{tr(d)}</span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-slate-300 dark:text-slate-600" />
            </Link>
          ))}
        </div>
      </FadeIn>

      <FadeIn delay={0.06}>
        <h2 className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1 mb-2">
          {tr('Tampilan')}
        </h2>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
              <Palette size={15} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-slate-700 dark:text-slate-300">{tr('Tema')}</span>
              <span className="block fs-11 text-slate-400 dark:text-slate-500">
                {tr('Warna & motif di semua halaman')}
              </span>
            </span>
          </div>
          <TemaStrip />
          <span className="block pt-1 text-sm font-bold text-slate-700 dark:text-slate-300">{tr('Mode')}</span>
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
                  {tr(label)}
                </button>
              );
            })}
          </div>
          <span className="block pt-1 text-sm font-bold text-slate-700 dark:text-slate-300">{tr('Ukuran teks')}</span>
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
                    {tr('Aa')}
                  </span>
                  {trBebas(t.label)}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-3 space-y-3 rounded-2xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
              <Globe size={15} />
            </span>
            <span className="min-w-0 flex-1">
              {/* Selalu tiga bahasa: yang salah pilih bahasa tetap bisa menemukannya. */}
              <span className="block text-sm font-bold text-slate-700 dark:text-slate-300">
                {tr('Bahasa · Language · 语言')}
              </span>
              <span className="block fs-11 text-slate-400 dark:text-slate-500">
                {tr('Sebagian halaman masih berbahasa Indonesia')}
              </span>
            </span>
          </div>
          <PilihBahasa />
        </div>
      </FadeIn>

      {report && (report.available || report.enabled) && (
        <FadeIn delay={0.075}>
          <h2 className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1 mb-2">
            {tr('Laporan')}
          </h2>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Mail size={16} className="text-indigo-600 shrink-0" />
                <div className="min-w-0">
                  <span className="text-sm font-bold text-slate-700 dark:text-slate-300 block">
                    {tr('Laporan bulanan via email')}
                  </span>
                  <span className="fs-11 font-medium text-slate-400 dark:text-slate-500 block">
                    {tr('Ringkasan keuangan tiap awal bulan')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleReport}
                disabled={reportSaving}
                aria-label={tr('Laporan bulanan via email')}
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
            {report.enabled && (
              <p className="fs-11 text-slate-400 dark:text-slate-500 mt-2">
                {tr('Laporannya tidak kelihatan? Cek folder spam, lalu tandai "Bukan spam".')}
              </p>
            )}
            {reportError && <p className="fs-11 font-bold text-rose-500 mt-2">{reportError}</p>}
          </div>
          {report.available && (
            <div className="mt-3 space-y-3 rounded-2xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
                  <Send size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-800 dark:text-slate-100">
                    {tr('Kirim data ke email')}
                  </span>
                  <span className="block fs-11 text-slate-400 dark:text-slate-500">
                    {tr('File transaksi yang bisa dibuka di Excel')}
                  </span>
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {PRESET_RENTANG.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={rentangEmail === p.id}
                    onClick={() => {
                      lightTap();
                      setRentangEmail(p.id);
                    }}
                    className={`rounded-xl border px-1 py-2.5 fs-11 font-bold transition-colors ${
                      rentangEmail === p.id
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {tr(p.label)}
                  </button>
                ))}
              </div>
              <KirimDataEmail
                key={rentangEmail}
                rentang={(PRESET_RENTANG.find((p) => p.id === rentangEmail) ?? PRESET_RENTANG[0]).range()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-50"
              />
            </div>
          )}
        </FadeIn>
      )}

      <FadeIn delay={0.08}>
        <h2 className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1 mb-2">
          {tr('AI agent')}
        </h2>
        <McpConnectCard />
      </FadeIn>

      <FadeIn delay={0.1}>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-white dark:bg-slate-900 border border-rose-100 dark:border-rose-500/20 text-rose-500 font-bold text-sm disabled:opacity-50 active:scale-[0.98] transition-transform"
        >
          <LogOut size={16} />
          {loggingOut ? tr('Keluar...') : tr('Keluar akun')}
        </button>
      </FadeIn>
      <FadeIn delay={0.11}>
        <HapusAkunButton className="py-3.5 fs-14 dark:border-rose-500/20 dark:bg-slate-900" afterPath="/masuk" />
      </FadeIn>
      <Link href="/app/versi" className="block pb-2 text-center fs-11 font-bold text-slate-400 dark:text-slate-500">
        {tr('Leosiqra')} {versi.label}
        {versi.isi ? ` ${tr('· isi {a}', { a: versi.isi })}` : ''} ·{' '}
        <span className="text-indigo-500 dark:text-indigo-400">{tr('Riwayat versi')}</span>
      </Link>
    </div>
  );
}

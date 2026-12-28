'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, X } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { useInstallPrompt, detectPlatform, isNativeApp, isStandaloneDisplay } from '@/lib/pwaInstall';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';
import { readResolvedTheme } from '@/context/ThemeContext';
import { isMemberPath } from '@/lib/memberRoutes';

// Disembunyikan kalau aplikasi sudah terpasang (standalone, getInstalledRelatedApps, atau dibuka akun ini ≤14 hari);
// X = sembunyi 30 hari di perangkat ini. Hanya di halaman beranda, paling banyak sekali per sesi browser.
type Variant = 'leosiqra' | 'input-cepat';

const FRESH_MS = 14 * 24 * 60 * 60 * 1000;
const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;
const dismissKey = (v: Variant) => `leosiqra:install-ad-dismissed:${v}`;

const PUBLIC_PREFIXES = ['/panduan', '/catatan-keuangan', '/hubungi-kami', '/privacy', '/terms', '/cookies', '/payment-policy', '/refund-policy', '/lsq-policy', '/delete-account', '/contact'];

type Area = 'public' | 'member' | 'app';
const MEMBER_HOMES = new Set(['/dashboard', '/app']);
function areaFor(rawPath: string): Area | null {
  const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
  if (path === '/') return 'public';
  if (path.startsWith('/panduan/shortcut-ios')) return null;
  if (
    PUBLIC_PREFIXES.some(
      (p) => path === p || path.startsWith(p + '/') || (p === '/catatan-keuangan' && path.startsWith(p)),
    )
  )
    return 'public';
  if (MEMBER_HOMES.has(path)) return path === '/app' ? 'app' : 'member';
  return null; // /install, /input-cepat, /auth, /admin, dll.
}

const SESSION_KEY = 'leosiqra:install-ad-shown';
const shownThisSession = () => {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
};
const markShown = () => {
  try {
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    /* abaikan */
  }
};

const recent = (iso?: string) => Boolean(iso && Date.now() - Date.parse(iso) < FRESH_MS);

const readDismissed = (v: Variant) => {
  try {
    return Date.now() - Number(localStorage.getItem(dismissKey(v)) || 0) < SNOOZE_MS;
  } catch {
    return false;
  }
};

const tourRunning = (area: Area) => {
  try {
    if (localStorage.getItem('leosiqra_onboarding_tour') === '1') return true;
    // Tur aplikasi HP muncul sendiri di kunjungan pertama — jangan bertumpuk.
    if (area === 'app' && localStorage.getItem('leosiqra_app_tour_done') !== '1') return true;
  } catch {
    /* abaikan */
  }
  return false;
};

type RelatedApp = { platform: string; url?: string; id?: string };

export function InstallBanner() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { tr } = useTeks();
  const area = areaFor(pathname);
  const { state: promptState, promptInstall } = useInstallPrompt();
  const [variant, setVariant] = useState<Variant | null>(null);
  const [signals, setSignals] = useState<{
    related: boolean;
    opened: { leosiqra?: string; inputCepat?: string };
    ready: boolean;
  }>({
    related: false,
    opened: {},
    ready: false,
  });
  const [closed, setClosed] = useState(false);
  // true = iklan sudah diputuskan tampil di halaman ini (penanda sesi tidak boleh menyembunyikannya lagi).
  const shownHere = useRef(false);

  useEffect(() => {
    if (!area || isStandaloneDisplay() || isNativeApp()) return;
    let alive = true;
    const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<RelatedApp[]> };
    const related = nav.getInstalledRelatedApps
      ? nav
          .getInstalledRelatedApps()
          .then((apps) => apps.some((a) => a.platform === 'webapp'))
          .catch(() => false)
      : Promise.resolve(false);
    const opened = cloudflareApi<{ user?: { appsOpened?: { leosiqra?: string; inputCepat?: string } } | null }>(
      '/api/auth/me',
    )
      .then((r) => r.user?.appsOpened ?? {})
      .catch(() => ({}));
    // Beri waktu sebentar supaya event install dari Chrome sempat masuk, dan
    // iklan tidak langsung menutupi halaman begitu dibuka.
    // Di beranda website: tunggu pengunjung menggulir melewati layar pertama dulu.
    const lewatHero = () => window.scrollY > window.innerHeight * 0.9;
    let gulir: (() => void) | undefined;
    const wait = Promise.all([
      new Promise((r) => setTimeout(r, 2500)),
      pathname !== '/' || lewatHero()
        ? null
        : new Promise<void>((r) => {
            gulir = () => lewatHero() && r();
            window.addEventListener('scroll', gulir, { passive: true });
          }),
    ]);
    Promise.all([related, opened, wait]).then(([rel, op]) => {
      if (alive)
        setSignals({ related: rel as boolean, opened: op as { leosiqra?: string; inputCepat?: string }, ready: true });
    });
    return () => {
      alive = false;
      if (gulir) window.removeEventListener('scroll', gulir);
    };
  }, [area, pathname]);

  useEffect(() => {
    if (!area || !signals.ready) return;
    let leosiqraInstalled = signals.related || recent(signals.opened.leosiqra);
    // Chrome hanya menawarkan install kalau aplikasinya BELUM terpasang di
    // perangkat ini — sinyal paling pasti, termasuk setelah aplikasinya dihapus.
    // Di Android tidak berlaku: yang terpasang bisa APK, dan Chrome tetap menawarkan PWA-nya.
    if (promptState === 'available' && detectPlatform() !== 'android') leosiqraInstalled = false;
    if (promptState === 'installed') leosiqraInstalled = true;
    const inputCepatInstalled = recent(signals.opened.inputCepat);
    let next: Variant | null = leosiqraInstalled ? (inputCepatInstalled ? null : 'input-cepat') : 'leosiqra';
    if (next && (readDismissed(next) || tourRunning(area) || (!shownHere.current && shownThisSession()))) next = null;
    if (next && !shownHere.current) {
      shownHere.current = true;
      markShown();
    }
    // Nilai-nilai ini bergantung pada localStorage & API browser — hanya bisa
    // dihitung setelah hydrate.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- keputusan tampil berdasarkan sinyal browser
    setVariant(next);
  }, [area, signals, promptState]);

  const dismiss = () => {
    if (variant) {
      try {
        localStorage.setItem(dismissKey(variant), String(Date.now()));
      } catch {
        /* tidak tersimpan — iklan bisa muncul lagi di kunjungan berikutnya */
      }
    }
    setClosed(true);
  };

  const install = async () => {
    const result = await promptInstall();
    if (result === 'accepted') setClosed(true);
    else if (result === 'unavailable') router.push('/install');
  };

  const show = Boolean(area && variant && !closed);
  const platform = typeof navigator !== 'undefined' ? detectPlatform() : 'desktop';
  const isTablet =
    platform !== 'desktop' && typeof screen !== 'undefined' && Math.min(screen.width, screen.height) >= 600;
  const isPhone = platform !== 'desktop' && !isTablet;
  const ad =
    variant === 'input-cepat'
      ? {
          icons: ['/images/ikon/input-cepat-192.png'],
          title: tr('Pasang juga Input Cepat'),
          text: tr('Catat transaksi dalam hitungan detik langsung dari layar utama — ikonnya beda, tidak tertukar.'),
          cta: tr('Pasang Input Cepat'),
          href: '/input-cepat?install=1',
        }
      : {
          icons: ['/images/ikon/leosiqra-192.png', '/images/ikon/input-cepat-192.png'],
          title: isPhone
            ? tr('Pasang Leosiqra di HP ini')
            : isTablet
              ? tr('Pasang Leosiqra di perangkat ini')
              : tr('Pasang Leosiqra di HP kamu'),
          text: tr('Buka langsung dari layar utama seperti aplikasi — gratis, datanya sama dengan yang di website.'),
          cta: platform === 'android' ? tr('Unduh APK') : tr('Pasang sekarang'),
          href: '/install',
        };

  return (
    <AnimatePresence>
      {show && (
        <motion.aside
          role="complementary"
          aria-label={tr('Pasang aplikasi Leosiqra')}
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          className={cn(
            area === 'public' && 'situs',
            // Banner ada di root layout (di luar ThemeProvider) → ikut mode gelap
            // sendiri di area yang punya mode gelap (/app & halaman member web).
            (pathname.startsWith('/app') || isMemberPath(pathname)) && readResolvedTheme() === 'dark' && 'dark',
            'fixed z-[45] mx-auto rounded-[24px] bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 p-[1.5px] shadow-2xl shadow-indigo-900/25',
            area === 'app'
              ? 'inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+92px)] max-w-md'
              : isMemberPath(pathname)
                ? // HP di halaman member web punya tab bawah (MobileTabBar) — banner naik di atasnya.
                  'inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+84px)] max-w-md sm:inset-x-auto sm:right-6 sm:w-[380px] md:bottom-6'
                : 'inset-x-3 bottom-3 max-w-md sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[380px]',
          )}
        >
          <div className="relative flex items-center gap-3.5 rounded-[22px] bg-white p-4 dark:bg-slate-900">
            <button
              type="button"
              onClick={dismiss}
              aria-label={tr('Tutup iklan')}
              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            >
              <X size={15} />
            </button>
            <div className="relative flex shrink-0 items-end">
              {ad.icons.map((src, i) => (
                <motion.span
                  key={src}
                  initial={{ scale: 0, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{
                    scale: { type: 'spring', stiffness: 300, damping: 14, delay: 0.25 + i * 0.15 },
                    rotate: { delay: 0.25 + i * 0.15 },
                  }}
                  className={cn(
                    'relative block overflow-hidden rounded-[14px] bg-white shadow-lg ring-2 ring-white',
                    i === 0 ? 'h-12 w-12' : '-ml-4 h-10 w-10',
                  )}
                >
                  <Image src={src} alt="" fill sizes="48px" className="object-cover" />
                </motion.span>
              ))}
            </div>
            <div className="min-w-0 flex-1 pr-5">
              <p className="text-sm font-black text-slate-900 dark:text-white">{ad.title}</p>
              <p className="mt-0.5 fs-12 leading-snug text-slate-500 dark:text-slate-400">{ad.text}</p>
              <div className="mt-2.5 flex items-center gap-3">
                {variant === 'leosiqra' && promptState === 'available' && platform !== 'android' ? (
                  <button
                    type="button"
                    onClick={install}
                    className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 fs-12 font-black text-white shadow-md shadow-indigo-600/30 active:scale-95"
                  >
                    <Download size={13} /> {ad.cta}
                  </button>
                ) : (
                  <Link
                    href={ad.href}
                    onClick={() => setClosed(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 fs-12 font-black text-white shadow-md shadow-indigo-600/30 active:scale-95"
                  >
                    <Download size={13} /> {ad.cta}
                  </Link>
                )}
                <button type="button" onClick={dismiss} className="fs-12 font-bold text-slate-400 hover:text-slate-600">
                  {tr('Nanti saja')}
                </button>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

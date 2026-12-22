'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Check, Copy, Download, KeyRound, Loader2, Share, Smartphone } from 'lucide-react';
import { APK_URL, unduhApkTerbaru } from '@/lib/apkUpdate';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { isAppMode } from '@/lib/authNext';
import { detectPlatform, isInAppBrowser, type Platform } from '@/lib/pwaInstall';
import { ChangePasswordModal } from '@/components/modals/ChangePasswordModal';
import { cn } from '@/lib/utils';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

// Ajakan memasang aplikasi dari website: Android → APK, iPhone/iPad → PWA lewat Safari
// (sementara, sampai ada di App Store), komputer → QR ke /install yang dibuka di HP.
// Tidak pernah tampil di dalam aplikasi (APK, build toko, PWA).
const PASANG_URL = 'https://www.leosiqra.com/install';

const noopSubscribe = () => () => {};
type Perangkat = Platform | 'aplikasi';
// null = belum diketahui (HTML statis, sebelum hydrate).
export function usePerangkat(): Perangkat | null {
  return useSyncExternalStore<Perangkat | null>(
    noopSubscribe,
    () => (isAppMode() ? 'aplikasi' : detectPlatform()),
    () => null,
  );
}

export const LANGKAH_APK: Teks[] = [
  'Ketuk Unduh APK, lalu buka filenya dari notifikasi unduhan.',
  'Kalau Android minta izin memasang dari browser, izinkan, lalu ketuk Pasang.',
  'Buka Leosiqra dan masuk dengan akun yang sama.',
];
const LANGKAH_IPHONE: Teks[] = [
  'Ketuk tombol Bagikan di Safari (kotak dengan panah ke atas).',
  'Pilih “Tambahkan ke Layar Utama”, lalu ketuk “Tambah”.',
  'Buka Leosiqra dari layar utama dan masuk dengan akun yang sama.',
];

export function TombolUnduhApk({ className, children }: { className?: string; children?: React.ReactNode }) {
  const { tr } = useTeks();
  const [sibuk, setSibuk] = useState(false);
  return (
    <a
      href={APK_URL}
      aria-busy={sibuk}
      onClick={(e) => {
        e.preventDefault();
        if (sibuk) return;
        setSibuk(true);
        void unduhApkTerbaru().finally(() => setSibuk(false));
      }}
      className={cn('inline-flex items-center justify-center gap-2', className)}
    >
      {sibuk ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />}
      {children ?? tr('Unduh APK Android')}
    </a>
  );
}

export function QrPasang({ className }: { className?: string }) {
  const { tr } = useTeks();
  const [src, setSrc] = useState('');
  useEffect(() => {
    let alive = true;
    import('qrcode')
      .then((m) => m.default.toDataURL(PASANG_URL, { width: 320, margin: 1, color: { dark: '#0f172a' } }))
      .then((d) => alive && setSrc(d))
      .catch(() => undefined); // tanpa QR pun alamatnya tetap tertulis di sebelahnya
    return () => {
      alive = false;
    };
  }, []);
  return (
    <span className={cn('block shrink-0 rounded-2xl bg-white p-2 ring-1 ring-slate-200', className ?? 'h-36 w-36')}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element -- data URL dibuat di browser
        <img src={src} alt={tr('QR ke leosiqra.com/install')} className="h-full w-full" />
      )}
    </span>
  );
}

const tombolUtama =
  'rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-7 py-4 text-sm font-extrabold text-white shadow-[0_14px_30px_-12px_rgba(79,70,229,0.7)] transition-all hover:-translate-y-0.5';
const tombolPutih =
  'inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-4 text-sm font-bold text-slate-800 ring-1 ring-slate-200 transition-colors hover:bg-slate-50';

// Tautan ke cara pasang di iPhone (/install membuka tab iPhone sendiri dari ?hp=iphone).
const IPHONE_HREF = '/install?hp=iphone#cara-pasang';

// Tombol kecil di hero landing dan layar pertama /mulai: satu tombol sesuai perangkat.
export function UnduhRingkas({ className }: { className?: string }) {
  const { tr } = useTeks();
  const p = usePerangkat();
  if (p === 'aplikasi') return null;
  const gaya =
    'inline-flex items-center justify-center gap-2 rounded-full bg-indigo-50 px-6 py-3 text-sm font-bold text-indigo-700 ring-1 ring-indigo-100 transition-colors hover:bg-indigo-100';
  return (
    <div className={className}>
      {p === 'android' && !isInAppBrowser() ? (
        <TombolUnduhApk className={gaya}>{tr('Unduh aplikasi Android')}</TombolUnduhApk>
      ) : p === 'ios' ? (
        <Link href={IPHONE_HREF} className={gaya}>
          <Smartphone size={17} /> {tr('Pasang di iPhone')}
        </Link>
      ) : (
        <Link href="/install" className={gaya}>
          <Smartphone size={17} /> {tr('Unduh aplikasi di HP')}
        </Link>
      )}
    </div>
  );
}

// Bagian "Unduh" di halaman depan.
export function UnduhSection() {
  const { tr } = useTeks();
  const p = usePerangkat();
  if (p === 'aplikasi') return null;
  return (
    <section id="unduh" className="relative scroll-mt-24 px-5 py-20 sm:px-6 sm:py-28">
      <div className="lp-card mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 rounded-[36px] p-8 sm:p-14 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="fs-11 font-bold uppercase tracking-[0.3em] text-indigo-600">{tr('Unduh aplikasi')}</p>
          <h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">{tr('Lebih enak dibuka dari HP.')}</h2>
          <p className="mt-5 max-w-xl leading-relaxed text-slate-500">
            {tr(
              'Di Android, unduh APK-nya. Di iPhone, untuk sementara Leosiqra dipasang lewat Safari ke layar utama. Akun dan datanya sama dengan yang di website, dan website tetap bisa dipakai tanpa memasang apa pun.',
            )}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {p !== 'ios' && <TombolUnduhApk className={tombolUtama} />}
            <Link
              href={IPHONE_HREF}
              className={p === 'ios' ? cn('inline-flex items-center justify-center gap-2', tombolUtama) : tombolPutih}
            >
              <Share size={16} /> {tr('Pasang di iPhone')}
            </Link>
          </div>
          {p === 'ios' && (
            <p className="mt-4 text-xs text-slate-500">
              {tr('HP kamu Android?')}{' '}
              <Link href="/install?hp=android" className="font-bold text-indigo-600 hover:underline">
                {tr('Unduh APK')}
              </Link>
            </p>
          )}
        </div>
        <div className="hidden flex-col items-center gap-3 lg:flex">
          <QrPasang className="h-48 w-48" />
          <p className="text-xs font-semibold text-slate-500">{tr('Arahkan kamera HP ke sini')}</p>
        </div>
      </div>
    </section>
  );
}

function Langkah({ items }: { items: Teks[] }) {
  const { tr } = useTeks();
  return (
    <ol className="space-y-3">
      {items.map((t, i) => (
        <li key={t} className="flex gap-3 fs-15 leading-snug text-slate-600 dark:text-slate-300">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 fs-12 font-black text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
            {i + 1}
          </span>
          <span className="pt-0.5">{tr(t)}</span>
        </li>
      ))}
    </ol>
  );
}

function SalinAlamat() {
  const { tr } = useTeks();
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard
          ?.writeText(PASANG_URL)
          .then(() => setOk(true))
          .catch(() => undefined); // alamatnya tertulis, bisa disalin manual
      }}
      className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-700 ring-1 ring-slate-200"
    >
      {ok ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}{' '}
      {ok ? tr('Tersalin') : tr('Salin alamat')}
    </button>
  );
}

// Akun yang dibuat lewat Google belum punya password, padahal APK hanya bisa masuk pakai
// email & password (Google menolak login di dalam WebView) → buat password di sini dulu.
function PasswordUntukApk() {
  const { tr } = useTeks();
  const [perlu, setPerlu] = useState(false);
  const [buka, setBuka] = useState(false);
  const cek = () =>
    cloudflareApi<{ user?: { hasPassword?: boolean } | null }>('/api/auth/me')
      .then((r) => setPerlu(r.user?.hasPassword === false))
      .catch(() => undefined);
  useEffect(() => {
    void cek();
  }, []);
  return (
    <>
      {perlu && (
        <div className="rounded-[22px] bg-amber-50 p-5 ring-1 ring-amber-200">
          <p className="flex items-center gap-2 fs-15 font-bold text-amber-900">
            <KeyRound size={17} /> {tr('Buat password dulu')}
          </p>
          <p className="mt-1 fs-14 leading-relaxed text-amber-900/80">
            {tr('Kamu daftar pakai Google, sedangkan di APK masuknya pakai email dan password.')}
          </p>
          <button
            type="button"
            onClick={() => setBuka(true)}
            className="mt-3 h-10 rounded-full bg-amber-500 px-5 fs-14 font-bold text-white"
          >
            {tr('Buat password')}
          </button>
        </div>
      )}
      <ChangePasswordModal
        isOpen={buka}
        hasPassword={false}
        onClose={() => {
          setBuka(false);
          void cek();
        }}
      />
    </>
  );
}

// Layar terakhir setelah daftar & isi data di website. Selalu bisa dilewati.
export function PasangSetelahDaftar({ onDone }: { onDone: () => void }) {
  const { tr } = useTeks();
  const p = usePerangkat();
  const kartu = 'rounded-[22px] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6 dark:bg-slate-900';
  const dalamAplikasiLain = p !== 'desktop' && p !== null && isInAppBrowser();

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-500">
      <Image
        src="/images/ikon/leosiqra-192.png"
        alt=""
        width={72}
        height={72}
        className="rounded-[20px] shadow-lg ring-1 ring-slate-100 dark:ring-slate-800"
      />
      <p className="mt-6 fs-14 font-semibold text-emerald-600 dark:text-emerald-400">{tr('Akunmu sudah siap')}</p>
      <h2 className="mt-1.5 fsh-32 font-black leading-[1.05] tracking-[-0.03em] text-slate-900 sm:fsh-44 dark:text-white">
        {p === 'ios'
          ? tr('Pasang di iPhone-mu.')
          : p === 'android'
            ? tr('Lanjut di aplikasinya.')
            : tr('Pasang juga di HP.')}
      </h2>
      <p className="mt-3 fs-16 leading-relaxed text-slate-500 dark:text-slate-400">
        {p === 'ios'
          ? tr('Untuk sementara Leosiqra di iPhone dipasang lewat Safari. Data yang barusan kamu isi ikut terbawa.')
          : tr('Data yang barusan kamu isi ikut terbawa, tinggal masuk dengan akun yang sama.')}
      </p>

      <div className="mt-7 space-y-4">
        {dalamAplikasiLain ? (
          <div className="flex gap-3 rounded-[22px] bg-amber-50 p-5 fs-14 leading-relaxed text-amber-900 ring-1 ring-amber-200">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <div>
              {tr('Halaman ini terbuka di dalam aplikasi lain, jadi belum bisa memasang Leosiqra. Buka {a} di {b}.', {
                a: 'leosiqra.com/install',
                b: p === 'ios' ? 'Safari' : 'Chrome',
              })}
              <br />
              <SalinAlamat />
            </div>
          </div>
        ) : p === 'android' ? (
          <>
            <PasswordUntukApk />
            <div className={cn(kartu, 'space-y-5')}>
              <Langkah items={LANGKAH_APK} />
              <TombolUnduhApk className="h-12 w-full rounded-full bg-indigo-600 fs-15 font-bold text-white hover:bg-indigo-700">
                {tr('Unduh APK')}
              </TombolUnduhApk>
            </div>
          </>
        ) : p === 'ios' ? (
          <div className={kartu}>
            <Langkah items={LANGKAH_IPHONE} />
          </div>
        ) : p === 'desktop' ? (
          <>
            <PasswordUntukApk />
            <div className={cn(kartu, 'flex flex-col items-center gap-6 sm:flex-row')}>
              <QrPasang />
              <div className="fs-15 leading-relaxed text-slate-600 dark:text-slate-300">
                <p className="font-bold text-slate-900 dark:text-white">{tr('Arahkan kamera HP ke QR ini')}</p>
                <p className="mt-1.5">
                  {tr(
                    'Android langsung dapat tombol unduh APK, iPhone dapat cara pasang lewat Safari. Bisa juga buka {a} di HP.',
                    { a: 'leosiqra.com/install' },
                  )}
                </p>
              </div>
            </div>
          </>
        ) : null}

        <button
          type="button"
          onClick={onDone}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white fs-15 font-bold text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
        >
          {tr('Lanjut di website dulu')} <ArrowRight size={17} />
        </button>
        <p className="text-center fs-13 text-slate-400">
          {tr('Bisa dipasang kapan saja lewat leosiqra.com/install. Website tetap bisa dipakai penuh.')}
        </p>
      </div>
    </div>
  );
}

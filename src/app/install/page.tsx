'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Check, Copy, Download, Laptop, MessageCircle, Smartphone } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { LandingFooter } from '@/components/LandingFooter';
import { InstallAnimation, APP_INFO, type InstallApp } from '@/components/install/InstallAnimation';
import { BantuanBlokir } from '@/components/install/BantuanBlokir';
import { LANGKAH_APK, QrPasang, TombolUnduhApk } from '@/components/install/UnduhAplikasi';
import { Kaya } from '@/components/situs/Kaya';
import { useInstallPrompt, detectPlatform, isInAppBrowser, isNativeApp, type Platform } from '@/lib/pwaInstall';
import { cn } from '@/lib/utils';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

const APPS: Record<Exclude<InstallApp, 'tim' | 'olahragaku'>, { tagline: Teks; points: Teks[]; when: Teks }> = {
  leosiqra: {
    tagline: 'Aplikasi lengkap',
    points: ['Saldo semua rekening & kartu', 'Tabungan, budget, investasi, hutang', 'Statistik, laporan & asisten AI'],
    when: 'Untuk melihat & mengatur seluruh keuangan.',
  },
  'input-cepat': {
    tagline: 'Catat kilat',
    points: [
      'Langsung terbuka di form catat',
      'Ketik “25rb kopi”, suara, atau foto struk',
      'Ringan — beberapa detik selesai',
    ],
    when: 'Untuk mencatat transaksi secepat mungkin, kapan saja.',
  },
};

export default function InstallPage() {
  const { tr, trBebas } = useTeks();
  const reduce = useReducedMotion();
  const { state: promptState, promptInstall } = useInstallPrompt();
  const [platform, setPlatform] = useState<Platform>('android');
  const [env, setEnv] = useState({ inApp: false, native: false, detected: 'android' as Platform });
  const [tutorialApp, setTutorialApp] = useState<InstallApp>('leosiqra');
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const detected = detectPlatform();
    // Nilai-nilai ini hanya ada di browser — dibaca sekali setelah hydrate.
    const params = new URLSearchParams(window.location.search);
    const hp = params.get('hp'); // pilihan dari halaman lain: iphone | android
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deteksi perangkat hanya bisa di browser (halaman diprerender statis)
    setPlatform(hp === 'iphone' ? 'ios' : hp === 'android' ? 'android' : detected === 'ios' ? 'ios' : 'android');
    setEnv({ inApp: isInAppBrowser(), native: isNativeApp(), detected });
    const q = params.get('app');
    if (q === 'input-cepat' || q === 'leosiqra') setTutorialApp(q);
  }, []);

  const showTutorial = (app: InstallApp) => {
    setTutorialApp(app);
    document.getElementById('cara-pasang')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  const installLeosiqra = async () => {
    // Dialog install bawaan browser hanya bisa memasang aplikasi milik halaman
    // ini (manifest utama) — tersedia di Chrome/Edge Android & komputer.
    const result = await promptInstall();
    if (result === 'accepted') setNotice('Leosiqra sedang dipasang — cek layar utama HP kamu.');
    else if (result === 'unavailable') showTutorial('leosiqra');
  };

  const pageUrl = 'https://www.leosiqra.com/install';
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard diblokir — user bisa salin manual dari teks di layar */
    }
  };

  return (
    <div className="situs flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />

      <main className="flex-1">
      <div className="relative overflow-hidden px-5 pb-10 pt-36 sm:px-6 sm:pt-44">
        <div aria-hidden className="hero-aurora" />
        <div aria-hidden className="dot-grid" />
        <motion.div
          className="relative mx-auto max-w-3xl text-center"
          initial={reduce ? false : { opacity: 0, y: 20, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="fs-11 font-bold uppercase tracking-[0.3em] text-indigo-600">{tr('Pasang aplikasi')}</p>
          <h1 className="mt-4 font-serif text-4xl leading-tight sm:text-6xl">
            <Kaya teks={tr('Leosiqra di **layar utama** HP-mu')} tebal="lp-shine italic" />
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-500">
            {tr(
              'Android pakai APK, iPhone untuk sementara dipasang lewat Safari. Ada juga Input Cepat buat mencatat kilat. Ikonnya beda, jadi boleh pasang dua-duanya.',
            )}
          </p>
        </motion.div>
      </div>

      <div className="relative px-5 pb-24 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-6">
          {env.native && (
            <Callout tone="emerald" icon={Check}>
              {tr(
                'Kamu sedang memakai aplikasi Leosiqra — tidak perlu dipasang lagi. Input Cepat tetap bisa dipasang dari browser HP (Chrome/Safari).',
              )}
            </Callout>
          )}
          {env.inApp && (
            <Callout tone="amber" icon={AlertTriangle}>
              <Kaya
                teks={tr(
                  'Halaman ini terbuka di dalam aplikasi lain (mis. Instagram atau WhatsApp) yang tidak bisa memasang aplikasi. Buka **leosiqra.com/install** di **{a}** dulu.',
                  { a: platform === 'ios' ? 'Safari' : 'Chrome' },
                )}
              />
            </Callout>
          )}
          {env.detected === 'desktop' && (
            <Callout tone="indigo" icon={Laptop}>
              {tr('Kamu membuka dari komputer. Arahkan kamera HP ke QR ini, atau kirim link halamannya ke HP kamu:')}
              <QrPasang className="mt-3 h-36 w-36" />
              <span className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent('Pasang Leosiqra di HP: ' + pageUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                >
                  <MessageCircle size={14} /> {tr('Kirim lewat WhatsApp')}
                </a>
                <button
                  type="button"
                  onClick={copyLink}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-700 ring-1 ring-slate-200"
                >
                  {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}{' '}
                  {copied ? tr('Tersalin') : tr('Salin link')}
                </button>
              </span>
            </Callout>
          )}
          {notice && (
            <Callout tone="emerald" icon={Check}>
              {trBebas(notice)}
            </Callout>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {(['leosiqra', 'input-cepat'] as const).map((app, i) => {
              const info = APP_INFO[app];
              const meta = APPS[app];
              return (
                <motion.div
                  key={app}
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.15 + i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="lp-card flex flex-col rounded-[28px] p-7"
                >
                  <div className="flex items-center gap-4">
                    <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[18px] bg-white shadow-lg ring-1 ring-slate-100">
                      <Image src={info.icon} alt={tr('Ikon {a}', { a: info.name })} fill sizes="64px" className="object-cover" />
                    </span>
                    <div>
                      <p className="fs-11 font-bold uppercase tracking-[0.2em] text-indigo-600">{tr(meta.tagline)}</p>
                      <h2 className="font-serif text-3xl leading-tight">{trBebas(info.name)}</h2>
                    </div>
                  </div>
                  <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-600">
                    {meta.points.map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <Check size={16} className="mt-0.5 shrink-0 text-emerald-500" /> {tr(p)}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-500">
                    {tr(meta.when)}
                  </p>
                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    {app === 'leosiqra' ? (
                      platform === 'android' && !env.native ? (
                        <TombolUnduhApk className="lp-btn flex-1 rounded-2xl px-5 py-3.5 text-sm font-bold">
                          {tr('Unduh APK')}
                        </TombolUnduhApk>
                      ) : promptState === 'installed' ? (
                        <span className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-50 px-5 py-3.5 text-sm font-bold text-emerald-700">
                          <Check size={16} /> {tr('Sudah terpasang')}
                        </span>
                      ) : promptState === 'available' ? (
                        <button
                          type="button"
                          onClick={installLeosiqra}
                          className="lp-btn inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold"
                        >
                          <Download size={16} /> {tr('Pasang Leosiqra')}
                        </button>
                      ) : (
                        <a
                          href="/app"
                          className="lp-btn inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold"
                        >
                          <Smartphone size={16} /> {tr('Buka Leosiqra')}
                        </a>
                      )
                    ) : (
                      <a
                        href="/input-cepat?install=1"
                        className="lp-btn inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold"
                      >
                        <Download size={16} /> {tr('Pasang Input Cepat')}
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => showTutorial(app)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 hover:border-slate-300"
                    >
                      {tr('Lihat caranya')} <ArrowRight size={15} />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="lp-card flex flex-col items-center gap-6 rounded-[28px] p-7 sm:flex-row sm:p-8">
            <div className="flex shrink-0 items-end gap-4 rounded-3xl bg-gradient-to-b from-indigo-300 via-violet-300 to-rose-200 px-6 pb-4 pt-6">
              {(['leosiqra', 'input-cepat'] as const).map((app, i) => (
                <motion.div
                  key={app}
                  initial={reduce ? false : { scale: 0, rotate: -10 }}
                  whileInView={{ scale: 1, rotate: 0 }}
                  viewport={{ once: true }}
                  transition={{ type: 'spring', stiffness: 260, damping: 14, delay: i * 0.2 }}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span className="relative block h-14 w-14 overflow-hidden rounded-[16px] bg-white shadow-lg">
                    <Image
                      src={APP_INFO[app].icon}
                      alt={tr('Ikon {a}', { a: APP_INFO[app].name })}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </span>
                  <span className="fs-10 font-bold text-white drop-shadow">{APP_INFO[app].name}</span>
                </motion.div>
              ))}
            </div>
            <div>
              <h2 className="font-serif text-2xl">{tr('Boleh pasang dua-duanya')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                <Kaya
                  teks={tr(
                    'Keduanya aplikasi terpisah dengan ikon berbeda — **Leosiqra** untuk melihat & mengatur semua keuangan, **Input Cepat** untuk mencatat dalam hitungan detik. Datanya sama dan selalu sinkron, jadi transaksi dari Input Cepat langsung muncul di Leosiqra.',
                  )}
                />
              </p>
            </div>
          </div>

          <section id="cara-pasang" className="lp-card scroll-mt-28 rounded-[28px] p-6 sm:p-9">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-serif text-3xl">{tr('Cara memasang')}</h2>
              <div className="flex flex-wrap gap-2">
                <Segmented
                  value={tutorialApp}
                  onChange={(v) => setTutorialApp(v as InstallApp)}
                  options={[
                    ['leosiqra', 'Leosiqra'],
                    ['input-cepat', tr('Input Cepat')],
                  ]}
                />
                <Segmented
                  value={platform}
                  onChange={(v) => setPlatform(v as Platform)}
                  options={[
                    ['android', 'Android'],
                    ['ios', 'iPhone'],
                  ]}
                />
              </div>
            </div>
            {tutorialApp === 'leosiqra' && platform === 'android' && !env.native && (
              <div className="mt-6 rounded-3xl bg-indigo-50/60 p-5 ring-1 ring-indigo-100 sm:p-6">
                <h3 className="font-bold text-slate-900">{tr('Lewat APK (disarankan)')}</h3>
                <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
                  {LANGKAH_APK.map((t) => (
                    <li key={t}>{tr(t)}</li>
                  ))}
                </ol>
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  {tr(
                    'Di APK, masuknya pakai email dan password. Kalau daftarnya pakai Google, buat password dulu di website: Pengaturan → Privasi & keamanan. HP Samsung yang menolak memasang: matikan sebentar Auto Blocker di Pengaturan → Keamanan dan privasi, lalu nyalakan lagi setelah terpasang.',
                  )}
                </p>
                <TombolUnduhApk className="lp-btn mt-4 rounded-2xl px-5 py-3 text-sm font-bold">{tr('Unduh APK')}</TombolUnduhApk>
                <BantuanBlokir onWhite className="mt-4 bg-white" />
                <p className="mt-6 text-sm font-bold text-slate-700">{tr('Tanpa APK, langsung dari Chrome:')}</p>
              </div>
            )}
            <div className="mt-8">
              <InstallAnimation key={`${tutorialApp}-${platform}`} platform={platform} app={tutorialApp} />
            </div>
          </section>

          <section className="lp-card rounded-[28px] p-6 sm:p-9">
            <h2 className="font-serif text-3xl">{tr('Kalau ada kendala')}</h2>
            <div className="mt-5 divide-y divide-slate-100">
              {(
                [
                [
                  'Menu “Instal aplikasi” / “Tambahkan ke Layar Utama” tidak ada',
                  'Pastikan halaman dibuka di Chrome (Android) atau Safari (iPhone), bukan dari dalam Instagram, WhatsApp, atau aplikasi lain. Di iPhone, pemasangan hanya bisa lewat Safari.',
                ],
                [
                  'Aplikasinya sudah terpasang tapi ingin memasang lagi',
                  'Hapus ikonnya dari layar utama terlebih dahulu, lalu ulangi langkah pemasangan.',
                ],
                [
                  'Apakah perlu login di tiap aplikasi?',
                  'Login sekali di masing-masing aplikasi setelah dipasang. Setelah itu kamu tetap masuk sampai memilih keluar.',
                ],
                [
                  'Apakah memakan banyak memori?',
                  'Tidak, aplikasinya ringan. Isinya diperbarui otomatis setiap kali dibuka. APK sesekali perlu diunduh ulang, dan aplikasinya akan memberi tahu.',
                ],
              ] satisfies [Teks, Teks][]
              ).map(([q, a]) => (
                <details key={q} className="group py-4">
                  <summary className="cursor-pointer list-none font-semibold text-slate-900">
                    <span className="mr-2 inline-block text-indigo-500 transition-transform group-open:rotate-45">
                      +
                    </span>
                    {tr(q)}
                  </summary>
                  <p className="mt-2 pl-5 text-sm leading-relaxed text-slate-600">{tr(a)}</p>
                </details>
              ))}
            </div>
            <p className="mt-6 text-sm text-slate-500">
              {tr('Masih bingung?')}{' '}
              <Link href="/hubungi-kami" className="font-bold text-indigo-600 hover:underline">
                {tr('Hubungi kami')}
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
      </main>

      <LandingFooter />
    </div>
  );
}

function Callout({
  tone,
  icon: Icon,
  children,
}: {
  tone: 'amber' | 'emerald' | 'indigo';
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  const tones = {
    amber: 'bg-amber-50 text-amber-900 ring-amber-100',
    emerald: 'bg-emerald-50 text-emerald-900 ring-emerald-100',
    indigo: 'bg-indigo-50 text-indigo-900 ring-indigo-100',
  };
  return (
    <div className={cn('flex gap-3 rounded-2xl p-4 text-sm leading-relaxed ring-1', tones[tone])}>
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

function Segmented({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <div className="inline-flex rounded-full bg-slate-100 p-1">
      {options.map(([v, label]) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={cn(
            'rounded-full px-4 py-1.5 text-xs font-bold transition-all',
            value === v ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

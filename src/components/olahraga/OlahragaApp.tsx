'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAplikasiAsli } from '@/lib/useDiToko';
import Image from 'next/image';
import Link from 'next/link';
import {
  CalendarClock,
  Activity,
  ArrowLeft,
  BookOpen,
  Dumbbell,
  Globe,
  LineChart,
  ListChecks,
  Moon,
  Smartphone,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';
import { LeoGuide } from '@/components/ai/LeoGuide';
import { MakanApp } from '@/components/makan/MakanApp';
import { OlahragakuInstall } from '@/components/install/OlahragakuInstall';
import { CoachCard } from '@/components/olahraga/CoachCard';
import { HariIniHero } from '@/components/olahraga/HariIniHero';
import { JadwalCard } from '@/components/olahraga/JadwalCard';
import { KebiasaanView } from '@/components/olahraga/KebiasaanView';
import { KerjaCard } from '@/components/olahraga/KerjaCard';
import { LatihanView } from '@/components/olahraga/LatihanView';
import { MakanBanner } from '@/components/olahraga/MakanBanner';
import { MetodeView } from '@/components/olahraga/MetodeView';
import { ProfilForm } from '@/components/olahraga/ProfilForm';
import { ProgramView } from '@/components/olahraga/ProgramView';
import { PilihBahasa } from '@/components/settings/PilihBahasa';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ProgresView } from '@/components/olahraga/ProgresView';
import {
  deleteAllFit,
  deleteWeight,
  endProgram,
  loadFit,
  saveProfile,
  saveWeight,
  type FitData,
} from '@/lib/olahraga/api';
import { DAFTAR_BAHASA } from '@/lib/bahasaDepan';
import { cn } from '@/lib/utils';
import { useTheme } from '@/context/ThemeContext';
import { useTeks } from '@/lib/bahasa/teks';

// Olahragaku — layar penuh (pola Sehatku): Program · Makan · Metode · Progres. Tab di hash.
// Rancangan: docs/rancangan/olahragaku.md. Rilis 1 tanpa AI baru; Makan = Makanku (pindahan dari Sehatku).
const TABS = [
  { id: 'program', label: 'Program', icon: Dumbbell, title: 'Olahragaku', sub: 'Angka tubuhmu & langkah berikutnya' },
  {
    id: 'jadwal',
    label: 'Jadwal',
    icon: CalendarClock,
    title: 'Olahragaku · Jadwal',
    sub: 'Kapan olahraga & makan apa, sesuai shiftmu',
  },
  {
    id: 'kebiasaan',
    label: 'Kebiasaan',
    icon: ListChecks,
    title: 'Olahragaku · Kebiasaan',
    sub: 'Target harian & centang tiap hari',
  },
  {
    id: 'makan',
    label: 'Makan',
    icon: UtensilsCrossed,
    title: 'Olahragaku · Makan',
    sub: 'Foto piringmu, Leo hitung gizi & belanjanya',
  },
  {
    id: 'latihan',
    label: 'Latihan',
    icon: Activity,
    title: 'Olahragaku · Latihan',
    sub: 'Latihan hari ini & perpustakaan gerakan',
  },
  {
    id: 'metode',
    label: 'Metode',
    icon: BookOpen,
    title: 'Olahragaku · Metode',
    sub: '20 metode diet — baca, jawab, cocokkan',
  },
  {
    id: 'progres',
    label: 'Progres',
    icon: LineChart,
    title: 'Olahragaku · Progres',
    sub: 'Timbangan & perjalanan beratmu',
  },
] as const;
type TabId = (typeof TABS)[number]['id'];

// variant 'mandiri' = aplikasi Olahragaku terpisah (/olahragaku): tampilan HP, tanpa jalan ke menu Leosiqra.
export function OlahragaApp({ variant }: { variant: 'web' | 'app' | 'mandiri' }) {
  const { b, tr, trBebas } = useTeks();
  const aplikasiAsli = useAplikasiAsli();
  const [pilihBahasa, setPilihBahasa] = useState(false);
  const mandiri = variant === 'mandiri';
  const app = variant !== 'web';
  const [tab, setTab] = useState<TabId>('program');
  const [data, setData] = useState<FitData | null>(null);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState('');
  const say = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(''), 3500);
  };

  const reload = useCallback(async () => setData(await loadFit()), []);
  useEffect(() => {
    let alive = true;
    void loadFit().then((d) => {
      if (alive) setData(d);
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1);
      if (TABS.some((t) => t.id === h)) setTab(h as TabId);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const go = (t: TabId) => {
    setTab(t);
    window.scrollTo(0, 0);
    try {
      window.history.replaceState(null, '', `${window.location.pathname}#${t}`);
    } catch {
      /* abaikan */
    }
  };
  const label = (t: (typeof TABS)[number]) =>
    b !== 'id' && t.id === 'jadwal' ? tr('Jadwal harian') : trBebas(t.label);
  const current = TABS.find((t) => t.id === tab) ?? TABS[0];

  const onSaveProfile = async (p: Parameters<typeof saveProfile>[0]) => {
    const where = await saveProfile(p);
    setEditing(false);
    say(where === 'akun' ? 'Profil tersimpan.' : 'Tersimpan di perangkat ini dulu (server sedang disiapkan).');
    await reload();
  };
  const hapusSemua = async () => {
    if (
      !window.confirm(
        tr(
          'Hapus semua data Olahragaku (profil tubuh, timbangan, latihan, kebiasaan)? Catatan makan tidak ikut terhapus.',
        ),
      )
    )
      return;
    await deleteAllFit();
    say('Data Olahragaku dihapus.');
    await reload();
  };

  const profileForm = data ? (
    <div className="mx-auto max-w-2xl rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200/70 md:p-7 dark:bg-slate-900 dark:ring-slate-800">
      <p className="fsh-22 font-black tracking-tight text-slate-900 dark:text-white">
        {data.profile ? tr('Ubah profil tubuh') : tr('Kenalan dulu dengan tubuhmu')}
      </p>
      <p className="mb-5 mt-1 fs-14 leading-relaxed text-slate-500 dark:text-slate-400">
        {tr(
          'Leo menghitung IMT, kebutuhan kalori, dan menyaring metode diet yang aman untukmu. Data ini hanya untukmu.',
        )}
      </p>
      <ProfilForm
        initial={data.profile ?? data.prefill}
        fromCheck={data.profile ? undefined : data.prefill.fromCheck}
        onSave={onSaveProfile}
        onCancel={data.profile ? () => setEditing(false) : undefined}
      />
    </div>
  ) : null;

  return (
    <div
      className={cn(
        'mx-auto min-h-screen max-w-6xl px-4 pb-32 md:px-8',
        // /app/olahraga di luar grup tab: latar sendiri supaya mode malam tidak tinggal terang di belakang kartu.
        app && 'bg-slate-50 dark:bg-slate-950',
        app ? 'pt-[calc(env(safe-area-inset-top)+16px)]' : 'pt-4 md:pt-6',
      )}
    >
      <header className="mb-4 grid grid-cols-[auto_1fr_auto] items-center gap-3 md:mb-5">
        {mandiri ? (
          <div className="flex items-center gap-2">
            <span className="relative h-11 w-11 overflow-hidden rounded-[14px] shadow-sm" aria-hidden>
              <Image src="/images/ikon/olahragaku-maskable-192.png" alt="" fill sizes="44px" />
            </span>
            <TemaToggle />
          </div>
        ) : (
          <Link
            href={app ? '/app/more' : '/dashboard'}
            aria-label={app ? tr('Kembali') : tr('Kembali ke Ringkasan')}
            className="web-keep group flex h-11 items-center gap-1.5 rounded-full bg-slate-950 pl-2 pr-2 fs-13 font-semibold text-white shadow-sm hover:bg-slate-800 sm:pr-4"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:-translate-x-0.5">
              <ArrowLeft size={16} />
            </span>
            <span className="hidden sm:inline">{app ? tr('Kembali') : tr('Ringkasan')}</span>
          </Link>
        )}
        <div className="min-w-0 text-center">
          <h1 className="truncate fsh-20 font-extrabold tracking-tight text-slate-900 md:fsh-24 dark:text-white">
            {trBebas(current.title)}
          </h1>
          <p className="truncate fs-12 text-slate-500 dark:text-slate-400">{trBebas(current.sub)}</p>
        </div>
        <LeoGuide key={tab} topic={tab === 'makan' ? 'makan' : 'kesehatan'} />
      </header>

      <main>
        {tab === 'makan' ? (
          <>
            {data?.program?.plan ? (
              <MakanBanner plan={data.program.plan} kerja={data.kerja} today={data.today} />
            ) : null}
            <MakanApp variant={app ? 'app' : 'web'} embedded />
          </>
        ) : !data ? (
          <div className="flex justify-center py-20">
            <span
              className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-500"
              aria-label={tr('Memuat')}
            />
          </div>
        ) : tab === 'program' ? (
          !data.profile || editing ? (
            profileForm
          ) : (
            <div className="space-y-4">
              <HariIniHero today={data.today} weights={data.weights} workouts={data.workouts} onGo={go} />
              <ProgramView
                profile={data.profile}
                pro={data.pro}
                program={data.program}
                today={data.today}
                onEdit={() => setEditing(true)}
                onPilihMetode={() => go('metode')}
                onLatihan={() => go('latihan')}
                onEnd={async () => {
                  if (!data.program) return;
                  await endProgram(data.program.id).catch(() => undefined);
                  say('Program dihentikan.');
                  await reload();
                }}
              >
                <KerjaCard
                  kerja={data.kerja}
                  plan={data.program?.plan ?? null}
                  today={data.today}
                  onChanged={reload}
                  onToast={say}
                />
                {data.program?.plan && data.pro ? <CoachCard data={data} onChanged={reload} onToast={say} /> : null}
              </ProgramView>
            </div>
          )
        ) : null}
        {tab === 'makan' || tab === 'program' || !data ? null : tab === 'metode' ? (
          <MetodeView
            profile={data.profile}
            pro={data.pro}
            app={app}
            mandiri={mandiri}
            coins={data.coins}
            aktif={data.program}
            onStarted={async () => {
              say('Programmu siap! Mulai dari hari ini.');
              await reload();
              go('program');
            }}
          />
        ) : tab === 'jadwal' ? (
          data.profile ? (
            <JadwalCard
              profile={data.profile}
              kerja={data.kerja}
              today={data.today}
              program={data.program}
              onChanged={reload}
              onToast={say}
              onLatihan={() => go('latihan')}
            />
          ) : (
            <div className="rounded-[24px] bg-white p-6 text-center shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
              <p className="fs-14 font-bold text-slate-900 dark:text-white">{tr('Isi profil dulu, ya')}</p>
              <p className="mt-1 fs-12 text-slate-500 dark:text-slate-400">
                {tr('Jadwal olahraga & makan dihitung dari berat, tinggi, dan jam kerjamu.')}
              </p>
              <button
                type="button"
                onClick={() => go('program')}
                className="mt-4 rounded-full bg-slate-950 px-4 py-2 fs-13 font-bold text-white dark:bg-white dark:text-slate-900"
              >
                {tr('Isi profil')}
              </button>
            </div>
          )
        ) : tab === 'kebiasaan' ? (
          <KebiasaanView onToast={say} />
        ) : tab === 'latihan' ? (
          <LatihanView data={data} onChanged={reload} onToast={say} onPilihMetode={() => go('metode')} />
        ) : (
          <ProgresView
            weights={data.weights}
            goal={data.profile?.goalKg ?? null}
            today={data.today}
            historyDays={data.historyDays}
            onSave={async (w) => {
              const where = await saveWeight(w);
              say(where === 'akun' ? 'Timbangan tersimpan.' : 'Tersimpan di perangkat ini dulu.');
              await reload();
            }}
            onDelete={async (d) => {
              await deleteWeight(d);
              await reload();
            }}
          />
        )}

        {data && tab !== 'makan' ? (
          <div className="mt-8 flex flex-col items-center gap-2 text-center">
            {!data.ready ? (
              <p className="fs-12 text-amber-600 dark:text-amber-400">
                {tr('Olahragaku sedang disiapkan di server — datamu disimpan di perangkat ini dulu.')}
              </p>
            ) : null}
            {data.profile && tab === 'program' && !editing ? (
              <button
                type="button"
                onClick={hapusSemua}
                className="fs-12 font-semibold text-slate-400 underline hover:text-rose-600"
              >
                {tr('Hapus semua data Olahragaku')}
              </button>
            ) : null}
            {tab === 'program' && !editing ? (
              mandiri ? (
                <div className="mt-2 flex flex-col items-center gap-3">
                  <OlahragakuInstall />
                  <button
                    type="button"
                    onClick={() => setPilihBahasa(true)}
                    aria-label={tr('Bahasa')}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 fs-12 font-bold text-slate-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800"
                  >
                    <Globe size={15} /> {DAFTAR_BAHASA.find((x) => x.kode === b)?.nama}
                  </button>
                </div>
              ) : aplikasiAsli ? null : (
                <a
                  href="/olahragaku?install=1"
                  className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 fs-12 font-bold text-slate-600 shadow-sm ring-1 ring-slate-200 hover:text-emerald-700 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800"
                >
                  <Smartphone size={15} /> {tr('Jadikan aplikasi sendiri di layar utama')}
                </a>
              )
            ) : null}
          </div>
        ) : null}
      </main>

      {toast ? (
        <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+96px)] z-[90] flex justify-center px-4">
          <div className="rounded-full bg-slate-900 px-4 py-2.5 fs-13 font-semibold text-white shadow-xl dark:bg-white dark:text-slate-900">
            {trBebas(toast)}
          </div>
        </div>
      ) : null}
      {mandiri ? (
        <BottomSheet isOpen={pilihBahasa} onClose={() => setPilihBahasa(false)} title={tr('Bahasa')}>
          <PilihBahasa onPilih={() => setPilihBahasa(false)} />
        </BottomSheet>
      ) : null}
      <nav
        aria-label={tr('Menu Olahragaku')}
        className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+16px)] z-40 flex justify-center px-4 print:hidden"
      >
        <div className="web-keep flex items-center gap-0.5 rounded-full bg-slate-950/85 p-1.5 shadow-[0_20px_50px_-12px_rgba(2,6,23,0.6)] ring-1 ring-white/10 backdrop-blur-xl">
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => go(t.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={label(t)}
                className={cn(
                  'relative flex h-12 items-center justify-center gap-2 rounded-full fs-13 font-bold transition-all',
                  active
                    ? 'bg-gradient-to-r from-[#1d4ed8] to-[#14b8a6] px-3.5 text-white shadow-[0_8px_20px_-8px_rgba(20,184,166,0.9)] max-[429px]:w-11 max-[429px]:px-0'
                    : 'w-11 text-white/70 hover:bg-white/10',
                )}
              >
                <t.icon size={20} className="shrink-0" strokeWidth={active ? 2.4 : 1.9} />
                {active && <span className="whitespace-nowrap max-[429px]:sr-only">{label(t)}</span>}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

// Tombol tema untuk aplikasi Olahragaku (hanya di varian mandiri, di dalam ThemeProvider milik OlahragakuShell).
function TemaToggle() {
  const { tr } = useTeks();
  const { resolvedTheme, setTheme } = useTheme();
  const gelap = resolvedTheme === 'dark';
  return (
    <button
      type="button"
      onClick={() => setTheme(gelap ? 'light' : 'dark')}
      aria-label={gelap ? tr('Pakai tema terang') : tr('Pakai tema gelap')}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-amber-300 dark:ring-slate-800"
    >
      {gelap ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

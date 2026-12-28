'use client';

import { useState } from 'react';
import { useAplikasiAsli } from '@/lib/useDiToko';
import Link from 'next/link';
import { useFiturStatus } from '@/components/fitur/useFiturStatus';
import { FITUR, isNew } from '@/lib/fiturCatalog';
import { APP_VERSION } from '@/lib/version';
import {
  Dumbbell,
  AlarmClock,
  BarChart3,
  ChevronRight,
  Coins,
  CreditCard,
  ExternalLink,
  Globe,
  HandCoins,
  HeartPulse,
  Inbox,
  Layers,
  MessageCircle,
  MessageSquareHeart,
  Mic,
  Nfc,
  NotebookPen,
  Package,
  PiggyBank,
  PlayCircle,
  Radar,
  Repeat,
  ScanLine,
  Search,
  ShieldCheck,
  Sprout,
  Store,
  Sticker,
  Tags,
  Waypoints,
  Gauge,
  Map as MapIcon,
  Leaf,
  Target,
  Timer,
  TrendingUp,
  UserCircle,
  Users,
  Zap,
} from 'lucide-react';
import { lightTap } from '@/lib/haptics';
import { AppTopBand, AppSheet } from '@/components/app/AppTopBand';
import { FadeIn, StaggerList, StaggerItem } from '@/components/app/FadeIn';
import { START_APP_TOUR_EVENT } from '@/components/app/AppTour';
import { useTeks, type Teks } from '@/lib/bahasa/teks';

interface MenuItem {
  label: Teks;
  desc?: Teks;
  href: string;
  icon: React.ElementType;
  color: string;
}

type GroupId = 'leo' | 'catat' | 'harta' | 'hidup' | 'usaha';

// Kelompok per tujuan (sama dengan halaman Fitur lainnya di web), tiap kelompok satu kartu.
const GROUPS: { id: GroupId; label: Teks; sub: Teks; order: Teks[] }[] = [
  {
    id: 'leo',
    label: 'Leo AI',
    sub: 'Tanya, foto struk, atau catat pakai suara',
    order: ['Chat AI', 'Scan Struk', 'Voice'],
  },
  {
    id: 'catat',
    label: 'Catat & pantau',
    sub: 'Uang masuk, keluar, dan tagihan',
    order: [
      'Statistik',
      'Kategori',
      'Budget',
      'Rutin',
      'Pengingat',
      'Kotak Masuk',
      'Langgananku',
      'Peta Belanja',
      'Kartu Kredit',
      'Kartu e-money',
    ],
  },
  {
    id: 'harta',
    label: 'Tumbuhkan harta',
    sub: 'Tabungan, investasi, dan koin',
    order: [
      'Leosiqra Coin',
      'Tabungan',
      'Investasi',
      'Hutang & Piutang',
      'Dompet Bersama',
      'Rapor Keuangan',
      'Koleksiku',
      'Barangku',
    ],
  },
  {
    id: 'hidup',
    label: 'Sehat & tenang',
    sub: 'Badan, fokus, dan cerita harianmu',
    order: ['Fokus', 'Cerita', 'Teduh', 'Sehatku', 'Olahragaku', 'Stikerku', 'Kanvas'],
  },
  { id: 'usaha', label: 'Usaha', sub: 'Jualan dan catatan usaha kecil', order: ['Usahaku', 'Ladangku'] },
];

const IN_APP: MenuItem[] = [
  {
    label: 'Leosiqra Coin',
    desc: 'Saldo LSQ, top up & tukar PRO',
    href: '/app/koin',
    icon: Coins,
    color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
  },
  {
    label: 'Statistik',
    href: '/app/statistics',
    icon: BarChart3,
    color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
  },
  {
    label: 'Chat AI',
    href: '/app/assistant/chat',
    icon: MessageCircle,
    color: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
  },
  {
    label: 'Scan Struk',
    href: '/app/assistant/scan',
    icon: ScanLine,
    color: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400',
  },
  {
    label: 'Voice',
    href: '/app/assistant/voice',
    icon: Mic,
    color: 'bg-pink-50 text-pink-600 dark:bg-pink-500/10 dark:text-pink-400',
  },
  {
    label: 'Hutang & Piutang',
    href: '/app/debts',
    icon: HandCoins,
    color: 'bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400',
  },
  {
    label: 'Dompet Bersama',
    href: '/app/dompet-bersama',
    icon: Users,
    color: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
  },
  {
    label: 'Tabungan',
    href: '/app/savings',
    icon: PiggyBank,
    color: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
  },
  {
    label: 'Langgananku',
    href: '/app/langganan',
    icon: Radar,
    color: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
  },
  {
    label: 'Koleksiku',
    href: '/app/koleksi',
    icon: Layers,
    color: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-500/10 dark:text-fuchsia-400',
  },
  {
    label: 'Barangku',
    href: '/app/barangku',
    icon: Package,
    color: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
  },
  {
    label: 'Usahaku',
    href: '/app/usahaku',
    icon: Store,
    color: 'bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400',
  },
  {
    label: 'Ladangku',
    href: '/app/ladang',
    icon: Sprout,
    color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  },
  {
    label: 'Fokus',
    href: '/app/fokus',
    icon: Timer,
    color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
  },
  {
    label: 'Cerita',
    href: '/app/cerita',
    icon: NotebookPen,
    color: 'bg-pink-50 text-pink-600 dark:bg-pink-500/10 dark:text-pink-400',
  },
  {
    label: 'Stikerku',
    href: '/app/stiker',
    icon: Sticker,
    color: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-500/10 dark:text-fuchsia-400',
  },
  {
    label: 'Kanvas',
    href: '/app/kanvas',
    icon: Waypoints,
    color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  },
  {
    label: 'Peta Belanja',
    href: '/app/peta',
    icon: MapIcon,
    color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
  },
  {
    label: 'Teduh',
    href: '/app/teduh',
    icon: Leaf,
    color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  },
  {
    label: 'Rapor Keuangan',
    href: '/app/cek-keuangan',
    icon: Gauge,
    color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
  },
  {
    label: 'Sehatku',
    href: '/app/sehat',
    icon: HeartPulse,
    color: 'bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400',
  },
  {
    label: 'Olahragaku',
    href: '/app/olahraga',
    icon: Dumbbell,
    color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  },
  {
    label: 'Kartu Kredit',
    href: '/app/cards',
    icon: CreditCard,
    color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  {
    label: 'Kategori',
    desc: 'Tambah & atur kategori, ikon, anggaran',
    href: '/app/kategori',
    icon: Tags,
    color: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-500/10 dark:text-fuchsia-400',
  },
  {
    label: 'Budget',
    href: '/app/budget',
    icon: Target,
    color: 'bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400',
  },
  {
    label: 'Kartu e-money',
    href: '/app/emoney',
    icon: Nfc,
    color: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400',
  },
  {
    label: 'Kotak Masuk',
    href: '/app/inbox',
    icon: Inbox,
    color: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
  },
  {
    label: 'Pengingat',
    href: '/app/notifikasi?tab=pengingat',
    icon: AlarmClock,
    color: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
  },
  {
    label: 'Rutin',
    href: '/app/recurring',
    icon: Repeat,
    color: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-400',
  },
  {
    label: 'Investasi',
    href: '/app/investments',
    icon: TrendingUp,
    color: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
  },
];

// Fitur yang belum dipindah ke aplikasi — sementara dibuka di versi web lengkap
// (tetap login dengan sesi yang sama). Pindahkan ke IN_APP begitu versi
// mobile-nya selesai.
const WEB_FEATURES: MenuItem[] = [
  {
    label: 'Pajak Center',
    href: '/pajak-center',
    icon: ShieldCheck,
    color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  },
  {
    label: 'Data Pasar',
    href: '/investment#pasar',
    icon: Globe,
    color: 'bg-lime-50 text-lime-700 dark:bg-lime-500/10 dark:text-lime-400',
  },
];

// Status singkat & lencana "Baru" dari katalog fitur yang sama dengan halaman web.
const catalogOf = (href: string) => FITUR.find((f) => f.appHref === href || f.href === href);

export default function AppMorePage() {
  const aplikasiAsli = useAplikasiAsli();
  const { tr } = useTeks();
  const { status } = useFiturStatus();
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const found = term
    ? IN_APP.filter((i) =>
        `${i.label} ${tr(i.label)} ${catalogOf(i.href)?.keywords ?? ''} ${catalogOf(i.href)?.sub ?? ''}`
          .toLowerCase()
          .includes(term),
      )
    : [];
  const byLabel = new Map(IN_APP.map((i) => [i.label, i]));
  const groups = GROUPS.map((g) => ({
    ...g,
    items: g.order.map((l) => byLabel.get(l)).filter((i): i is MenuItem => Boolean(i)),
  }));

  const tile = ({ label, href, icon: Icon, color }: MenuItem) => {
    const f = catalogOf(href);
    const st = f ? status[f.key] : undefined;
    // Status hanya tampil kalau perlu perhatian — sisanya biar menu tetap bersih.
    const alert = st && (st.tone === 'warn' || st.tone === 'bad') ? st : undefined;
    return (
      <StaggerItem key={href}>
        <Link
          href={href}
          onClick={lightTap}
          className="app-tekan relative flex flex-col items-center gap-2 text-center"
        >
          {f && isNew(f, APP_VERSION) ? (
            <span className="absolute -top-1.5 right-0 z-10 rounded-full bg-gradient-to-r from-fuchsia-500 to-orange-400 px-1.5 py-px fs-8.5 font-black uppercase text-white shadow-sm">
              {tr('Baru')}
            </span>
          ) : null}
          <span className={`app-ikon flex h-[52px] w-[52px] items-center justify-center rounded-[18px] ${color}`}>
            <Icon size={22} strokeWidth={2.1} />
          </span>
          <span className="fs-11 font-bold leading-tight text-slate-700 dark:text-slate-300">{tr(label)}</span>
          {alert ? (
            <span
              className={`-mt-1 line-clamp-1 fs-9.5 font-semibold leading-tight ${alert.tone === 'bad' ? 'text-rose-600' : 'text-amber-600'}`}
            >
              {alert.text}
            </span>
          ) : null}
        </Link>
      </StaggerItem>
    );
  };

  return (
    <div>
      <AppTopBand title={tr('Lainnya')} diam="semua">
        <p className="-mt-1 fs-12 font-medium text-white/75">{tr('Semua fitur Leosiqra di satu tempat')}</p>
        <div className="relative mt-4">
          <Search
            size={16}
            className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-white/70"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tr('Cari fitur…')}
            className="h-12 w-full rounded-2xl bg-white/15 pl-10 pr-4 text-sm font-semibold text-white outline-none ring-1 ring-white/25 placeholder:font-medium placeholder:text-white/60 focus:bg-white/20 focus:ring-2 focus:ring-white/50"
          />
        </div>
      </AppTopBand>

      <AppSheet className="space-y-5">
        {term ? (
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4">
            {found.length ? (
              <StaggerList className="grid grid-cols-4 gap-x-2 gap-y-4">{found.map(tile)}</StaggerList>
            ) : (
              <p className="py-6 text-center text-sm font-semibold text-slate-400">
                {tr('Fitur “{q}” tidak ditemukan.', { q: q.trim() })}
              </p>
            )}
          </section>
        ) : (
          groups.map((g) => (
            <FadeIn key={g.id}>
              <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 pb-5">
                <div className="mb-4 px-1">
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">{tr(g.label)}</h2>
                  <p className="fs-11 font-medium text-slate-400">{tr(g.sub)}</p>
                </div>
                <StaggerList className="grid grid-cols-4 gap-x-2 gap-y-4">{g.items.map(tile)}</StaggerList>
              </section>
            </FadeIn>
          ))
        )}

        <Link
          href="/app/profile"
          onClick={lightTap}
          className="flex items-center gap-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 px-4 py-3.5"
        >
          <span className="app-ikon w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center">
            <UserCircle size={20} />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-bold text-slate-900 dark:text-white">{tr('Profil & Pengaturan')}</span>
            <span className="block fs-11 text-slate-400">{tr('Tema, akun, keluar')}</span>
          </span>
          <ChevronRight size={18} className="text-slate-300" />
        </Link>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          <Link
            href={aplikasiAsli ? '/input-cepat' : '/input-cepat?install=1'}
            onClick={lightTap}
            className="flex items-center gap-3 px-4 py-3.5 active:bg-slate-50 dark:active:bg-slate-800"
          >
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center">
              <Zap size={18} fill="currentColor" />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-bold text-slate-900 dark:text-white">{aplikasiAsli ? tr('Input Cepat') : tr('Pasang Input Cepat')}</span>
              <span className="block fs-11 text-slate-400">{aplikasiAsli ? tr('Catat kilat lewat ketik, suara, atau foto') : tr('Catat kilat dari layar utama HP')}</span>
            </span>
            <ChevronRight size={18} className="text-slate-300" />
          </Link>
          <Link
            href="/app/saran"
            onClick={lightTap}
            className="flex items-center gap-3 px-4 py-3.5 active:bg-slate-50 dark:active:bg-slate-800"
          >
            <span className="app-ikon w-10 h-10 rounded-xl bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-500/10 dark:text-fuchsia-400 flex items-center justify-center">
              <MessageSquareHeart size={19} />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-bold text-slate-900 dark:text-white">{tr('Saran & Kritik')}</span>
              <span className="block fs-11 text-slate-400">{tr('Bantu kami bikin Leosiqra lebih baik')}</span>
            </span>
            <ChevronRight size={18} className="text-slate-300" />
          </Link>
          <button
            type="button"
            onClick={() => {
              lightTap();
              window.dispatchEvent(new Event(START_APP_TOUR_EVENT));
            }}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-slate-50 dark:active:bg-slate-800"
          >
            <span className="app-ikon w-10 h-10 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400 flex items-center justify-center">
              <PlayCircle size={19} />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-bold text-slate-900 dark:text-white">{tr('Putar tur aplikasi')}</span>
              <span className="block fs-11 text-slate-400">{tr('Lihat lagi cara pakai tiap fitur')}</span>
            </span>
            <ChevronRight size={18} className="text-slate-300" />
          </button>
        </div>

        <section>
          <div className="flex items-baseline justify-between px-1 mb-2">
            <h2 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {tr('Fitur lengkap')}
            </h2>
            <span className="fs-10 font-bold text-slate-400">{tr('dibuka di versi web')}</span>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {WEB_FEATURES.map(({ label, desc, href, icon: Icon, color }) => (
              <a
                key={href}
                href={href}
                onClick={lightTap}
                className="flex items-center gap-3 px-4 py-3 active:bg-slate-50 dark:active:bg-slate-800"
              >
                <span className={`app-ikon w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
                  <Icon size={17} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold text-slate-900 dark:text-white truncate">{tr(label)}</span>
                  {desc && <span className="block fs-11 text-slate-400 truncate">{tr(desc)}</span>}
                </span>
                <ExternalLink size={14} className="text-slate-300 shrink-0" />
              </a>
            ))}
          </div>
          <p className="fs-11 text-slate-400 mt-2 px-1">
            {tr('Fitur-fitur ini sedang dipindahkan ke tampilan aplikasi.')}
          </p>
        </section>
      </AppSheet>
    </div>
  );
}

'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  History,
  LayoutGrid,
  Tags,
  Users,
  LifeBuoy,
  Settings,
  ShieldCheck,
  FileText,
  Bot,
  LogOut,
  Check,
  Minus,
  PenLine,
  MessageCircle,
  Target,
  Repeat,
  Coins,
  CalendarRange,
  PlusCircle,
  Calculator,
  Bell,
  Zap,
  Lightbulb,
  Mail,
  BookOpen,
  Smartphone,
  RotateCcw,
  UploadCloud,
  Inbox,
  Gift,
  Hash,
  NotebookText,
  BellRing,
  FileSpreadsheet,
  Nfc,
  AlarmClock,
  PawPrint,
  Palette,
  Brain,
  Mic,
  Activity,
  Search,
} from 'lucide-react';
import { cn, formatIDR } from '@/lib/utils';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { getMemberPaymentInfo, type ProPackage } from '@/lib/services/adminService';
import { LeoMascot } from '@/components/mascot/LeoMascot';
import { useModal } from '@/context/ModalContext';
import { KategoriSection, MataUangView } from '@/components/settings/CategoryBudgetViews';
import { ProfileEditView } from '@/components/settings/ProfileEditView';
import { AccountSection, CloudSyncSection, AttachmentPrefSection } from '@/components/settings/AccountSettingsViews';
import { CoinSection, CoinProfileRows } from '@/components/settings/CoinViews';
import { AppsSection } from '@/components/settings/ConnectedApps';
import { UserAvatar, type AvatarConfig } from '@/components/profile/LeoAvatar';
import { useVersiPlatform } from '@/lib/useVersiPlatform';
import { ApkUpdateCard } from '@/components/install/ApkUpdatePrompt';
import { LeoCoin } from '@/components/coin/LeoCoin';
import { FeaturesView } from '@/components/settings/FeaturesView';
import { RecurringView } from './RecurringView';
import { BudgetPeriodView } from './BudgetPeriodView';
import { TagsView } from './TagsView';
import { CaraCatatView, KeyboardNominalView } from './RecordingViews';
import { ShortcutsView } from './ShortcutsView';
import { NotificationReaderView } from './NotificationReaderView';
import { ImportMutasi } from '@/components/impor/ImportMutasi';
import { EmoneyScanner } from '@/components/emoney/EmoneyScanner';
import { CsvView } from './CsvView';
import { RemindersView } from './RemindersView';
import { AppearanceView, THEME_LABEL } from './AppearanceView';
import { TEXT_SIZE_LABEL, useTextSize } from '@/lib/textSize';
import { PermissionsView, AssistantMemoryView } from './PrivacyViews';
import { analyticsEnabled, setAnalyticsEnabled } from '@/lib/analyticsPref';
import { useTheme } from '@/context/ThemeContext';
import { useLeoPrefs } from '@/lib/useLeoPrefs';
import { currentSeason, SEASON_INFO } from '@/lib/season';
import { useRecordingPrefs } from '@/lib/useRecordingPrefs';
import { useTags } from '@/lib/useTags';
import { useBudgetStartDay } from '@/lib/useBudgetStartDay';
import { TargetView } from '@/components/settings/TargetView';
import { useFeatures } from '@/lib/useFeatures';
import { useTema } from '@/lib/tema';
import { TemaStrip } from './TemaPicker';

// Panel Pengaturan (dibuka dari ikon roda gigi / profil di menu samping,
// atau avatar di header HP). Tiga tampilan: menu utama, Profil, dan Paket
// (Gratis vs PRO). Isinya hanya fitur yang benar-benar ada. Kontak,
// keamanan, notifikasi, MCP & reset data ada di AccountSettingsViews.

export interface PanelUser {
  id: string;
  name: string;
  email: string;
  plan: 'FREE' | 'PRO';
  status: 'AKTIF' | 'NONAKTIF' | 'GUEST' | 'PENDING';
  photoURL?: string | null;
  expiredAt?: string | null;
  memberSince?: string | null;
  avatar?: AvatarConfig | null;
}

export type View =
  | 'menu'
  | 'profil'
  | 'paket'
  | 'bantuan'
  | 'umum'
  | 'privasi'
  | 'legal'
  | 'kategori'
  | 'kategori-detail'
  | 'kategori-baru'
  | 'mata-uang'
  | 'ubah-profil'
  | 'kontak'
  | 'notifikasi'
  | 'ai'
  | 'lainnya'
  | 'referral'
  | 'koin'
  | 'koin-riwayat'
  | 'kawanan'
  | 'app-mcp'
  | 'app-sheets'
  | 'app-calendar'
  | 'app-gmail'
  | 'app-gcal'
  | 'fitur'
  | 'target'
  | 'rutin'
  | 'periode'
  | 'tag'
  | 'cara-catat'
  | 'keyboard'
  | 'shortcut'
  | 'notif-reader'
  | 'impor'
  | 'emoney'
  | 'csv'
  | 'pengingat'
  | 'tema'
  | 'izin'
  | 'ingatan';
const PARENT: Partial<Record<View, View>> = {
  fitur: 'menu',
  target: 'umum',
  rutin: 'umum',
  periode: 'umum',
  tag: 'umum',
  'cara-catat': 'umum',
  keyboard: 'umum',
  shortcut: 'umum',
  'notif-reader': 'umum',
  impor: 'umum',
  emoney: 'umum',
  csv: 'umum',
  pengingat: 'umum',
  tema: 'umum',
  izin: 'privasi',
  ingatan: 'privasi',
  'ubah-profil': 'profil',
  'kategori-detail': 'kategori',
  'kategori-baru': 'kategori',
  'mata-uang': 'umum',
  kontak: 'profil',
  notifikasi: 'umum',
  referral: 'menu',
  koin: 'menu',
  'koin-riwayat': 'referral',
  kawanan: 'referral',
  'app-mcp': 'ai',
  'app-sheets': 'ai',
  'app-calendar': 'ai',
  'app-gmail': 'ai',
  'app-gcal': 'ai',
};

// Layar lebar (tablet mendatar, laptop): panel jadi dua kolom — menu kiri, isi kanan.
const WIDE_QUERY = '(min-width: 1024px)';
const subscribeWide = (cb: () => void) => {
  const mql = window.matchMedia(WIDE_QUERY);
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
};
const useWide = () =>
  useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => false,
  );

const STATUS_LABEL: Record<PanelUser['status'], string> = {
  AKTIF: 'Aktif',
  PENDING: 'Menunggu verifikasi',
  GUEST: 'Tamu (akses terbatas)',
  NONAKTIF: 'Nonaktif',
};

const daysSince = (iso?: string | null) => {
  if (!iso) return null;
  const t = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z').getTime();
  return Number.isFinite(t) ? Math.max(1, Math.floor((Date.now() - t) / 86400e3) + 1) : null;
};
const monthYear = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z');
  return Number.isNaN(d.getTime())
    ? '—'
    : new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' }).format(d);
};
const dateLong = (iso?: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
};

const Avatar = ({ user, size = 56 }: { user: PanelUser | null; size?: number }) => (
  <UserAvatar avatar={user?.avatar} photoURL={user?.photoURL} name={user?.name} size={size} />
);

const Row = ({
  icon: Icon,
  title,
  desc,
  href,
  onClick,
  value,
  tint,
  badge,
  lead,
  active,
}: {
  active?: boolean;
  icon?: React.ElementType;
  title: string;
  desc?: string;
  href?: string;
  onClick?: () => void;
  value?: string;
  tint?: string;
  badge?: number;
  lead?: React.ReactNode;
}) => {
  const inner = (
    <>
      {lead ??
        (Icon &&
          (tint ? (
            <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]', tint)}>
              <Icon size={19} strokeWidth={1.9} />
            </span>
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-white text-slate-600 ring-1 ring-slate-200/80">
              <Icon size={19} strokeWidth={1.9} />
            </span>
          )))}
      <span className="min-w-0 flex-1">
        <span className="block fs-16 font-semibold text-slate-900">{title}</span>
        {desc && <span className="block truncate fs-13 text-slate-500">{desc}</span>}
      </span>
      {value && <span className="shrink-0 fs-14 text-slate-500">{value}</span>}
      {badge ? (
        <span className="shrink-0 rounded-full bg-rose-500 px-2 py-0.5 fs-12 font-bold text-white">
          {badge > 99 ? '99+' : badge}
        </span>
      ) : null}
      {(href || onClick) && <ChevronRight size={18} className="shrink-0 text-slate-400" />}
    </>
  );
  const cls = cn(
    'flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors',
    active ? 'bg-indigo-50 shadow-[inset_3px_0_0_var(--color-indigo-500)]' : 'hover:bg-slate-100/70',
  );
  if (href)
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls}>
        {inner}
      </button>
    );
  return <div className={cls}>{inner}</div>;
};

// Baris dengan sakelar (tanpa pindah tampilan).
const ToggleRow = ({
  icon: Icon,
  title,
  desc,
  on,
  onChange,
}: {
  icon: React.ElementType;
  title: string;
  desc?: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    onClick={() => onChange(!on)}
    className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-slate-100/70"
  >
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-white text-slate-600 ring-1 ring-slate-200/80">
      <Icon size={19} strokeWidth={1.9} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block fs-16 font-semibold text-slate-900">{title}</span>
      {desc && <span className="block fs-13 leading-snug text-slate-500">{desc}</span>}
    </span>
    <span
      className={cn(
        'relative h-7 w-12 shrink-0 rounded-full transition-colors',
        on ? 'bg-emerald-500' : 'bg-slate-300',
      )}
    >
      <span
        className={cn(
          'absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform',
          on && 'translate-x-5',
        )}
      />
    </span>
  </button>
);

const Group = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div
    className={cn(
      'divide-y divide-slate-200/60 overflow-hidden rounded-[22px] bg-slate-50 ring-1 ring-slate-200/50',
      className,
    )}
  >
    {children}
  </div>
);

const Tile = ({
  icon: Icon,
  title,
  desc,
  href,
  onClick,
  tint = 'bg-white text-slate-600 ring-1 ring-slate-200/80',
  active,
}: {
  active?: boolean;
  icon: React.ElementType;
  title: string;
  desc?: string;
  href?: string;
  onClick?: () => void;
  tint?: string;
}) => {
  const inner = (
    <>
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]', tint)}>
        <Icon size={19} strokeWidth={1.9} />
      </span>
      <span className="min-w-0">
        <span className="block truncate fs-15 font-semibold text-slate-900">{title}</span>
        {desc && <span className="block truncate fs-13 text-slate-500">{desc}</span>}
      </span>
    </>
  );
  const cls = cn(
    'flex items-center gap-3 rounded-[22px] px-3.5 py-3.5 text-left transition active:scale-[0.98]',
    active ? 'bg-indigo-50 ring-2 ring-indigo-400' : 'bg-slate-50 ring-1 ring-slate-200/50 hover:bg-slate-100',
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
};

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="px-1 pt-2 fs-12 font-bold uppercase tracking-wider text-slate-400">{children}</p>
);

// Ikon aplikasi bertumpuk di baris "Aplikasi terhubung".
const AppStack = () => (
  <span className="flex shrink-0 -space-x-2">
    {[
      [Mail, 'bg-rose-100 text-rose-600'],
      [Hash, 'bg-violet-100 text-violet-600'],
      [NotebookText, 'bg-slate-200 text-slate-800'],
    ].map(([I, cls], i) => {
      const Icon = I as React.ElementType;
      return (
        <span
          key={i}
          className={cn('flex h-8 w-8 items-center justify-center rounded-full ring-2 ring-slate-50', cls as string)}
        >
          <Icon size={14} strokeWidth={2} />
        </span>
      );
    })}
  </span>
);

// Perbandingan paket — hanya pembeda yang memang diterapkan di server
// (batas Dompet Bersama & izin mencatat lewat AI luar/MCP).
const PLAN_TABLE: { section: string; rows: { label: string; free: string | boolean; pro: string | boolean }[] }[] = [
  {
    section: 'Sehari-hari',
    rows: [
      { label: 'Catat, budget & laporan', free: true, pro: true },
      { label: 'Tanya AI Leosiqra', free: true, pro: true },
      { label: 'Scan struk & input suara', free: true, pro: true },
      { label: 'Kartu kredit, investasi & pajak', free: true, pro: true },
    ],
  },
  {
    section: 'Dompet Bersama',
    rows: [
      { label: 'Jumlah dompet', free: '1', pro: '5' },
      { label: 'Anggota per dompet', free: 'Hingga 3 orang', pro: 'Hingga 10 orang' },
    ],
  },
  {
    section: 'Hubungkan ke AI (Claude, ChatGPT)',
    rows: [
      { label: 'Baca data keuangan', free: true, pro: true },
      { label: 'Usahaku lewat AI (usaha, katalog, kasir)', free: true, pro: true },
      { label: 'Mencatat transaksi & budget lewat AI', free: false, pro: true },
    ],
  },
];

function PaketView({ user, onClose }: { user: PanelUser | null; onClose: () => void }) {
  const isPro = user?.plan === 'PRO';
  const [tab, setTab] = useState<'FREE' | 'PRO'>(isPro ? 'PRO' : 'PRO');
  const [packages, setPackages] = useState<ProPackage[] | null>(null);

  useEffect(() => {
    getMemberPaymentInfo()
      .then((s) => setPackages(s?.proPackages ?? []))
      .catch(() => setPackages([]));
  }, []);

  const cheapestMonthly = useMemo(() => {
    const list = (packages ?? []).filter((p) => p.price > 0 && p.durationMonths > 0);
    if (!list.length) return null;
    return Math.min(...list.map((p) => p.price / p.durationMonths));
  }, [packages]);
  const pro = tab === 'PRO';
  const leo = useLeoPrefs();
  const season = currentSeason();
  const current = (tab === 'PRO') === isPro;
  const expiry = dateLong(user?.expiredAt);

  return (
    <div className="relative">
      <div className="sticky top-0 z-10 flex justify-center bg-white/95 pb-3 pt-1">
        <div className="flex rounded-full bg-slate-100 p-1">
          {(['FREE', 'PRO'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                'rounded-full px-6 py-2 fs-15 font-semibold transition-colors',
                tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500',
              )}
            >
              {t === 'FREE' ? 'Gratis' : 'PRO'}
            </button>
          ))}
        </div>
      </div>

      <div className="relative -mx-6 flex flex-col items-center px-6 pb-2 pt-2 text-center">
        <span
          aria-hidden
          className={cn(
            'absolute inset-x-10 top-0 h-56 rounded-full blur-3xl',
            pro ? 'bg-violet-200/60' : 'bg-indigo-100/70',
          )}
        />
        <div className="relative">
          {leo.showMascot && (
            <LeoMascot mood={pro ? 'happy' : 'idle'} size={140} season={leo.seasonal ? season : null} />
          )}
        </div>
        <p className="relative mt-1 flex items-center gap-1.5 fs-15 font-semibold text-slate-500">
          {pro ? <Sparkles size={15} className="text-violet-500" /> : null}
          {pro ? 'PRO' : 'Gratis'}
        </p>
        <h3 className="relative mt-1 fsh-26 font-extrabold leading-tight tracking-tight text-slate-900">
          {pro ? (
            <>
              Dompet bersama lebih lega,
              <br />
              AI bisa ikut mencatat
            </>
          ) : (
            <>
              Semua inti Leosiqra,
              <br />
              gratis
            </>
          )}
        </h3>
        <p className="relative mt-1 fs-15 text-slate-500">
          {current
            ? isPro && expiry
              ? `Paketmu sekarang · aktif sampai ${expiry}`
              : 'Paketmu sekarang'
            : pro
              ? cheapestMonthly
                ? `Mulai ${formatIDR(Math.round(cheapestMonthly))} per bulan`
                : 'Lihat pilihan paket di bawah'
              : 'Tanpa biaya'}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 divide-x divide-slate-200 rounded-[20px] bg-slate-50 py-4 text-center">
        <div className="px-2">
          <p className="fs-18 font-bold text-slate-900">{pro ? '5' : '1'}</p>
          <p className="fs-12 text-slate-500">Dompet bersama</p>
        </div>
        <div className="px-2">
          <p className="fs-18 font-bold text-slate-900">{pro ? '10' : '3'}</p>
          <p className="fs-12 text-slate-500">Anggota/dompet</p>
        </div>
        <div className="px-2">
          <p className="fs-18 font-bold text-slate-900">{pro ? 'Baca + catat' : 'Baca'}</p>
          <p className="fs-12 text-slate-500">Lewat AI luar</p>
        </div>
      </div>

      <div className="mt-4 divide-y divide-slate-100 rounded-[22px] bg-white shadow-[0_10px_30px_-18px_rgba(15,23,42,0.35)] ring-1 ring-slate-100">
        {(pro
          ? [
              { icon: Users, t: 'Dompet Bersama lebih banyak', d: 'Sampai 5 dompet, masing-masing 10 orang' },
              { icon: Bot, t: 'AI luar bisa mencatat', d: 'Claude/ChatGPT boleh menambah transaksi lewat MCP' },
              { icon: Sparkles, t: 'Dukung pengembangan Leosiqra', d: 'Semua fitur Gratis tetap termasuk' },
            ]
          : [
              { icon: PenLine, t: 'Catat dengan cara apa pun', d: 'Ketik, bicara, atau foto struk' },
              { icon: MessageCircle, t: 'Tanya AI Leosiqra', d: 'Tanya apa saja soal uangmu' },
              { icon: Users, t: 'Satu Dompet Bersama', d: 'Bareng sampai 3 orang' },
            ]
        ).map((r) => (
          <div key={r.t} className="flex items-center gap-4 px-5 py-4 text-left">
            <span className="min-w-0 flex-1">
              <span className="block fs-16 font-medium text-slate-900">{r.t}</span>
              <span className="block fs-13 text-slate-500">{r.d}</span>
            </span>
            <span
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
                pro ? 'bg-gradient-to-br from-indigo-500 to-violet-500 text-white' : 'bg-slate-100 text-slate-600',
              )}
            >
              <r.icon size={19} />
            </span>
          </div>
        ))}
      </div>

      {PLAN_TABLE.map((g) => (
        <div key={g.section} className="mt-4 rounded-[22px] bg-slate-50 px-5 py-2 text-left">
          <p className="border-b border-slate-200/70 py-2.5 fs-14 text-slate-500">{g.section}</p>
          {g.rows.map((r) => {
            const v = pro ? r.pro : r.free;
            return (
              <div key={r.label} className="flex items-center justify-between gap-3 py-3">
                <span className={cn('fs-15', v === false ? 'text-slate-400' : 'text-slate-900')}>{r.label}</span>
                {v === true ? (
                  <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1 fs-13 text-slate-600">
                    <Check size={14} className="text-emerald-600" /> Termasuk
                  </span>
                ) : v === false ? (
                  <span className="flex items-center gap-1 fs-13 text-slate-400">
                    <Minus size={14} /> Tidak termasuk
                  </span>
                ) : (
                  <span className="rounded-full bg-white px-3 py-1 fs-13 text-slate-600">{v}</span>
                )}
              </div>
            );
          })}
        </div>
      ))}

      {pro && (
        <div className="mt-4 rounded-[22px] bg-slate-50 px-5 py-2 text-left">
          <p className="border-b border-slate-200/70 py-2.5 fs-14 text-slate-500">Harga</p>
          {packages === null ? (
            <p className="py-3 fs-14 text-slate-400">Memuat…</p>
          ) : packages.length === 0 ? (
            <p className="py-3 fs-14 text-slate-500">Hubungi admin untuk harga terbaru.</p>
          ) : (
            packages.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                <span className="fs-15 text-slate-900">
                  {p.name}
                  {p.isPopular && (
                    <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 fs-11 font-semibold text-violet-700">
                      Populer
                    </span>
                  )}
                </span>
                <span className="rounded-full bg-white px-3 py-1 fs-13 text-slate-600">{formatIDR(p.price)}</span>
              </div>
            ))
          )}
        </div>
      )}

      <p className="mt-4 px-2 text-center fs-13 leading-relaxed text-slate-500">
        Pembayaran lewat transfer, lalu diaktifkan admin (maks. 1×24 jam). Kalau masa PRO berakhir, akun kembali ke
        Gratis — datamu tetap aman.
      </p>

      <div className="sticky bottom-0 -mx-6 mt-4 flex justify-center bg-gradient-to-t from-white via-white to-white/0 px-6 pb-1 pt-6">
        {pro && !isPro ? (
          <Link
            href="/contact"
            onClick={onClose}
            className="rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-3.5 fs-16 font-bold text-white shadow-[0_12px_24px_-12px_rgba(79,70,229,0.8)]"
          >
            Pilih paket & bayar
          </Link>
        ) : pro && isPro ? (
          <Link
            href="/contact"
            onClick={onClose}
            className="rounded-full bg-slate-900 px-8 py-3.5 fs-16 font-bold text-white"
          >
            Perpanjang PRO
          </Link>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-900 px-8 py-3.5 fs-16 font-bold text-white"
          >
            {isPro ? 'Tutup' : 'Lanjut dengan Gratis'}
          </button>
        )}
      </div>
    </div>
  );
}

export function SettingsPanel({
  open,
  onClose,
  initialView = 'menu',
}: {
  open: boolean;
  onClose: () => void;
  initialView?: View;
}) {
  const router = useRouter();
  const versi = useVersiPlatform();
  // Riwayat tampilan: "Kembali" membuka tampilan sebelumnya (bukan induk
  // tetap). Pindah ke tampilan yang sudah ada di riwayat (mis. sesudah
  // simpan) memotong riwayat sampai sana, supaya tidak berputar.
  const [stack, setStack] = useState<View[]>([initialView]);
  const view = stack[stack.length - 1];
  // Wadah gulir dipakai bersama semua tampilan. Posisi gulir disimpan per
  // tampilan: masuk ke sub-menu mulai dari atas, kembali ke menu sebelumnya
  // memulihkan posisi terakhirnya (tidak loncat ke atas).
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollPos = useRef<Partial<Record<View, number>>>({});
  const setView = (next: View) => {
    if (next !== view) scrollPos.current[view] = scrollRef.current?.scrollTop ?? 0;
    setStack((s) => {
      const i = s.indexOf(next);
      return i >= 0 ? s.slice(0, i + 1) : [...s, next];
    });
  };
  const back = () => {
    // Tampilan yang ditinggalkan dibuka dari atas lagi lain kali.
    delete scrollPos.current[view];
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : [PARENT[s[0]] ?? 'menu']));
  };
  // Dua kolom: menu selalu di kiri; kolom kanan = riwayat tanpa 'menu'
  // (kosong → Profil). Pilihan dari menu kiri memulai riwayat baru.
  const wide = useWide();
  const rightStack = stack.filter((v) => v !== 'menu');
  const shown: View = rightStack.length ? rightStack[rightStack.length - 1] : 'profil';
  const rightTop: View = rightStack[0] ?? 'profil';
  const nav = (next: View) => {
    if (!wide) return setView(next);
    scrollPos.current = {};
    setStack(['menu', next]);
  };
  const act = (v: View) => wide && rightTop === v;
  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    const top = scrollPos.current[view] ?? 0;
    el?.scrollTo({ top });
    // Isi tampilan bisa muncul sedikit belakangan (data dimuat) — ulangi
    // sekali setelah render berikutnya supaya posisinya tetap tepat.
    if (top) requestAnimationFrame(() => el?.scrollTo({ top }));
  }, [open, view, wide]);
  const [user, setUser] = useState<PanelUser | null>(null);

  const features = useFeatures();
  const { day: budgetStartDay } = useBudgetStartDay();
  const { tags: tagsPref } = useTags();
  const recording = useRecordingPrefs();
  const { theme } = useTheme();
  const { size: textSize } = useTextSize();
  const leo = useLeoPrefs();
  const season = currentSeason();
  const [analyticsOn, setAnalyticsOn] = useState(true);
  useEffect(() => setAnalyticsOn(analyticsEnabled()), []);
  const [editingFeatures, setEditingFeatures] = useState(false);
  // Resep Shortcut yang langsung dibuka saat datang dari Pembaca Notifikasi.
  const [shortcutFocus, setShortcutFocus] = useState<string | null>(null);
  const [coins, setCoins] = useState<number | null>(null);
  const [inboxCount, setInboxCount] = useState(0);
  const { info: temaInfo } = useTema();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    scrollPos.current = {};
    setStack([initialView]);
    setEditingFeatures(false);
    setQuery('');
    cloudflareApi<{ user?: PanelUser | null }>('/api/auth/me')
      .then((r) => setUser(r.user ?? null))
      .catch(() => undefined);
    // Angka kecil di menu; gagal/fitur belum aktif = disembunyikan.
    cloudflareApi<{ balance?: number }>('/api/member/coins')
      .then((r) => setCoins(typeof r.balance === 'number' ? r.balance : null))
      .catch(() => setCoins(null));
    cloudflareApi<{ items?: unknown[] }>('/api/member/inbox')
      .then((r) => setInboxCount(r.items?.length ?? 0))
      .catch(() => setInboxCount(0));
  }, [open, initialView]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const logout = async () => {
    try {
      await cloudflareApi('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/auth/login');
    }
  };

  const days = daysSince(user?.memberSince);
  const isPro = user?.plan === 'PRO';
  const go = (href: string) => () => {
    onClose();
    router.push(href);
  };
  const TITLES: Record<View, string> = {
    menu: 'Pengaturan',
    profil: 'Profil',
    paket: 'Paket',
    bantuan: 'Bantuan',
    umum: 'Preferensi',
    privasi: 'Privasi & keamanan',
    legal: 'Ketentuan & kebijakan',
    kategori: 'Kategori & Anggaran',
    'kategori-detail': 'Kategori',
    'kategori-baru': 'Tambah kategori',
    'mata-uang': 'Mata uang',
    'ubah-profil': 'Ubah profil',
    kontak: 'Kontak',
    notifikasi: 'Notifikasi',
    ai: 'Aplikasi terhubung',
    lainnya: 'Input Cepat & reset data',
    referral: 'Referral',
    koin: 'Leosiqra Coin',
    'koin-riwayat': 'Riwayat LSQ',
    kawanan: 'Kawananmu',
    fitur: 'Fitur',
    target: 'Target',
    rutin: 'Transaksi rutin',
    periode: 'Awal periode anggaran',
    tag: 'Tag',
    'cara-catat': 'Cara catat utama',
    keyboard: 'Keyboard nominal',
    shortcut: 'Shortcut iPhone',
    'notif-reader': 'Pembaca Notifikasi',
    impor: 'Impor mutasi',
    emoney: 'Kartu e-money',
    csv: 'Impor / ekspor CSV',
    pengingat: 'Pengingat',
    tema: 'Tampilan',
    izin: 'Izin',
    ingatan: 'Ingatan asisten',
    'app-mcp': 'Claude & ChatGPT',
    'app-sheets': 'Google Sheets',
    'app-calendar': 'Google Calendar',
    'app-gmail': 'Gmail',
    'app-gcal': 'Google Calendar',
  };
  const { openModal } = useModal();
  const title = TITLES[view];

  // Pencarian di menu utama: judul + kata kunci → tampilan/halaman yang dituju.
  const searchItems: {
    title: string;
    desc?: string;
    keys: string;
    icon: React.ElementType;
    tint: string;
    run: () => void;
  }[] = [
    {
      title: 'Tampilan & Tema',
      desc: 'Tema warna, mode gelap, ukuran teks',
      keys: 'tema warna motif default pink ninja samudra batik angkasa singa kucing anjing astronot gelap dark terang teks huruf font',
      icon: Palette,
      tint: 'bg-indigo-100 text-indigo-600',
      run: () => nav('tema'),
    },
    {
      title: 'Profil',
      desc: 'Nama, foto, avatar',
      keys: 'akun nama foto avatar email',
      icon: PenLine,
      tint: 'bg-sky-100 text-sky-600',
      run: () => nav('profil'),
    },
    {
      title: 'Paket',
      desc: 'Gratis vs PRO',
      keys: 'pro langganan upgrade bayar harga premium',
      icon: Sparkles,
      tint: 'bg-violet-100 text-violet-600',
      run: () => nav('paket'),
    },
    {
      title: 'Leosiqra Coin',
      desc: 'Saldo & riwayat LSQ',
      keys: 'koin coin lsq top up saldo',
      icon: Coins,
      tint: 'bg-amber-100 text-amber-600',
      run: () => nav('koin'),
    },
    {
      title: 'Referral',
      desc: 'Ajak teman',
      keys: 'ajak teman undang kode',
      icon: Gift,
      tint: 'bg-emerald-100 text-emerald-600',
      run: () => nav('referral'),
    },
    {
      title: 'Kategori & Anggaran',
      keys: 'kategori budget anggaran',
      icon: Tags,
      tint: 'bg-emerald-100 text-emerald-600',
      run: () => nav('kategori'),
    },
    {
      title: 'Target',
      desc: 'Tabung otomatis',
      keys: 'target tabungan tujuan',
      icon: Target,
      tint: 'bg-rose-100 text-rose-600',
      run: () => nav('target'),
    },
    {
      title: 'Transaksi rutin',
      keys: 'rutin berulang gaji langganan cicilan otomatis',
      icon: Repeat,
      tint: 'bg-sky-100 text-sky-600',
      run: () => nav('rutin'),
    },
    {
      title: 'Mata uang',
      keys: 'mata uang kurs usd idr valas',
      icon: Coins,
      tint: 'bg-amber-100 text-amber-600',
      run: () => nav('mata-uang'),
    },
    {
      title: 'Awal periode anggaran',
      keys: 'periode tanggal gajian awal bulan',
      icon: CalendarRange,
      tint: 'bg-violet-100 text-violet-600',
      run: () => nav('periode'),
    },
    { title: 'Tag', keys: 'tag label', icon: Hash, tint: 'bg-slate-200 text-slate-700', run: () => nav('tag') },
    {
      title: 'Cara catat utama',
      keys: 'ketik suara foto struk input catat',
      icon: PlusCircle,
      tint: 'bg-indigo-100 text-indigo-600',
      run: () => nav('cara-catat'),
    },
    {
      title: 'Keyboard nominal',
      keys: 'keyboard kalkulator angka nominal',
      icon: Calculator,
      tint: 'bg-slate-200 text-slate-700',
      run: () => nav('keyboard'),
    },
    {
      title: 'Input Cepat & reset data',
      keys: 'input cepat widget layar utama reset hapus data atur ulang',
      icon: Zap,
      tint: 'bg-amber-100 text-amber-600',
      run: () => nav('lainnya'),
    },
    {
      title: 'Shortcut iPhone',
      keys: 'shortcut iphone ios siri',
      icon: Smartphone,
      tint: 'bg-slate-200 text-slate-700',
      run: () => nav('shortcut'),
    },
    {
      title: 'Pembaca Notifikasi',
      keys: 'notifikasi sms email baca otomatis',
      icon: BellRing,
      tint: 'bg-rose-100 text-rose-600',
      run: () => nav('notif-reader'),
    },
    {
      title: 'Impor mutasi',
      keys: 'impor mutasi bank pdf excel tangkapan layar screenshot',
      icon: UploadCloud,
      tint: 'bg-sky-100 text-sky-600',
      run: () => nav('impor'),
    },
    {
      title: 'Impor / ekspor CSV',
      keys: 'csv ekspor unduh export download excel',
      icon: FileSpreadsheet,
      tint: 'bg-emerald-100 text-emerald-600',
      run: () => nav('csv'),
    },
    {
      title: 'Kartu e-money',
      keys: 'emoney e-money nfc flazz brizzi tapcash',
      icon: Nfc,
      tint: 'bg-sky-100 text-sky-600',
      run: () => nav('emoney'),
    },
    {
      title: 'Pengingat',
      keys: 'pengingat tagihan lupa alarm',
      icon: AlarmClock,
      tint: 'bg-amber-100 text-amber-600',
      run: () => nav('pengingat'),
    },
    {
      title: 'Notifikasi',
      keys: 'notifikasi push email ringkasan',
      icon: Bell,
      tint: 'bg-rose-100 text-rose-600',
      run: () => nav('notifikasi'),
    },
    {
      title: 'Privasi & keamanan',
      desc: 'Kata sandi, 2 langkah, perangkat',
      keys: 'privasi keamanan kata sandi password 2fa dua langkah perangkat sesi hapus akun delete account',
      icon: ShieldCheck,
      tint: 'bg-emerald-100 text-emerald-600',
      run: () => nav('privasi'),
    },
    {
      title: 'Izin',
      keys: 'izin kamera mikrofon',
      icon: Mic,
      tint: 'bg-slate-200 text-slate-700',
      run: () => nav('izin'),
    },
    {
      title: 'Ingatan asisten',
      keys: 'ingatan memori asisten ai leo',
      icon: Brain,
      tint: 'bg-violet-100 text-violet-600',
      run: () => nav('ingatan'),
    },
    {
      title: 'Kontak',
      desc: 'HP & alamat',
      keys: 'kontak hp telepon alamat',
      icon: Mail,
      tint: 'bg-sky-100 text-sky-600',
      run: () => nav('kontak'),
    },
    {
      title: 'Fitur',
      keys: 'fitur menu aktifkan sembunyikan',
      icon: LayoutGrid,
      tint: 'bg-indigo-100 text-indigo-600',
      run: () => nav('fitur'),
    },
    {
      title: 'Aplikasi terhubung',
      keys: 'gmail slack google notion claude chatgpt mcp sheets calendar',
      icon: Bot,
      tint: 'bg-violet-100 text-violet-600',
      run: go('/aplikasi'),
    },
    {
      title: 'Bantuan',
      keys: 'bantuan panduan hubungi kami saran usul',
      icon: LifeBuoy,
      tint: 'bg-sky-100 text-sky-600',
      run: () => nav('bantuan'),
    },
    {
      title: 'Pasang di ponsel',
      keys: 'pasang install android iphone apk aplikasi',
      icon: Smartphone,
      tint: 'bg-slate-200 text-slate-700',
      run: go('/install'),
    },
    {
      title: 'Riwayat versi',
      keys: 'versi update baru changelog',
      icon: History,
      tint: 'bg-indigo-100 text-indigo-600',
      run: go('/versi'),
    },
  ];
  const q = query.trim().toLowerCase();
  const searchResults = q
    ? searchItems.filter((it) =>
        q.split(/\s+/).every((w) => `${it.title} ${it.desc ?? ''} ${it.keys}`.toLowerCase().includes(w)),
      )
    : [];

  // Menu kiri di layar lebar: semua kategori kelihatan sekaligus, tanpa gulir panjang.
  const NAV: {
    label: string;
    items: { v?: View; href?: string; icon: React.ElementType; tint: string; t: string; badge?: number }[];
  }[] = [
    {
      label: 'Akun',
      items: [
        { v: 'profil', icon: PenLine, tint: 'bg-sky-100 text-sky-600', t: 'Profil & akun' },
        { v: 'paket', icon: Sparkles, tint: 'bg-violet-100 text-violet-600', t: 'Paket' },
        { v: 'koin', icon: Coins, tint: 'bg-amber-100 text-amber-600', t: 'Leosiqra Coin' },
        { v: 'referral', icon: Gift, tint: 'bg-emerald-100 text-emerald-600', t: 'Referral' },
      ],
    },
    {
      label: 'Tampilan & uang',
      items: [
        {
          v: 'tema',
          icon: Palette,
          tint: 'bg-gradient-to-br from-indigo-500 to-violet-500 text-white',
          t: 'Tema & tampilan',
        },
        { v: 'umum', icon: Settings, tint: 'bg-slate-200 text-slate-700', t: 'Preferensi' },
        { v: 'kategori', icon: Tags, tint: 'bg-emerald-100 text-emerald-600', t: 'Kategori & anggaran' },
        { v: 'pengingat', icon: AlarmClock, tint: 'bg-amber-100 text-amber-600', t: 'Pengingat' },
        { v: 'notifikasi', icon: Bell, tint: 'bg-rose-100 text-rose-600', t: 'Notifikasi' },
      ],
    },
    {
      label: 'Catat otomatis',
      items: [
        { v: 'impor', icon: UploadCloud, tint: 'bg-sky-100 text-sky-600', t: 'Impor' },
        { v: 'lainnya', icon: Zap, tint: 'bg-amber-100 text-amber-600', t: 'Input Cepat' },
        {
          href: '/kotak-masuk',
          icon: Inbox,
          tint: 'bg-rose-100 text-rose-600',
          t: 'Kotak Masuk',
          badge: inboxCount,
        },
        { href: '/aplikasi', icon: Bot, tint: 'bg-violet-100 text-violet-600', t: 'Aplikasi terhubung' },
      ],
    },
    {
      label: 'Lainnya',
      items: [
        { v: 'fitur', icon: LayoutGrid, tint: 'bg-indigo-100 text-indigo-600', t: 'Fitur' },
        { v: 'privasi', icon: ShieldCheck, tint: 'bg-emerald-100 text-emerald-600', t: 'Privasi & keamanan' },
        { v: 'bantuan', icon: LifeBuoy, tint: 'bg-sky-100 text-sky-600', t: 'Bantuan' },
        { v: 'legal', icon: FileText, tint: 'bg-slate-200 text-slate-600', t: 'Ketentuan & kebijakan' },
        { href: '/versi', icon: History, tint: 'bg-indigo-100 text-indigo-600', t: 'Riwayat versi' },
      ],
    },
  ];
  const navItem = (it: (typeof NAV)[number]['items'][number]) => {
    const on = !!it.v && act(it.v);
    return (
      <button
        key={it.t}
        type="button"
        onClick={() => {
          if (it.v === 'fitur') setEditingFeatures(false);
          if (it.v) nav(it.v);
          else if (it.href) go(it.href)();
        }}
        aria-current={on ? 'page' : undefined}
        className={cn(
          'flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-left transition-colors',
          on ? 'bg-white shadow-sm ring-1 ring-slate-200' : 'hover:bg-white/70',
        )}
      >
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]', it.tint)}>
          <it.icon size={16} strokeWidth={2} />
        </span>
        <span
          className={cn(
            'min-w-0 flex-1 truncate fs-14.5',
            on ? 'font-bold text-slate-900' : 'font-medium text-slate-700',
          )}
        >
          {it.t}
        </span>
        {it.badge ? (
          <span className="shrink-0 rounded-full bg-rose-500 px-1.5 py-0.5 fs-11 font-bold text-white">
            {it.badge > 99 ? '99+' : it.badge}
          </span>
        ) : null}
      </button>
    );
  };
  const wideNav = (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => nav('profil')}
        className="relative flex w-full items-center gap-3 overflow-hidden rounded-[20px] bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 px-4 py-3.5 text-left text-white shadow-[0_14px_30px_-18px_rgba(15,23,42,0.6)]"
      >
        <span aria-hidden className="tema-pola-overlay pointer-events-none absolute inset-0 opacity-90" />
        <span className="relative flex shrink-0 rounded-full bg-white/25 p-0.5">
          <Avatar user={user} size={44} />
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="block truncate fs-16 font-bold">{user?.name ?? 'Memuat…'}</span>
          <span className="block truncate fs-12 text-white/75">
            {temaInfo.emoji} {temaInfo.nama} · {coins === null ? '—' : `${coins.toLocaleString('id-ID')} LSQ`}
          </span>
        </span>
        <span
          className={cn(
            'relative shrink-0 rounded-full px-2.5 py-0.5 fs-11 font-bold',
            isPro ? 'bg-amber-300 text-[#451a03]' : 'bg-white/20 text-white',
          )}
        >
          {isPro ? 'PRO' : 'Gratis'}
        </span>
      </button>
      <label className="flex items-center gap-2.5 rounded-[14px] bg-white px-3 py-2.5 ring-1 ring-slate-200 transition focus-within:ring-indigo-300">
        <Search size={16} className="shrink-0 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari pengaturan…"
          className="min-w-0 flex-1 bg-transparent fs-14 text-slate-900 outline-none placeholder:text-slate-400"
          aria-label="Cari pengaturan"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Hapus pencarian" className="text-slate-400">
            <X size={15} />
          </button>
        )}
      </label>
      {q ? (
        searchResults.length ? (
          <div className="space-y-0.5">
            {searchResults.map((it) => (
              <button
                key={it.title}
                type="button"
                onClick={() => {
                  setQuery('');
                  it.run();
                }}
                className="flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-left hover:bg-white/70"
              >
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]', it.tint)}>
                  <it.icon size={16} strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate fs-14.5 font-medium text-slate-800">{it.title}</span>
                  {it.desc && <span className="block truncate fs-12 text-slate-500">{it.desc}</span>}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="px-2 py-4 fs-13 text-slate-500">Tidak ketemu “{query.trim()}”.</p>
        )
      ) : (
        NAV.map((g) => (
          <div key={g.label}>
            <p className="px-2.5 pb-1 fs-11 font-bold uppercase tracking-wider text-slate-400">{g.label}</p>
            <div className="space-y-0.5">{g.items.map((it) => navItem(it))}</div>
          </div>
        ))
      )}
      <button
        type="button"
        onClick={logout}
        className="flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-left fs-14.5 font-semibold text-rose-600 hover:bg-rose-50"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-rose-100">
          <LogOut size={16} />
        </span>
        Keluar
      </button>
    </div>
  );

  const renderBody = (view: View) => (
    <>
      {view === 'menu' && (
        <div className="space-y-4">
          {/* Kartu profil — warna & motif ikut Tema aktif. */}
          <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 text-white shadow-[0_18px_40px_-20px_rgba(15,23,42,0.6)]">
            <span aria-hidden className="tema-pola-overlay pointer-events-none absolute inset-0 opacity-90" />
            <span
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-white/10"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-16 -left-8 h-36 w-36 rounded-full bg-white/10"
            />
            <button
              type="button"
              onClick={() => nav('profil')}
              className="relative flex w-full items-center gap-4 px-5 pb-4 pt-5 text-left"
            >
              <span className="flex shrink-0 items-center justify-center rounded-full bg-white/25 p-1 ring-2 ring-white/30">
                <Avatar user={user} size={60} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate fs-19 font-bold">{user?.name ?? 'Memuat…'}</span>
                <span className="block truncate fs-13 text-white/75">
                  {days ? `Bersama Leosiqra ${days} hari` : (user?.email ?? '')}
                </span>
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 fs-11 font-semibold text-white/90">
                  {temaInfo.emoji} Tema {temaInfo.nama}
                </span>
              </span>
              <span
                className={cn(
                  'shrink-0 rounded-full px-3 py-1 fs-12 font-bold',
                  isPro ? 'bg-amber-300 text-[#451a03]' : 'bg-white/20 text-white',
                )}
              >
                {isPro ? 'PRO' : 'Gratis'}
              </span>
            </button>
            <div className="relative grid grid-cols-3 gap-2 px-3 pb-3">
              {[
                {
                  k: 'paket',
                  art: <Sparkles size={17} />,
                  t: 'Paket',
                  v: isPro ? 'PRO' : 'Gratis',
                  on: () => nav('paket'),
                },
                {
                  k: 'referral',
                  art: <Gift size={17} />,
                  t: 'Referral',
                  v: 'Ajak teman',
                  on: () => nav('referral'),
                },
                {
                  k: 'koin',
                  art: <LeoCoin size={20} />,
                  t: 'Leosiqra Coin',
                  v: coins === null ? '—' : `${coins.toLocaleString('id-ID')} LSQ`,
                  on: () => nav('koin'),
                },
              ].map((s) => (
                <button
                  key={s.k}
                  type="button"
                  onClick={s.on}
                  className="flex min-w-0 flex-col items-start gap-1 rounded-[16px] bg-white/15 px-3 py-2.5 text-left backdrop-blur-sm transition hover:bg-white/25"
                >
                  <span className="flex h-7 items-center text-white">{s.art}</span>
                  <span className="block w-full truncate fs-11 text-white/75">{s.t}</span>
                  <span className="block w-full truncate fs-14 font-bold">{s.v}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Cari pengaturan */}
          <label className="flex items-center gap-3 rounded-[18px] bg-slate-100 px-4 py-3 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-indigo-300">
            <Search size={18} className="shrink-0 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari pengaturan… (mis. tema, kata sandi, CSV)"
              className="min-w-0 flex-1 bg-transparent fs-15 text-slate-900 outline-none placeholder:text-slate-400"
              aria-label="Cari pengaturan"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-300/70 text-white"
              >
                <X size={13} strokeWidth={3} />
              </button>
            )}
          </label>

          {query.trim() ? (
            searchResults.length ? (
              <Group>
                {searchResults.map((it) => (
                  <Row key={it.title} icon={it.icon} tint={it.tint} title={it.title} desc={it.desc} onClick={it.run} />
                ))}
              </Group>
            ) : (
              <div className="rounded-[22px] bg-slate-50 px-5 py-8 text-center">
                <p className="fs-15 font-semibold text-slate-700">Tidak ketemu “{query.trim()}”</p>
                <p className="mt-1 fs-13 text-slate-500">Coba kata lain, atau tanya lewat Bantuan.</p>
              </div>
            )
          ) : (
            <>
              {/* Tema — langsung bisa dipilih dari sini. */}
              <div className="rounded-[22px] bg-slate-50 px-4 pb-3 pt-3.5 ring-1 ring-slate-200/50">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
                      <Palette size={17} />
                    </span>
                    <span>
                      <span className="block fs-15 font-bold text-slate-900">Tema</span>
                      <span className="block fs-12 text-slate-500">Berlaku di semua halaman</span>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => nav('tema')}
                    className="rounded-full bg-white px-3 py-1.5 fs-12.5 font-semibold text-indigo-600 ring-1 ring-slate-200 hover:bg-indigo-50"
                  >
                    Tampilan
                  </button>
                </div>
                <TemaStrip className="mt-3" />
              </div>

              <SectionLabel>Catat otomatis</SectionLabel>
              <Group>
                <Row
                  lead={<AppStack />}
                  title="Aplikasi terhubung"
                  desc="Gmail, Slack, Google, Notion, Claude & ChatGPT"
                  onClick={go('/aplikasi')}
                />
                <Row
                  icon={UploadCloud}
                  tint="bg-sky-100 text-sky-600"
                  title="Impor"
                  desc="PDF, Excel, CSV, dan tangkapan layar"
                  active={act('impor')}
                  onClick={() => nav('impor')}
                />
                <Row
                  icon={Inbox}
                  tint="bg-rose-100 text-rose-600"
                  title="Kotak Masuk"
                  desc={inboxCount ? `${inboxCount} usulan menunggu ditinjau` : 'Usulan transaksi dari email & Slack'}
                  badge={inboxCount}
                  onClick={go('/kotak-masuk')}
                />
                <Row
                  icon={Zap}
                  tint="bg-amber-100 text-amber-600"
                  title="Input Cepat"
                  desc="Catat dari layar utama HP, suara & foto struk"
                  active={act('lainnya')}
                  onClick={() => nav('lainnya')}
                />
              </Group>

              <div className="grid grid-cols-2 gap-3">
                <Tile
                  icon={LayoutGrid}
                  tint="bg-indigo-100 text-indigo-600"
                  title="Fitur"
                  desc={`${features.active.length} aktif`}
                  active={act('fitur')}
                  onClick={() => {
                    setEditingFeatures(false);
                    nav('fitur');
                  }}
                />
                <Tile
                  icon={Tags}
                  tint="bg-emerald-100 text-emerald-600"
                  title="Kategori"
                  desc="& anggaran"
                  active={act('kategori')}
                  onClick={() => nav('kategori')}
                />
                <Tile
                  icon={Users}
                  tint="bg-violet-100 text-violet-600"
                  title="Dompet Bersama"
                  desc="Catat bareng"
                  onClick={go('/dompet-bersama')}
                />
                <Tile
                  icon={LifeBuoy}
                  tint="bg-sky-100 text-sky-600"
                  title="Bantuan"
                  desc="Panduan & kontak"
                  active={act('bantuan')}
                  onClick={() => nav('bantuan')}
                />
              </div>

              <ApkUpdateCard />

              <SectionLabel>Akun</SectionLabel>
              <Group>
                <Row
                  icon={Settings}
                  tint="bg-slate-200 text-slate-700"
                  title="Preferensi"
                  desc="Uang, cara mencatat, tampilan, pengingat"
                  active={act('umum')}
                  onClick={() => nav('umum')}
                />
                <Row
                  icon={ShieldCheck}
                  tint="bg-emerald-100 text-emerald-600"
                  title="Privasi & keamanan"
                  desc="Kata sandi, verifikasi 2 langkah, perangkat"
                  active={act('privasi')}
                  onClick={() => nav('privasi')}
                />
                <Row
                  icon={FileText}
                  tint="bg-slate-200 text-slate-600"
                  title="Ketentuan & kebijakan"
                  active={act('legal')}
                  onClick={() => nav('legal')}
                />
                <Row
                  icon={History}
                  tint="bg-indigo-100 text-indigo-600"
                  title="Riwayat versi"
                  desc={`Leosiqra ${versi.label} · apa yang baru`}
                  onClick={go('/versi')}
                />
              </Group>

              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center justify-center gap-2 rounded-[22px] bg-rose-50 py-3.5 fs-15 font-semibold text-rose-600 hover:bg-rose-100"
              >
                <LogOut size={17} /> Keluar
              </button>

              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={go('/versi')}
                  className="rounded-full bg-indigo-50 px-3 py-1 fs-12 font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Leosiqra {versi.label}
                </button>
                {versi.isi ? (
                  <span className="rounded-full bg-slate-100 px-3 py-1 fs-12 font-medium text-slate-600">
                    Isi aplikasi {versi.isi}
                  </span>
                ) : null}
                <span className="rounded-full bg-emerald-50 px-3 py-1 fs-12 font-medium text-emerald-700">
                  Tersinkron ke akunmu
                </span>
              </div>
            </>
          )}
        </div>
      )}

      {view === 'profil' && (
        <div className="space-y-4">
          <p className="px-1 fs-14 text-slate-500">Profil kamu</p>
          <Group>
            <div className="flex items-center gap-4 px-5 py-4">
              <Avatar user={user} size={60} />
              <span className="min-w-0 flex-1">
                <span className="block truncate fs-18 font-semibold text-slate-900">{user?.name ?? '—'}</span>
                <span className="block truncate fs-14 text-slate-500">{user?.email ?? ''}</span>
              </span>
              <button
                type="button"
                onClick={() => setView('ubah-profil')}
                className="shrink-0 rounded-full bg-white px-4 py-2 fs-14 font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100"
              >
                Ubah profil
              </button>
            </div>
          </Group>
          <Group>
            <Row title="Status akun" value={user ? STATUS_LABEL[user.status] : '—'} />
            <Row title="Status langganan" value={isPro ? 'PRO' : 'Gratis'} />
            {isPro && dateLong(user?.expiredAt) && <Row title="Aktif sampai" value={dateLong(user?.expiredAt)!} />}
            <Row title="Memakai Leosiqra sejak" value={monthYear(user?.memberSince)} />
            <Row title="Kelola langganan" onClick={() => setView('paket')} />
          </Group>
          <CoinProfileRows go={setView} />
          <p className="px-1 pt-2 fs-14 text-slate-500">Akun</p>
          <Group>
            <Row title="Kontak (HP & alamat)" onClick={() => setView('kontak')} />
            <Row title="Kata sandi & 2 langkah" onClick={() => setView('privasi')} />
            <Row title="Input Cepat & reset data" onClick={() => setView('lainnya')} />
          </Group>
          <div className="pt-2">
            <CloudSyncSection />
          </div>
          <div className="pt-2">
            <AttachmentPrefSection />
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-[22px] bg-rose-50 py-3.5 fs-15 font-semibold text-rose-600 hover:bg-rose-100"
          >
            <LogOut size={17} /> Keluar
          </button>
          {!isPro && (
            <div className="sticky bottom-0 -mx-6 bg-gradient-to-t from-white via-white to-white/0 px-6 pt-4">
              <button
                type="button"
                onClick={() => setView('paket')}
                className="w-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 fs-16 font-bold text-white"
              >
                Upgrade ke PRO
              </button>
            </div>
          )}
        </div>
      )}

      {view === 'bantuan' && (
        <Group>
          <Row
            icon={BookOpen}
            tint="bg-sky-100 text-sky-600"
            title="Panduan & artikel"
            onClick={go('/panduan-fitur')}
          />
          <Row
            icon={Mail}
            tint="bg-rose-100 text-rose-600"
            title="Hubungi kami"
            onClick={go('/bantuan')}
          />
          <Row
            icon={Lightbulb}
            tint="bg-amber-100 text-amber-600"
            title="Usulkan fitur"
            onClick={go('/saran')}
          />
        </Group>
      )}

      {view === 'umum' && (
        <div className="space-y-4">
          <p className="px-1 fs-14 text-slate-500">Uang</p>
          <Group>
            <Row
              icon={Tags}
              tint="bg-emerald-100 text-emerald-600"
              title="Kategori & Anggaran"
              onClick={() => setView('kategori')}
            />
            <Row
              icon={Target}
              tint="bg-rose-100 text-rose-600"
              title="Target"
              desc="Tabung otomatis untuk tujuanmu"
              onClick={() => setView('target')}
            />
            <Row
              icon={Repeat}
              tint="bg-sky-100 text-sky-600"
              title="Transaksi rutin"
              desc="Gaji, langganan, cicilan — dicatat otomatis"
              onClick={() => setView('rutin')}
            />
            <Row
              icon={Coins}
              tint="bg-amber-100 text-amber-600"
              title="Mata uang"
              value="IDR"
              onClick={() => setView('mata-uang')}
            />
            <Row
              icon={CalendarRange}
              tint="bg-violet-100 text-violet-600"
              title="Awal periode anggaran"
              value={`Tanggal ${budgetStartDay}`}
              onClick={() => setView('periode')}
            />
            <Row
              icon={Hash}
              tint="bg-slate-200 text-slate-700"
              title="Tag"
              value={tagsPref.enabled ? `${tagsPref.list.length} tag` : 'Mati'}
              onClick={() => setView('tag')}
            />
          </Group>
          <p className="px-1 pt-2 fs-14 text-slate-500">Mencatat</p>
          <Group>
            <Row
              icon={PlusCircle}
              tint="bg-indigo-100 text-indigo-600"
              title="Cara catat utama"
              value={{ ketik: 'Ketik', suara: 'Ucapkan', foto: 'Foto struk' }[recording.inputMode]}
              onClick={() => setView('cara-catat')}
            />
            <Row
              icon={Calculator}
              tint="bg-slate-200 text-slate-700"
              title="Keyboard nominal"
              value={recording.amountKeypad === 'kalkulator' ? 'Kalkulator' : 'Standar'}
              onClick={() => setView('keyboard')}
            />
            <Row
              icon={Zap}
              tint="bg-amber-100 text-amber-600"
              title="Input Cepat"
              desc="Pasang di layar utama HP"
              onClick={() => setView('lainnya')}
            />
            <Row
              icon={Smartphone}
              tint="bg-slate-200 text-slate-700"
              title="Shortcut iPhone"
              value="Suara, layar, SMS & notif"
              onClick={() => {
                setShortcutFocus(null);
                setView('shortcut');
              }}
            />
            <Row
              icon={BellRing}
              tint="bg-rose-100 text-rose-600"
              title="Pembaca Notifikasi"
              value="Notifikasi, SMS & email"
              onClick={() => setView('notif-reader')}
            />
            <Row
              icon={Bot}
              tint="bg-violet-100 text-violet-600"
              title="Aplikasi terhubung"
              desc="Gmail, Slack, Google, Notion, Claude & ChatGPT"
              onClick={go('/aplikasi')}
            />
          </Group>
          <p className="px-1 pt-2 fs-14 text-slate-500">Impor & ekspor</p>
          <Group>
            <Row
              icon={UploadCloud}
              tint="bg-sky-100 text-sky-600"
              title="Impor mutasi bank/e-wallet"
              desc="PDF, Excel, CSV, dan tangkapan layar"
              onClick={() => setView('impor')}
            />
            <Row
              icon={Nfc}
              tint="bg-sky-100 text-sky-600"
              title="Kartu e-money"
              value="NFC"
              onClick={() => setView('emoney')}
            />
            <Row
              icon={FileSpreadsheet}
              tint="bg-emerald-100 text-emerald-600"
              title="Impor / ekspor CSV"
              desc="Unduh per rentang tanggal, template impor"
              onClick={() => setView('csv')}
            />
          </Group>
          <p className="px-1 pt-2 fs-14 text-slate-500">Tampilan</p>
          <Group>
            <Row
              icon={Palette}
              tint="bg-gradient-to-br from-indigo-500 to-violet-500 text-white"
              title="Tema & tampilan"
              desc={`${temaInfo.emoji} ${temaInfo.nama} · ${THEME_LABEL[theme]} · Teks ${TEXT_SIZE_LABEL[textSize]}`}
              onClick={() => setView('tema')}
            />
            <ToggleRow
              icon={PawPrint}
              title="Tampilkan Leo"
              desc="Singa Leosiqra di kartu Ringkasan & Profil."
              on={leo.showMascot}
              onChange={(v) => void leo.save({ showMascot: v })}
            />
            <ToggleRow
              icon={Sparkles}
              title="Tema musiman"
              desc={
                season
                  ? `Sekarang: ${SEASON_INFO[season].desc}`
                  : 'Leo berganti gaya di hari raya & tanggal merah Indonesia: Imlek, Nyepi, Lebaran, Paskah, Waisak, Idul Adha, 17 Agustus, Natal, Tahun Baru, dan lainnya.'
              }
              on={leo.seasonal}
              onChange={(v) => void leo.save({ seasonal: v })}
            />
          </Group>
          <p className="px-1 pt-2 fs-14 text-slate-500">Perangkat lain</p>
          <Group>
            <Row
              icon={Smartphone}
              tint="bg-slate-200 text-slate-700"
              title="Pasang di ponsel"
              value="iPhone · Android"
              onClick={go('/install')}
            />
          </Group>
          <p className="px-1 pt-2 fs-14 text-slate-500">Pengingat & notifikasi</p>
          <Group>
            <Row
              icon={AlarmClock}
              tint="bg-amber-100 text-amber-600"
              title="Pengingat"
              desc="Tagihan & hal yang sering lupa, bisa berulang"
              onClick={() => setView('pengingat')}
            />
            <Row
              icon={Bell}
              tint="bg-rose-100 text-rose-600"
              title="Notifikasi"
              desc="Push, tutup hari, ringkasan & wawasan, email"
              onClick={() => setView('notifikasi')}
            />
          </Group>
        </div>
      )}

      {view === 'privasi' && (
        <div className="space-y-4">
          <Group>
            <Row
              icon={Mic}
              tint="bg-slate-200 text-slate-700"
              title="Izin"
              desc="Kamera, mikrofon & notifikasi di perangkat ini"
              onClick={() => setView('izin')}
            />
            <Row
              icon={Brain}
              tint="bg-violet-100 text-violet-600"
              title="Ingatan asisten"
              desc="Catatan yang dibaca Tanya Leo"
              onClick={() => setView('ingatan')}
            />
            <ToggleRow
              icon={Activity}
              title="Statistik pemakaian"
              desc="Hitungan kunjungan halaman tanpa cookie (Cloudflare) untuk memperbaiki Leosiqra. Tidak pernah berisi data keuanganmu. Berlaku di perangkat ini."
              on={analyticsOn}
              onChange={(v) => {
                setAnalyticsEnabled(v);
                setAnalyticsOn(v);
              }}
            />
          </Group>
          <AccountSection view="keamanan" />
          <button
            type="button"
            onClick={() => setView('lainnya')}
            className="flex w-full items-center justify-center gap-2 border-t border-slate-100 pt-5 fs-15 font-medium text-rose-600 hover:text-rose-700"
          >
            <RotateCcw size={16} /> Atur ulang data
          </button>
        </div>
      )}

      {view === 'target' && <TargetView />}
      {view === 'rutin' && <RecurringView openTarget={() => setView('target')} />}
      {view === 'periode' && <BudgetPeriodView />}
      {view === 'tag' && <TagsView openHref={(h) => go(h)()} />}
      {view === 'cara-catat' && <CaraCatatView />}
      {view === 'keyboard' && <KeyboardNominalView />}
      {view === 'shortcut' && <ShortcutsView initialOpen={shortcutFocus} />}
      {view === 'impor' && <ImportMutasi inPanel />}
      {view === 'emoney' && <EmoneyScanner />}
      {view === 'csv' && <CsvView openImport={() => setView('impor')} />}
      {view === 'tema' && <AppearanceView />}
      {view === 'izin' && <PermissionsView openNotifications={() => setView('notifikasi')} />}
      {view === 'ingatan' && <AssistantMemoryView />}
      {view === 'pengingat' && <RemindersView openNotifications={() => setView('notifikasi')} />}
      {view === 'notif-reader' && (
        <NotificationReaderView
          openShortcut={(id) => {
            setShortcutFocus(id);
            setView('shortcut');
          }}
          openHref={(h) => go(h)()}
        />
      )}
      {view === 'fitur' && <FeaturesView editing={editingFeatures} open={(href) => go(href)()} />}

      {view === 'legal' && (
        <Group>
          <Row
            icon={ShieldCheck}
            tint="bg-emerald-100 text-emerald-600"
            title="Kebijakan Privasi"
            onClick={go('/privacy')}
          />
          <Row icon={FileText} tint="bg-slate-200 text-slate-600" title="Ketentuan Penggunaan" onClick={go('/terms')} />
        </Group>
      )}

      {(view === 'kategori' || view === 'kategori-detail' || view === 'kategori-baru') && (
        <KategoriSection view={view} go={setView} />
      )}

      {view === 'ubah-profil' && user && (
        <ProfileEditView
          initialName={user.name}
          initialPhoto={user.photoURL ?? null}
          initialAvatar={user.avatar ?? null}
          onSaved={() => {
            cloudflareApi<{ user?: PanelUser | null }>('/api/auth/me')
              .then((r) => setUser(r.user ?? null))
              .catch(() => undefined);
            setView('profil');
          }}
        />
      )}

      {view === 'mata-uang' && (
        <MataUangView
          onAdd={() => {
            onClose();
            openModal('currency');
          }}
        />
      )}

      {view === 'paket' && <PaketView user={user} onClose={onClose} />}
      {(view === 'kontak' || view === 'notifikasi' || view === 'lainnya') && <AccountSection view={view} />}
      {(view === 'ai' ||
        view === 'app-mcp' ||
        view === 'app-sheets' ||
        view === 'app-calendar' ||
        view === 'app-gmail' ||
        view === 'app-gcal') && <AppsSection view={view} go={setView} />}
      {(view === 'referral' || view === 'koin' || view === 'koin-riwayat' || view === 'kawanan') && (
        <CoinSection view={view} go={setView} openPaket={() => setView('paket')} />
      )}
    </>
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-6 print:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={wide ? 'Pengaturan' : title}
            className={cn(
              'settings-compact flex w-full overflow-hidden bg-white shadow-2xl',
              wide
                ? 'h-[min(88vh,880px)] max-w-[1120px] flex-row rounded-[28px]'
                : 'max-h-[92vh] flex-col rounded-t-[24px] sm:max-w-lg sm:rounded-[24px]',
            )}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            {wide ? (
              <>
                {/* Layar lebar (tablet/laptop): menu tetap di kiri, isi di kanan. */}
                <aside className="flex w-[320px] shrink-0 flex-col border-r border-slate-100 bg-slate-50/60">
                  <div className="px-6 pb-2 pt-5">
                    <h2 className="fsh-22 font-extrabold tracking-tight text-slate-900">Pengaturan</h2>
                  </div>
                  <div className="flex-1 overflow-y-auto px-4 pb-5 pt-1">{wideNav}</div>
                </aside>
                <section className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-center gap-3 border-b border-slate-100 px-8 pb-4 pt-5">
                    {(wide ? rightStack.length > 1 : view !== 'menu') && (
                      <button
                        type="button"
                        onClick={back}
                        aria-label="Kembali"
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                      >
                        <ChevronLeft size={20} />
                      </button>
                    )}
                    <h2 className="flex-1 fsh-20 font-bold text-slate-900">{wide ? TITLES[shown] : title}</h2>
                    {shown === 'fitur' && (
                      <button
                        type="button"
                        onClick={() => setEditingFeatures((v) => !v)}
                        className={cn(
                          'rounded-full px-4 py-2 fs-14 font-semibold transition-colors',
                          editingFeatures
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                        )}
                      >
                        {editingFeatures ? 'Selesai' : 'Ubah'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Tutup"
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                    >
                      <X size={19} />
                    </button>
                  </div>

                  <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 pb-8 pt-5">
                    <div className="mx-auto max-w-[620px]">{renderBody(shown)}</div>
                  </div>
                </section>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 px-6 pb-2 pt-5">
                  {(wide ? rightStack.length > 1 : view !== 'menu') && (
                    <button
                      type="button"
                      onClick={back}
                      aria-label="Kembali"
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                    >
                      <ChevronLeft size={20} />
                    </button>
                  )}
                  <h2 className="flex-1 fsh-20 font-bold text-slate-900">{wide ? TITLES[shown] : title}</h2>
                  {shown === 'fitur' && (
                    <button
                      type="button"
                      onClick={() => setEditingFeatures((v) => !v)}
                      className={cn(
                        'rounded-full px-4 py-2 fs-14 font-semibold transition-colors',
                        editingFeatures ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                      )}
                    >
                      {editingFeatures ? 'Selesai' : 'Ubah'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    <X size={19} />
                  </button>
                </div>

                <div ref={scrollRef} className="overflow-y-auto px-6 pb-6 pt-2">
                  {renderBody(view)}
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

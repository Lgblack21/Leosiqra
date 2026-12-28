import {
  Bot,
  Dumbbell,
  Footprints,
  Gauge,
  Map as MapIcon,
  Leaf,
  HeartPulse,
  NotebookPen,
  PieChart,
  Radar,
  Repeat,
  ShieldCheck,
  Sprout,
  Store,
  Sticker,
  Timer,
  TrendingUp,
  Waypoints,
  type LucideIcon,
} from 'lucide-react';

export type FeatureId =
  | 'ai'
  | 'kartu'
  | 'tabungan'
  | 'hutang'
  | 'investasi'
  | 'transfer'
  | 'rutin'
  | 'dompet_bersama'
  | 'pasar'
  | 'tahunan'
  | 'pajak'
  | 'impor'
  | 'kotak_masuk'
  | 'jejak'
  | 'langganan'
  | 'ladang'
  | 'usahaku'
  | 'fokus'
  | 'cerita'
  | 'sehat'
  | 'olahraga'
  | 'stiker'
  | 'kanvas'
  | 'cek'
  | 'peta'
  | 'teduh';

export type Feature = { id: FeatureId; label: string; href: string; icon: LucideIcon; tint: string };

export const FEATURES: Feature[] = [
  {
    id: 'ai',
    label: 'AI Leo',
    href: '/ai-leosiqra',
    icon: Bot,
    tint: 'from-indigo-50 to-indigo-100 text-indigo-600',
  },
  {
    id: 'investasi',
    label: 'Investasiku',
    href: '/investment',
    icon: TrendingUp,
    tint: 'from-blue-50 to-blue-100 text-blue-600',
  },
  {
    id: 'tabungan',
    label: 'Kekayaan',
    href: '/kekayaan',
    icon: PieChart,
    tint: 'from-emerald-50 to-emerald-100 text-emerald-600',
  },
  {
    id: 'jejak',
    label: 'Jejak Uang',
    href: '/jejak-uang',
    icon: Footprints,
    tint: 'from-lime-50 to-lime-100 text-lime-600',
  },
  {
    id: 'langganan',
    label: 'Langgananku',
    href: '/langganan',
    icon: Radar,
    tint: 'from-violet-50 to-violet-100 text-violet-600',
  },
  {
    id: 'usahaku',
    label: 'Usahaku',
    href: '/usahaku',
    icon: Store,
    tint: 'from-teal-50 to-emerald-100 text-teal-600',
  },
  {
    id: 'ladang',
    label: 'Ladangku',
    href: '/ladang',
    icon: Sprout,
    tint: 'from-emerald-50 to-emerald-100 text-emerald-600',
  },
  {
    id: 'fokus',
    label: 'Fokus bareng Leo',
    href: '/fokus',
    icon: Timer,
    tint: 'from-indigo-50 to-violet-100 text-indigo-600',
  },
  {
    id: 'cerita',
    label: 'Cerita Hari Ini',
    href: '/cerita',
    icon: NotebookPen,
    tint: 'from-amber-50 to-pink-100 text-pink-600',
  },
  {
    id: 'stiker',
    label: 'Stikerku',
    href: '/stiker',
    icon: Sticker,
    tint: 'from-fuchsia-50 to-amber-100 text-fuchsia-600',
  },
  {
    id: 'kanvas',
    label: 'Kanvas',
    href: '/kanvas',
    icon: Waypoints,
    tint: 'from-slate-100 to-emerald-100 text-emerald-700',
  },
  {
    id: 'peta',
    label: 'Peta Belanja',
    href: '/peta',
    icon: MapIcon,
    tint: 'from-sky-50 to-indigo-100 text-indigo-600',
  },
  {
    id: 'teduh',
    label: 'Teduh',
    href: '/teduh',
    icon: Leaf,
    tint: 'from-emerald-50 to-teal-100 text-emerald-700',
  },
  {
    id: 'cek',
    label: 'Rapor Keuangan',
    href: '/cek-keuangan',
    icon: Gauge,
    tint: 'from-emerald-50 to-indigo-100 text-indigo-600',
  },
  {
    id: 'sehat',
    label: 'Sehatku',
    href: '/sehat',
    icon: HeartPulse,
    tint: 'from-orange-50 to-rose-100 text-orange-600',
  },
  {
    id: 'olahraga',
    label: 'Olahragaku',
    href: '/olahraga',
    icon: Dumbbell,
    tint: 'from-emerald-50 to-lime-100 text-emerald-600',
  },
  {
    id: 'rutin',
    label: 'Transaksi Rutin',
    href: '/recurring',
    icon: Repeat,
    tint: 'from-teal-50 to-teal-100 text-teal-600',
  },
  {
    id: 'pajak',
    label: 'Pajak Center',
    href: '/pajak-center',
    icon: ShieldCheck,
    tint: 'from-emerald-50 to-emerald-100 text-emerald-600',
  },
];

export const DEFAULT_FEATURES: FeatureId[] = [
  'ai',
  'tabungan',
  'investasi',
  'jejak',
  'langganan',
  'usahaku',
  'ladang',
  'fokus',
  'cerita',
  'stiker',
  'kanvas',
  'peta',
  'teduh',
  'cek',
  'sehat',
  'olahraga',
];

const BY_ID = new Map(FEATURES.map((f) => [f.id, f]));
export const isShownFeature = (id: string) => BY_ID.has(id as FeatureId);
export const normalizeFeatures = (ids: readonly string[]): FeatureId[] => {
  const out: FeatureId[] = [];
  for (const raw of ids) {
    const id = (raw === 'hutang' ? 'tabungan' : raw === 'makan' ? 'olahraga' : raw) as FeatureId;
    if (BY_ID.has(id) && !out.includes(id)) out.push(id);
    if (raw === 'ladang' && !ids.includes('usahaku') && !out.includes('usahaku')) out.push('usahaku');
  }
  return out;
};
const ORDER = new Map(FEATURES.map((f, i) => [f.id, i]));
export const featuresFromIds = (ids: readonly string[]) =>
  ids
    .map((id) => BY_ID.get(id as FeatureId))
    .filter((f): f is Feature => Boolean(f))
    .sort((a, b) => (ORDER.get(a.id) ?? 99) - (ORDER.get(b.id) ?? 99));

export const SIDEBAR_LIMIT = 6;
export const sidebarFeatures = (ids: readonly string[]) => featuresFromIds(ids).slice(0, SIDEBAR_LIMIT);

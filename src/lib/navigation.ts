import {
  Radar,
  Sprout,
  LayoutDashboard,
  BarChart3,
  Bot,
  PlusCircle,
  ListOrdered,
  Repeat,
  Building2,
  PieChart,
  Footprints,
  TrendingUp,
  Briefcase,
  Landmark,
  Coins,
  Target,
  ShieldCheck,
  User,
  Compass,
  Headphones,
  MessageSquareHeart,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

export const keuanganNav: NavItem[] = [
  { label: 'Ringkasan', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Transaksi', href: '/transactions/daily', icon: ListOrdered },
  { label: 'Laporan', href: '/laporan', icon: BarChart3 },
  { label: 'Rekening', href: '/rekening', icon: Building2 },
];

export const fiturNav: NavItem[] = [
  { label: 'AI Leo', href: '/ai-leosiqra', icon: Bot },
  { label: 'Investasiku', href: '/investment', icon: TrendingUp },
  { label: 'Kekayaan', href: '/kekayaan', icon: PieChart },
];

export const SEMUA_FITUR_HREF = '/fitur';

export const primaryNav: NavItem[] = [keuanganNav[0], fiturNav[0]];

export const navGroups: NavGroup[] = [
  {
    id: 'transaksi',
    label: 'Transaksi',
    icon: ListOrdered,
    items: [
      { label: 'Catat Transaksi', href: '/transactions/input', icon: PlusCircle },
      { label: 'Riwayat Transaksi', href: '/transactions/daily', icon: ListOrdered },
      { label: 'Transaksi Rutin', href: '/recurring', icon: Repeat },
      { label: 'Langgananku', href: '/langganan', icon: Radar },
    ],
  },
  {
    id: 'aset',
    label: 'Rekening & Aset',
    icon: Building2,
    items: [
      { label: 'Rekening', href: '/rekening', icon: Building2 },
      { label: 'Kekayaan', href: '/kekayaan', icon: PieChart },
      { label: 'Ladangku', href: '/ladang', icon: Sprout },
    ],
  },
  {
    id: 'investasi',
    label: 'Investasi',
    icon: TrendingUp,
    items: [
      { label: 'Investasiku', href: '/investment', icon: TrendingUp },
      { label: 'Saham', href: '/investasi/saham', icon: Briefcase },
      { label: 'Deposito', href: '/investasi/deposito', icon: Landmark },
      { label: 'Investasi Lainnya', href: '/investasi/lainnya', icon: Coins },
    ],
  },
  {
    id: 'perencanaan',
    label: 'Perencanaan & Laporan',
    icon: Target,
    items: [
      { label: 'Jejak Uang', href: '/jejak-uang', icon: Footprints },
      { label: 'Pajak Center', href: '/pajak-center', icon: ShieldCheck },
    ],
  },
  {
    id: 'akun',
    label: 'Akun & Bantuan',
    icon: User,
    items: [
      { label: 'Panduan', href: '/panduan-fitur', icon: Compass },
      { label: 'Saran & Kritik', href: '/saran', icon: MessageSquareHeart },
      { label: 'Hubungi Kami', href: '/bantuan', icon: Headphones },
    ],
  },
];

const extraTitles: Record<string, string> = {
  '/pembayaran': 'Paket langganan',
  '/onboarding': 'Setup Awal',
  '/fitur': 'Fitur lainnya',
  '/aplikasi': 'Aplikasi terhubung',
  '/kotak-masuk': 'Kotak Masuk',
  '/dompet-bersama': 'Dompet Bersama',
  '/impor': 'Impor',
  '/laporan': 'Laporan',
  '/budget': 'Kategori & Anggaran',
  '/nama-akun': 'Kategori & Anggaran',
  '/profile': 'Pengaturan',
};

export function findNavContext(pathname: string): { title: string; group?: string } {
  const main = keuanganNav.find((i) => i.href === pathname) ?? fiturNav.find((i) => i.href === pathname);
  if (main) return { title: main.label };
  for (const group of navGroups) {
    const item = group.items.find((i) => i.href === pathname);
    if (item) return { title: item.label, group: group.label };
  }
  return { title: extraTitles[pathname] ?? 'Leosiqra' };
}

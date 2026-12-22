// Paket langganan: FREE (masa coba) → Basic → PRO → MAX. Satu sumber untuk nama, isi, dan
// rumus harga yang ditampilkan. Batas yang benar-benar berlaku ada di Worker (AI_LIMITS,
// STORY_AI_FREE, STAFF_LIMIT, SW_LIMITS di cloudflare/src/index.ts) — ubah dua-duanya.
import type { ProPackage } from '@/lib/services/adminService';

export type Tier = 'FREE' | 'BASIC' | 'PRO' | 'MAX';
export type PaidTier = Exclude<Tier, 'FREE'>;
export const PAID_TIERS: PaidTier[] = ['BASIC', 'PRO', 'MAX'];

export const TIER_LABEL: Record<Tier, string> = { FREE: 'Gratis', BASIC: 'Basic', PRO: 'PRO', MAX: 'MAX' };
export const TIER_TAGLINE: Record<Tier, string> = {
  FREE: 'Buat kenalan dulu',
  BASIC: 'Catat uang tiap hari, AI secukupnya',
  PRO: 'Buat yang serius, termasuk jualan',
  MAX: 'Buat keluarga besar dan tim usaha',
};

type Limits = {
  chat: number;
  scan: number;
  voice: number;
  meal: number;
  story: number;
  staff: number;
  wallets: number;
  members: number;
};
export const TIER_LIMITS: Record<Tier, Limits> = {
  FREE: { chat: 5, scan: 3, voice: 5, meal: 1, story: 0, staff: 1, wallets: 1, members: 3 },
  BASIC: { chat: 15, scan: 10, voice: 15, meal: 3, story: 3, staff: 2, wallets: 2, members: 5 },
  PRO: { chat: 50, scan: 30, voice: 40, meal: 10, story: 10, staff: 5, wallets: 5, members: 10 },
  MAX: { chat: 100, scan: 60, voice: 80, meal: 20, story: 20, staff: 15, wallets: 15, members: 25 },
};

export const isTier = (v: unknown): v is Tier => v === 'FREE' || v === 'BASIC' || v === 'PRO' || v === 'MAX';
export const isProTier = (t: Tier) => t === 'PRO' || t === 'MAX';
export const tierRank = (t: Tier) => ['FREE', 'BASIC', 'PRO', 'MAX'].indexOf(t);

/** Paket aktif dari profil/baris admin. `tier` (server) dipakai kalau ada; selain itu dihitung
 *  dari plan + tanggal habis + `paket` — sama dengan tierOf di Worker. */
export const tierOfUser = (
  u: { plan?: string | null; tier?: unknown; paket?: unknown; expiredAt?: string | null } | null | undefined,
): Tier => {
  if (!u) return 'FREE';
  if (u.expiredAt && new Date(u.expiredAt).getTime() <= Date.now()) return 'FREE';
  if (isTier(u.tier)) return u.tier;
  if (u.plan === 'PRO') return u.paket === 'MAX' ? 'MAX' : 'PRO';
  return u.paket === 'BASIC' && u.expiredAt ? 'BASIC' : 'FREE';
};

/** Entri paket lama (sebelum ada tiga paket) tidak punya `tier` = PRO. */
export const packageTier = (p: { tier?: string }): PaidTier =>
  p.tier === 'BASIC' || p.tier === 'MAX' ? p.tier : 'PRO';

/** Hemat berapa persen dibanding bayar bulanan paket yang sama (0 kalau tidak ada pembanding). */
export const packageSaving = (p: ProPackage, all: ProPackage[]) => {
  const monthly = all.find((x) => packageTier(x) === packageTier(p) && Number(x.durationMonths) === 1);
  if (!monthly || !(monthly.price > 0) || p.durationMonths <= 1) return 0;
  return Math.max(0, Math.floor((1 - p.price / (monthly.price * p.durationMonths)) * 100 + 1e-9));
};

// ── Paket standar (tombol di admin › Pengaturan) ─────────────────────────────
export const DURATIONS = [1, 3, 6, 12] as const;
export type StandardPricing = { monthly: Record<PaidTier, number>; discount: Record<3 | 6 | 12, number> };
export const STANDARD_PRICING: StandardPricing = {
  monthly: { BASIC: 15000, PRO: 29000, MAX: 59000 },
  discount: { 3: 5, 6: 10, 12: 20 },
};
/** 3 paket × 4 durasi. Harga berdiskon dibulatkan ke bawah ke kelipatan Rp500. */
export const buildStandardPackages = (o: StandardPricing): ProPackage[] =>
  PAID_TIERS.flatMap((tier) =>
    DURATIONS.map((m) => {
      const full = Math.max(0, Math.round(o.monthly[tier])) * m;
      const pct = m === 1 ? 0 : Math.min(90, Math.max(0, o.discount[m]));
      return {
        id: `${tier.toLowerCase()}-${m}`,
        tier,
        name: `${TIER_LABEL[tier]} ${m === 12 ? '1 tahun' : `${m} bulan`}`,
        durationMonths: m,
        price: pct ? Math.floor((full * (100 - pct)) / 100 / 500) * 500 : full,
        isPopular: tier === 'PRO' && m === 12,
      };
    }),
  );

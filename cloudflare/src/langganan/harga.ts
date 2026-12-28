import { type PaidTier, isPaidTier, PAID_TIERS, paketSql, type Tier, tierOf } from "../dasar/paket";
import { type Env } from "../dasar/env";
import { COIN_RULES, LSQ } from "./koin";

export type ProPackageRow = { id?: unknown; name?: unknown; durationMonths?: unknown; price?: unknown; tier?: unknown };
export const packageTier = (p: ProPackageRow): PaidTier => (isPaidTier(p.tier) ? p.tier : "PRO");

export const readProPackages = async (env: Env): Promise<ProPackageRow[]> => {
  const settings = await env.DB.prepare("SELECT value_json FROM admin_settings WHERE id = 'global'").first<{ value_json: string | null }>();
  try {
    const parsed = JSON.parse(settings?.value_json ?? "{}") as { proPackages?: unknown } | null;
    return Array.isArray(parsed?.proPackages) ? (parsed.proPackages as ProPackageRow[]) : [];
  } catch {
    return [];
  }
};

export const tierMonthlyPrices = (packages: ProPackageRow[]): Record<PaidTier, number | null> => {
  const out: Record<PaidTier, number | null> = { BASIC: null, PRO: COIN_RULES.proMonthCost, MAX: null };
  for (const tier of PAID_TIERS) {
    const list = packages
      .filter((p) => packageTier(p) === tier && Number(p.price) > 0)
      .map((p) => ({ price: Number(p.price), months: Math.max(1, Math.round(Number(p.durationMonths) || 1)) }))
      .sort((a, b) => a.months - b.months || b.price - a.price);
    if (list[0]) out[tier] = Math.ceil(list[0].price / list[0].months);
  }
  return out;
};

export const SUB_BONUS_PCT = 10;
export const subBonusLsq = (price: number) => Math.min(LSQ.maxPerEntry, Math.max(0, Math.floor((price * SUB_BONUS_PCT) / 100)));

export const applyTierStmt = (
  env: Env,
  o: { userId: string; tier: PaidTier; months: number; prices: Record<PaidTier, number | null>; guard: string; guardArgs: unknown[] }
) => {
  const target = o.prices[o.tier] ?? 0;
  const ratio = (from: PaidTier) => {
    const price = o.prices[from] ?? 0;
    return from === o.tier || !(price > 0) || !(target > 0) ? 1 : price / target;
  };
  return env.DB.prepare(
    `UPDATE users
        SET plan = ?, status = CASE WHEN status = 'NONAKTIF' THEN status ELSE 'AKTIF' END,
            metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.paket', ?),
            expired_at = strftime('%Y-%m-%dT%H:%M:%fZ',
              julianday('now') + MAX(0, COALESCE(julianday(expired_at) - julianday('now'), 0)) *
                CASE WHEN plan = 'PRO' AND ${paketSql()} = 'MAX' THEN ?
                     WHEN plan = 'PRO' THEN ?
                     WHEN ${paketSql()} = 'BASIC' THEN ?
                     ELSE 1.0 END,
              ?)
      WHERE id = ? AND ${o.guard}`
  ).bind(o.tier === "BASIC" ? "FREE" : "PRO", o.tier, ratio("MAX"), ratio("PRO"), ratio("BASIC"), `+${o.months} months`, o.userId, ...o.guardArgs);
};

export const HARI_MS = 86400_000;
const HARI_PER_BULAN = 31;
type SisaPaket = { dari: PaidTier; plan: string; paket: string | null; expiredAt: string; nilai: (ms: number) => number };
type KreditUpgrade = { dari: PaidTier; potongan: number; bayar: number; hariTambahan: number };
export const tierRank = (t: Tier) => ["FREE", "BASIC", "PRO", "MAX"].indexOf(t);

export const bacaSisaPaket = async (env: Env, userId: string, prices: Record<PaidTier, number | null>): Promise<SisaPaket | null> => {
  const user = await env.DB.prepare(`SELECT plan, expired_at, ${paketSql()} AS paket FROM users WHERE id = ?`)
    .bind(userId)
    .first<{ plan: string; expired_at: string | null; paket: string | null }>();
  if (!user?.expired_at) return null;
  const dari = tierOf(user.plan, user.expired_at, user.paket);
  if (dari !== "BASIC" && dari !== "PRO") return null;
  const bulanan = prices[dari];
  if (!bulanan) return null;
  const habis = Date.parse(user.expired_at);

  const tiket = await env.DB.prepare(
    "SELECT package_json FROM payments WHERE user_id = ? AND status = 'DISETUJUI' ORDER BY approved_at DESC LIMIT 24"
  ).bind(userId).all<{ package_json: string | null }>();
  const potongan: { mulai: number; akhir: number; perMs: number }[] = [];
  let batas = habis;
  for (const t of tiket.results ?? []) {
    let p: { kind?: string; tier?: string; durationMonths?: number; expectedPrice?: number; kredit?: { hargaPaket?: number }; aktivasi?: { sesudah?: { expiredAt?: string } } } = {};
    try { p = JSON.parse(t.package_json ?? "{}"); } catch { continue; }
    const akhirTiket = Date.parse(p.aktivasi?.sesudah?.expiredAt ?? "");
    const harga = Number(p.kredit?.hargaPaket ?? p.expectedPrice) || 0;
    if (p.kind === "coin" || packageTier(p) !== dari || !Number.isFinite(akhirTiket) || !(harga > 0)) continue;
    const awal = new Date(akhirTiket);
    awal.setUTCMonth(awal.getUTCMonth() - Math.max(1, Math.round(Number(p.durationMonths) || 1)));
    const akhir = Math.min(akhirTiket, batas);
    if (akhir <= awal.getTime()) continue;
    potongan.push({ mulai: awal.getTime(), akhir, perMs: harga / (akhirTiket - awal.getTime()) });
    batas = awal.getTime();
  }
  const nilai = (ms: number) => {
    let sisa = Math.max(0, habis - ms);
    let total = 0;
    for (const p of potongan) {
      const lama = Math.max(0, p.akhir - Math.max(p.mulai, ms));
      sisa -= lama;
      total += lama * p.perMs;
    }
    return total + (Math.max(0, sisa) * bulanan) / (HARI_PER_BULAN * HARI_MS);
  };
  return { dari, plan: user.plan, paket: user.paket, expiredAt: user.expired_at, nilai };
};

export const hitungKredit = (sisa: SisaPaket | null, pkg: ProPackageRow, prices: Record<PaidTier, number | null>, ms: number): KreditUpgrade | null => {
  const tier = packageTier(pkg);
  const harga = Math.round(Number(pkg.price) || 0);
  if (!sisa || harga <= 0 || tierRank(tier) <= tierRank(sisa.dari)) return null;
  const nilai = Math.floor(sisa.nilai(ms) / 100) * 100;
  if (nilai <= 0) return null;
  const potongan = Math.min(nilai, harga);
  const bulanan = prices[tier] ?? 0;
  const hariTambahan = bulanan > 0 ? Math.floor(((nilai - potongan) / bulanan) * HARI_PER_BULAN * 100) / 100 : 0;
  return { dari: sisa.dari, potongan, bayar: harga - potongan, hariTambahan };
};

export const COIN_PACKAGES = [10_000, 25_000, 50_000, 100_000].map((n) => ({ id: `koin-${n / 1000}`, name: `Top up ${n.toLocaleString("id-ID")} LSQ`, price: n, coins: n, durationMonths: 0, kind: "coin" as const }));

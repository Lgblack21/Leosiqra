import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { shiftDateStr } from "../dasar/tanggal";
import { shiftYm } from "../dasar/bulan";
import { requireSession } from "../akun/akses";
import { json } from "../dasar/http";

type GamificationBadge = { id: string; label: string; description: string; unlocked: boolean };

type GamificationChallenge = {
  id: string;
  category: string;
  label: string;
  description: string;
  xp: number;
  progress: number;
  target: number;
  done: boolean;
};

const LEVELS: Array<{ level: number; name: string; minXp: number }> = [
  { level: 1, name: "Pemula", minXp: 0 },
  { level: 2, name: "Pencatat", minXp: 60 },
  { level: 3, name: "Teratur", minXp: 150 },
  { level: 4, name: "Hemat", minXp: 300 },
  { level: 5, name: "Perencana", minXp: 500 },
  { level: 6, name: "Disiplin", minXp: 750 },
  { level: 7, name: "Penabung", minXp: 1050 },
  { level: 8, name: "Investor", minXp: 1400 },
  { level: 9, name: "Master", minXp: 1850 },
  { level: 10, name: "Legenda", minXp: 2350 },
];

const levelForXp = (xp: number) => {
  let current = LEVELS[0];
  for (const l of LEVELS) if (xp >= l.minXp) current = l;
  const next = LEVELS.find((l) => l.level === current.level + 1) ?? null;
  return { level: current.level, name: current.name, minXp: current.minXp, nextXp: next ? next.minXp : null, nextName: next ? next.name : null };
};

const computeUserGamification = async (
  env: Env,
  userId: string
): Promise<{
  streakDays: number;
  surplusStreakMonths: number;
  badges: GamificationBadge[];
  challenges: GamificationChallenge[];
  xp: number;
  level: ReturnType<typeof levelForXp>;
}> => {
  const todayStr = todayWIB();
  const currentYm = todayStr.slice(0, 7);

  const { results: dateRows } = await env.DB.prepare(
    `SELECT DISTINCT substr(date, 1, 10) as d FROM transactions WHERE user_id = ? AND date >= ?`
  )
    .bind(userId, shiftDateStr(todayStr, -120))
    .all<{ d: string }>();
  const dateSet = new Set((dateRows ?? []).map((r) => r.d));

  let streakDays = 0;
  let cursor = dateSet.has(todayStr) ? todayStr : shiftDateStr(todayStr, -1);
  while (dateSet.has(cursor)) {
    streakDays++;
    cursor = shiftDateStr(cursor, -1);
  }

  const { results: monthRows } = await env.DB.prepare(
    `SELECT substr(date, 1, 7) as ym, type, SUM(COALESCE(NULLIF(amount_idr, 0), amount)) as total
       FROM transactions
      WHERE user_id = ? AND type IN ('pemasukan', 'pengeluaran') AND date >= ?
        AND COALESCE(related_type, '') <> 'investasi'
        -- catatan investasi lama tanpa tautan (sama dengan isInvestmentPurchaseRow)
        AND NOT (type = 'pengeluaran' AND (lower(COALESCE(category, '')) LIKE '%investasi%' OR COALESCE(category, '') IN ('Saham', 'Deposito')))
      GROUP BY ym, type`
  )
    .bind(userId, shiftYm(currentYm, -13))
    .all<{ ym: string; type: string; total: number }>();

  const monthTotals = new Map<string, { pemasukan: number; pengeluaran: number }>();
  for (const row of monthRows ?? []) {
    const entry = monthTotals.get(row.ym) ?? { pemasukan: 0, pengeluaran: 0 };
    if (row.type === "pemasukan") entry.pemasukan = row.total;
    else entry.pengeluaran = row.total;
    monthTotals.set(row.ym, entry);
  }

  let surplusStreakMonths = 0;
  let ymCursor = shiftYm(currentYm, -1);
  while (true) {
    const t = monthTotals.get(ymCursor);
    if (!t || (t.pemasukan <= 0 && t.pengeluaran <= 0)) break;
    if (t.pemasukan > t.pengeluaran) {
      surplusStreakMonths++;
      ymCursor = shiftYm(ymCursor, -1);
    } else {
      break;
    }
  }

  const investmentCount = await env.DB.prepare(`SELECT COUNT(*) as c FROM investments WHERE user_id = ?`)
    .bind(userId)
    .first<{ c: number }>();

  const debtStats = await env.DB.prepare(
    `SELECT
       SUM(CASE WHEN payment_status = 'belum' THEN 1 ELSE 0 END) as outstanding,
       COUNT(*) as total
     FROM transactions WHERE user_id = ? AND type = 'debt'`
  )
    .bind(userId)
    .first<{ outstanding: number | null; total: number }>();

  const savingsTotal = await env.DB.prepare(
    `SELECT SUM(COALESCE(NULLIF(amount_idr, 0), amount)) as total, COUNT(*) as n
       FROM savings WHERE user_id = ? AND COALESCE(transaction_type, 'Setoran') = 'Setoran'`
  )
    .bind(userId)
    .first<{ total: number | null; n: number }>();
  const totalSavingsIdr = savingsTotal?.total ?? 0;

  const counts = await env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM accounts WHERE user_id = ?1) as accounts,
       (SELECT COUNT(*) FROM transactions WHERE user_id = ?1 AND type IN ('pemasukan', 'pengeluaran') AND COALESCE(related_type, '') <> 'investasi') as tx,
       (SELECT COUNT(*) FROM budgets WHERE user_id = ?1) as budgets,
       (SELECT COUNT(*) FROM recurring WHERE user_id = ?1) as recurring,
       (SELECT COUNT(DISTINCT type) FROM investments WHERE user_id = ?1) as invTypes,
       (SELECT COUNT(*) FROM transactions WHERE user_id = ?1 AND type = 'debt' AND category = 'Hutang') as hutangTotal,
       (SELECT COUNT(*) FROM transactions WHERE user_id = ?1 AND type = 'debt' AND category = 'Hutang' AND payment_status = 'belum') as hutangOpen`
  )
    .bind(userId)
    .first<{ accounts: number; tx: number; budgets: number; recurring: number; invTypes: number; hutangTotal: number; hutangOpen: number }>();
  const c = counts ?? { accounts: 0, tx: 0, budgets: 0, recurring: 0, invTypes: 0, hutangTotal: 0, hutangOpen: 0 };

  const badges: GamificationBadge[] = [
    {
      id: "streak-7",
      label: "Pencatat Konsisten",
      description: "Catat transaksi 7 hari berturut-turut",
      unlocked: streakDays >= 7,
    },
    {
      id: "streak-30",
      label: "Pencatat Disiplin",
      description: "Catat transaksi 30 hari berturut-turut",
      unlocked: streakDays >= 30,
    },
    {
      id: "surplus-3",
      label: "Hemat Konsisten",
      description: "Surplus (pemasukan > pengeluaran) 3 bulan berturut-turut",
      unlocked: surplusStreakMonths >= 3,
    },
    {
      id: "surplus-6",
      label: "Master Anggaran",
      description: "Surplus 6 bulan berturut-turut",
      unlocked: surplusStreakMonths >= 6,
    },
    {
      id: "investor",
      label: "Investor Pemula",
      description: "Sudah mulai mencatat investasi",
      unlocked: (investmentCount?.c ?? 0) > 0,
    },
    {
      id: "debt-free",
      label: "Bebas Utang",
      description: "Semua utang yang pernah dicatat sudah lunas",
      unlocked: (debtStats?.total ?? 0) > 0 && (debtStats?.outstanding ?? 0) === 0,
    },
    {
      id: "saver-1jt",
      label: "Nabung Rp1 Juta",
      description: "Total setoran tabungan tembus Rp1.000.000",
      unlocked: totalSavingsIdr >= 1_000_000,
    },
    {
      id: "saver-10jt",
      label: "Nabung Rp10 Juta",
      description: "Total setoran tabungan tembus Rp10.000.000",
      unlocked: totalSavingsIdr >= 10_000_000,
    },
  ];

  const ch = (id: string, category: string, label: string, description: string, xp: number, progress: number, target: number): GamificationChallenge => {
    const p = Math.max(0, Math.min(target, Math.floor(progress)));
    return { id, category, label, description, xp, progress: p, target, done: p >= target };
  };
  const challenges: GamificationChallenge[] = [
    ch("first-account", "Mulai", "Rekening pertama", "Tambahkan satu rekening, e-wallet, atau dompet", 20, c.accounts, 1),
    ch("first-tx", "Mulai", "Transaksi pertama", "Catat pemasukan atau pengeluaran pertamamu", 20, c.tx, 1),
    ch("streak-3", "Konsisten", "Streak 3 hari", "Catat transaksi 3 hari berturut-turut", 30, streakDays, 3),
    ch("streak-7", "Konsisten", "Streak 7 hari", "Catat transaksi 7 hari berturut-turut", 60, streakDays, 7),
    ch("streak-14", "Konsisten", "Streak 14 hari", "Catat transaksi 14 hari berturut-turut", 120, streakDays, 14),
    ch("streak-30", "Konsisten", "Streak 30 hari", "Catat transaksi 30 hari berturut-turut", 250, streakDays, 30),
    ch("tx-10", "Rajin", "10 transaksi", "Total 10 transaksi tercatat", 30, c.tx, 10),
    ch("tx-50", "Rajin", "50 transaksi", "Total 50 transaksi tercatat", 80, c.tx, 50),
    ch("tx-150", "Rajin", "150 transaksi", "Total 150 transaksi tercatat", 150, c.tx, 150),
    ch("tx-500", "Rajin", "500 transaksi", "Total 500 transaksi tercatat", 300, c.tx, 500),
    ch("first-budget", "Rencana", "Budget pertama", "Pasang budget untuk satu kategori", 40, c.budgets, 1),
    ch("first-recurring", "Rencana", "Transaksi rutin", "Jadwalkan satu transaksi rutin (tagihan/gaji)", 40, c.recurring, 1),
    ch("surplus-1", "Hemat", "Surplus 1 bulan", "Pemasukan lebih besar dari pengeluaran selama sebulan penuh", 60, surplusStreakMonths, 1),
    ch("surplus-3", "Hemat", "Surplus 3 bulan", "Surplus 3 bulan berturut-turut", 150, surplusStreakMonths, 3),
    ch("surplus-6", "Hemat", "Surplus 6 bulan", "Surplus 6 bulan berturut-turut", 300, surplusStreakMonths, 6),
    ch("first-saving", "Nabung", "Setoran pertama", "Setor ke salah satu tujuan tabungan", 30, savingsTotal?.n ?? 0, 1),
    ch("saver-1jt", "Nabung", "Nabung Rp1 juta", "Total setoran tabungan Rp1.000.000", 80, totalSavingsIdr / 1_000_000, 1),
    ch("saver-10jt", "Nabung", "Nabung Rp10 juta", "Total setoran tabungan Rp10.000.000", 200, totalSavingsIdr / 1_000_000, 10),
    ch("saver-50jt", "Nabung", "Nabung Rp50 juta", "Total setoran tabungan Rp50.000.000", 400, totalSavingsIdr / 1_000_000, 50),
    ch("first-investment", "Investasi", "Investasi pertama", "Catat satu investasi (saham, emas, deposito, dll)", 50, investmentCount?.c ?? 0, 1),
    ch("investment-3", "Investasi", "3 jenis investasi", "Punya 3 jenis investasi berbeda", 120, c.invTypes, 3),
    ch("debt-free", "Utang", "Bebas utang", "Lunasi semua utang yang pernah dicatat", 150, c.hutangTotal > 0 ? c.hutangTotal - c.hutangOpen : 0, Math.max(1, c.hutangTotal)),
  ];
  const xp = challenges.reduce((sum, x) => sum + (x.done ? x.xp : 0), 0);

  return { streakDays, surplusStreakMonths, badges, challenges, xp, level: levelForXp(xp) };
};

export async function handleGamification(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const data = await computeUserGamification(env, authResult.session.user.id);
  return json(data);
}

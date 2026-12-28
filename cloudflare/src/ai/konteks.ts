import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { shiftYm } from "../dasar/bulan";
import { fetchIdrConversionRate } from "../uang/kurs";
import { readUserPrefs } from "../akun/preferensi";
import { budgetPeriodBounds } from "../uang/periode-budget";
import { shiftDateStr } from "../dasar/tanggal";

export const buildUserContext = async (env: Env, userId: string) => {
  const today = todayWIB();
  const currentYmWib = today.slice(0, 7);
  const [accounts, transactions, budgets, investments, savings, recurring, currencies, categories, categoryMonths] = await Promise.all([
    env.DB.prepare(
      `SELECT id, name, type, currency, balance, initial_balance, payload_json
         FROM accounts WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`
    )
      .bind(userId)
      .all<{
        id: string;
        name: string;
        type: string;
        currency: string;
        balance: number;
        initial_balance: number;
        payload_json: string | null;
      }>(),
    env.DB.prepare(
      `SELECT type, amount, amount_idr, currency, category, sub_category, account_id, target_account_id, note,
              date, display_date, status, lender_name, total_debt, installment_tenor, monthly_interest,
              total_interest, payment_status, related_type
         FROM transactions WHERE user_id = ? ORDER BY date DESC LIMIT 500`
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      "SELECT type, category, amount, period FROM budgets WHERE user_id = ? ORDER BY created_at DESC LIMIT 50"
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      `SELECT name, type, platform, currency, amount_invested, amount_idr, current_value, current_value_idr,
              return_percentage, transaction_type, category, quantity, unit, stock_code, exchange_code,
              date_invested, target_date, duration_months, status
         FROM investments WHERE user_id = ? AND status != 'Planned' ORDER BY created_at DESC LIMIT 100`
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      `SELECT description, amount, amount_idr, currency, category, transaction_type, from_account, to_goal, date, display_date
         FROM savings WHERE user_id = ? ORDER BY date DESC LIMIT 100`
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      `SELECT name, type, category, account_id, amount, interval, next_date, note, status, payload_json
         FROM recurring WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      "SELECT code, name, symbol, is_default FROM currencies WHERE user_id = ? ORDER BY created_at DESC LIMIT 30"
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      "SELECT category, sub_category, scope FROM categories WHERE user_id = ? ORDER BY category ASC, sort_order ASC LIMIT 200"
    )
      .bind(userId)
      .all(),
    env.DB.prepare(
      `SELECT substr(COALESCE(NULLIF(display_date, ''), date), 1, 7) AS ym, type, COALESCE(NULLIF(category, ''), 'Lainnya') AS category,
              SUM(COALESCE(NULLIF(amount_idr, 0), amount)) AS total, COUNT(*) AS n
         FROM transactions
        WHERE user_id = ? AND type IN ('pemasukan', 'pengeluaran')
          AND COALESCE(related_type, '') <> 'investasi'
          -- catatan investasi lama tanpa tautan (sama dengan isInvestmentPurchaseRow)
          AND NOT (type = 'pengeluaran' AND (lower(COALESCE(category, '')) LIKE '%investasi%' OR COALESCE(category, '') IN ('Saham', 'Deposito')))
          AND substr(COALESCE(NULLIF(display_date, ''), date), 1, 7) >= ?
        GROUP BY ym, type, category`
    )
      .bind(userId, shiftYm(currentYmWib, -3))
      .all<{ ym: string; type: string; category: string; total: number; n: number }>(),
  ]);

  const accountsRaw = (accounts.results ?? []).map((a) => {
    let creditLimit = 0;
    if (a.payload_json) {
      try {
        const parsed = JSON.parse(a.payload_json) as { creditLimit?: number };
        creditLimit = Number(parsed.creditLimit) || 0;
      } catch {
      }
    }
    return {
      id: a.id,
      name: a.name,
      type: a.type,
      currency: a.currency || "IDR",
      balance: a.balance,
      initialBalance: a.initial_balance,
      creditLimit,
    };
  });

  const uniqueCurrencies = Array.from(
    new Set(accountsRaw.map((a) => a.currency).filter((c) => c && c !== "IDR"))
  );
  const rateEntries = await Promise.all(
    uniqueCurrencies.map(async (c) => [c, await fetchIdrConversionRate(c)] as const)
  );
  const rateByCurrency = new Map(rateEntries);
  const accountsClean = accountsRaw.map((a) => {
    const rate = a.currency === "IDR" ? 1 : rateByCurrency.get(a.currency);
    return {
      ...a,
      balanceIdr: typeof rate === "number" ? Math.round(a.balance * rate) : null,
    };
  });
  const totalBalanceIdr = accountsClean.reduce((s, a) => s + (a.balanceIdr ?? 0), 0);
  const accountsMissingRate = accountsClean.filter((a) => a.balanceIdr === null).map((a) => a.currency);

  const formatRupiah = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;
  const currentYm = currentYmWib;
  const monthTx = (transactions.results ?? []).filter((t) => {
    const row = t as { display_date?: string | null; date?: string | null };
    const d = String(row.display_date || row.date || "");
    return d.startsWith(currentYm);
  });
  const isInvestmentPurchaseRow = (t: unknown) => {
    const row = t as { type?: string; category?: string; related_type?: string | null };
    if (row.related_type === "investasi") return true;
    return row.type === "pengeluaran" && (row.category?.toLowerCase().includes("investasi") || row.category === "Saham" || row.category === "Deposito");
  };
  const sumByType = (type: string) =>
    monthTx
      .filter((t) => (t as { type?: string }).type === type && !isInvestmentPurchaseRow(t) && (t as { related_type?: string | null }).related_type !== "investasi")
      .reduce((s, t) => {
        const row = t as { amount_idr?: number; amount?: number };
        return s + (Number(row.amount_idr) || Number(row.amount) || 0);
      }, 0);
  const monthIncome = sumByType("pemasukan");
  const monthExpense = sumByType("pengeluaran");
  const monthNet = monthIncome - monthExpense;
  const monthSummary = {
    bulan: currentYm,
    totalPemasukanFormatted: formatRupiah(monthIncome),
    totalPengeluaranFormatted: formatRupiah(monthExpense),
    statusFormatted:
      monthNet > 0
        ? `Surplus ${formatRupiah(monthNet)} (pemasukan lebih besar dari pengeluaran)`
        : monthNet < 0
          ? `Defisit ${formatRupiah(Math.abs(monthNet))} (pengeluaran lebih besar dari pemasukan)`
          : "Seimbang (total pemasukan dan pengeluaran bulan ini persis sama)",
  };

  const savingsTotalByCategory = new Map<string, number>();
  for (const row of (savings.results ?? []) as Array<{
    category?: string;
    transaction_type?: string;
    amount?: number;
    amount_idr?: number;
  }>) {
    const cat = row.category || "Lainnya";
    const value = Number(row.amount_idr) || Number(row.amount) || 0;
    const signed = row.transaction_type === "Penarikan" ? -value : value;
    savingsTotalByCategory.set(cat, (savingsTotalByCategory.get(cat) ?? 0) + signed);
  }
  const goalTargetByCategory = new Map<string, number>();
  for (const row of (recurring.results ?? []) as Array<{
    type?: string;
    category?: string;
    payload_json?: string | null;
  }>) {
    if (row.type !== "Tabungan" || !row.category || !row.payload_json) continue;
    try {
      const parsed = JSON.parse(row.payload_json) as { targetAmount?: number };
      if (typeof parsed.targetAmount === "number" && parsed.targetAmount > 0) {
        goalTargetByCategory.set(row.category, parsed.targetAmount);
      }
    } catch {
    }
  }
  const savingsSummary = Array.from(savingsTotalByCategory.entries()).map(([category, total]) => {
    const target = goalTargetByCategory.get(category);
    return {
      category,
      totalTerkumpulFormatted: formatRupiah(total),
      targetFormatted: target ? formatRupiah(target) : undefined,
      sisaMenujuTargetFormatted: target ? formatRupiah(Math.max(0, target - total)) : undefined,
    };
  });

  const isInvestCat = (c: string) => c.toLowerCase().includes("investasi") || c === "Saham" || c === "Deposito";
  const catRows = ((categoryMonths.results ?? []) as Array<{ ym: string; type: string; category: string; total: number }>)
    .filter((r) => !(r.type === "pengeluaran" && isInvestCat(r.category)));
  const prevYm = shiftYm(currentYm, -1);
  const prev3 = [shiftYm(currentYm, -1), shiftYm(currentYm, -2), shiftYm(currentYm, -3)];
  const sumCat = (type: string, ym: string, cat?: string) =>
    catRows.filter((r) => r.type === type && r.ym === ym && (!cat || r.category === cat)).reduce((s, r) => s + (Number(r.total) || 0), 0);
  const pct = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : null);
  const [y, m] = currentYm.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const dayOfMonth = Number(today.slice(8, 10));
  const expenseThisMonth = sumCat("pengeluaran", currentYm);
  const incomeThisMonth = sumCat("pemasukan", currentYm);
  const expensePrevMonth = sumCat("pengeluaran", prevYm);
  const dailyAvg = dayOfMonth > 0 ? expenseThisMonth / dayOfMonth : 0;
  const categoriesOf = (type: string) => Array.from(new Set(catRows.filter((r) => r.type === type).map((r) => r.category)));
  const perCategory = (type: string, limit: number) =>
    categoriesOf(type)
      .map((cat) => {
        const now_ = sumCat(type, currentYm, cat);
        const prev = sumCat(type, prevYm, cat);
        const avg3 = prev3.reduce((s, ym) => s + sumCat(type, ym, cat), 0) / 3;
        return { cat, now_, prev, avg3 };
      })
      .filter((x) => x.now_ > 0 || x.prev > 0)
      .sort((a, b) => b.now_ - a.now_)
      .slice(0, limit)
      .map((x) => ({
        kategori: x.cat,
        bulanIni: formatRupiah(x.now_),
        bulanLalu: formatRupiah(x.prev),
        rataRata3BulanSebelumnya: formatRupiah(x.avg3),
        perubahanVsRataRataPersen: pct(x.now_, x.avg3),
      }));
  const budgetStartDay = (await readUserPrefs(env, userId)).budgetStartDay;
  const budgetPeriod = budgetPeriodBounds(budgetStartDay, today);
  const periodSpent = new Map<string, number>();
  if (budgetStartDay !== 1) {
    const { results } = await env.DB.prepare(
      `SELECT category, SUM(COALESCE(NULLIF(amount_idr, 0), amount)) AS total
         FROM transactions
        WHERE user_id = ? AND type = 'pengeluaran' AND substr(date, 1, 10) >= ? AND substr(date, 1, 10) < ?
        GROUP BY category`
    )
      .bind(userId, budgetPeriod.from, budgetPeriod.to)
      .all<{ category: string; total: number }>();
    for (const r of results ?? []) periodSpent.set(r.category, Number(r.total) || 0);
  }
  const budgetUsage = ((budgets.results ?? []) as Array<{ type?: string; category?: string; amount?: number; period?: string }>)
    .filter((b) => (b.type ?? "pengeluaran") === "pengeluaran" && (b.period ?? "monthly") === "monthly" && Number(b.amount) > 0)
    .map((b) => {
      const used = budgetStartDay === 1 ? sumCat("pengeluaran", currentYm, b.category ?? "") : periodSpent.get(b.category ?? "") ?? 0;
      const limit = Number(b.amount);
      const usedPct = Math.round((used / limit) * 100);
      return {
        kategori: b.category,
        periode: `${budgetPeriod.from} s/d ${budgetPeriod.last}`,
        batasBulanan: formatRupiah(limit),
        terpakai: formatRupiah(used),
        sisa: formatRupiah(Math.max(0, limit - used)),
        terpakaiPersen: usedPct,
        status: usedPct >= 100 ? "sudah lewat batas" : usedPct >= 80 ? "hampir habis" : "aman",
      };
    });
  const in14Days = shiftDateStr(today, 14);
  const upcoming = ((recurring.results ?? []) as Array<{ name?: string; type?: string; amount?: number; next_date?: string; status?: string }>)
    .filter((r) => r.status !== "PAUSED" && r.next_date && r.next_date.slice(0, 10) >= today && r.next_date.slice(0, 10) <= in14Days)
    .sort((a, b) => String(a.next_date).localeCompare(String(b.next_date)))
    .map((r) => ({ nama: r.name, jenis: r.type, nominal: formatRupiah(Number(r.amount) || 0), tanggal: String(r.next_date).slice(0, 10) }));
  const analisis = {
    hariIni: today,
    bulanIni: {
      bulan: currentYm,
      hariKe: dayOfMonth,
      jumlahHariBulanIni: daysInMonth,
      pemasukan: formatRupiah(incomeThisMonth),
      pengeluaran: formatRupiah(expenseThisMonth),
      rataRataPengeluaranPerHari: formatRupiah(dailyAvg),
      proyeksiPengeluaranSampaiAkhirBulan: formatRupiah(dailyAvg * daysInMonth),
      selisihPemasukanMinusPengeluaran: formatRupiah(incomeThisMonth - expenseThisMonth),
    },
    bulanLalu: { bulan: prevYm, pemasukan: formatRupiah(sumCat("pemasukan", prevYm)), pengeluaran: formatRupiah(expensePrevMonth) },
    perubahanPengeluaranVsBulanLaluPersen: pct(expenseThisMonth, expensePrevMonth),
    catatanPerbandingan: "Bulan ini baru berjalan sebagian — bandingkan dengan hati-hati (pakai proyeksi atau rata-rata per hari).",
    pengeluaranPerKategori: perCategory("pengeluaran", 10),
    pemasukanPerKategori: perCategory("pemasukan", 5),
    budgetBulanIni: budgetUsage,
    jadwalRutin14HariKeDepan: upcoming,
  };

  const accountName = new Map(accountsClean.map((a) => [a.id, a.name]));
  const since120 = shiftDateStr(today, -120);
  const recentTransactions = ((transactions.results ?? []) as Array<Record<string, unknown>>)
    .filter((t) => String(t.display_date || t.date || "").slice(0, 10) >= since120)
    .slice(0, 250)
    .map((t) => {
      const out: Record<string, unknown> = {
        tanggal: String(t.display_date || t.date || "").slice(0, 10),
        jenis: t.type,
        nominalIdr: Math.round(Number(t.amount_idr) || Number(t.amount) || 0),
        kategori: t.category,
        sub: t.sub_category,
        rekening: accountName.get(String(t.account_id)) ?? undefined,
        keRekening: t.target_account_id ? accountName.get(String(t.target_account_id)) : undefined,
        catatan: t.note,
        mataUangAsli: t.currency && t.currency !== "IDR" ? `${t.amount} ${t.currency}` : undefined,
        terkaitInvestasi: t.related_type === "investasi" ? true : undefined,
        pemberiUtang: t.lender_name,
        totalUtang: t.total_debt,
        statusBayar: t.payment_status,
      };
      for (const k of Object.keys(out)) if (out[k] === null || out[k] === undefined || out[k] === "") delete out[k];
      return out;
    });

  return {
    analisis,
    accounts: accountsClean,
    totalBalanceIdr,
    accountsMissingRate: accountsMissingRate.length > 0 ? Array.from(new Set(accountsMissingRate)) : undefined,
    monthSummary,
    savingsSummary,
    transaksiTerbaru: recentTransactions,
    budgets: budgets.results,
    investments: investments.results,
    savings: savings.results,
    recurring: recurring.results,
    currencies: currencies.results,
    categories: categories.results,
  };
};

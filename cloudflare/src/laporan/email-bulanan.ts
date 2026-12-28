import { type MonthlyReport, buildMonthlyReport } from "./hitung-bulanan";
import { type BahasaUser, pilihBahasa, keBahasa, sqlBahasa } from "../dasar/bahasa";
import { namaKategori } from "../../../src/lib/bahasa/namaBawaan";
import { formatRupiahForPush } from "../notifikasi/push";
import { type Env } from "../dasar/env";
import { sapaan } from "../akun/perangkat";
import { PASSWORD_RESET_DEFAULT_ORIGIN } from "../akun/lupa-sandi";
import { monthlyReportUnsubscribeSignature, MONTHLY_REPORT_META_PATH } from "./pilihan-email";
import { formatYmLabel } from "./nama-bulan";
import { aman as escapeHtml, kerangkaEmail, judulEmail, paragraf, subjudul, kotakInfo, tombol } from "../../../src/lib/email/template";
import { todayWIB, nowIso } from "../dasar/umum";

const MONTHLY_REPORT_LAST_DAY = 7;
const MONTHLY_REPORT_MAX_PER_RUN = 40;

const monthlyReportTip = (r: MonthlyReport, b: BahasaUser) => {
  const kat = (c: string) => (b === "id" ? c : namaKategori(c, b));
  const over = r.budgets.filter((x) => x.spent > x.amount).sort((x, y) => y.spent / y.amount - x.spent / x.amount)[0];
  const top = r.topCategories[0];
  if (r.income > 0 && r.expense > r.income) {
    return pilihBahasa(
      b,
      `Pengeluaran bulan ini lebih besar ${formatRupiahForPush(r.expense - r.income)} dari pemasukan.${top ? ` Mulai dari kategori terbesar (${top.category}) — pasang budget supaya bulan depan ada rem.` : ""}`,
      `You spent ${formatRupiahForPush(r.expense - r.income)} more than you earned this month.${top ? ` Start with the largest category (${kat(top.category)}): set a budget to slow it down next month.` : ""}`,
      `本月支出比收入多 ${formatRupiahForPush(r.expense - r.income)}。${top ? `先从最大的类别（${kat(top.category)}）开始：设置预算，让下个月有所控制。` : ""}`,
    );
  }
  if (over) {
    return pilihBahasa(
      b,
      `Budget ${over.category} terlewati ${formatRupiahForPush(over.spent - over.amount)}. Cek transaksi kategori ini, lalu sesuaikan target atau kurangi pelan-pelan bulan depan.`,
      `The ${kat(over.category)} budget went over by ${formatRupiahForPush(over.spent - over.amount)}. Check the transactions in this category, then adjust the target or cut back little by little next month.`,
      `${kat(over.category)}预算超出 ${formatRupiahForPush(over.spent - over.amount)}。请查看该类别的交易，然后调整目标，或在下个月慢慢减少。`,
    );
  }
  if (r.budgets.length === 0 && top) {
    return pilihBahasa(
      b,
      `Belum ada budget bulanan. Coba pasang satu untuk ${top.category} (kategori terbesar kamu) — cukup satu dulu supaya gampang dipantau.`,
      `You have no monthly budget yet. Try setting one for ${kat(top.category)} (your largest category). One is enough to start, so it stays easy to track.`,
      `还没有月度预算。先为${kat(top.category)}（您最大的类别）设置一个吧，一个就够，方便跟踪。`,
    );
  }
  if (r.income > 0) {
    const rate = Math.round(((r.income - r.expense) / r.income) * 100);
    return pilihBahasa(
      b,
      `Kamu menyisakan ±${rate}% dari pemasukan. ${rate >= 20 ? "Mantap, pertahankan!" : "Target sehat: sisihkan minimal 20% di awal bulan, bukan dari sisa."}`,
      `You kept about ${rate}% of your income. ${rate >= 20 ? "Great, keep it up!" : "A healthy target: set aside at least 20% at the start of the month, not from what is left."}`,
      `您留下了约 ${rate}% 的收入。${rate >= 20 ? "很棒，继续保持！" : "健康的目标：在月初就存下至少 20%，而不是等月底剩多少存多少。"}`,
    );
  }
  return pilihBahasa(
    b,
    "Catat pemasukan juga, supaya Leosiqra bisa menghitung berapa persen yang berhasil kamu sisihkan tiap bulan.",
    "Record your income too, so Leosiqra can work out what share you set aside each month.",
    "也请记录收入，这样 Leosiqra 才能计算您每月存下了多少比例。",
  );
};

const sendMonthlyReportEmail = async (env: Env, user: { id: string; email: string; name: string; bahasa: string | null }, ym: string, r: MonthlyReport) => {
  const b = keBahasa(user.bahasa);
  const t = (id: string, en: string, zh: string) => pilihBahasa(b, id, en, zh);
  const kat = (c: string) => (b === "id" ? c : namaKategori(c, b));
  const nama = sapaan(b, user.name);
  const origin = PASSWORD_RESET_DEFAULT_ORIGIN;
  const unsubscribeUrl = `${origin}/api/email/unsubscribe?u=${encodeURIComponent(user.id)}&s=${await monthlyReportUnsubscribeSignature(env, user.id)}`;
  const label = formatYmLabel(ym, b);
  const judul = t(`Laporan Keuangan ${label}`, `Financial Report ${label}`, `${label}财务报告`);
  const rp = formatRupiahForPush;
  const net = r.income - r.expense;
  const tip = monthlyReportTip(r, b);
  const masuk = t("Pemasukan", "Income", "收入");
  const keluar = t("Pengeluaran", "Expenses", "支出");
  const selisih = t("Selisih", "Difference", "差额");
  const terbesar = t("Pengeluaran terbesar", "Largest expenses", "最大支出");
  const buka = t("Buka Leosiqra", "Open Leosiqra", "打开 Leosiqra");
  const berhenti = t("Berhenti berlangganan", "Unsubscribe", "退订");
  const HIJAU = ["naik", "#047857"] as const;
  const MERAH = ["turun", "#be123c"] as const;
  const row = (k: string, v: string, kelas = "t1", color = "#071b59") =>
    `<tr><td class="t2 garis" style="padding:9px 0;border-bottom:1px solid #e6edf8;font-size:14px;color:#334766">${k}</td><td class="${kelas} garis" style="padding:9px 0;border-bottom:1px solid #e6edf8;font-size:14px;font-weight:bold;text-align:right;color:${color}">${v}</td></tr>`;
  const topHtml = r.topCategories.length
    ? r.topCategories.map((c, i) => row(`${i + 1}. ${escapeHtml(kat(c.category))}`, rp(c.total))).join("")
    : row(t("Belum ada pengeluaran tercatat", "No expenses recorded yet", "还没有支出记录"), "-");
  const budgetHtml = r.budgets.length
    ? r.budgets
        .slice(0, 5)
        .map((x) => {
          const persen = Math.round((x.spent / x.amount) * 100);
          return row(escapeHtml(kat(x.category)), t(`${persen}% dari ${rp(x.amount)}`, `${persen}% of ${rp(x.amount)}`, `${rp(x.amount)} 的 ${persen}%`), ...(x.spent > x.amount ? MERAH : HIJAU));
        })
        .join("")
    : "";
  const tabel = (isi: string) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${isi}</table>`;
  const html = kerangkaEmail({
    bahasa: b,
    judul,
    intip: t("Ringkasan bulan lalu dari catatanmu.", "Last month's summary from your records.", "您上月的记录汇总。"),
    banner: "umum",
    isi:
      judulEmail(judul) +
      paragraf(
        t(
          `Halo ${escapeHtml(nama)}, ini ringkasan bulan lalu dari catatan kamu di Leosiqra.`,
          `Hi ${escapeHtml(nama)}, here is last month's summary from your Leosiqra records.`,
          `您好，${escapeHtml(nama)}，这是您在 Leosiqra 上月的记录汇总。`,
        ),
      ) +
      tabel(
        row(masuk, rp(r.income), ...HIJAU) +
          row(keluar, rp(r.expense), ...MERAH) +
          row(selisih, `${net < 0 ? "-" : ""}${rp(Math.abs(net))}`, ...(net < 0 ? MERAH : HIJAU)) +
          (r.savingsNet !== 0 ? row(t("Tabungan (bersih)", "Savings (net)", "储蓄（净额）"), `${r.savingsNet < 0 ? "-" : ""}${rp(Math.abs(r.savingsNet))}`) : ""),
      ) +
      subjudul(terbesar) +
      tabel(topHtml) +
      (budgetHtml ? subjudul(t("Status budget", "Budget status", "预算状态")) + tabel(budgetHtml) : "") +
      kotakInfo(`<b>💡 ${t("Tips bulan ini", "Tip of the month", "本月小建议")}</b><br>${escapeHtml(tip)}`) +
      tombol(buka, `${origin}/dashboard`),
    kaki: `${t(
      'Kamu menerima email ini karena menyalakan "Laporan bulanan via email" di Profil Leosiqra.',
      "You receive this email because the monthly email report is turned on in your Leosiqra Profile.",
      "您收到此邮件，是因为在 Leosiqra 个人资料中开启了每月邮件报告。",
    )} <a class="t3" href="${unsubscribeUrl}" style="color:#5f6f8a">${berhenti}</a>.`,
  });
  const textBody =
    `${judul}\n\n` +
    `${masuk}: ${rp(r.income)}\n${keluar}: ${rp(r.expense)}\n${selisih}: ${net < 0 ? "-" : ""}${rp(Math.abs(net))}\n` +
    (r.topCategories.length ? `\n${terbesar}:\n${r.topCategories.map((c, i) => `${i + 1}. ${kat(c.category)}: ${rp(c.total)}`).join("\n")}\n` : "") +
    `\n${t("Tips", "Tip", "建议")}: ${tip}\n\n${buka}: ${origin}/dashboard\n${berhenti}: ${unsubscribeUrl}`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
      "idempotency-key": `monthly-report/${ym}/${user.id}`,
    },
    body: JSON.stringify({
      from: env.RESEND_FROM || "Leosiqra <no-reply@leosiqra.com>",
      to: [user.email],
      subject: b === "id" ? `${judul} — Leosiqra` : `${judul} | Leosiqra`,
      html,
      text: textBody,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
};

export const sendMonthlyReports = async (env: Env) => {
  if (!env.RESEND_API_KEY) return;
  const today = todayWIB();
  if (Number(today.slice(8, 10)) > MONTHLY_REPORT_LAST_DAY) return;
  const [y, m] = today.slice(0, 7).split("-").map(Number);
  const period = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  await env.DB.prepare(`DELETE FROM monthly_report_log WHERE period = ? AND status = 'mengirim' AND created_at < ?`)
    .bind(period, new Date(Date.now() - 6 * 3600e3).toISOString())
    .run();

  const { results } = await env.DB.prepare(
    `SELECT u.id, u.email, u.name, ${sqlBahasa("u.id")} AS bahasa
       FROM users u
      WHERE json_valid(u.metadata_json) AND json_extract(u.metadata_json, ?) = 1
        AND NOT EXISTS (SELECT 1 FROM monthly_report_log l WHERE l.user_id = u.id AND l.period = ?)
      LIMIT ?`
  )
    .bind(MONTHLY_REPORT_META_PATH, period, MONTHLY_REPORT_MAX_PER_RUN)
    .all<{ id: string; email: string; name: string; bahasa: string | null }>();

  for (const user of results ?? []) {
    const claim = await env.DB.prepare(
      `INSERT OR IGNORE INTO monthly_report_log (user_id, period, status, created_at) VALUES (?, ?, 'mengirim', ?)`
    )
      .bind(user.id, period, nowIso())
      .run();
    if (!claim.meta.changes) continue;
    try {
      const report = await buildMonthlyReport(env, user.id, period);
      if (report.txCount === 0) {
        await env.DB.prepare(`UPDATE monthly_report_log SET status = 'kosong' WHERE user_id = ? AND period = ?`).bind(user.id, period).run();
        continue;
      }
      await sendMonthlyReportEmail(env, user, period, report);
      await env.DB.prepare(`UPDATE monthly_report_log SET status = 'terkirim' WHERE user_id = ? AND period = ?`).bind(user.id, period).run();
    } catch (error) {
      console.error(`Gagal mengirim laporan bulanan ${period} ke user ${user.id}:`, error);
      await env.DB.prepare(`DELETE FROM monthly_report_log WHERE user_id = ? AND period = ? AND status = 'mengirim'`)
        .bind(user.id, period)
        .run()
        .catch(() => undefined);
    }
  }
};

import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import { transactionExportRows } from "../uang/ekspor";
import { todayWIB, nowIso } from "../dasar/umum";
import { bahasaUser, type BahasaUser, pilihBahasa } from "../dasar/bahasa";
import { formatRupiahForPush } from "../notifikasi/push";
import { isInvestmentCategory } from "./hitung-bulanan";
import { formatYmLabel } from "./nama-bulan";
import { sapaan } from "../akun/perangkat";
import { kerangkaEmail, judulEmail, paragraf, aman as escapeHtml, kotakInfo, tombol, catatanKecil } from "../../../src/lib/email/template";
import { PASSWORD_RESET_DEFAULT_ORIGIN } from "../akun/lupa-sandi";
import { csvCell } from "../dasar/masukan";
import { bytesToBase64 } from "../ai/suara";

const EMAIL_DATA_PER_USER = 2;
const EMAIL_DATA_TOTAL = 25;

export async function handleEmailData(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const { user } = authResult.session;
  const payload = await parseJson<{ from?: unknown; to?: unknown }>(request);
  const kosong = (v: unknown) => v === undefined || v === null || v === "";
  const ymd = (v: unknown) => {
    if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
    const waktu = Date.parse(`${v}T00:00:00Z`);
    return !Number.isNaN(waktu) && new Date(waktu).toISOString().slice(0, 10) === v ? v : null;
  };
  const from = ymd(payload?.from);
  const to = ymd(payload?.to);
  if ((!kosong(payload?.from) && !from) || (!kosong(payload?.to) && !to) || (from && to && from > to)) {
    return json({ error: "Rentang tanggal tidak valid." }, { status: 400 });
  }
  if (!env.RESEND_API_KEY) return json({ error: "Pengiriman email belum aktif. Coba lagi nanti." }, { status: 503 });

  const rows = await transactionExportRows(env, user.id, { from, to });
  if (rows.length <= 1) return json({ error: "Belum ada transaksi di rentang tanggal ini." }, { status: 400 });

  const hari = todayWIB();
  let period = "";
  for (let i = 1; i <= EMAIL_DATA_PER_USER && !period; i++) {
    const calon = `data/${hari}/${i}`;
    const klaim = await env.DB.prepare(
      `INSERT OR IGNORE INTO monthly_report_log (user_id, period, status, created_at)
       SELECT ?, ?, 'mengirim', ?
        WHERE (SELECT COUNT(*) FROM monthly_report_log WHERE period LIKE 'data/%' AND created_at >= ?) < ?`
    )
      .bind(user.id, calon, nowIso(), nowIso().slice(0, 10), EMAIL_DATA_TOTAL)
      .run();
    if (klaim.meta.changes) period = calon;
  }
  if (!period) {
    const terpakai = await env.DB.prepare("SELECT COUNT(*) AS n FROM monthly_report_log WHERE user_id = ? AND period LIKE ?")
      .bind(user.id, `data/${hari}/%`)
      .first<{ n: number }>();
    return json(
      {
        error:
          Number(terpakai?.n) >= EMAIL_DATA_PER_USER
            ? `Kirim data ke email maksimal ${EMAIL_DATA_PER_USER} kali sehari. Coba lagi besok.`
            : "Kiriman email hari ini sudah penuh. Coba lagi besok.",
      },
      { status: 429 }
    );
  }

  try {
    await sendEmailData(env, user, bahasaUser(request), { from, to }, rows);
  } catch (error) {
    console.error(`Gagal mengirim data ke email user ${user.id}:`, error);
    await env.DB.prepare("DELETE FROM monthly_report_log WHERE user_id = ? AND period = ?").bind(user.id, period).run().catch(() => undefined);
    return json({ error: "Email gagal dikirim. Coba lagi sebentar lagi." }, { status: 502 });
  }
  await env.DB.prepare("UPDATE monthly_report_log SET status = 'terkirim' WHERE user_id = ? AND period = ?")
    .bind(user.id, period)
    .run()
    .catch((error) => console.error("Gagal menandai email data:", error));
  return json({ ok: true, email: user.email, jumlah: rows.length - 1 });
}

const sendEmailData = async (
  env: Env,
  user: { id: string; email: string; name: string },
  b: BahasaUser,
  range: { from: string | null; to: string | null },
  rows: (string | number)[][]
) => {
  const t = (id: string, en: string, zh: string) => pilihBahasa(b, id, en, zh);
  const rp = formatRupiahForPush;
  const { results } = await env.DB.prepare(
    `SELECT type, category, SUM(COALESCE(NULLIF(amount_idr, 0), amount)) AS total
       FROM transactions
      WHERE user_id = ? AND type IN ('pemasukan', 'pengeluaran') AND COALESCE(related_type, '') <> 'investasi'
        AND (? IS NULL OR substr(date, 1, 10) >= ?) AND (? IS NULL OR substr(date, 1, 10) <= ?)
      GROUP BY type, category`
  )
    .bind(user.id, range.from, range.from, range.to, range.to)
    .all<{ type: string; category: string; total: number }>();
  let masuk = 0;
  let keluar = 0;
  for (const r of results ?? []) {
    if (r.type === "pemasukan") masuk += Number(r.total) || 0;
    else if (!isInvestmentCategory(r.category)) keluar += Number(r.total) || 0;
  }

  const jumlah = rows.length - 1;
  const tgl = (ymd: string) => {
    const [y, m, d] = ymd.split("-").map(Number);
    return b === "zh" ? `${y}年${m}月${d}日` : `${d} ${formatYmLabel(ymd.slice(0, 7), b)}`;
  };
  const rentang =
    range.from || range.to
      ? `${range.from ? tgl(range.from) : t("Awal", "Start", "开始")} – ${tgl(range.to ?? todayWIB())}`
      : t("Semua transaksi", "All transactions", "所有交易");
  const judul = t("Data keuanganmu dari Leosiqra", "Your financial data from Leosiqra", "您的 Leosiqra 财务数据");
  const baris: [string, string][] = [
    [t("Rentang", "Period", "时间范围"), rentang],
    [t("Jumlah transaksi", "Transactions", "交易数量"), String(jumlah)],
    [t("Pemasukan", "Income", "收入"), rp(masuk)],
    [t("Pengeluaran", "Expenses", "支出"), rp(keluar)],
  ];
  const buka = t("Buka Leosiqra", "Open Leosiqra", "打开 Leosiqra");
  const isiFile = t(
    "File CSV-nya terlampir dan bisa dibuka di Excel atau Google Sheets.",
    "The CSV file is attached. You can open it in Excel or Google Sheets.",
    "CSV 文件已附在邮件中，可用 Excel 或 Google 表格打开。",
  );
  const batas =
    jumlah >= 5000
      ? t(" Isinya 5.000 transaksi terbaru di rentang itu.", " It holds the 5,000 most recent transactions in that period.", " 文件包含该时间范围内最近的 5,000 笔交易。")
      : "";
  const jaga = t(
    "Email ini berisi data keuanganmu, jadi jangan diteruskan ke orang yang tidak kamu percaya.",
    "This email contains your financial data, so do not forward it to anyone you do not trust.",
    "此邮件包含您的财务数据，请勿转发给不信任的人。",
  );
  const alasan = t(
    "Email ini dikirim karena ada permintaan kirim data dari akun Leosiqra kamu. Bukan kamu? Segera ganti kata sandi.",
    "This email was sent because your Leosiqra account asked for this data. Not you? Change your password right away.",
    "此邮件因您的 Leosiqra 账户请求发送数据而发出。不是您本人操作？请立即更改密码。",
  );
  const nama = sapaan(b, user.name);
  const halo = (n: string) => t(`Halo ${n}, ini data transaksi yang kamu minta.`, `Hi ${n}, here is the transaction data you asked for.`, `您好，${n}，这是您请求的交易数据。`);
  const tabel = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${baris
    .map(
      ([k, v]) =>
        `<tr><td class="t2 garis" style="padding:9px 0;border-bottom:1px solid #e6edf8;font-size:14px;color:#334766">${k}</td><td class="t1 garis" style="padding:9px 0;border-bottom:1px solid #e6edf8;font-size:14px;font-weight:bold;text-align:right;color:#071b59">${v}</td></tr>`
    )
    .join("")}</table>`;
  const html = kerangkaEmail({
    bahasa: b,
    judul,
    intip: isiFile,
    banner: "umum",
    isi: judulEmail(judul) + paragraf(escapeHtml(halo(nama))) + tabel + kotakInfo(isiFile + batas) + tombol(buka, `${PASSWORD_RESET_DEFAULT_ORIGIN}/dashboard`) + catatanKecil(jaga),
    kaki: alasan,
  });
  const text = `${halo(nama)}\n\n${baris.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${isiFile}${batas}\n${jaga}\n\n${buka}: ${PASSWORD_RESET_DEFAULT_ORIGIN}/dashboard\n\n${alasan}`;
  const csv = "\ufeff" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const akhiran = range.from || range.to ? `${range.from ?? "awal"}_${range.to ?? todayWIB()}` : todayWIB();

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: env.RESEND_FROM || "Leosiqra <no-reply@leosiqra.com>",
      to: [user.email],
      subject: judul,
      html,
      text,
      attachments: [{ filename: `leosiqra-transaksi-${akhiran}.csv`, content: bytesToBase64(new TextEncoder().encode(csv)), content_type: "text/csv; charset=utf-8" }],
    }),
  });
  if (!response.ok) throw new Error(`Resend ${response.status}: ${(await response.text()).slice(0, 300)}`);
};

import { type Env } from "./dasar/env";
import { todayWIB } from "./dasar/umum";
import { sendTelegramNotification } from "./notifikasi/telegram";

const TANPA_ISI = new Set([
  "sessions",
  "staff_sessions",
  "login_otps",
  "login_approvals",
  "password_resets",
  "password_reset_tokens",
  "auth_rate_limits",
  "app_secrets",
  "mcp_tokens",
  "mcp_refresh_tokens",
  "mcp_oauth_codes",
]);
const TABEL_PER_KUERI = 5;
const KOLOM_PER_KELOMPOK = 20;
const BARIS_PER_BAGIAN = 200;

type Benda = { type: "table" | "index" | "view" | "trigger"; name: string; sql: string; kolom: string | null };

const kutip = (nama: string) => `"${nama.replaceAll('"', '""')}"`;
const teks = (isi: string) => `'${isi.replaceAll("'", "''")}'`;

const kueriTabel = ({ name, kolom }: Benda) => {
  const daftar = JSON.parse(kolom ?? "[]") as string[];
  const kelompok = Array.from({ length: Math.ceil(daftar.length / KOLOM_PER_KELOMPOK) }, (_, i) =>
    `(${daftar.slice(i * KOLOM_PER_KELOMPOK, (i + 1) * KOLOM_PER_KELOMPOK).map((k) => `quote(${kutip(k)})`).join(" || ',' || ")})`,
  );
  const awal = `INSERT INTO ${kutip(name)} VALUES (`;
  return `SELECT ${teks(name)} AS tabel, COUNT(*) AS jumlah, group_concat(baris, char(10)) AS isi FROM (SELECT (ROW_NUMBER() OVER (ORDER BY rowid) - 1) / ${BARIS_PER_BAGIAN} AS bagian, ${teks(awal)} || ${kelompok.join(" || ',' || ")} || ');' AS baris FROM ${kutip(name)} ORDER BY rowid) GROUP BY bagian`;
};

const namaBerkas = () => `${todayWIB()}.sql`;

export const cadangkanDatabase = async (env: Env) => {
  const ember = env.BUCKET_CADANGAN;
  if (!ember || (await ember.head(namaBerkas()))) return;
  const benda =
    (
      await env.DB.prepare(
        `SELECT m.type, m.name, m.sql, CASE WHEN m.type = 'table' THEN (SELECT json_group_array(p.name) FROM pragma_table_info(m.name) p) END AS kolom
           FROM sqlite_master m
          WHERE m.sql IS NOT NULL AND m.name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND m.name NOT LIKE '\\_cf\\_%' ESCAPE '\\'
          ORDER BY CASE m.type WHEN 'table' THEN 0 WHEN 'index' THEN 1 WHEN 'view' THEN 2 ELSE 3 END, m.name`,
      ).all<Benda>()
    ).results ?? [];
  const tabel = benda.filter((b) => b.type === "table");
  const berisi = tabel.filter((b) => !TANPA_ISI.has(b.name));
  const kueri = Array.from({ length: Math.ceil(berisi.length / TABEL_PER_KUERI) }, (_, i) =>
    env.DB.prepare(berisi.slice(i * TABEL_PER_KUERI, (i + 1) * TABEL_PER_KUERI).map(kueriTabel).join(" UNION ALL ")),
  );
  const hasil = (await env.DB.batch<{ tabel: string; jumlah: number; isi: string }>(kueri)).flatMap((h) => h.results ?? []);
  if (!hasil.some((h) => h.tabel === "users")) throw new Error("Cadangan kosong.");
  const jumlah = Object.fromEntries(berisi.map((b) => [b.name, 0]));
  for (const h of hasil) jumlah[h.tabel] += h.jumlah;
  const isi = [
    "PRAGMA defer_foreign_keys = ON;",
    ...tabel.map((b) => `${b.sql};`),
    ...hasil.map((h) => h.isi),
    ...benda.filter((b) => b.type !== "table").map((b) => `${b.sql};`),
    `-- jumlah ${JSON.stringify(jumlah)}`,
    "",
  ].join("\n");
  await ember.put(namaBerkas(), isi, { httpMetadata: { contentType: "application/sql" } });
};

export const periksaCadangan = async (env: Env) => {
  if (!env.BUCKET_CADANGAN || (await env.BUCKET_CADANGAN.head(namaBerkas()))) return;
  await sendTelegramNotification(env, "🚨 <b>Cadangan database hari ini gagal dibuat</b>\nBuka Claude dan minta cek cadangan harian.");
};

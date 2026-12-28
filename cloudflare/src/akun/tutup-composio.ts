import { type Env } from "../dasar/env";
import { nowIso, generateId } from "../dasar/umum";
import { coinAmount, fmtLsq } from "../langganan/koin";
import { sendWebPushToUser } from "../notifikasi/push";

const COMPOSIO_HARI = 30;
const COMPOSIO_NAMA: Record<string, string> = { gmail: "Gmail", googlecalendar: "Google Calendar", googlesheets: "Google Sheets", notion: "Notion", slack: "Slack" };
const COMPOSIO_SINKRON = ["gmailInbox", "calendarSync", "sheetsSync", "notionReport", "slackInbox"];

const hitungLsqSisa = (sampai: unknown, dibayar: number[], sekarang = Date.now()) => {
  const akhir = typeof sampai === "string" ? Date.parse(sampai) : NaN;
  let sisa = Number.isFinite(akhir) ? (akhir - sekarang) / 86_400_000 : 0;
  let total = 0;
  for (const harga of dibayar) {
    if (sisa <= 0) break;
    total += (Math.min(sisa, COMPOSIO_HARI) / COMPOSIO_HARI) * harga;
    sisa -= COMPOSIO_HARI;
  }
  return Math.ceil(total - 1e-6);
};

const cabutAkunComposio = async (env: Env, userId: string) => {
  const kunci = (env.COMPOSIO_API_KEY ?? "").trim();
  if (!kunci) return;
  const panggil = async (jalur: string, method = "GET") => {
    const res = await fetch(`https://backend.composio.dev/api/v3.1/connected_accounts${jalur}`, { method, headers: { "x-api-key": kunci } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  };
  const { items } = (await (await panggil(`?user_ids=${encodeURIComponent(userId)}&limit=20`)).json()) as { items?: { id?: unknown; user_id?: unknown }[] };
  for (const akun of items ?? []) {
    if (typeof akun.id === "string" && akun.user_id === userId) await panggil(`/${encodeURIComponent(akun.id)}`, "DELETE");
  }
};

export const tutupComposio = async (env: Env) => {
  try {
    const user = await env.DB.prepare(
      `SELECT id, json_extract(metadata_json, '$.appActive') AS aktif,
              ${COMPOSIO_SINKRON.map((k) => `COALESCE(json_extract(metadata_json, '$.${k}.enabled'), 0)`).join(" + ")} AS dipakai
         FROM users
        WHERE json_valid(metadata_json)
          AND (${["appActive", ...COMPOSIO_SINKRON].map((k) => `json_type(metadata_json, '$.${k}') IS NOT NULL`).join(" OR ")})
        LIMIT 1`
    ).first<{ id: string; aktif: string | null; dipakai: number }>();
    if (!user) return;

    const { results } = await env.DB.prepare(
      "SELECT idem_key, -amount AS harga FROM coin_ledger WHERE user_id = ? AND kind = 'app_activation' AND amount < 0 ORDER BY created_at DESC LIMIT 100"
    )
      .bind(user.id)
      .all<{ idem_key: string; harga: number }>();
    let masaAktif: Record<string, unknown> = {};
    try {
      masaAktif = (JSON.parse(user.aktif ?? "{}") as Record<string, unknown> | null) ?? {};
    } catch {
    }
    const kembali = Object.entries(COMPOSIO_NAMA)
      .map(([toolkit, nama]) => ({
        toolkit,
        nama,
        jumlah: hitungLsqSisa(masaAktif[toolkit], (results ?? []).filter((r) => r.idem_key.startsWith(`app:${toolkit}:`)).map((r) => Number(r.harga))),
      }))
      .filter((k) => k.jumlah > 0);

    await cabutAkunComposio(env, user.id).catch((error) => console.error("Cabut sambungan Composio gagal:", error instanceof Error ? error.message : error));

    const now = nowIso();
    const hasil = await env.DB.batch([
      ...kembali.map((k) =>
        env.DB.prepare(
          `INSERT OR IGNORE INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, note, created_at)
           SELECT ?, id, ?, 'app_activation_refund', 0, ?, ?, ? FROM users
            WHERE id = ? AND json_valid(metadata_json) AND json_extract(metadata_json, '$.appActive') IS ?`
        ).bind(generateId(), coinAmount(k.jumlah), `refund:app:${k.toolkit}:${user.id}:${masaAktif[k.toolkit]}`, `Sisa masa aktif ${k.nama}`, now, user.id, user.aktif)
      ),
      env.DB.prepare(
        `UPDATE users SET metadata_json = json_remove(metadata_json, '$.appActive', '$.appRemind', '$.cekManual_gmailInbox', '$.cekManual_slackInbox', ${COMPOSIO_SINKRON.map((k) => `'$.${k}'`).join(", ")})
          WHERE id = ? AND json_valid(metadata_json) AND json_extract(metadata_json, '$.appActive') IS ?`
      ).bind(user.id, user.aktif),
    ]);
    const total = kembali.reduce((n, k, i) => n + (hasil[i].meta.changes ? k.jumlah : 0), 0);
    const ditutup = hasil[hasil.length - 1].meta.changes > 0;
    const ganti = "Kalender, Sheets, dan email bank sekarang punya cara baru tanpa pihak ketiga.";
    if (total > 0) await sendWebPushToUser(env, user.id, "Sambungan aplikasi lama dihentikan", `Sisa masa aktifmu dikembalikan: ${fmtLsq(total)}. ${ganti}`, "/aplikasi");
    else if (ditutup && user.dipakai && !kembali.length) await sendWebPushToUser(env, user.id, "Sambungan aplikasi lama dihentikan", ganti, "/aplikasi");
  } catch (error) {
    console.error("Penutupan Composio gagal:", error instanceof Error ? error.message : error);
  }
};

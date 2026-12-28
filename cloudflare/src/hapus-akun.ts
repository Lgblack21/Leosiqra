// Hapus data pengguna sampai habis: baris D1, foto di R2, dan gambar di Cloudinary.
//
// Banyak tabel lama tidak punya FK ke users (meals, health_*, notifications, tim usaha, dst.), jadi
// ON DELETE CASCADE saja tidak cukup. Daftar di bawah WAJIB ditambah setiap ada tabel baru yang menyimpan
// user_id atau owner_id. Tabel yang belum ada di database (migrasi belum dijalankan) dilewati.

import { FOLDER_BUKTI } from "./bukti-bayar";

type EnvHapus = {
  DB: D1Database;
  FILES_BUCKET?: R2Bucket;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
};

// Isi catatan pengguna. Dihapus oleh "Reset semua data" DAN "Hapus akun". Urutan penting: transactions
// menunjuk accounts dengan RESTRICT, dan sesi tim menunjuk shop_staff.
const DATA_CATATAN: readonly (readonly [tabel: string, kolom: string])[] = [
  ["transaction_attachments", "user_id"],
  ["tx_places", "user_id"],
  ["transactions", "user_id"],
  ["recurring", "user_id"],
  ["accounts", "user_id"],
  ["budgets", "user_id"],
  ["categories", "user_id"],
  ["currencies", "user_id"],
  ["investments", "user_id"],
  ["savings", "user_id"],
  ["subscriptions", "user_id"],
  ["inbox_items", "user_id"],
  ["email_masuk", "user_id"],
  ["tax_settings", "user_id"],
  ["ai_chats", "user_id"],
  ["ai_chat_events", "user_id"],
  ["uploads", "user_id"],
  ["items", "user_id"],
  ["collectible_value_history", "user_id"],
  ["collectibles", "user_id"],
  ["listings", "user_id"],
  ["stories", "user_id"],
  ["canvases", "user_id"],
  ["reminders", "user_id"],
  ["notifications", "user_id"],
  ["focus_sessions", "user_id"],
  ["meals", "user_id"],
  ["health_checks", "user_id"],
  ["health_claims", "user_id"],
  ["health_policies", "user_id"],
  ["fit_habit_logs", "user_id"],
  ["fit_habits", "user_id"],
  ["fit_coach", "user_id"],
  ["fit_workouts", "user_id"],
  ["fit_programs", "user_id"],
  ["fit_weights", "user_id"],
  ["fit_profiles", "user_id"],
  ["shop_loans", "owner_id"],
  ["shop_borrowers", "owner_id"],
  ["shop_loan_settings", "owner_id"],
  ["shop_recipes", "owner_id"],
  ["shop_stock_moves", "owner_id"],
  ["shop_materials", "owner_id"],
  ["shop_entries", "owner_id"],
  ["shop_accounts", "owner_id"],
  ["shop_costs", "owner_id"],
  ["shop_recurring", "owner_id"],
  ["shop_customers", "owner_id"],
  ["shop_invoices", "owner_id"],
  ["shop_staff", "owner_id"],
  ["shops", "user_id"],
];

// Data akun yang tetap ada saat reset, tapi tidak boleh tersisa setelah akun dihapus.
const DATA_AKUN: readonly (readonly [tabel: string, kolom: string])[] = [
  ["native_push_tokens", "user_id"],
  ["push_subscriptions", "user_id"],
  ["funnel_events", "user_id"],
  ["signup_sources", "user_id"],
  ["feedback", "user_id"],
  ["monthly_report_log", "user_id"],
  ["app_devices", "user_id"],
  ["login_otps", "user_id"],
  ["login_approvals", "user_id"],
  ["two_factor_recovery_codes", "user_id"],
  ["password_reset_tokens", "user_id"],
  ["password_resets", "user_id"],
  ["api_tokens", "user_id"],
  ["mcp_activity", "user_id"],
  ["mcp_idempotency", "user_id"],
  ["mcp_oauth_codes", "user_id"],
  ["mcp_refresh_tokens", "user_id"],
  ["mcp_tokens", "user_id"],
  ["coin_withdrawals", "user_id"],
  ["coin_ledger", "user_id"],
  ["referral_codes", "user_id"],
  ["payments", "user_id"],
  ["sw_members", "user_id"],
  ["sessions", "user_id"],
];

// Semua foto pengguna di R2 memakai pola <folder>/<userId>/...
const FOLDER_FOTO = ["attachments", "items", "collectibles", "listings", "stories", "meals", "nota", "pinjaman", "tim"] as const;
// Mengikuti baris payments: tetap ada saat reset, hilang saat akun dihapus.
const FOLDER_FOTO_AKUN = [...FOLDER_FOTO, FOLDER_BUKTI] as const;

const tabelAda = async (env: EnvHapus) => {
  const r = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all<{ name: string }>();
  return new Set((r.results ?? []).map((x) => x.name));
};

const perintahHapus = (env: EnvHapus, ada: Set<string>, daftar: readonly (readonly [string, string])[], userId: string) => [
  ...(ada.has("staff_sessions") && ada.has("shop_staff")
    ? [env.DB.prepare("DELETE FROM staff_sessions WHERE staff_id IN (SELECT id FROM shop_staff WHERE owner_id = ?)").bind(userId)]
    : []),
  ...daftar.filter(([t]) => ada.has(t)).map(([t, k]) => env.DB.prepare(`DELETE FROM ${t} WHERE ${k} = ?`).bind(userId)),
];

/** Foto di R2. Melempar galat kalau gagal, supaya pemanggil berhenti dan pengguna bisa mencoba lagi. */
const hapusFotoR2 = async (env: EnvHapus, userId: string, folderFoto: readonly string[] = FOLDER_FOTO) => {
  const bucket = env.FILES_BUCKET;
  if (!bucket || !userId) return;
  for (const folder of folderFoto) {
    for (;;) {
      const hal = await bucket.list({ prefix: `${folder}/${userId}/`, limit: 500 });
      if (!hal.objects.length) break;
      await bucket.delete(hal.objects.map((o) => o.key));
      if (!hal.truncated) break;
    }
  }
};

/**
 * Gambar di Cloudinary (foto profil, logo, bukti bayar lama): folder per akun, lihat handleCloudinarySignature.
 * Hasilnya dicatat ke log admin karena layanan ini di luar database kita dan bisa gagal sendiri.
 */
const hapusFotoCloudinary = async (env: EnvHapus, userId: string) => {
  const id = userId.replace(/[^\w-]/g, "");
  if (!id || !env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) return false;
  try {
    const url = `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/resources/image/upload?prefix=${encodeURIComponent(`leosiqra/${id}/`)}&invalidate=true`;
    const r = await fetch(url, { method: "DELETE", headers: { authorization: `Basic ${btoa(`${env.CLOUDINARY_API_KEY}:${env.CLOUDINARY_API_SECRET}`)}` } });
    if (!r.ok) console.error("Hapus gambar Cloudinary gagal:", r.status);
    return r.ok;
  } catch (e) {
    console.error("Hapus gambar Cloudinary gagal:", e instanceof Error ? e.message : e);
    return false;
  }
};

/** Izin data kesehatan dicabut: catatan makan, cek, polis, klaim, olahraga, dan profil kesehatan dihapus. */
const TABEL_KESEHATAN = /^(meals|health_|fit_)/;
export const hapusDataKesehatan = async (env: EnvHapus, userId: string) => {
  await hapusFotoR2(env, userId, ["meals"]);
  const daftar = DATA_CATATAN.filter(([t]) => TABEL_KESEHATAN.test(t));
  const ada = await tabelAda(env);
  await env.DB.batch([
    ...daftar.filter(([t]) => ada.has(t)).map(([t, k]) => env.DB.prepare(`DELETE FROM ${t} WHERE ${k} = ?`).bind(userId)),
    env.DB.prepare("UPDATE users SET metadata_json = json_remove(metadata_json, '$.healthProfile') WHERE id = ? AND json_valid(metadata_json)").bind(userId),
  ]);
};

/** Reset semua data: catatan dan fotonya hilang, akun, langganan, dan LSQ tetap ada. */
export const hapusDataCatatan = async (env: EnvHapus, userId: string, tambahan: D1PreparedStatement[]) => {
  await hapusFotoR2(env, userId);
  await env.DB.batch([...perintahHapus(env, await tabelAda(env), DATA_CATATAN, userId), ...tambahan]);
};

/**
 * Hapus akun dan seluruh datanya. Semua baris dihapus dalam satu transaksi D1: berhasil semua atau tidak sama
 * sekali. Dua hal yang sengaja disisakan, tanpa identitas pengguna:
 *   1. pembayaran yang sudah disetujui (tanggal, nominal, paket) untuk pembukuan;
 *   2. catatan bahwa sebuah akun dihapus, dengan nomor acuan.
 */
export const hapusAkunTuntas = async (env: EnvHapus, userId: string, oleh: "pengguna" | "admin", emailAdmin?: string) => {
  const akun = await env.DB.prepare("SELECT email FROM users WHERE id = ?").bind(userId).first<{ email: string }>();
  if (!akun) return null;
  const ada = await tabelAda(env);
  const acuan = `HPS-${crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`;
  await hapusFotoR2(env, userId, FOLDER_FOTO_AKUN);
  const cloudinary = await hapusFotoCloudinary(env, userId);

  const kini = new Date().toISOString();
  const DIHAPUS = "(akun dihapus)";
  const perintah: D1PreparedStatement[] = [];
  if (ada.has("admin_logs")) {
    perintah.push(
      env.DB.prepare(
        `UPDATE admin_logs SET admin_email = REPLACE(admin_email, ?1, ?2), target = REPLACE(target, ?1, ?2), note = REPLACE(note, ?1, ?2),
                payload_json = REPLACE(payload_json, ?1, ?2)
          WHERE target = ?1 OR admin_email = ?1 OR instr(note, ?1) > 0 OR instr(COALESCE(payload_json, ''), ?1) > 0`
      ).bind(akun.email, DIHAPUS),
      env.DB.prepare(
        `INSERT INTO admin_logs (id, admin_email, action, target, note, color, timestamp, created_at)
         SELECT 'arsip-' || id, 'sistem', 'ARSIP_PEMBAYARAN', id,
                'Rp' || CAST(CAST(amount AS INTEGER) AS TEXT) || ' · ' || COALESCE(CASE WHEN json_valid(package_json) THEN json_extract(package_json, '$.name') END, 'paket') ||
                ' · dibuat ' || substr(created_at, 1, 10) || ' · disetujui ' || COALESCE(substr(approved_at, 1, 10), '-'),
                'blue', ?2, ?2
           FROM payments WHERE user_id = ?1 AND status = 'DISETUJUI'`
      ).bind(userId, kini),
      env.DB.prepare(
        "INSERT INTO admin_logs (id, admin_email, action, target, note, color, timestamp, created_at) VALUES (?1, ?2, ?3, ?4, ?5, 'rose', ?6, ?6)"
      ).bind(
        crypto.randomUUID(),
        oleh === "admin" ? emailAdmin ?? "admin" : "sistem",
        oleh === "admin" ? "DELETE_USER" : "DELETE_OWN_ACCOUNT",
        acuan,
        `${oleh === "admin" ? "Akun dihapus admin" : "Pengguna menghapus akunnya sendiri"}. Gambar Cloudinary: ${cloudinary ? "terhapus" : "cek manual"}.`,
        kini
      )
    );
  }
  perintah.push(...perintahHapus(env, ada, [...DATA_CATATAN, ...DATA_AKUN], userId));
  if (ada.has("sw_activity")) perintah.push(env.DB.prepare("UPDATE sw_activity SET actor_id = NULL WHERE actor_id = ?").bind(userId));
  perintah.push(env.DB.prepare("DELETE FROM users WHERE id = ?").bind(userId));
  await env.DB.batch(perintah);
  return { acuan };
};

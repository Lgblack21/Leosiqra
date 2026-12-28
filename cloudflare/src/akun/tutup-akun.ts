import { type Env } from "../dasar/env";
import { type BahasaUser, bahasaUser } from "../dasar/bahasa";
import { json, parseJson, jsonWithCookies } from "../dasar/http";
import { emailAkunDihapus } from "../../../src/lib/email/template";
import { sapaan } from "./perangkat";
import { requireSession } from "./akses";
import { checkRateLimit } from "../dasar/batas";
import { verifyPassword } from "./sandi";
import { ownsSharedWallet } from "../dompet-bersama/pemilik";
import { hapusAkunTuntas, hapusDataCatatan } from "../hapus-akun";
import { clearSessionCookie, clearRoleCookie } from "./sesi";

const DELETE_ACCOUNT_PHRASE = "HAPUS AKUN";

const kirimEmailAkunDihapus = async (env: Env, to: string, nama: string, acuan: string, b: BahasaUser) => {
  if (!env.RESEND_API_KEY) return false;
  try {
    const { subject, html, text } = emailAkunDihapus({ bahasa: b, nama: sapaan(b, nama), acuan });
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env.RESEND_FROM || "Leosiqra <no-reply@leosiqra.com>", to: [to], subject, html, text }),
    });
    if (!response.ok) console.error("Email akun dihapus gagal:", response.status);
    return response.ok;
  } catch (error) {
    console.error("Email akun dihapus gagal:", error instanceof Error ? error.message : error);
    return false;
  }
};

export async function handleDeleteOwnAccount(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const me = authResult.session.user;

  if (!(await checkRateLimit(env, [`delete-account:${me.id}`]))) {
    return json({ error: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." }, { status: 429 });
  }

  const payload = await parseJson<{ currentPassword?: string; confirm?: string }>(request);
  if (String(payload.confirm ?? "").trim().toUpperCase() !== DELETE_ACCOUNT_PHRASE) {
    return json({ error: `Ketik persis "${DELETE_ACCOUNT_PHRASE}" untuk konfirmasi.` }, { status: 400 });
  }

  const user = await env.DB.prepare("SELECT id, name, email, role, password_hash FROM users WHERE id = ?")
    .bind(me.id)
    .first<{ id: string; name: string; email: string; role: string; password_hash: string }>();
  if (!user) return json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  if (user.role === "admin") {
    return json({ error: "Akun admin tidak bisa dihapus dari sini." }, { status: 403 });
  }
  if (!user.password_hash.startsWith("oauth$")) {
    if (!payload.currentPassword) return json({ error: "Kata sandi saat ini wajib diisi." }, { status: 400 });
    const verification = await verifyPassword(env, payload.currentPassword, user.password_hash);
    if (!verification.ok) return json({ error: "Kata sandi saat ini tidak sesuai." }, { status: 401 });
  }

  if (await ownsSharedWallet(env, user.id)) {
    return json(
      { error: "Kamu masih pemilik dompet bersama. Serahkan kepemilikan atau hapus dompetnya dulu, lalu coba lagi." },
      { status: 409 }
    );
  }

  let hasil: { acuan: string } | null;
  try {
    hasil = await hapusAkunTuntas(env, user.id, "pengguna");
  } catch (error) {
    console.error("Hapus akun sendiri gagal:", error instanceof Error ? error.message : error);
    return json({ error: "Akun belum bisa dihapus karena gangguan server. Coba lagi nanti atau hubungi kami." }, { status: 500 });
  }
  const terkirim = await kirimEmailAkunDihapus(env, user.email, user.name, hasil?.acuan ?? "", bahasaUser(request));
  return jsonWithCookies({ ok: true, acuan: hasil?.acuan ?? null, emailTerkirim: terkirim }, [clearSessionCookie(env), clearRoleCookie(env)]);
}

export async function handleResetMemberData(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<{ currentPassword?: string }>(request);

  const user = await env.DB.prepare("SELECT id, password_hash FROM users WHERE id = ?")
    .bind(authResult.session.user.id)
    .first<{ id: string; password_hash: string }>();
  if (!user) {
    return json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  }

  const isOAuthAccount = user.password_hash.startsWith("oauth$");
  if (!isOAuthAccount) {
    if (!payload.currentPassword) {
      return json({ error: "Password saat ini wajib diisi." }, { status: 400 });
    }
    const verification = await verifyPassword(env, payload.currentPassword, user.password_hash);
    if (!verification.ok) {
      return json({ error: "Password saat ini tidak sesuai." }, { status: 401 });
    }
  }

  try {
    await hapusDataCatatan(env, user.id, [
      env.DB.prepare(
        `UPDATE users
            SET total_wealth = 0, total_income = 0, total_expenses = 0, total_savings = 0,
                total_investment = 0, credit_card_bills = 0, other_debts = 0, currency_initialized = 0,
                metadata_json = CASE WHEN json_valid(metadata_json) THEN json_remove(metadata_json, '$.healthProfile', '$.prefs.aiMemory') ELSE metadata_json END
          WHERE id = ?`
      ).bind(user.id),
    ]);
  } catch (error) {
    console.error("Reset data gagal:", error instanceof Error ? error.message : error);
    return json({ error: "Data belum bisa dihapus karena gangguan server. Coba lagi sebentar lagi." }, { status: 500 });
  }

  return json({ ok: true });
}

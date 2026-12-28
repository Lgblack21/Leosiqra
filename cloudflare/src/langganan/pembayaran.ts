import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import {
  readProPackages,
  COIN_PACKAGES,
  tierMonthlyPrices,
  bacaSisaPaket,
  hitungKredit,
  type ProPackageRow,
  HARI_MS,
  packageTier,
  subBonusLsq,
} from "./harga";
import { kunciBuktiMilik, idCloudinaryMilik } from "../bukti-bayar";
import { generateId, nowIso, samarkanEmail } from "../dasar/umum";
import { sendTelegramNotification } from "../notifikasi/telegram";
import { aman as escapeHtml } from "../../../src/lib/email/template";
import { TIER_LABEL, type PaidTier } from "../dasar/paket";
import { EMAIL_RESMI } from "../../../src/lib/kontak";

export async function handleCreateMemberPayment(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<Record<string, unknown>>(request);

  const packagePayload = (payload.package as Record<string, unknown> | undefined) ?? {};
  const packageId = String(packagePayload.id ?? payload.package_id ?? "");
  const packages = await readProPackages(env);
  const coinPkg = COIN_PACKAGES.find((p) => p.id === packageId);
  const pkg = coinPkg ?? packages.find((p) => String(p.id) === packageId);
  if (!pkg) {
    return json({ error: "Paket tidak ditemukan. Muat ulang halaman lalu pilih paket lagi." }, { status: 400 });
  }
  const durationMonths = coinPkg ? 0 : Math.max(1, Math.min(120, Math.round(Number(pkg.durationMonths) || 1)));
  const packageName = String(pkg.name ?? "Paket PRO").slice(0, 80);
  let expectedPrice = Number(pkg.price) || 0;

  const amount = Number(payload.amount);
  let kredit: Record<string, unknown> | null = null;
  if (!coinPkg && payload.potongan === true) {
    const prices = tierMonthlyPrices(packages);
    const sisa = await bacaSisaPaket(env, userId, prices);
    const kini = hitungKredit(sisa, pkg as ProPackageRow, prices, Date.now());
    const kemarin = hitungKredit(sisa, pkg as ProPackageRow, prices, Date.now() - HARI_MS);
    if (!sisa || !kini || !kemarin || !(amount >= kemarin.bayar && amount <= kini.bayar)) {
      return json({ error: "Potongan sisa langgananmu sudah berubah. Muat ulang halaman untuk melihat harga terbaru." }, { status: 409 });
    }
    kredit = {
      dari: kini.dari, hargaPaket: expectedPrice, potongan: expectedPrice - amount, hariTambahan: kini.hariTambahan,
      dasar: { plan: sisa.plan, paket: sisa.paket, expiredAt: sisa.expiredAt },
    };
    expectedPrice = amount;
  }
  if (!Number.isFinite(amount) || (amount <= 0 && !kredit) || amount > 1_000_000_000) {
    return json({ error: "Nominal transfer tidak valid." }, { status: 400 });
  }

  const proofRaw = payload.proof_image_url ?? payload.proofImageUrl;
  const proofLama = typeof proofRaw === "string" && proofRaw.trim() ? proofRaw.trim() : null;
  const proofUrl = payload.proof_id ? await kunciBuktiMilik(env, userId, payload.proof_id) : proofLama;
  if (payload.proof_id ? !proofUrl : proofLama && !idCloudinaryMilik(env, userId, proofLama)) {
    return json({ error: "Bukti pembayaran tidak valid. Unggah ulang gambarnya." }, { status: 400 });
  }

  const pending = await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE user_id = ? AND status = 'MENUNGGU'")
    .bind(userId)
    .first<{ n: number }>();
  if ((pending?.n ?? 0) >= 5) {
    return json({ error: "Masih ada beberapa pembayaran yang menunggu verifikasi. Tunggu admin memprosesnya dulu." }, { status: 429 });
  }

  const user = await env.DB.prepare("SELECT name, email, whatsapp, photo_url FROM users WHERE id = ?")
    .bind(userId)
    .first<{ name: string | null; email: string; whatsapp: string | null; photo_url: string | null }>();
  const userName = user?.name || authResult.session.user.name || "-";
  const userEmail = user?.email || authResult.session.user.email;

  let payFromAccountId: string | null = null;
  const payFromRaw = payload.account_id;
  if (coinPkg && typeof payFromRaw === "string" && payFromRaw.trim()) {
    const acc = await env.DB.prepare("SELECT currency FROM accounts WHERE id = ? AND user_id = ?")
      .bind(payFromRaw.trim(), userId)
      .first<{ currency: string | null }>();
    if (!acc) return json({ error: "Rekening tidak ditemukan. Pilih lagi rekening asal bayar." }, { status: 400 });
    if ((acc.currency || "IDR") !== "IDR") return json({ error: "Pilih rekening rupiah (IDR) untuk top up LSQ." }, { status: 400 });
    payFromAccountId = payFromRaw.trim();
  }

  const packageJson = JSON.stringify({
    id: packageId,
    name: packageName,
    durationMonths,
    ...(coinPkg ? { kind: "coin", coins: coinPkg.coins, ...(payFromAccountId ? { accountId: payFromAccountId } : {}) } : { tier: packageTier(pkg as ProPackageRow), bonus: subBonusLsq(expectedPrice), ...(kredit ? { kredit } : {}) }),
    expectedPrice,
    method: String(payload.method ?? "Bank Transfer").slice(0, 40),
    ref: payload.ref ? String(payload.ref).slice(0, 80) : null,
  });
  const note = payload.note ? String(payload.note).slice(0, 500) : null;
  const id = generateId();
  const inserted = await env.DB.prepare(
    `INSERT INTO payments (
      id, user_id, user_name, user_email, user_whatsapp, user_photo_url, amount,
      package_json, proof_image_url, note, status, created_at, updated_at
    ) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MENUNGGU', ?, ?
       WHERE ? = 1 OR NOT EXISTS (
         SELECT 1 FROM payments WHERE user_id = ? AND status = 'MENUNGGU'
            AND json_extract(${PAYMENT_PKG}, '$.kind') IS NOT 'coin'
            AND (? = 1 OR json_extract(${PAYMENT_PKG}, '$.kredit') IS NOT NULL))`
  )
    .bind(
      id, userId, userName, userEmail, user?.whatsapp ?? null, user?.photo_url ?? null, amount,
      packageJson, proofUrl, note, nowIso(), nowIso(), coinPkg ? 1 : 0, userId, kredit ? 1 : 0
    )
    .run();
  if (!inserted.meta.changes) {
    return json({ error: "Masih ada pembayaran langganan yang menunggu dicek admin. Tunggu itu selesai dulu, baru kirim yang baru." }, { status: 409 });
  }

  const mismatch = expectedPrice > 0 && Math.round(amount) !== Math.round(expectedPrice);
  await sendTelegramNotification(
    env,
    `💰 <b>Pembayaran Baru</b>\n` +
      `Nama: ${escapeHtml(userName)}\n` +
      `Email: ${escapeHtml(samarkanEmail(userEmail))}\n` +
      `Paket: ${escapeHtml(packageName)}${coinPkg ? "" : ` (${durationMonths} bulan)`}\n` +
      `Jumlah: Rp ${amount.toLocaleString("id-ID")}` +
      (kredit ? ` (sudah dipotong sisa ${TIER_LABEL[kredit.dari as PaidTier]} Rp ${Number(kredit.potongan).toLocaleString("id-ID")})` : "") +
      (mismatch ? ` ⚠️ harga paket Rp ${expectedPrice.toLocaleString("id-ID")}` : "") +
      `\n\nVerifikasi di Admin &gt; Pembayaran.`
  );

  return json({ ok: true, id }, { status: 201 });
}

export async function handleMemberPaymentInfo(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const settings = await env.DB.prepare(
    `SELECT
      whatsapp,
      pro_price,
      bank_name,
      bank_account_name,
      bank_number,
      qris_text,
      qris_url,
      free_plan_days,
      value_json
     FROM admin_settings
     WHERE id = 'global'
     LIMIT 1`
  ).first<Record<string, unknown>>();

  let proPackages: unknown[] = [];
  const rawJson = settings?.value_json;
  if (typeof rawJson === "string" && rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as { proPackages?: unknown[] };
      if (Array.isArray(parsed.proPackages)) proPackages = parsed.proPackages;
    } catch {
    }
  }

  const harga = tierMonthlyPrices(proPackages as ProPackageRow[]);
  const sisa = await bacaSisaPaket(env, authResult.session.user.id, harga);
  const kini = Date.now();
  return json({
    item: settings
      ? {
          billing_email: EMAIL_RESMI.billing,
          whatsapp: settings.whatsapp,
          pro_price: settings.pro_price,
          bank_name: settings.bank_name,
          bank_account_name: settings.bank_account_name,
          bank_number: settings.bank_number,
          qris_text: settings.qris_text,
          qris_url: settings.qris_url,
          free_plan_days: settings.free_plan_days,
          pro_packages: [
            ...(proPackages as ProPackageRow[]).map((p) => {
              const naik = hitungKredit(sisa, p, harga, kini);
              return { ...p, tier: packageTier(p), bonus: subBonusLsq(naik ? naik.bayar : Number(p.price) || 0), ...(naik ? { upgrade: naik } : {}) };
            }),
            ...COIN_PACKAGES,
          ],
        }
      : { pro_packages: COIN_PACKAGES },
  });
}

export const PAYMENT_PKG = "CASE WHEN json_valid(package_json) THEN package_json ELSE '{}' END";

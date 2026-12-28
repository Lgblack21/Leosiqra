import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson, text } from "../dasar/http";
import { alamatBuktiAdmin, bacaBukti } from "../bukti-bayar";
import { paketSql, type PaidTier, isPaidTier, TIER_LABEL } from "../dasar/paket";
import { nowIso, generateId, todayWIB } from "../dasar/umum";
import { isNonaktif } from "../akun/sesi";
import { LSQ, fmtLsq, rewardReferralPurchase } from "../langganan/koin";
import { quickTxBalanceStatements } from "../uang/catat";
import { insertAdminLog } from "./log";
import { PAYMENT_PKG } from "../langganan/pembayaran";
import { applyTierStmt, tierMonthlyPrices, readProPackages } from "../langganan/harga";

export async function handleAdminPayments(request: Request, env: Env) {
  const authResult = await requireSession(env, request, "admin");
  if (authResult.error) {
    return authResult.error;
  }

  const rows = await env.DB.prepare(
    `SELECT *
       FROM payments
      ORDER BY created_at DESC`
  ).all<Record<string, unknown>>();

  return json({ items: rows.results.map((p) => ({ ...p, proof_image_url: alamatBuktiAdmin(String(p.id), p.proof_image_url) })) });
}

export async function handleAdminPaymentProof(request: Request, env: Env, paymentId: string) {
  const authResult = await requireSession(env, request, "admin");
  if (authResult.error) return authResult.error;
  return (await bacaBukti(env, paymentId)) ?? json({ error: "Bukti pembayaran tidak ditemukan." }, { status: 404 });
}

const PAYMENT_BELUM_DISETUJUI = "COALESCE(status, '') <> 'DISETUJUI' AND approved_at IS NULL";
const PAKET_USER_JSON = `SELECT json_object('plan', plan, 'paket', ${paketSql()}, 'status', status, 'expiredAt', expired_at) FROM users WHERE id = ?`;

const paymentSudahDiproses = () =>
  json({ error: "Pembayaran ini sudah pernah disetujui, jadi statusnya tidak bisa diubah lagi. Masa aktif tidak ditambah.", code: "sudah_disetujui" }, { status: 409 });

export async function handleAdminCancelPayment(request: Request, env: Env, paymentId: string) {
  const authResult = await requireSession(env, request, "admin");
  if (authResult.error) return authResult.error;
  const body = await parseJson<{ alasan?: unknown }>(request).catch(() => ({}) as { alasan?: unknown });
  const alasan = typeof body.alasan === "string" ? body.alasan.replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 300) : "";

  const payment = await env.DB.prepare("SELECT id, user_id, user_email, package_json, status FROM payments WHERE id = ?")
    .bind(paymentId)
    .first<{ id: string; user_id: string; user_email: string | null; package_json: string | null; status: string | null }>();
  if (!payment) return json({ error: "Data pembayaran tidak ditemukan." }, { status: 404 });
  if (payment.status === "DIBATALKAN") return json({ error: "Pembayaran ini sudah dibatalkan.", code: "sudah_dibatalkan" }, { status: 409 });
  if (payment.status !== "DISETUJUI") return json({ error: "Hanya pembayaran yang sudah disetujui yang bisa dibatalkan." }, { status: 409 });

  type Keadaan = { plan: string; paket: string | null; status: string; expiredAt: string | null };
  let pkg: { kind?: string; aktivasi?: { sebelum?: Keadaan; sesudah?: Keadaan } } = {};
  try { pkg = JSON.parse(payment.package_json ?? "{}"); } catch { pkg = {}; }
  if (pkg.kind === "coin") return json({ error: "Top up LSQ tidak bisa dibatalkan dari sini." }, { status: 400 });
  const { sebelum, sesudah } = pkg.aktivasi ?? {};
  if (!sebelum || !sesudah) {
    return json({ error: "Tiket ini disetujui sebelum fitur pembatalan ada, jadi paket sebelumnya tidak tercatat. Atur paket member lewat halaman User.", code: "tanpa_catatan" }, { status: 409 });
  }

  const now = nowIso();
  const nonce = generateId();
  const samaSepertiSesudah = `plan IS ? AND ${paketSql()} IS ? AND expired_at IS ?`;
  const sesudahArgs = [sesudah.plan, sesudah.paket, sesudah.expiredAt];
  const diklaim = "EXISTS (SELECT 1 FROM payments WHERE id = ? AND json_extract(package_json, '$.dibatalkan.nonce') = ?)";
  const [claimed] = await env.DB.batch([
    env.DB.prepare(
      `UPDATE payments SET status = 'DIBATALKAN', package_json = json_set(package_json, '$.dibatalkan', json_object('pada', ?, 'nonce', ?))
        WHERE id = ? AND status = 'DISETUJUI' AND EXISTS (SELECT 1 FROM users WHERE id = ? AND ${samaSepertiSesudah})`
    ).bind(now, nonce, payment.id, payment.user_id, ...sesudahArgs),
    env.DB.prepare(
      `UPDATE users SET plan = ?, expired_at = ?, status = CASE WHEN status = 'NONAKTIF' THEN status ELSE ? END,
              metadata_json = CASE WHEN ? IS NULL THEN json_remove(metadata_json, '$.paket') ELSE json_set(metadata_json, '$.paket', ?) END
        WHERE id = ? AND ${diklaim}`
    ).bind(sebelum.plan, sebelum.expiredAt, isNonaktif(sebelum.status) ? "AKTIF" : sebelum.status, sebelum.paket, sebelum.paket, payment.user_id, payment.id, nonce),
    env.DB.prepare(
      `INSERT OR IGNORE INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, note, created_at)
       SELECT ?, b.user_id, -MIN(b.amount, s.saldo), 'sub_bonus_batal', 0, ?, 'Bonus langganan ditarik (pembayaran dibatalkan)', ?
         FROM coin_ledger b, (SELECT COALESCE(SUM(amount), 0) AS saldo FROM coin_ledger WHERE user_id = ?) s
        WHERE b.idem_key = ? AND s.saldo > 0 AND ${diklaim}`
    ).bind(generateId(), `sub_bonus_batal:${payment.id}`, now, payment.user_id, `sub_bonus:${payment.id}`, payment.id, nonce),
    env.DB.prepare(
      `INSERT INTO admin_logs (id, admin_email, action, target, note, color, timestamp, created_at)
       SELECT ?, ?, 'CANCEL_PAYMENT', ?, ?, 'rose', ?, ? WHERE ${diklaim}`
    ).bind(
      generateId(), authResult.session.user.email, payment.user_email ?? payment.user_id,
      `Membatalkan pembayaran ${payment.id}: masa aktif ${sesudah.expiredAt ?? "-"} kembali ke ${sebelum.expiredAt ?? "-"}${alasan ? `. Alasan: ${alasan}` : ""}`,
      now, now, payment.id, nonce
    ),
  ]);
  if (!claimed.meta.changes) {
    return json({ error: "Paket member sudah berubah sejak pembayaran ini disetujui, atau tiketnya baru saja dibatalkan. Tidak ada yang diubah. Muat ulang, lalu atur paketnya lewat halaman User kalau perlu.", code: "paket_berubah" }, { status: 409 });
  }
  return json({ ok: true, expiredAt: sebelum.expiredAt });
}

export async function handleAdminPaymentById(request: Request, env: Env, paymentId: string) {
  const authResult = await requireSession(env, request, "admin");
  if (authResult.error) {
    return authResult.error;
  }

  if (request.method !== "PATCH") {
    return text("Method not allowed", { status: 405 });
  }

  const payload = await parseJson<{ status?: string }>(request);
  const nextStatus = payload.status?.toUpperCase();
  if (!nextStatus || !["MENUNGGU", "DISETUJUI", "DITOLAK", "GAGAL"].includes(nextStatus)) {
    return json({ error: "Status pembayaran tidak valid." }, { status: 400 });
  }

  const payment = await env.DB.prepare(
    `SELECT id, user_id, user_email, user_name, package_json, amount, status, created_at, approved_at
       FROM payments
      WHERE id = ?`
  )
    .bind(paymentId)
    .first<{
      approved_at: string | null;
      id: string;
      user_id: string;
      user_email: string;
      user_name: string;
      package_json: string | null;
      amount: number | null;
      status: string | null;
      created_at: string | null;
    }>();

  if (!payment) {
    return json({ error: "Data pembayaran tidak ditemukan." }, { status: 404 });
  }

  if (payment.status === "DISETUJUI" || payment.approved_at) return paymentSudahDiproses();

  if (nextStatus === "DISETUJUI") {
    let pkgInfo: { kind?: string; coins?: number; accountId?: string; tier?: string; bonus?: number; durationMonths?: number; kredit?: { dari?: string; potongan?: number; hariTambahan?: number; dasar?: { plan?: string; paket?: string | null; expiredAt?: string } } } = {};
    try { pkgInfo = JSON.parse(payment.package_json ?? "{}"); } catch { pkgInfo = {}; }
    const approveStmt = env.DB.prepare(`UPDATE payments SET status = ?, approved_at = ? WHERE id = ? AND ${PAYMENT_BELUM_DISETUJUI}`)
      .bind(nextStatus, nowIso(), paymentId);
    if (pkgInfo.kind === "coin") {
      const coins = Math.round(Number(pkgInfo.coins) || 0);
      if (!Number.isSafeInteger(coins) || coins <= 0 || coins > LSQ.maxPerEntry) {
        return json({ error: "Jumlah LSQ di tiket ini tidak valid. Tolak tiketnya dan minta member mengajukan ulang." }, { status: 400 });
      }
      const rupiah = coins * LSQ.idrPerCoin;
      const txStatements: D1PreparedStatement[] = [];
      const txId = generateId();
      if (typeof pkgInfo.accountId === "string" && pkgInfo.accountId) {
        const paidMs = Date.parse(payment.created_at ?? "");
        const paidDate = Number.isFinite(paidMs) ? new Date(paidMs + 7 * 3600_000).toISOString().slice(0, 10) : todayWIB();
        txStatements.push(
          env.DB.prepare(
            `INSERT INTO transactions (
               id, user_id, type, amount, amount_idr, category, sub_category, currency,
               account_id, date, display_date, note, status, related_id, related_type, created_at, updated_at
             )
             SELECT ?, ?, 'pengeluaran', ?, ?, 'Hiburan', 'Langganan', 'IDR', ?, ?, ?, ?, 'VERIFIED', ?, 'lsq_topup', ?, ?
              WHERE EXISTS (SELECT 1 FROM payments WHERE id = ? AND status = 'DISETUJUI')
                AND EXISTS (SELECT 1 FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR')
                AND NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND related_type = 'lsq_topup' AND related_id = ?)`
          ).bind(
            txId, payment.user_id, rupiah, rupiah, pkgInfo.accountId, paidDate, paidDate, `Top up ${fmtLsq(coins)} (Leosiqra Coin)`,
            payment.id, nowIso(), nowIso(), payment.id, pkgInfo.accountId, payment.user_id, payment.user_id, payment.id
          ),
          ...quickTxBalanceStatements(env, payment.user_id, txId, pkgInfo.accountId, "pengeluaran", rupiah)
        );
      }
      const [approved] = await env.DB.batch([
        approveStmt,
        env.DB.prepare(
          `INSERT OR IGNORE INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, note, created_at)
           SELECT ?, ?, ?, 'topup', 0, ?, ?, ? WHERE EXISTS (SELECT 1 FROM payments WHERE id = ? AND status = 'DISETUJUI')`
        ).bind(generateId(), payment.user_id, coins, `topup:${payment.id}`, `Top up ${fmtLsq(coins)}`, nowIso(), payment.id),
        ...txStatements,
      ]);
      if (!approved.meta.changes) return paymentSudahDiproses();
      if (txStatements.length) {
        try {
          const durableId = env.REALTIME_ROOM.idFromName(`member:${payment.user_id}`);
          await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", {
            method: "POST",
            body: JSON.stringify({ event: "transaction.created", payload: { id: txId, userId: payment.user_id } }),
          });
        } catch (error) {
          console.error("Realtime publish top up LSQ gagal (transaksi tetap tercatat):", error);
        }
      }
      await insertAdminLog(env, authResult.session.user.email, "APPROVE_PAYMENT", payment.user_email, `Menyetujui top up ${fmtLsq(coins)} (tiket ${payment.id})`, "emerald");
      return json({ ok: true });
    }
    const tier: PaidTier = isPaidTier(pkgInfo.tier) ? pkgInfo.tier : "PRO";
    const months = Math.max(1, Math.min(120, Math.round(Number(pkgInfo.durationMonths) || 1)));
    const bonus = Math.round(Number(pkgInfo.bonus) || 0);
    const hasBonus = Number.isSafeInteger(bonus) && bonus > 0 && bonus <= LSQ.maxPerEntry;
    const kredit = pkgInfo.kredit;
    const dasar = kredit?.dasar;
    if (kredit && !dasar?.expiredAt) return json({ error: "Data potongan di tiket ini rusak. Tolak tiketnya dan minta member mengajukan ulang." }, { status: 400 });
    const hariTambahan = Math.min(3700, Math.max(0, Number(kredit?.hariTambahan) || 0));
    const masihSama = kredit ? ` AND EXISTS (SELECT 1 FROM users WHERE id = ? AND plan IS ? AND ${paketSql()} IS ? AND expired_at IS ?)` : "";
    const masihSamaArgs = kredit ? [payment.user_id, dasar?.plan ?? null, dasar?.paket ?? null, dasar?.expiredAt ?? null] : [];
    const [, , approved] = await env.DB.batch([
      env.DB.prepare(
        `UPDATE payments SET package_json = json_set(${PAYMENT_PKG}, '$.aktivasi', json_object('sebelum', json((${PAKET_USER_JSON}))))
          WHERE id = ? AND ${PAYMENT_BELUM_DISETUJUI}${masihSama}`
      ).bind(payment.user_id, payment.id, ...masihSamaArgs),
      kredit ? env.DB.prepare(
        `UPDATE users
            SET plan = ?, status = CASE WHEN status = 'NONAKTIF' THEN status ELSE 'AKTIF' END,
                metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.paket', ?),
                expired_at = strftime('%Y-%m-%dT%H:%M:%fZ', julianday('now') + ?, ?)
          WHERE id = ? AND EXISTS (SELECT 1 FROM payments WHERE id = ? AND ${PAYMENT_BELUM_DISETUJUI} AND json_extract(package_json, '$.aktivasi') IS NOT NULL)`
      ).bind(tier === "BASIC" ? "FREE" : "PRO", tier, hariTambahan, `+${months} months`, payment.user_id, payment.id) : applyTierStmt(env, {
        userId: payment.user_id, tier, months, prices: tierMonthlyPrices(await readProPackages(env)),
        guard: `EXISTS (SELECT 1 FROM payments WHERE id = ? AND ${PAYMENT_BELUM_DISETUJUI})`, guardArgs: [payment.id],
      }),
      env.DB.prepare(
        `UPDATE payments SET status = ?, approved_at = ?, package_json = json_set(${PAYMENT_PKG}, '$.aktivasi.sesudah', json((${PAKET_USER_JSON})))
          WHERE id = ? AND ${PAYMENT_BELUM_DISETUJUI}${kredit ? " AND json_extract(package_json, '$.aktivasi') IS NOT NULL" : ""}`
      ).bind(nextStatus, nowIso(), payment.user_id, payment.id),
      ...(hasBonus
        ? [
            env.DB.prepare(
              `INSERT OR IGNORE INTO coin_ledger (id, user_id, amount, kind, cashable, idem_key, note, created_at)
               SELECT ?, ?, ?, 'sub_bonus', 0, ?, ?, ? WHERE EXISTS (SELECT 1 FROM payments WHERE id = ? AND status = 'DISETUJUI')`
            ).bind(generateId(), payment.user_id, bonus, `sub_bonus:${payment.id}`, `Bonus langganan ${TIER_LABEL[tier]}`, nowIso(), payment.id),
          ]
        : []),
    ]);
    if (!approved.meta.changes && kredit) {
      const kini = await env.DB.prepare("SELECT approved_at FROM payments WHERE id = ?").bind(payment.id).first<{ approved_at: string | null }>();
      if (!kini?.approved_at) {
        return json({ error: "Paket member sudah berubah sejak tiket ini dibuat, jadi potongannya tidak berlaku lagi. Belum ada yang diubah. Tolak tiket ini, lalu atur paketnya lewat halaman User atau minta member mengajukan ulang.", code: "paket_berubah" }, { status: 409 });
      }
    }
    if (!approved.meta.changes) return paymentSudahDiproses();

    await insertAdminLog(
      env,
      authResult.session.user.email,
      "APPROVE_PAYMENT",
      payment.user_email,
      `Menyetujui pembayaran tiket ${payment.id} dan mengaktifkan ${TIER_LABEL[tier]} ${months} bulan${kredit ? ` (potongan sisa ${kredit.dari} Rp ${Number(kredit.potongan).toLocaleString("id-ID")})` : ""}${hasBonus ? ` + bonus ${fmtLsq(bonus)}` : ""}`,
      "emerald"
    );
    try {
      await rewardReferralPurchase(env, payment.user_id, Number(payment.amount) || 0);
    } catch (error) {
      console.error("Koin referral PRO gagal dicatat", error instanceof Error ? error.message : error);
    }
    return json({ ok: true });
  }

  const changed = await env.DB.prepare(`UPDATE payments SET status = ? WHERE id = ? AND ${PAYMENT_BELUM_DISETUJUI}`)
    .bind(nextStatus, paymentId)
    .run();
  if (!changed.meta.changes) return paymentSudahDiproses();

  await insertAdminLog(
    env,
    authResult.session.user.email,
    nextStatus === "DITOLAK" ? "REJECT_PAYMENT" : "UPDATE_PAYMENT",
    payment.user_email,
    `Mengubah status pembayaran ${payment.id} menjadi ${nextStatus}`,
    nextStatus === "DITOLAK" ? "rose" : "slate"
  );

  return json({ ok: true });
}

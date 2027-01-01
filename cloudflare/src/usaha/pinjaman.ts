import { type Env } from "../dasar/env";
import {
  memberReady,
  SAVINGS_SQL,
  SAVINGS_LOCKED_SQL,
  BORROWERS_MAX,
  publicCollateral,
  parseCollateral,
  collateralReady,
  loanDenda,
  listDenda,
  parseDenda,
  settingsTableMissing,
  MEMBER_NOT_READY,
  MEMBER_FILES,
  MEMBER_PHOTO_MAX_BYTES,
  LOAN_DATES_MAX,
  SAVINGS_POLICIES,
  sanitizeCollateralInput,
  type LoanRow,
  type Collateral,
  COLLATERAL_PHOTOS_MAX,
  dendaInput,
  LOAN_PAID_SQL,
  parseDates,
  addMonthsYmd,
  loanTableMissing,
  LOAN_NOT_READY,
} from "./pinjaman-dasar";
import { todayWIB, nowIso, generateId } from "../dasar/umum";
import { json, parseJson } from "../dasar/http";
import { staffPegang, handleLoanTeam } from "./pinjaman-setoran";
import { publishShopBook, shopBook, pickBookAccount, cashEnough, bookInsert, kasDelta, BOOK_NOT_READY } from "./kas";
import { isRealDateStr } from "../dasar/masukan";
import { isProUser } from "../langganan/hak";
import { shopText, waNumber, reqId, shopMoney, rp, KAS_KURANG } from "./dasar";
import { sniffImageType } from "../dasar/gambar";
import { recordLoanPayment } from "./pinjaman-bayar";
import { bookTableMissing } from "./buku-pribadi";
import { recordBookExpense } from "./penjualan";

export function staffLoanAllowed(method: string, p: string[]): boolean {
  const id = (x?: string) => Boolean(x && /^[0-9a-f-]{36}$/i.test(x));
  if (method === "GET" && p.length === 0) return true;
  if (p[0] === "peminjam") {
    if (method === "POST" && p.length === 1) return true;
    if (method === "PUT" && p.length === 2 && id(p[1])) return true;
    if ((method === "GET" || method === "PUT") && p.length === 3 && id(p[1]) && (p[2] === "foto" || p[2] === "ktp")) return true;
    if (method === "POST" && p.length === 3 && id(p[1]) && p[2] === "daftar") return true;
  }
  if (p[0] === "loans" && p.length === 1 && method === "POST") return true;
  if (p[0] === "loans" && id(p[1])) {
    if (method === "POST" && p.length === 3 && (p[2] === "pay" || p[2] === "bunga")) return true;
    if (method === "PUT" && p.length === 5 && p[2] === "jaminan" && p[3] === "foto" && /^\d$/.test(p[4])) return true;
    if (method === "GET" && p.length === 5 && p[2] === "jaminan" && p[3] === "foto" && /^\d$/.test(p[4])) return true;
  }
  return false;
}

type LoanActor = { id: string; name: string; kasId: string | null };

export async function handleShopLoans(request: Request, env: Env, ownerId: string, shop: { id: string; name: string }, parts: string[], actor?: LoanActor) {
  const [res, sub, op] = parts;
  try {
    if (!res && request.method === "GET") {
      const mOn = await memberReady(env);
      const bCols = mOn ? ", b.member_no, b.address, b.job, b.registered_at, b.consent_at, b.updated_at, b.photo_key IS NOT NULL AS has_photo, b.ktp_key IS NOT NULL AS has_ktp" : "";
      const savCol = SAVINGS_SQL.replace("sl.borrower_id = ?", "sl.borrower_id = b.id").replace("t.ref_id = ?", "t.ref_id = b.id");
      const lockCol = SAVINGS_LOCKED_SQL.replace("sl.borrower_id = ?", "sl.borrower_id = b.id").replace("pl.borrower_id = ?", "pl.borrower_id = b.id");
      const borrowers = (await env.DB.prepare(
        `SELECT b.id, b.name, b.wa, b.note, b.created_at, b.archived_at${bCols}, ${savCol} AS savings, ${lockCol} AS savings_locked
           FROM shop_borrowers b WHERE b.owner_id = ? AND b.shop_id = ? ORDER BY b.name COLLATE NOCASE ASC LIMIT ?`
      ).bind(ownerId, ownerId, ownerId, ownerId, ownerId, shop.id, BORROWERS_MAX).all()).results ?? [];
      const loans = (await env.DB.prepare(
        `SELECT l.*, (SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'angsuran') AS paid,
                (SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'simpanan_masuk') AS savings,
                (SELECT json_extract(a.payload_json, '$.policy') FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'simpanan_masuk' LIMIT 1) AS savings_policy,
                (SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.type = 'simpanan_pakai' AND json_extract(a.payload_json, '$.loanId') = l.id) AS savings_used,
                (SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'pinjam_diskon') AS discount,
                (SELECT MAX(a.date) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'angsuran') AS last_paid
           FROM shop_loans l WHERE l.owner_id = ? AND l.shop_id = ? AND (l.status = 'aktif' OR l.id IN (SELECT id FROM shop_loans WHERE owner_id = ? AND shop_id = ? AND status != 'aktif' ORDER BY closed_at DESC LIMIT 200))
          ORDER BY l.created_at DESC`
      ).bind(ownerId, shop.id, ownerId, shop.id).all()).results ?? [];
      const payments = (await env.DB.prepare(
        "SELECT id, ref_id, date, amount, account_id, created_at, by_name, CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.fromSavings') END AS from_savings FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'angsuran' AND date >= ? ORDER BY date DESC, created_at DESC LIMIT 1000"
      ).bind(ownerId, shop.id, new Date(Date.parse(`${todayWIB()}T00:00:00Z`) - 400 * 86400e3).toISOString().slice(0, 10)).all()).results ?? [];
      const bunga = (await env.DB.prepare(
        `SELECT id, ref_id, date, amount, account_id, created_at, by_name,
                CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.fromSavings') END AS from_savings,
                CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.admin') END AS admin,
                CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.due') END AS due
           FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'pinjam_bunga' ORDER BY date DESC, created_at DESC LIMIT 2000`
      ).bind(ownerId, shop.id).all()).results ?? [];
      const loansOut = loans.map((l) => {
        const { collateral_json, ...rest } = l as Record<string, unknown>;
        return { ...rest, collateral: publicCollateral(parseCollateral(collateral_json)) };
      });
      const hadiah = (await env.DB.prepare(
        `SELECT id, ref_id, date, amount, note, created_at,
                CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.jenis') END AS jenis,
                CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.level') END AS level,
                CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.barang') END AS barang
           FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'biaya' AND category = 'Hadiah anggota' ORDER BY date DESC, created_at DESC LIMIT 1000`
      ).bind(ownerId, shop.id).all()).results ?? [];
      return json({ ready: true, memberReady: mOn, collateralReady: await collateralReady(env), today: todayWIB(), borrowers, loans: loansOut, payments, bunga, hadiah, denda: await loanDenda(env, ownerId, shop.id), dendas: await listDenda(env, ownerId, shop.id), pegang: actor ? await staffPegang(env, ownerId, shop.id, actor.id) : null });
    }

    if (res === "tim" && !op && !actor) return await handleLoanTeam(request, env, ownerId, shop, sub);

    if (res === "hadiah" && !sub && !actor && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const requestId = reqId(raw.request_id);
      if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
      const item = shopText(raw.item, 80);
      if (!item) return json({ error: "Tulis hadiah apa yang dibeli." }, { status: 400 });
      const amount = shopMoney(raw.amount);
      if (!amount || amount < 1 || amount > 1e10) return json({ error: "Isi total harga belinya." }, { status: 400 });
      const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
      const kas = pickBookAccount(raw.shop_account_id, await shopBook(env, ownerId, shop.id));
      if (!kas) return json({ error: "Pilih kas yang mengeluarkan uangnya." }, { status: 400 });
      const r = await recordBookExpense(env, ownerId, shop, { expenseKey: requestId, amount, item, kind: "Beli hadiah", accountId: kas.id, date });
      if (!r.ok) return "error" in r && r.error ? json({ error: r.error, code: KAS_KURANG }, { status: 409 }) : json({ error: "Sudah tercatat." }, { status: 409 });
      return json({ ok: true, id: r.id }, { status: 201 });
    }

    if (res === "denda" && !sub && !actor && request.method === "PUT") {
      const d = parseDenda(await parseJson<Record<string, unknown>>(request));
      if (!d) return json({ error: "Pengaturan denda tidak terbaca." }, { status: 400 });
      try {
        await env.DB.prepare("INSERT INTO shop_loan_settings (shop_id, owner_id, denda_json, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(shop_id) DO UPDATE SET denda_json = excluded.denda_json, updated_at = excluded.updated_at WHERE shop_loan_settings.owner_id = excluded.owner_id").bind(shop.id, ownerId, JSON.stringify(d), nowIso()).run();
      } catch (e) {
        if (settingsTableMissing(e)) return json({ error: "Denda telat belum bisa disimpan (menunggu pembaruan database)." }, { status: 503 });
        throw e;
      }
      await publishShopBook(env, ownerId, shop.id);
      return json({ ok: true, denda: { ...d, ready: true } });
    }

    if (res === "laporan" && !sub && request.method === "GET") {
      const q = new URL(request.url).searchParams;
      const today = todayWIB();
      const to = isRealDateStr(q.get("to")) && q.get("to")! <= today ? q.get("to")! : today;
      const fromRaw = q.get("from");
      let from = isRealDateStr(fromRaw) && fromRaw <= to ? fromRaw : `${to.slice(0, 8)}01`;
      const minFrom = new Date(Date.parse(`${to}T00:00:00Z`) - 800 * 86400e3).toISOString().slice(0, 10);
      if (from < minFrom) from = minFrom;
      const paidSql = (cmp: string) => `(SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'angsuran' AND a.date ${cmp} ?)`;
      const loans = (await env.DB.prepare(
        `SELECT l.id, l.borrower_id, l.principal, l.admin_fee, l.admin_mode, l.installment, l.count, l.total, l.frequency, l.disbursed_on, l.due_dates_json, l.status, l.closed_at,
                b.name AS borrower_name, b.wa AS borrower_wa, ${paidSql("<")} AS paid_before, ${paidSql("<=")} AS paid_to
           FROM shop_loans l LEFT JOIN shop_borrowers b ON b.id = l.borrower_id AND b.owner_id = l.owner_id
          WHERE l.owner_id = ? AND l.shop_id = ? AND l.disbursed_on <= ? AND (l.status = 'aktif' OR l.disbursed_on >= ? OR l.closed_at >= ?)
          ORDER BY l.disbursed_on DESC, l.created_at DESC LIMIT 2000`
      ).bind(from, to, ownerId, shop.id, to, from, from).all()).results ?? [];
      const payments = (await env.DB.prepare(
        "SELECT id, ref_id, date, amount, account_id, created_at FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'angsuran' AND date BETWEEN ? AND ? ORDER BY date ASC, created_at ASC LIMIT 5000"
      ).bind(ownerId, shop.id, from, to).all()).results ?? [];
      const bunga = (await env.DB.prepare(
        "SELECT id, ref_id, date, amount, CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.admin') END AS admin FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'pinjam_bunga' AND date BETWEEN ? AND ? ORDER BY date ASC LIMIT 5000"
      ).bind(ownerId, shop.id, from, to).all()).results ?? [];
      return json({ range: { from, to }, today, loans, payments, bunga, dendas: await listDenda(env, ownerId, shop.id, from, to), truncated: loans.length >= 2000 || payments.length >= 5000 });
    }

    if (res === "peminjam") {
      if (!sub && request.method === "POST") {
        if (!(await isProUser(env, ownerId))) return json({ error: "Usaha pinjaman khusus PRO." }, { status: 403 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const name = shopText(raw.name, 60);
        if (!name) return json({ error: "Isi nama peminjam." }, { status: 400 });
        const id = generateId();
        const now = nowIso();
        const mOn = await memberReady(env);
        const r = mOn
          ? await env.DB.prepare(
              "INSERT INTO shop_borrowers (id, owner_id, shop_id, name, wa, note, address, job, created_at, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM shop_borrowers WHERE owner_id = ? AND shop_id = ?) < ?"
            ).bind(id, ownerId, shop.id, name, waNumber(raw.wa), shopText(raw.note, 120) || null, shopText(raw.address, 200) || null, shopText(raw.job, 60) || null, now, now, ownerId, shop.id, BORROWERS_MAX).run()
          : await env.DB.prepare(
              "INSERT INTO shop_borrowers (id, owner_id, shop_id, name, wa, note, created_at, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM shop_borrowers WHERE owner_id = ? AND shop_id = ?) < ?"
            ).bind(id, ownerId, shop.id, name, waNumber(raw.wa), shopText(raw.note, 120) || null, now, now, ownerId, shop.id, BORROWERS_MAX).run();
        if (!r.meta.changes) return json({ error: `Maksimal ${BORROWERS_MAX} peminjam per usaha.` }, { status: 409 });
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, id }, { status: 201 });
      }
      if (sub && /^[0-9a-f-]{36}$/i.test(sub) && !op && (request.method === "PUT" || request.method === "DELETE")) {
        const b = await env.DB.prepare("SELECT id FROM shop_borrowers WHERE id = ? AND owner_id = ? AND shop_id = ?").bind(sub, ownerId, shop.id).first();
        if (!b) return json({ error: "Peminjam tidak ditemukan." }, { status: 404 });
        if (request.method === "PUT") {
          const raw = await parseJson<Record<string, unknown>>(request);
          const name = shopText(raw.name, 60);
          if (!name) return json({ error: "Isi nama peminjam." }, { status: 400 });
          if (await memberReady(env)) {
            await env.DB.prepare("UPDATE shop_borrowers SET name = ?, wa = ?, note = ?, address = ?, job = ?, archived_at = NULL, updated_at = ? WHERE id = ? AND owner_id = ?").bind(name, waNumber(raw.wa), shopText(raw.note, 120) || null, shopText(raw.address, 200) || null, shopText(raw.job, 60) || null, nowIso(), sub, ownerId).run();
          } else {
            await env.DB.prepare("UPDATE shop_borrowers SET name = ?, wa = ?, note = ?, archived_at = NULL, updated_at = ? WHERE id = ? AND owner_id = ?").bind(name, waNumber(raw.wa), shopText(raw.note, 120) || null, nowIso(), sub, ownerId).run();
          }
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        const r = await env.DB.prepare("UPDATE shop_borrowers SET archived_at = ?, updated_at = ? WHERE id = ? AND owner_id = ? AND NOT EXISTS (SELECT 1 FROM shop_loans WHERE owner_id = ? AND borrower_id = ? AND status = 'aktif')").bind(nowIso(), nowIso(), sub, ownerId, ownerId, sub).run();
        if (!r.meta.changes) return json({ error: "Peminjam ini masih punya pinjaman aktif." }, { status: 409 });
        if (await memberReady(env)) {
          const f = await env.DB.prepare("SELECT photo_key, ktp_key FROM shop_borrowers WHERE id = ? AND owner_id = ?").bind(sub, ownerId).first<{ photo_key: string | null; ktp_key: string | null }>();
          await env.DB.prepare("UPDATE shop_borrowers SET photo_key = NULL, ktp_key = NULL WHERE id = ? AND owner_id = ?").bind(sub, ownerId).run();
          for (const k of [f?.photo_key, f?.ktp_key]) if (k) await env.FILES_BUCKET?.delete(k).catch(() => undefined);
        }
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true });
      }
      if (sub && /^[0-9a-f-]{36}$/i.test(sub) && (op === "foto" || op === "ktp")) {
        if (!(await memberReady(env))) return json({ error: MEMBER_NOT_READY }, { status: 503 });
        const col = MEMBER_FILES[op];
        const b = await env.DB.prepare(`SELECT id, ${col} AS k FROM shop_borrowers WHERE id = ? AND owner_id = ? AND shop_id = ?`).bind(sub, ownerId, shop.id).first<{ id: string; k: string | null }>();
        if (!b) return json({ error: "Anggota tidak ditemukan." }, { status: 404 });
        if (request.method === "GET") {
          if (!b.k) return json({ error: "Belum ada foto." }, { status: 404 });
          const obj = await env.FILES_BUCKET?.get(b.k);
          if (!obj) return json({ error: "Foto tidak ada." }, { status: 404 });
          return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": op === "ktp" ? "private, no-store" : "private, max-age=3600", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
        }
        if (request.method === "PUT") {
          if (!(await isProUser(env, ownerId))) return json({ error: "Usaha pinjaman khusus PRO." }, { status: 403 });
          if (!env.FILES_BUCKET) return json({ error: "Penyimpanan foto belum aktif." }, { status: 503 });
          const raw = await parseJson<{ imageBase64?: unknown }>(request);
          if (typeof raw.imageBase64 !== "string" || !raw.imageBase64) return json({ error: "Foto wajib dikirim." }, { status: 400 });
          const b64 = raw.imageBase64.replace(/^data:[^,]*,/, "").replace(/\s/g, "");
          if (b64.length > Math.ceil((MEMBER_PHOTO_MAX_BYTES * 4) / 3) + 100) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
          let bytes: Uint8Array;
          try { bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); } catch { return json({ error: "Foto tidak terbaca." }, { status: 400 }); }
          const type = sniffImageType(bytes);
          if (!type) return json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 400 });
          const key = `pinjaman/${ownerId}/${b.id}/${op}-${generateId().slice(0, 8)}`;
          await env.FILES_BUCKET.put(key, bytes, { httpMetadata: { contentType: type } });
          const u = await env.DB.prepare(`UPDATE shop_borrowers SET ${col} = ?, updated_at = ? WHERE id = ? AND owner_id = ?`).bind(key, nowIso(), b.id, ownerId).run();
          if (!u.meta.changes) { await env.FILES_BUCKET.delete(key).catch(() => undefined); return json({ error: "Anggota tidak ditemukan." }, { status: 404 }); }
          if (b.k) await env.FILES_BUCKET.delete(b.k).catch(() => undefined);
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
      }
      if (sub && /^[0-9a-f-]{36}$/i.test(sub) && op === "hadiah" && request.method === "POST") {
        const b = await env.DB.prepare("SELECT id, name FROM shop_borrowers WHERE id = ? AND owner_id = ? AND shop_id = ?").bind(sub, ownerId, shop.id).first<{ id: string; name: string }>();
        if (!b) return json({ error: "Anggota tidak ditemukan." }, { status: 404 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const requestId = reqId(raw.request_id);
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const barang = shopText(raw.barang, 80);
        const amount = barang ? 0 : shopMoney(raw.amount);
        if (!barang && (!amount || amount < 1 || amount > 1e10)) return json({ error: "Isi nominal hadiahnya." }, { status: 400 });
        const jenis = raw.jenis === "thr" ? "THR" : "Hadiah";
        const ket = shopText(raw.note, 80);
        const level = shopText(raw.level, 20) || null;
        const poin = Number.isFinite(Number(raw.poin)) ? Math.round(Number(raw.poin)) : null;
        const id = generateId();
        const key = `hadiah:${requestId}`;
        const catatan = (nominal: number, kasId: string | null, guard?: { sql: string; binds: unknown[] }) =>
          bookInsert(env, ownerId, shop.id, {
            id, key, type: "biaya", date: todayWIB(), amount: nominal, net: nominal, accountId: kasId, refId: b.id, party: b.name, buyer: b.name,
            category: "Hadiah anggota", note: [jenis, b.name, barang, ket].filter(Boolean).join(" · "), payload: { hadiah: true, jenis, level, poin, borrowerId: b.id, ...(barang ? { barang } : {}) },
          }, guard);
        if (!amount) {
          const r = await catatan(0, null).run();
          if (!r.meta.changes) return json({ error: "Sudah tercatat." }, { status: 409 });
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true, id }, { status: 201 });
        }
        const book = await shopBook(env, ownerId, shop.id);
        const kas = pickBookAccount(raw.shop_account_id, book);
        if (!kas) return json({ error: "Pilih kas yang mengeluarkan uangnya." }, { status: 400 });
        const r = await env.DB.batch([
          catatan(amount, kas.id, cashEnough(ownerId, kas.id, amount)),
          kasDelta(env, ownerId, kas.id, -amount, id),
        ]);
        if (!r[0]?.meta.changes) {
          if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first()) return json({ error: "Sudah tercatat." }, { status: 409 });
          const k = await env.DB.prepare("SELECT name, balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(kas.id, ownerId).first<{ name: string; balance: number }>();
          return json({ error: `Saldo ${k?.name ?? "kas"} cuma ${rp(Number(k?.balance) || 0)}. Kas tunai tidak bisa minus.`, code: KAS_KURANG }, { status: 409 });
        }
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, id }, { status: 201 });
      }
      if (sub && /^[0-9a-f-]{36}$/i.test(sub) && op === "tarik" && request.method === "POST") {
        const b = await env.DB.prepare("SELECT id, name FROM shop_borrowers WHERE id = ? AND owner_id = ? AND shop_id = ?").bind(sub, ownerId, shop.id).first<{ id: string; name: string }>();
        if (!b) return json({ error: "Anggota tidak ditemukan." }, { status: 404 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const requestId = reqId(raw.request_id);
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const amount = shopMoney(raw.amount);
        if (!amount || amount < 1) return json({ error: "Isi berapa yang diambil." }, { status: 400 });
        const book = await shopBook(env, ownerId, shop.id);
        const kas = pickBookAccount(raw.shop_account_id, book);
        if (!kas) return json({ error: "Pilih kas yang mengeluarkan uangnya." }, { status: 400 });
        const id = generateId();
        const key = `tarik:${requestId}`;
        const cash = cashEnough(ownerId, kas.id, amount);
        const r = await env.DB.batch([
          bookInsert(env, ownerId, shop.id, { id, key, type: "simpanan_tarik", date: todayWIB(), amount, net: amount, accountId: kas.id, refId: b.id, party: b.name, buyer: b.name, note: `Tabungan diambil · ${b.name}` }, {
            sql: `${SAVINGS_SQL} - ${SAVINGS_LOCKED_SQL} >= ? AND ${cash.sql}`,
            binds: [ownerId, b.id, ownerId, b.id, ownerId, b.id, ownerId, b.id, amount, ...cash.binds],
          }),
          kasDelta(env, ownerId, kas.id, -amount, id),
        ]);
        if (!r[0]?.meta.changes) {
          if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first()) return json({ error: "Sudah tercatat." }, { status: 409 });
          const sb = await env.DB.prepare(`SELECT ${SAVINGS_SQL} AS bal, ${SAVINGS_LOCKED_SQL} AS kunci`).bind(ownerId, b.id, ownerId, b.id, ownerId, b.id, ownerId, b.id).first<{ bal: number; kunci: number }>();
          const bal = Number(sb?.bal) || 0;
          const kunci = Math.max(0, Number(sb?.kunci) || 0);
          if (bal - kunci < amount) return json({ error: kunci > 0 ? `Simpanan ${b.name} yang bisa diambil sekarang ${rp(bal - kunci)} — ${rp(kunci)} dikunci sampai pinjamannya lunas.` : `Simpanan ${b.name} cuma ${rp(bal)}.` }, { status: 409 });
          const k = await env.DB.prepare("SELECT name, balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(kas.id, ownerId).first<{ name: string; balance: number }>();
          return json({ error: `Saldo ${k?.name ?? "kas"} cuma ${rp(Number(k?.balance) || 0)}. Kas tunai tidak bisa minus.`, code: KAS_KURANG }, { status: 409 });
        }
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, id }, { status: 201 });
      }
      if (sub && /^[0-9a-f-]{36}$/i.test(sub) && op === "daftar" && request.method === "POST") {
        if (!(await memberReady(env))) return json({ error: MEMBER_NOT_READY }, { status: 503 });
        if (!(await isProUser(env, ownerId))) return json({ error: "Usaha pinjaman khusus PRO." }, { status: 403 });
        const raw = await parseJson<Record<string, unknown>>(request);
        if (raw.consent !== true) return json({ error: "Centang persetujuan anggota dulu." }, { status: 400 });
        const b = await env.DB.prepare("SELECT id, name, wa, address, photo_key, ktp_key, member_no FROM shop_borrowers WHERE id = ? AND owner_id = ? AND shop_id = ? AND archived_at IS NULL").bind(sub, ownerId, shop.id).first<{ id: string; name: string; wa: string | null; address: string | null; photo_key: string | null; ktp_key: string | null; member_no: string | null }>();
        if (!b) return json({ error: "Anggota tidak ditemukan." }, { status: 404 });
        const kurang = [!b.wa && "nomor WA", !b.address && "alamat", !b.photo_key && "foto diri", !b.ktp_key && "foto KTP"].filter(Boolean);
        if (kurang.length) return json({ error: `Data belum lengkap: ${kurang.join(", ")}.` }, { status: 400 });
        const now = nowIso();
        if (b.member_no) {
          await env.DB.prepare("UPDATE shop_borrowers SET consent_at = COALESCE(consent_at, ?), registered_at = COALESCE(registered_at, ?), updated_at = ? WHERE id = ? AND owner_id = ?").bind(now, now, now, b.id, ownerId).run();
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true, member_no: b.member_no });
        }
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            await env.DB.prepare(
              `UPDATE shop_borrowers SET member_no = (SELECT 'AGT-' || printf('%04d', COALESCE(MAX(CAST(substr(member_no, 5) AS INTEGER)), 0) + 1) FROM shop_borrowers WHERE owner_id = ? AND shop_id = ? AND member_no LIKE 'AGT-%'),
                      consent_at = ?, registered_at = ?, updated_at = ?
                WHERE id = ? AND owner_id = ? AND member_no IS NULL`
            ).bind(ownerId, shop.id, now, now, now, b.id, ownerId).run();
            break;
          } catch (e) {
            if (!(e instanceof Error && /UNIQUE/i.test(e.message)) || attempt === 2) throw e;
          }
        }
        const no = await env.DB.prepare("SELECT member_no FROM shop_borrowers WHERE id = ? AND owner_id = ?").bind(b.id, ownerId).first<{ member_no: string | null }>();
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, member_no: no?.member_no ?? null }, { status: 201 });
      }
    }

    if (res === "loans" && !sub && request.method === "POST") {
      if (!(await isProUser(env, ownerId))) return json({ error: "Usaha pinjaman khusus PRO." }, { status: 403 });
      const raw = await parseJson<Record<string, unknown>>(request);
      const requestId = reqId(raw.request_id);
      if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
      const borrower = typeof raw.borrower_id === "string" ? await env.DB.prepare("SELECT id, name FROM shop_borrowers WHERE id = ? AND owner_id = ? AND shop_id = ? AND archived_at IS NULL").bind(raw.borrower_id, ownerId, shop.id).first<{ id: string; name: string }>() : null;
      if (!borrower) return json({ error: "Pilih peminjam." }, { status: 400 });
      if ((await memberReady(env)) && !(await env.DB.prepare("SELECT 1 FROM shop_borrowers WHERE id = ? AND owner_id = ? AND registered_at IS NOT NULL AND member_no IS NOT NULL").bind(borrower.id, ownerId).first())) {
        return json({ error: `${borrower.name} belum terdaftar lengkap sebagai anggota. Lengkapi datanya dulu (foto diri, KTP, alamat).`, code: "not_member" }, { status: 409 });
      }
      const principal = shopMoney(raw.principal);
      if (!principal || principal < 1 || principal > 1e10) return json({ error: "Isi jumlah pinjaman." }, { status: 400 });
      const adminFee = raw.admin_fee === undefined || raw.admin_fee === null || raw.admin_fee === "" ? 0 : shopMoney(raw.admin_fee);
      if (adminFee === null || adminFee >= principal) return json({ error: "Admin harus lebih kecil dari jumlah pinjaman." }, { status: 400 });
      const adminMode = raw.admin_mode === "terpisah" ? "terpisah" : "potong";
      const installment = shopMoney(raw.installment);
      if (!installment || installment < 1) return json({ error: "Isi angsuran per kali." }, { status: 400 });
      const count = Number(raw.count);
      if (!Number.isInteger(count) || count < 1 || count > LOAN_DATES_MAX) return json({ error: `Jumlah angsuran 1–${LOAN_DATES_MAX} kali.` }, { status: 400 });
      const totalIn = raw.total === undefined || raw.total === null || raw.total === "" ? null : shopMoney(raw.total);
      if (totalIn !== null && !(totalIn && totalIn > installment * (count - 1) && totalIn <= installment * count)) {
        return json({ error: "Total kembali tidak cocok dengan angsuran × berapa kali. Muat ulang lalu coba lagi." }, { status: 400 });
      }
      const total = totalIn ?? installment * count;
      if (total < principal) return json({ error: `Total angsuran (${rp(total)}) lebih kecil dari pinjaman (${rp(principal)}).` }, { status: 400 });
      if (total > 1e11) return json({ error: "Total angsuran terlalu besar." }, { status: 400 });
      const frequency = raw.frequency === "mingguan" || raw.frequency === "harian" || raw.frequency === "bulanan" ? raw.frequency : null;
      if (!frequency) return json({ error: "Pilih harian, mingguan, atau bulanan." }, { status: 400 });
      const savings = raw.savings === undefined || raw.savings === null || raw.savings === "" ? 0 : shopMoney(raw.savings);
      if (savings === null || savings < 0) return json({ error: "Isi tabungan dengan angka." }, { status: 400 });
      if ((adminMode === "potong" ? adminFee : 0) + savings >= principal) return json({ error: "Admin + tabungan harus lebih kecil dari jumlah pinjaman." }, { status: 400 });
      const savingsPolicy = (SAVINGS_POLICIES as readonly string[]).includes(raw.savings_policy as string) ? (raw.savings_policy as string) : "bebas";
      const today = todayWIB();
      const disbursedOn = !actor && isRealDateStr(raw.date) && raw.date <= today && raw.date >= "2000-01-01" ? raw.date : today;
      const dates = Array.isArray(raw.due_dates) ? raw.due_dates : [];
      const maxDate = new Date(Date.parse(`${disbursedOn}T00:00:00Z`) + 3 * 366 * 86400e3).toISOString().slice(0, 10);
      if (dates.length !== count || !dates.every((d, i) => isRealDateStr(d) && d >= disbursedOn && d <= maxDate && (i === 0 || d > (dates[i - 1] as string)))) {
        return json({ error: "Jadwal angsuran tidak valid. Muat ulang lalu coba lagi." }, { status: 400 });
      }
      if (actor && !actor.kasId) return json({ error: "Pemilik usaha belum menyiapkan kas usaha untukmu. Minta pemilik mengaturnya di menu Tim." }, { status: 409 });
      const book = await shopBook(env, ownerId, shop.id);
      const kas = pickBookAccount(actor ? actor.kasId : raw.shop_account_id, book);
      if (!kas) return json({ error: "Pilih kas yang dipakai menyerahkan uang." }, { status: 400 });
      const by = actor ? { id: actor.id, name: actor.name } : null;
      const potongAdmin = adminMode === "potong" ? adminFee : 0;
      const handed = principal - potongAdmin - savings;
      const id = generateId();
      const cairId = generateId();
      const adminId = generateId();
      const savId = generateId();
      const key = `loan:${requestId}`;
      const now = nowIso();
      const note = shopText(raw.note, 120) || null;
      const cash = cashEnough(ownerId, kas.id, handed);
      const loanExists = { sql: "EXISTS (SELECT 1 FROM shop_loans WHERE id = ? AND owner_id = ?)", binds: [id, ownerId] };
      const r = await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO shop_loans (id, owner_id, shop_id, borrower_id, principal, admin_fee, admin_mode, installment, count, total, frequency, disbursed_on, due_dates_json, account_id, status, note, created_at)
           SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'aktif', ?, ?
            WHERE NOT EXISTS (SELECT 1 FROM shop_loans WHERE owner_id = ? AND shop_id = ? AND borrower_id = ? AND status = 'aktif')
              AND NOT EXISTS (SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?)
              AND ${cash.sql}`
        ).bind(id, ownerId, shop.id, borrower.id, principal, adminFee, adminMode, installment, count, total, frequency, disbursedOn, JSON.stringify(dates), kas.id, note, now, ownerId, shop.id, borrower.id, ownerId, key, ...cash.binds),
        bookInsert(env, ownerId, shop.id, {
          id: cairId, key, type: "pinjam_cair", date: disbursedOn, amount: principal, fee: potongAdmin + savings, net: handed, accountId: kas.id,
          refId: id, party: borrower.name, buyer: borrower.name, note: `Pinjaman · ${borrower.name}`, by,
          payload: {
            loanId: id, adminMode, adminFee, installment, count, frequency, savings,
            fees: [...(potongAdmin ? [{ label: "admin", amount: potongAdmin }] : []), ...(savings ? [{ label: "tabungan", amount: savings }] : [])],
          },
        }, loanExists),
        ...(savings > 0
          ? [bookInsert(env, ownerId, shop.id, { id: savId, key: `loansav:${requestId}`, type: "simpanan_masuk", date: disbursedOn, amount: savings, net: savings, accountId: kas.id, refId: id, party: borrower.name, buyer: borrower.name, note: `Simpanan · ${borrower.name}`, by, payload: { borrowerId: borrower.id, policy: savingsPolicy } }, loanExists)]
          : []),
        kasDelta(env, ownerId, kas.id, -handed, cairId),
        ...(adminMode === "terpisah" && adminFee > 0
          ? [
              bookInsert(env, ownerId, shop.id, { id: adminId, key: `loanadm:${requestId}`, type: "pinjam_admin", date: disbursedOn, amount: adminFee, net: adminFee, accountId: kas.id, refId: id, party: borrower.name, buyer: borrower.name, note: `Admin pinjaman · ${borrower.name}`, by }, loanExists),
              kasDelta(env, ownerId, kas.id, adminFee, adminId),
            ]
          : []),
      ]);
      if (!r[0]?.meta.changes) {
        if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first()) return json({ error: "Sudah tercatat." }, { status: 409 });
        if (await env.DB.prepare("SELECT 1 FROM shop_loans WHERE owner_id = ? AND shop_id = ? AND borrower_id = ? AND status = 'aktif'").bind(ownerId, shop.id, borrower.id).first()) return json({ error: `${borrower.name} masih punya pinjaman aktif. Lunasi dulu sebelum pinjam lagi.` }, { status: 409 });
        const k = await env.DB.prepare("SELECT name, balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(kas.id, ownerId).first<{ name: string; balance: number }>();
        return json({ error: `Saldo ${k?.name ?? "kas"} cuma ${rp(Number(k?.balance) || 0)}. Kas tunai tidak bisa minus — pakai kas lain atau setor modal dulu.`, code: KAS_KURANG }, { status: 409 });
      }
      const coll = sanitizeCollateralInput(raw.collateral);
      if (coll && (coll.ket || coll.nilai) && (await collateralReady(env))) {
        await env.DB.prepare("UPDATE shop_loans SET collateral_json = ? WHERE id = ? AND owner_id = ?").bind(JSON.stringify(coll), id, ownerId).run();
      }
      await publishShopBook(env, ownerId, shop.id);
      return json({ ok: true, id, handed }, { status: 201 });
    }

    if (res === "loans" && sub && /^[0-9a-f-]{36}$/i.test(sub)) {
      const loan = await env.DB.prepare("SELECT * FROM shop_loans WHERE id = ? AND owner_id = ? AND shop_id = ?").bind(sub, ownerId, shop.id).first<LoanRow>();
      if (!loan) return json({ error: "Pinjaman tidak ditemukan." }, { status: 404 });
      const borrower = await env.DB.prepare("SELECT name FROM shop_borrowers WHERE id = ? AND owner_id = ?").bind(loan.borrower_id, ownerId).first<{ name: string }>();
      const who = borrower?.name ?? "Peminjam";

      if (op === "jaminan") {
        if (!(await collateralReady(env))) return json({ error: "Jaminan belum aktif (menunggu pembaruan database)." }, { status: 503 });
        const raw2 = parts[3];
        const nIdx = Number(parts[4]);
        const curRaw = (await env.DB.prepare("SELECT collateral_json FROM shop_loans WHERE id = ? AND owner_id = ?").bind(loan.id, ownerId).first<{ collateral_json: string | null }>())?.collateral_json ?? null;
        const cur = parseCollateral(curRaw);
        const save = (c: Collateral | null) => env.DB.prepare("UPDATE shop_loans SET collateral_json = ? WHERE id = ? AND owner_id = ?").bind(c ? JSON.stringify(c) : null, loan.id, ownerId).run();
        if (!raw2 && request.method === "PUT") {
          if (!(await isProUser(env, ownerId))) return json({ error: "Usaha pinjaman khusus PRO." }, { status: 403 });
          const c = sanitizeCollateralInput(await parseJson<Record<string, unknown>>(request));
          if (!c || (!c.ket && !c.nilai)) return json({ error: "Isi keterangan jaminan (mis. BPKB Beat 2019 B 1234 XYZ)." }, { status: 400 });
          await save({ ...c, photos: cur?.photos ?? [], returnedAt: cur?.returnedAt ?? null });
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        if (!raw2 && request.method === "DELETE") {
          await save(null);
          for (const k of cur?.photos ?? []) await env.FILES_BUCKET?.delete(k).catch(() => undefined);
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        if (raw2 === "kembali" && request.method === "POST") {
          if (!cur) return json({ error: "Pinjaman ini tidak punya jaminan." }, { status: 404 });
          const body = await parseJson<Record<string, unknown>>(request).catch(() => ({} as Record<string, unknown>));
          await save({ ...cur, returnedAt: body.undo === true ? null : todayWIB() });
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        if (raw2 === "foto" && Number.isInteger(nIdx) && nIdx >= 0 && nIdx < COLLATERAL_PHOTOS_MAX) {
          if (request.method === "GET") {
            const k = cur?.photos[nIdx];
            if (!k) return json({ error: "Belum ada foto." }, { status: 404 });
            const obj = await env.FILES_BUCKET?.get(k);
            if (!obj) return json({ error: "Foto tidak ada." }, { status: 404 });
            return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
          }
          if (!cur) return json({ error: "Isi data jaminan dulu." }, { status: 400 });
          if (request.method === "DELETE") {
            const k = cur.photos[nIdx];
            if (!k) return json({ ok: true });
            await save({ ...cur, photos: cur.photos.filter((_, i) => i !== nIdx) });
            await env.FILES_BUCKET?.delete(k).catch(() => undefined);
            await publishShopBook(env, ownerId, shop.id);
            return json({ ok: true });
          }
          if (request.method === "PUT") {
            if (!(await isProUser(env, ownerId))) return json({ error: "Usaha pinjaman khusus PRO." }, { status: 403 });
            if (!env.FILES_BUCKET) return json({ error: "Penyimpanan foto belum aktif." }, { status: 503 });
            if (actor) {
              const mine = await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'pinjam_cair' AND by_staff_id = ?").bind(ownerId, loan.id, actor.id).first();
              if (!mine || nIdx !== cur.photos.length) return json({ error: "Hanya pemilik usaha yang bisa mengubah foto jaminan." }, { status: 403 });
            }
            if (nIdx > cur.photos.length) return json({ error: "Urutan foto tidak valid." }, { status: 400 });
            const body = await parseJson<{ imageBase64?: unknown }>(request);
            if (typeof body.imageBase64 !== "string" || !body.imageBase64) return json({ error: "Foto wajib dikirim." }, { status: 400 });
            const b64 = body.imageBase64.replace(/^data:[^,]*,/, "").replace(/\s/g, "");
            if (b64.length > Math.ceil((MEMBER_PHOTO_MAX_BYTES * 4) / 3) + 100) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
            let bytes: Uint8Array;
            try { bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); } catch { return json({ error: "Foto tidak terbaca." }, { status: 400 }); }
            const type = sniffImageType(bytes);
            if (!type) return json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 400 });
            const key = `pinjaman/${ownerId}/loan-${loan.id}/jaminan-${generateId().slice(0, 8)}`;
            await env.FILES_BUCKET.put(key, bytes, { httpMetadata: { contentType: type } });
            const old = cur.photos[nIdx];
            const photos = [...cur.photos];
            photos[nIdx] = key;
            const u = await env.DB.prepare("UPDATE shop_loans SET collateral_json = ? WHERE id = ? AND owner_id = ? AND collateral_json IS ?").bind(JSON.stringify({ ...cur, photos }), loan.id, ownerId, curRaw).run();
            if (!u.meta.changes) {
              await env.FILES_BUCKET.delete(key).catch(() => undefined);
              return json({ error: "Data jaminan baru saja berubah. Muat ulang lalu coba lagi." }, { status: 409 });
            }
            if (old) await env.FILES_BUCKET.delete(old).catch(() => undefined);
            await publishShopBook(env, ownerId, shop.id);
            return json({ ok: true });
          }
        }
      }

      if (op === "pay" && request.method === "POST") {
        if (loan.status !== "aktif") return json({ error: "Pinjaman ini sudah lunas." }, { status: 409 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const requestId = reqId(raw.request_id);
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const amount = shopMoney(raw.amount);
        if (!amount || amount < 1) return json({ error: "Isi nominal yang dibayar." }, { status: 400 });
        if (actor) {
          if (!actor.kasId) return json({ error: "Pemilik usaha belum menyiapkan kas usaha untuk angsuran." }, { status: 409 });
          if (raw.settle === true && raw.discount !== undefined && raw.discount !== null && Number(raw.discount) !== 0) return json({ error: "Potongan pelunasan hanya bisa diberikan pemilik usaha." }, { status: 403 });
          if (raw.from_savings === true) return json({ error: "Bayar pakai simpanan hanya bisa dilakukan pemilik usaha." }, { status: 403 });
          const denda = await dendaInput(env, ownerId, shop.id, loan.id, raw.denda, todayWIB());
          if (typeof denda === "string") return json({ error: denda }, { status: 409 });
          return await recordLoanPayment(env, ownerId, shop.id, loan, who, { requestId, amount, denda, kasId: actor.kasId, date: todayWIB(), by: { id: actor.id, name: actor.name }, ...(raw.settle === true ? { settle: { discount: 0 } } : {}) });
        }
        const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= loan.disbursed_on ? raw.date : todayWIB();
        const book = await shopBook(env, ownerId, shop.id);
        const kas = pickBookAccount(raw.shop_account_id, book);
        if (!kas) return json({ error: "Pilih kas yang menerima uangnya." }, { status: 400 });
        const settle = raw.settle === true ? { discount: raw.discount === undefined || raw.discount === null || raw.discount === "" ? 0 : (shopMoney(raw.discount) ?? -1) } : undefined;
        if (settle && settle.discount < 0) return json({ error: "Isi potongan dengan angka." }, { status: 400 });
        const fromSavings = raw.from_savings === true ? { borrowerId: loan.borrower_id } : undefined;
        const denda = fromSavings ? null : await dendaInput(env, ownerId, shop.id, loan.id, raw.denda, date);
        if (typeof denda === "string") return json({ error: denda }, { status: 409 });
        return await recordLoanPayment(env, ownerId, shop.id, loan, who, { requestId, amount, kasId: kas.id, date, settle, fromSavings, denda });
      }

      if (op === "bunga" && request.method === "POST") {
        if (loan.status !== "aktif") return json({ error: "Pinjaman ini sudah lunas." }, { status: 409 });
        if (loan.frequency !== "bulanan") return json({ error: "Bayar bunga saja khusus pinjaman bulanan." }, { status: 400 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const requestId = reqId(raw.request_id);
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const amount = shopMoney(raw.amount);
        if (!amount || amount < 1 || amount > loan.total) return json({ error: "Isi nominal bunga yang dibayar." }, { status: 400 });
        const admin = raw.admin === undefined || raw.admin === null || raw.admin === "" ? 0 : shopMoney(raw.admin);
        if (admin === null || admin < 0 || admin > loan.total) return json({ error: "Isi admin perpanjangan dengan angka." }, { status: 400 });
        const fromSavings = raw.from_savings === true;
        if (actor && fromSavings) return json({ error: "Bayar pakai simpanan hanya bisa dilakukan pemilik usaha." }, { status: 403 });
        if (actor && !actor.kasId) return json({ error: "Pemilik usaha belum menyiapkan kas usaha untukmu." }, { status: 409 });
        const date = !actor && isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= loan.disbursed_on ? raw.date : todayWIB();
        const book = await shopBook(env, ownerId, shop.id);
        const kas = pickBookAccount(actor ? actor.kasId : raw.shop_account_id, book);
        if (!kas && (!fromSavings || admin > 0)) return json({ error: "Pilih kas yang menerima uangnya." }, { status: 400 });
        const paid = Number((await env.DB.prepare(`SELECT ${LOAN_PAID_SQL} AS n`).bind(ownerId, loan.id).first<{ n: number }>())?.n) || 0;
        const old = parseDates(loan.due_dates_json);
        const covered = Math.min(old.length, Math.floor(paid / Math.max(1, loan.installment)));
        if (covered >= old.length) return json({ error: "Semua jadwal sudah terbayar." }, { status: 409 });
        const next: string[] = [];
        old.forEach((d, i) => {
          let x = i >= covered ? addMonthsYmd(d, 1) : d;
          if (next.length && x <= next[next.length - 1]) x = new Date(Date.parse(`${next[next.length - 1]}T00:00:00Z`) + 86400e3).toISOString().slice(0, 10);
          next.push(x);
        });
        const id = generateId();
        const key = `bunga:${requestId}`;
        const by = actor ? { id: actor.id, name: actor.name } : null;
        const oldJson = loan.due_dates_json;
        const newJson = JSON.stringify(next);
        const guard = {
          sql: `EXISTS (SELECT 1 FROM shop_loans l WHERE l.id = ? AND l.owner_id = ? AND l.status = 'aktif' AND l.due_dates_json = ? AND ${LOAN_PAID_SQL} = ?)${fromSavings ? ` AND ${SAVINGS_SQL} >= ?` : ""}`,
          binds: [loan.id, ownerId, oldJson, ownerId, loan.id, paid, ...(fromSavings ? [ownerId, loan.borrower_id, ownerId, loan.borrower_id, amount] : [])],
        };
        const done = { sql: "EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)", binds: [id, ownerId] };
        const adminId = generateId();
        const r = await env.DB.batch([
          bookInsert(env, ownerId, shop.id, {
            id, key, type: "pinjam_bunga", date, amount, net: amount, accountId: fromSavings ? null : kas!.id, refId: loan.id, party: who, buyer: who,
            note: fromSavings ? `Bunga dari simpanan · ${who}` : `Bayar bunga · ${who}`, by,
            payload: { due: old[covered], oldDates: old, newDates: next, admin, ...(fromSavings ? { fromSavings: true } : {}) },
          }, guard),
          ...(fromSavings
            ? [bookInsert(env, ownerId, shop.id, { id: generateId(), key: `bungasav:${requestId}`, type: "simpanan_pakai", date, amount, net: 0, accountId: null, refId: loan.borrower_id, party: who, buyer: who, note: `Simpanan dipakai bayar bunga · ${who}`, by, payload: { loanId: loan.id, bungaId: id } }, done)]
            : [kasDelta(env, ownerId, kas!.id, amount, id)]),
          ...(admin > 0
            ? [
                bookInsert(env, ownerId, shop.id, { id: adminId, key: `bungaadm:${requestId}`, type: "pinjam_admin", date, amount: admin, net: admin, accountId: kas!.id, refId: loan.id, party: who, buyer: who, note: `Admin perpanjangan · ${who}`, by, payload: { bungaId: id, perpanjang: true } }, done),
                kasDelta(env, ownerId, kas!.id, admin, adminId),
              ]
            : []),
          env.DB.prepare(`UPDATE shop_loans SET due_dates_json = ? WHERE id = ? AND owner_id = ? AND due_dates_json = ? AND ${done.sql}`).bind(newJson, loan.id, ownerId, oldJson, ...done.binds),
        ]);
        if (!r[0]?.meta.changes) {
          if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first()) return json({ error: "Sudah tercatat." }, { status: 409 });
          if (fromSavings) {
            const bal = Number((await env.DB.prepare(`SELECT ${SAVINGS_SQL} AS n`).bind(ownerId, loan.borrower_id, ownerId, loan.borrower_id).first<{ n: number }>())?.n) || 0;
            if (bal < amount) return json({ error: `Simpanan ${who} cuma ${rp(bal)}.` }, { status: 409 });
          }
          return json({ error: "Pinjaman ini baru saja berubah (ada angsuran atau jadwal baru). Muat ulang lalu coba lagi." }, { status: 409 });
        }
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, id, nextDue: next[covered] }, { status: 201 });
      }

      if (op === "bunga" && parts[3] && request.method === "DELETE") {
        const e = await env.DB.prepare("SELECT id, account_id, net, payload_json, created_at FROM shop_entries WHERE id = ? AND owner_id = ? AND ref_id = ? AND type = 'pinjam_bunga'").bind(parts[3], ownerId, loan.id).first<{ id: string; account_id: string | null; net: number; payload_json: string | null; created_at: string }>();
        if (!e) return json({ error: "Catatan bunga tidak ditemukan." }, { status: 404 });
        if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'pinjam_bunga' AND (created_at > ? OR (created_at = ? AND id > ?)) LIMIT 1").bind(ownerId, loan.id, e.created_at, e.created_at, e.id).first()) {
          return json({ error: "Hapus dulu pembayaran bunga yang lebih baru." }, { status: 409 });
        }
        let pl: { oldDates?: unknown; newDates?: unknown } = {};
        try { pl = JSON.parse(e.payload_json || "{}"); } catch { pl = {}; }
        const oldDates = Array.isArray(pl.oldDates) ? (pl.oldDates as unknown[]).filter((d): d is string => typeof d === "string") : [];
        const newJson = JSON.stringify(Array.isArray(pl.newDates) ? pl.newDates : []);
        if (!oldDates.length || newJson !== JSON.stringify(parseDates(loan.due_dates_json))) {
          return json({ error: "Jadwal pinjaman ini sudah berubah sejak bayar bunga itu. Geser jadwalnya manual kalau perlu." }, { status: 409 });
        }
        const adm = await env.DB.prepare("SELECT id, account_id, net FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'pinjam_admin' AND json_extract(payload_json, '$.bungaId') = ?").bind(ownerId, loan.id, e.id).first<{ id: string; account_id: string | null; net: number }>();
        const needs = new Map<string, number>();
        if (e.account_id) needs.set(e.account_id, (needs.get(e.account_id) ?? 0) + Number(e.net));
        if (adm?.account_id) needs.set(adm.account_id, (needs.get(adm.account_id) ?? 0) + Number(adm.net));
        for (const [acc, n] of needs) {
          const a = await env.DB.prepare("SELECT name, kind, balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(acc, ownerId).first<{ name: string; kind: string; balance: number }>();
          if (a?.kind === "kas" && Number(a.balance) < n) return json({ error: `Saldo ${a.name} kurang untuk membatalkan bunga ini.`, code: KAS_KURANG }, { status: 409 });
        }
        const live = "EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)";
        const st: D1PreparedStatement[] = [
          env.DB.prepare(`UPDATE shop_loans SET due_dates_json = ? WHERE id = ? AND owner_id = ? AND due_dates_json = ? AND ${live}`).bind(JSON.stringify(oldDates), loan.id, ownerId, loan.due_dates_json, e.id, ownerId),
        ];
        const reverted = `EXISTS (SELECT 1 FROM shop_loans WHERE id = ? AND owner_id = ? AND due_dates_json = ?)`;
        const rb = [loan.id, ownerId, JSON.stringify(oldDates)];
        if (e.account_id) st.push(env.DB.prepare(`UPDATE shop_accounts SET balance = balance - ?, updated_at = ? WHERE id = ? AND owner_id = ? AND ${live} AND ${reverted}`).bind(Number(e.net), nowIso(), e.account_id, ownerId, e.id, ownerId, ...rb));
        if (adm) {
          if (adm.account_id) st.push(env.DB.prepare(`UPDATE shop_accounts SET balance = balance - ?, updated_at = ? WHERE id = ? AND owner_id = ? AND ${live} AND ${reverted}`).bind(Number(adm.net), nowIso(), adm.account_id, ownerId, e.id, ownerId, ...rb));
          st.push(env.DB.prepare(`DELETE FROM shop_entries WHERE id = ? AND owner_id = ? AND ${live} AND ${reverted}`).bind(adm.id, ownerId, e.id, ownerId, ...rb));
        }
        st.push(env.DB.prepare(`DELETE FROM shop_entries WHERE owner_id = ? AND type = 'simpanan_pakai' AND json_extract(payload_json, '$.bungaId') = ? AND ${live} AND ${reverted}`).bind(ownerId, e.id, e.id, ownerId, ...rb));
        st.push(env.DB.prepare(`DELETE FROM shop_entries WHERE id = ? AND owner_id = ? AND ${reverted}`).bind(e.id, ownerId, ...rb));
        const r = await env.DB.batch(st);
        if (!r[0]?.meta.changes) return json({ error: "Pinjaman ini baru saja berubah. Muat ulang lalu coba lagi." }, { status: 409 });
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true });
      }

      if (op === "jadwal" && request.method === "PUT") {
        if (loan.status !== "aktif") return json({ error: "Pinjaman ini sudah lunas." }, { status: 409 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const paid = Number((await env.DB.prepare(`SELECT ${LOAN_PAID_SQL} AS n`).bind(ownerId, loan.id).first<{ n: number }>())?.n) || 0;
        let old: string[] = [];
        try { const v = JSON.parse(loan.due_dates_json); if (Array.isArray(v)) old = v.filter((d): d is string => typeof d === "string"); } catch { old = []; }
        const covered = Math.min(old.length, Math.floor(paid / Math.max(1, loan.installment)));
        const dates = Array.isArray(raw.due_dates) ? raw.due_dates : [];
        const maxDate = new Date(Date.parse(`${todayWIB()}T00:00:00Z`) + 3 * 366 * 86400e3).toISOString().slice(0, 10);
        const all = raw.all === true;
        const keepOk = dates.length === loan.count && (all || old.slice(0, covered).every((d, i) => dates[i] === d));
        const restOk = dates.every((d, i) => isRealDateStr(d) && d >= loan.disbursed_on && d <= maxDate && (i === 0 || d > (dates[i - 1] as string)));
        if (!keepOk || !restOk) return json({ error: "Jadwal baru tidak valid. Muat ulang lalu coba lagi." }, { status: 400 });
        if (typeof raw.expected_paid === "number" && raw.expected_paid !== paid) return json({ error: "Ada angsuran yang baru masuk. Muat ulang lalu geser lagi." }, { status: 409 });
        const r = await env.DB.prepare(
          `UPDATE shop_loans SET due_dates_json = ? WHERE id = ? AND owner_id = ? AND status = 'aktif' AND due_dates_json = ? AND ${LOAN_PAID_SQL} = ?`
        ).bind(JSON.stringify(dates), loan.id, ownerId, loan.due_dates_json, ownerId, loan.id, paid).run();
        if (!r.meta.changes) return json({ error: "Pinjaman ini baru saja berubah (ada angsuran atau jadwal baru). Muat ulang lalu coba lagi." }, { status: 409 });
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, kept: covered });
      }

      if (!op && request.method === "DELETE") {
        if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type IN ('angsuran', 'pinjam_bunga') LIMIT 1").bind(ownerId, loan.id).first()) {
          return json({ error: "Pinjaman ini sudah ada pembayarannya (angsuran atau bunga). Hapus pembayarannya dulu." }, { status: 409 });
        }
        const ents = (await env.DB.prepare("SELECT id, type, net, account_id FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type IN ('pinjam_cair', 'pinjam_admin')").bind(ownerId, loan.id).all<{ id: string; type: string; net: number; account_id: string | null }>()).results ?? [];
        const sav = Number((await env.DB.prepare("SELECT COALESCE(SUM(amount), 0) AS n FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'simpanan_masuk'").bind(ownerId, loan.id).first<{ n: number }>())?.n) || 0;
        if (sav > 0) {
          const bal = Number((await env.DB.prepare(`SELECT ${SAVINGS_SQL} AS n`).bind(ownerId, loan.borrower_id, ownerId, loan.borrower_id).first<{ n: number }>())?.n) || 0;
          if (bal < sav) return json({ error: `Tabungan dari pinjaman ini (${rp(sav)}) sudah diambil anggota. Catat pengembaliannya dulu sebelum menghapus pinjaman.` }, { status: 409 });
        }
        const noPay = "NOT EXISTS (SELECT 1 FROM shop_entries p WHERE p.owner_id = ? AND p.ref_id = ? AND p.type IN ('angsuran', 'pinjam_bunga'))";
        const stmts: D1PreparedStatement[] = [];
        for (const e of ents) {
          if (e.account_id) stmts.push(env.DB.prepare(`UPDATE shop_accounts SET balance = balance + ?, updated_at = ? WHERE id = ? AND owner_id = ? AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?) AND ${noPay}`).bind(e.type === "pinjam_cair" ? Number(e.net) : -Number(e.net), nowIso(), e.account_id, ownerId, e.id, ownerId, ownerId, loan.id));
        }
        stmts.push(env.DB.prepare(`DELETE FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type IN ('pinjam_cair', 'pinjam_admin', 'simpanan_masuk') AND ${noPay}`).bind(ownerId, loan.id, ownerId, loan.id));
        stmts.push(env.DB.prepare(`DELETE FROM shop_loans WHERE id = ? AND owner_id = ? AND ${noPay}`).bind(loan.id, ownerId, ownerId, loan.id));
        const coll = (await collateralReady(env)) ? parseCollateral((await env.DB.prepare("SELECT collateral_json FROM shop_loans WHERE id = ? AND owner_id = ?").bind(loan.id, ownerId).first<{ collateral_json: string | null }>())?.collateral_json) : null;
        const r = await env.DB.batch(stmts);
        if (!r[r.length - 1]?.meta.changes) return json({ error: "Pinjaman ini sudah ada angsurannya. Hapus angsurannya dulu." }, { status: 409 });
        for (const k of coll?.photos ?? []) await env.FILES_BUCKET?.delete(k).catch(() => undefined);
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true });
      }
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (loanTableMissing(e)) return json({ error: LOAN_NOT_READY, code: "loan_not_ready" }, { status: 503 });
    if (bookTableMissing(e)) return json({ error: BOOK_NOT_READY }, { status: 503 });
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}

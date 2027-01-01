import { type Env } from "../dasar/env";
import { parseJson, json, clientIpOf } from "../dasar/http";
import { checkRateLimit } from "../dasar/batas";
import {
  STAFF_USERNAME_RE,
  STAFF_SESSION_DAYS,
  staffCookie,
  readStaff,
  staffShopIds,
  staffKasMap,
  staffKas,
  staffTableMissing,
  STAFF_NOT_READY,
  type StaffRow,
  STAFF_LIMIT,
  staffExtraReady,
  STAFF_ROLES,
} from "./akun-tim";
import { verifyPassword, DUMMY_PASSWORD_HASH, hashPassword } from "../akun/sandi";
import { isNonaktif, signSession } from "../akun/sesi";
import { generateId, nowIso, todayWIB } from "../dasar/umum";
import { selectShops, SHOPS_MAX_PER_USER } from "./katalog";
import { bookTableMissing } from "./buku-pribadi";
import { listMaterials, handleShopStock, expenseStockInput, saleItems, saleStockMoves } from "./stok";
import { staffLoanAllowed, handleShopLoans } from "./pinjaman";
import { shopBook, SHOP_PAY_METHODS } from "./kas";
import { memberReady, loanDenda, listDenda, dendaInput, loanTableMissing, LOAN_NOT_READY, MEMBER_PHOTO_MAX_BYTES } from "./pinjaman-dasar";
import { staffPegang, kunciSetoranSolo } from "./pinjaman-setoran";
import { reqId, shopMoney, KAS_KURANG, shopText, shopSaleBuyerBad } from "./dasar";
import { recordLoanPayment } from "./pinjaman-bayar";
import { cashState, closeCash } from "./tutup-kas";
import { putNota } from "./pelanggan";
import { parseShopExpense, recordShopExpense, type SaleBook, recordShopSale } from "./penjualan";
import { requireSession } from "../akun/akses";
import { TIER_LABEL } from "../dasar/paket";
import { sniffImageType } from "../dasar/gambar";
import { catatGagalMasuk } from "../keamanan/situs";

export async function handleStaffRoutes(request: Request, env: Env, pathname: string) {
  try {
    if (pathname === "/api/staff/login" && request.method === "POST") {
      const raw = await parseJson<{ username?: unknown; password?: unknown }>(request);
      const username = typeof raw.username === "string" ? raw.username.trim().toLowerCase().replace(/^@+/, "") : "";
      const password = typeof raw.password === "string" ? raw.password : "";
      if (!username || !password) return json({ error: "Username dan sandi wajib diisi." }, { status: 400 });
      if (!(await checkRateLimit(env, [`login:ip:${clientIpOf(request)}`, `login:identifier:${username}`]))) {
        catatGagalMasuk(env, request, username);
        return json({ error: "Terlalu banyak percobaan. Coba lagi dalam beberapa saat." }, { status: 429 });
      }
      const row = STAFF_USERNAME_RE.test(username) ? await env.DB.prepare("SELECT s.id, s.name, s.password_hash, s.disabled_at, u.status AS owner_status FROM shop_staff s JOIN users u ON u.id = s.owner_id WHERE s.username = ?").bind(username).first<{ id: string; name: string; password_hash: string; disabled_at: string | null; owner_status: string }>() : null;
      const ok = row ? (await verifyPassword(env, password, row.password_hash)).ok : (await verifyPassword(env, password, DUMMY_PASSWORD_HASH), false);
      if (!row || !ok) {
        catatGagalMasuk(env, request, username);
        return json({ error: "Username atau sandi salah." }, { status: 401 });
      }
      if (row.disabled_at) return json({ error: "Akun tim ini dinonaktifkan pemilik usaha." }, { status: 403 });
      if (isNonaktif(row.owner_status)) return json({ error: "Akun pemilik usaha sedang tidak aktif, jadi akun tim belum bisa dipakai." }, { status: 403 });
      const sid = generateId();
      const now = nowIso();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO staff_sessions (id, staff_id, expires_at, created_at) VALUES (?, ?, ?, ?)").bind(sid, row.id, new Date(Date.now() + STAFF_SESSION_DAYS * 86400000).toISOString(), now),
        env.DB.prepare("UPDATE shop_staff SET last_login_at = ? WHERE id = ?").bind(now, row.id),
      ]);
      return json({ ok: true, name: row.name }, { headers: { "set-cookie": staffCookie(env, `${sid}.${await signSession(env, `staff:${sid}`)}`, STAFF_SESSION_DAYS * 86400) } });
    }
    if (pathname === "/api/staff/logout" && request.method === "POST") {
      const cur = await readStaff(env, request).catch(() => null);
      if (cur) await env.DB.prepare("UPDATE staff_sessions SET revoked_at = ? WHERE id = ?").bind(nowIso(), cur.sessionId).run();
      return json({ ok: true }, { headers: { "set-cookie": staffCookie(env, "", 0) } });
    }
    const cur = await readStaff(env, request);
    if (!cur) return json({ error: "Unauthorized" }, { status: 401 });
    const { staff } = cur;
    const ids = staffShopIds(staff);
    const ownShops = async () => {
      if (!ids.length) return [] as Record<string, unknown>[];
      const rows = await selectShops(env, staff.owner_id, ` AND id IN (${ids.map(() => "?").join(",")})`, ids);
      return rows.map(({ link_url: _l, hook_account_id: _h, hook_last_at: _hl, hook_on: _ho, contact_wa: _c, payment_note: _pn, plan_json: _pj, ...r }) => r);
    };
    if (pathname === "/api/staff/me" && request.method === "GET") {
      const owner = await env.DB.prepare("SELECT name FROM users WHERE id = ?").bind(staff.owner_id).first<{ name: string }>();
      const account = staff.account_id ? await env.DB.prepare("SELECT name FROM accounts WHERE id = ? AND user_id = ?").bind(staff.account_id, staff.owner_id).first<{ name: string }>() : null;
      const shops = await ownShops();
      const shopIds = shops.map((r) => String(r.id));
      const inList = shopIds.map(() => "?").join(",");
      const sales = shopIds.length
        ? (await env.DB.prepare(
            `SELECT id, related_id AS shop_id, type, amount, note, created_at FROM transactions
              WHERE user_id = ? AND related_type = 'shop' AND related_id IN (${inList}) AND date = ? AND type IN ('pemasukan', 'pengeluaran')
              ORDER BY created_at DESC LIMIT 100`
          ).bind(staff.owner_id, ...shopIds, todayWIB()).all()).results ?? []
        : [];
      const kasByShop: Record<string, string> = {};
      if (shopIds.length) {
        try {
          const kas = (await env.DB.prepare(`SELECT shop_id, name FROM shop_accounts WHERE owner_id = ? AND shop_id IN (${inList}) AND archived_at IS NULL ORDER BY is_default DESC, created_at ASC`).bind(staff.owner_id, ...shopIds).all<{ shop_id: string; name: string }>()).results ?? [];
          const kasMap = staffKasMap(staff);
          const byId = new Map(((await env.DB.prepare(`SELECT id, shop_id, name FROM shop_accounts WHERE owner_id = ? AND shop_id IN (${inList}) AND archived_at IS NULL`).bind(staff.owner_id, ...shopIds).all<{ id: string; shop_id: string; name: string }>()).results ?? []).map((k) => [k.id, k]));
          for (const [sid, kid] of Object.entries(kasMap)) { const k = byId.get(kid); if (k && k.shop_id === sid) kasByShop[sid] = k.name; }
          for (const k of kas) kasByShop[k.shop_id] ??= k.name;
          const booked = (await env.DB.prepare(
            `SELECT id, shop_id, CASE WHEN type = 'jual' THEN 'pemasukan' ELSE 'pengeluaran' END AS type, amount, note, created_at FROM shop_entries
              WHERE owner_id = ? AND shop_id IN (${inList}) AND date = ? AND type IN ('jual', 'biaya') ORDER BY created_at DESC LIMIT 100`
          ).bind(staff.owner_id, ...shopIds, todayWIB()).all()).results ?? [];
          sales.push(...booked);
          sales.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
        } catch (e) { if (!bookTableMissing(e)) throw e; }
      }
      const materials = (await listMaterials(env, staff.owner_id, shopIds, false)).map(({ archived_at: _a, ...m }) => m);
      const kasNames = [...new Set(shopIds.map((sid) => kasByShop[sid]).filter(Boolean))];
      const allBook = shopIds.length > 0 && shopIds.every((sid) => kasByShop[sid]);
      return json({ staff: { id: staff.id, name: staff.name, username: staff.username, role: staff.role, staff_no: staff.staff_no ?? null, title: staff.title ?? null, has_photo: Boolean(staff.photo_key) }, owner: owner?.name ?? "", account: allBook ? kasNames.join(" / ") : account?.name ?? null, shops: shops.map((r) => ({ ...r, kas_name: kasByShop[String(r.id)] ?? null })), today: sales.slice(0, 100), materials, date: todayWIB() });
    }
    if (pathname === "/api/staff/password" && request.method === "POST") {
      const raw = await parseJson<{ current?: unknown; next?: unknown }>(request);
      if (typeof raw.current !== "string" || typeof raw.next !== "string") return json({ error: "Isi sandi lama dan sandi baru." }, { status: 400 });
      if (raw.next.length < 8 || raw.next.length > 100) return json({ error: "Sandi baru minimal 8 karakter." }, { status: 400 });
      if (!(await verifyPassword(env, raw.current, staff.password_hash)).ok) return json({ error: "Sandi lama salah." }, { status: 400 });
      await env.DB.batch([
        env.DB.prepare("UPDATE shop_staff SET password_hash = ?, updated_at = ? WHERE id = ?").bind(await hashPassword(env, raw.next), nowIso(), staff.id),
        env.DB.prepare("UPDATE staff_sessions SET revoked_at = ? WHERE staff_id = ? AND id != ? AND revoked_at IS NULL").bind(nowIso(), staff.id, cur.sessionId),
      ]);
      return json({ ok: true });
    }
    if (staff.role !== "kasir" && /^\/api\/staff\/shops\/[0-9a-f-]{36}\/(stock|sale|expense|tutup|nota)(\/|$)/i.test(pathname)) return json({ error: "Akunmu khusus usaha pinjaman." }, { status: 403 });
    const lm = /^\/api\/staff\/shops\/([0-9a-f-]{36})\/pinjaman((?:\/[A-Za-z0-9-]+){0,5})$/i.exec(pathname);
    if (lm) {
      if (staff.role !== "petugas") return json({ error: "Hanya jabatan Petugas yang bisa membuka menu pinjaman." }, { status: 403 });
      if (!ids.includes(lm[1])) return json({ error: "Usaha ini tidak diberikan untuk akunmu." }, { status: 403 });
      const lShop = await env.DB.prepare("SELECT id, name, kind FROM shops WHERE id = ? AND user_id = ?").bind(lm[1], staff.owner_id).first<{ id: string; name: string; kind: string | null }>();
      if (!lShop || lShop.kind !== "pinjaman") return json({ error: "Usaha pinjaman tidak ditemukan." }, { status: 404 });
      const parts = lm[2].split("/").filter(Boolean);
      if (!staffLoanAllowed(request.method, parts)) return json({ error: "Hanya pemilik usaha yang bisa melakukan ini." }, { status: 403 });
      const book = await shopBook(env, staff.owner_id, lShop.id);
      const kas = book.on ? staffKas(staff, lShop.id, book) : null;
      return await handleShopLoans(request, env, staff.owner_id, { id: lShop.id, name: lShop.name }, parts, { id: staff.id, name: staff.name, kasId: kas?.id ?? null });
    }
    const sm = /^\/api\/staff\/shops\/([0-9a-f-]{36})\/stock((?:\/[A-Za-z0-9-]+){0,3})$/i.exec(pathname);
    if (sm) {
      if (!ids.includes(sm[1])) return json({ error: "Usaha ini tidak diberikan untuk akunmu." }, { status: 403 });
      const stockShop = await env.DB.prepare("SELECT id, name FROM shops WHERE id = ? AND user_id = ?").bind(sm[1], staff.owner_id).first<{ id: string; name: string }>();
      if (!stockShop) return json({ error: "Usaha tidak ditemukan." }, { status: 404 });
      return await handleShopStock(request, env, staff.owner_id, stockShop, sm[2].split("/").filter(Boolean), { id: staff.id, name: staff.name });
    }
    const pm = /^\/api\/staff\/shops\/([0-9a-f-]{36})\/tagihan(?:\/([0-9a-f-]{36})\/bayar)?$/i.exec(pathname);
    if (pm) {
      if (staff.role !== "penagih") return json({ error: "Akunmu bukan penagih." }, { status: 403 });
      if (!ids.includes(pm[1])) return json({ error: "Usaha ini tidak diberikan untuk akunmu." }, { status: 403 });
      const lShop = await env.DB.prepare("SELECT id, name FROM shops WHERE id = ? AND user_id = ?").bind(pm[1], staff.owner_id).first<{ id: string; name: string }>();
      if (!lShop) return json({ error: "Usaha tidak ditemukan." }, { status: 404 });
      try {
        const book = await shopBook(env, staff.owner_id, lShop.id);
        const kas = book.on ? staffKas(staff, lShop.id, book) : null;
        if (!pm[2] && request.method === "GET") {
          const mOn = await memberReady(env);
          const loans = (await env.DB.prepare(
            `SELECT l.id, l.installment, l.total, l.count, l.frequency, l.due_dates_json, l.disbursed_on, l.principal, l.admin_fee, l.admin_mode, l.status, b.name AS borrower_name, b.wa AS borrower_wa${mOn ? ", b.member_no" : ""},
                    (SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'simpanan_masuk') AS savings,
                    (SELECT json_extract(a.payload_json, '$.policy') FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'simpanan_masuk' LIMIT 1) AS savings_policy,
                    (SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.type = 'simpanan_pakai' AND json_extract(a.payload_json, '$.loanId') = l.id) AS savings_used,
                    (SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'pinjam_diskon') AS discount,
                    (SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'angsuran') AS paid,
                    (SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'angsuran' AND a.date = ? AND a.by_staff_id = ?) AS paid_by_me_today
               FROM shop_loans l LEFT JOIN shop_borrowers b ON b.id = l.borrower_id AND b.owner_id = l.owner_id
              WHERE l.owner_id = ? AND l.shop_id = ? AND l.status = 'aktif' ORDER BY b.name COLLATE NOCASE LIMIT 1000`
          ).bind(todayWIB(), staff.id, staff.owner_id, lShop.id).all()).results ?? [];
          const payments = (await env.DB.prepare(
            `SELECT id, ref_id, date, amount, created_at, by_name, CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.fromSavings') END AS from_savings
               FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'angsuran'
                AND ref_id IN (SELECT id FROM shop_loans WHERE owner_id = ? AND shop_id = ? AND status = 'aktif') ORDER BY date ASC, created_at ASC LIMIT 5000`
          ).bind(staff.owner_id, lShop.id, staff.owner_id, lShop.id).all()).results ?? [];
          return json({ today: todayWIB(), kas_name: kas?.name ?? null, loans, payments, denda: await loanDenda(env, staff.owner_id, lShop.id), dendas: await listDenda(env, staff.owner_id, lShop.id), pegang: await staffPegang(env, staff.owner_id, lShop.id, staff.id) });
        }
        if (pm[2] && request.method === "POST") {
          if (!kas) return json({ error: "Pemilik usaha belum menyiapkan kas usaha untuk tagihan." }, { status: 409 });
          const raw = await parseJson<Record<string, unknown>>(request);
          const requestId = reqId(raw.request_id);
          if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
          const amount = shopMoney(raw.amount);
          if (!amount || amount < 1) return json({ error: "Isi nominal yang dibayar." }, { status: 400 });
          const loan = await env.DB.prepare("SELECT l.id, l.status, l.disbursed_on, b.name AS who FROM shop_loans l LEFT JOIN shop_borrowers b ON b.id = l.borrower_id WHERE l.id = ? AND l.owner_id = ? AND l.shop_id = ?").bind(pm[2], staff.owner_id, lShop.id).first<{ id: string; status: string; disbursed_on: string; who: string | null }>();
          if (!loan) return json({ error: "Pinjaman tidak ditemukan." }, { status: 404 });
          const denda = await dendaInput(env, staff.owner_id, lShop.id, loan.id, raw.denda, todayWIB());
          if (typeof denda === "string") return json({ error: denda }, { status: 409 });
          return await recordLoanPayment(env, staff.owner_id, lShop.id, loan, loan.who ?? "Peminjam", { requestId, amount, denda, kasId: kas.id, date: todayWIB(), by: { id: staff.id, name: staff.name } });
        }
      } catch (e) {
        if (loanTableMissing(e)) return json({ error: LOAN_NOT_READY }, { status: 503 });
        throw e;
      }
      return json({ error: "Not found" }, { status: 404 });
    }
    const tm = /^\/api\/staff\/shops\/([0-9a-f-]{36})\/tutup$/i.exec(pathname);
    if (tm) {
      if (!ids.includes(tm[1])) return json({ error: "Usaha ini tidak diberikan untuk akunmu." }, { status: 403 });
      const tShop = await env.DB.prepare("SELECT id, name, kind FROM shops WHERE id = ? AND user_id = ?").bind(tm[1], staff.owner_id).first<{ id: string; name: string; kind: string | null }>();
      if (!tShop || tShop.kind === "pinjaman") return json({ error: "Usaha tidak ditemukan." }, { status: 404 });
      const book = await shopBook(env, staff.owner_id, tShop.id);
      const kas = book.on ? staffKas(staff, tShop.id, book) : null;
      const state = kas?.kind === "kas" ? await cashState(env, staff.owner_id, kas.id) : null;
      const dest = book.accounts.find((a) => a.kind === "bank" || a.kind === "ewallet") ?? null;
      const alasan = !kas || !state ? "Akunmu tidak memegang kas tunai." : !state.last ? "Tutup kasir pertama harus dilakukan pemilik usaha." : state.nonTunai > 0 && !dest ? "Pemilik perlu menambah kas bank/e-wallet dulu supaya uang QRIS/transfer bisa dipisah." : null;
      if (request.method === "GET") return json({ kas_name: kas?.name ?? null, alasan, last_at: state?.last?.created_at ?? null });
      if (request.method === "POST") {
        if (alasan || !kas || !state) return json({ error: alasan ?? "Akunmu tidak memegang kas tunai." }, { status: 409 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const requestId = reqId(raw.request_id);
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const counted = typeof raw.counted === "number" ? shopMoney(raw.counted) : null;
        if (counted === null) return json({ error: "Isi jumlah uang di laci." }, { status: 400 });
        return await closeCash(env, staff.owner_id, tShop.id, { requestId, kas, counted, nonTunai: state.nonTunai, dest, jaga: staff.name, by: { id: staff.id, name: staff.name }, balance: state.balance });
      }
      return json({ error: "Method not allowed" }, { status: 405 });
    }
    const nm = /^\/api\/staff\/shops\/([0-9a-f-]{36})\/nota\/([0-9a-f-]{36})$/i.exec(pathname);
    if (nm) {
      if (!ids.includes(nm[1])) return json({ error: "Usaha ini tidak diberikan untuk akunmu." }, { status: 403 });
      if (request.method !== "PUT") return json({ error: "Method not allowed" }, { status: 405 });
      const nShop = await env.DB.prepare("SELECT kind FROM shops WHERE id = ? AND user_id = ?").bind(nm[1], staff.owner_id).first<{ kind: string | null }>();
      if (!nShop || nShop.kind === "pinjaman") return json({ error: "Usaha tidak ditemukan." }, { status: 404 });
      return await putNota(request, env, staff.owner_id, nm[1], nm[2], staff.id);
    }
    const m = /^\/api\/staff\/shops\/([0-9a-f-]{36})\/(sale|expense)$/i.exec(pathname);
    if (m && request.method === "POST") {
      const shopId = m[1];
      if (!ids.includes(shopId)) return json({ error: "Usaha ini tidak diberikan untuk akunmu." }, { status: 403 });
      const shop = await env.DB.prepare("SELECT id, name FROM shops WHERE id = ? AND user_id = ?").bind(shopId, staff.owner_id).first<{ id: string; name: string }>();
      if (!shop) return json({ error: "Usaha tidak ditemukan." }, { status: 404 });
      const book = await shopBook(env, staff.owner_id, shop.id);
      const kas = book.on ? staffKas(staff, shop.id, book) : null;
      const account = kas ? null : staff.account_id ? await env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR'").bind(staff.account_id, staff.owner_id).first<{ id: string }>() : null;
      if (!kas && !account) return json({ error: "Pemilik usaha belum menentukan rekening tujuan untuk akunmu." }, { status: 409 });
      const raw = await parseJson<Record<string, unknown>>(request);
      if (m[2].toLowerCase() === "expense") {
        const e = parseShopExpense(raw);
        if (typeof e === "string") return json({ error: e }, { status: 400 });
        const st = await expenseStockInput(env, staff.owner_id, shop.id, raw.stock);
        if (typeof st === "string") return json({ error: st }, { status: 400 });
        const res = await recordShopExpense(env, staff.owner_id, shop, { expenseKey: e.requestId, amount: e.amount, item: e.item, kind: e.kind, accountId: account?.id ?? "", date: todayWIB(), by: { id: staff.id, name: staff.name }, stock: st, bookAccountId: kas?.id });
        if (!res.ok) return json({ error: "error" in res && res.error ? res.error : "Pengeluaran ini sudah tercatat.", ...("error" in res && res.error ? { code: KAS_KURANG } : {}) }, { status: 409 });
        return json({ ok: true, id: res.id }, { status: 201 });
      }
      const amount = typeof raw.amount === "number" && Number.isFinite(raw.amount) ? Math.round(raw.amount) : 0;
      if (amount < 1 || amount > 1e11) return json({ error: "Isi nominal penjualannya." }, { status: 400 });
      const qty = Number.isInteger(raw.qty) && (raw.qty as number) >= 1 && (raw.qty as number) <= 9999 ? (raw.qty as number) : 1;
      const buyer = shopText(raw.buyer, 60);
      if (shopSaleBuyerBad(buyer)) return json({ error: "Jangan tulis PIN, password, atau OTP di sini." }, { status: 400 });
      const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
      if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
      const items = saleItems(raw.items);
      const stock = await saleStockMoves(env, staff.owner_id, shop.id, items, requestId, staff.name);
      const payMethod = (SHOP_PAY_METHODS as readonly string[]).includes(raw.pay_method as string) ? (raw.pay_method as string) : "tunai";
      const saleBook: SaleBook | undefined = kas ? { accountId: kas.id, channel: shopText(raw.channel, 24) || "Offline", channelType: "langsung", payMethod, fees: [], reseller: raw.reseller === true } : undefined;
      const res = await recordShopSale(env, staff.owner_id, shop, { saleKey: requestId, amount, qty, product: shopText(raw.product, 80), buyer, items, accountId: account?.id ?? "", date: todayWIB(), by: { id: staff.id, name: staff.name }, stock, book: saleBook });
      if (!res.ok) return json({ error: "Penjualan ini sudah tercatat." }, { status: 409 });
      return json({ ok: true, id: res.id }, { status: 201 });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (staffTableMissing(e)) return json({ error: STAFF_NOT_READY }, { status: 503 });
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}

export async function handleMemberStaff(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const owner = authResult.session.user;
  const out = (r: StaffRow) => ({ id: r.id, username: r.username, name: r.name, role: r.role, shop_ids: staffShopIds(r), account_id: r.account_id, disabled: Boolean(r.disabled_at), last_login_at: r.last_login_at, created_at: r.created_at, kas: staffKasMap(r), staff_no: r.staff_no ?? null, title: r.title ?? null, has_photo: Boolean(r.photo_key), updated_at: r.updated_at ?? r.created_at });
  const kasOptions = async () => {
    try { return (await env.DB.prepare("SELECT id, shop_id, name, kind, is_default FROM shop_accounts WHERE owner_id = ? AND archived_at IS NULL ORDER BY is_default DESC, created_at ASC").bind(owner.id).all<{ id: string; shop_id: string; name: string; kind: string; is_default: number }>()).results ?? []; }
    catch (e) { if (bookTableMissing(e)) return []; throw e; }
  };
  const sanitizeKas = async (raw: unknown, shopIds: string[]) => {
    const opts = await kasOptions();
    const out: Record<string, string> = {};
    const r = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
    let bad = false;
    for (const sid of shopIds) {
      const k = r[sid];
      if (k === undefined || k === null || k === "") continue;
      if (typeof k === "string" && opts.some((o) => o.id === k && o.shop_id === sid)) out[sid] = k;
      else bad = true;
    }
    return { map: out, bad, allBook: shopIds.every((sid) => opts.some((o) => o.shop_id === sid)) };
  };
  const ownShopIds = async () => new Set(((await env.DB.prepare("SELECT id FROM shops WHERE user_id = ?").bind(owner.id).all<{ id: string }>()).results ?? []).map((r) => r.id));
  const checkAccount = async (v: unknown) => (typeof v === "string" && v ? await env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR' AND COALESCE(type, '') NOT IN ('Credit Card', 'kartu')").bind(v, owner.id).first<{ id: string }>() : null);
  const limit = STAFF_LIMIT[owner.tier ?? "FREE"];
  try {
    if (pathname === "/api/member/staff") {
      if (request.method === "GET") {
        const rows = (await env.DB.prepare("SELECT * FROM shop_staff WHERE owner_id = ? ORDER BY created_at").bind(owner.id).all<StaffRow>()).results ?? [];
        return json({ items: rows.map(out), limit, plan: owner.plan, tier: owner.tier ?? "FREE", kas_options: await kasOptions(), extras: await staffExtraReady(env) });
      }
      if (request.method === "POST") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const name = shopText(raw.name, 40);
        const username = typeof raw.username === "string" ? raw.username.trim().toLowerCase().replace(/^@+/, "") : "";
        const password = typeof raw.password === "string" ? raw.password : "";
        if (!name) return json({ error: "Isi nama anggota tim." }, { status: 400 });
        if (!STAFF_USERNAME_RE.test(username)) return json({ error: "Username harus berbentuk toko-nama, mis. cxa-rina (huruf kecil/angka/titik/garis bawah, satu tanda hubung)." }, { status: 400 });
        if (password.length < 8 || password.length > 100) return json({ error: "Sandi minimal 8 karakter." }, { status: 400 });
        const mine = await ownShopIds();
        const shopIds = (Array.isArray(raw.shop_ids) ? raw.shop_ids : []).filter((x): x is string => typeof x === "string" && mine.has(x)).slice(0, SHOPS_MAX_PER_USER);
        if (!shopIds.length) return json({ error: "Pilih minimal satu usaha untuk anggota ini." }, { status: 400 });
        if (raw.role !== undefined && !(STAFF_ROLES as readonly string[]).includes(raw.role as string)) return json({ error: "Jabatan tidak dikenal. Pilih Kasir atau Penagih." }, { status: 400 });
        const role = (raw.role as string | undefined) ?? "kasir";
        const extras = await staffExtraReady(env);
        const kas = await sanitizeKas(raw.kas, shopIds);
        if (kas.bad) return json({ error: "Kas usaha yang dipilih tidak ditemukan. Muat ulang lalu pilih lagi." }, { status: 400 });
        const account = await checkAccount(raw.account_id);
        if (!account && !(extras && kas.allBook)) return json({ error: "Pilih rekening Rupiah tempat penjualan anggota ini masuk." }, { status: 400 });
        const id = generateId();
        const now = nowIso();
        if (role !== "kasir") await kunciSetoranSolo(env, owner.id, shopIds);
        const res = extras
          ? await env.DB.prepare(
              `INSERT INTO shop_staff (id, owner_id, username, name, password_hash, role, shop_ids, account_id, kas_json, title, staff_no, created_at, updated_at)
               SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT 'STF-' || printf('%03d', COALESCE(MAX(CAST(substr(staff_no, 5) AS INTEGER)), 0) + 1) FROM shop_staff WHERE owner_id = ? AND staff_no LIKE 'STF-%'), ?, ?
                WHERE (SELECT COUNT(*) FROM shop_staff WHERE owner_id = ?) < ? AND NOT EXISTS (SELECT 1 FROM shop_staff WHERE username = ?)`
            ).bind(id, owner.id, username, name, await hashPassword(env, password), role, JSON.stringify(shopIds), account?.id ?? null, JSON.stringify(kas.map), shopText(raw.title, 40) || null, owner.id, now, now, owner.id, limit, username).run()
          : await env.DB.prepare(
              `INSERT INTO shop_staff (id, owner_id, username, name, password_hash, role, shop_ids, account_id, created_at, updated_at)
               SELECT ?, ?, ?, ?, ?, 'kasir', ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM shop_staff WHERE owner_id = ?) < ?
                 AND NOT EXISTS (SELECT 1 FROM shop_staff WHERE username = ?)`
            ).bind(id, owner.id, username, name, await hashPassword(env, password), JSON.stringify(shopIds), account!.id, now, now, owner.id, limit, username).run();
        if (!res.meta.changes) {
          const taken = await env.DB.prepare("SELECT 1 FROM shop_staff WHERE username = ?").bind(username).first();
          return json({ error: taken ? "Username itu sudah dipakai, coba yang lain." : `Batas akun tim paket ${TIER_LABEL[owner.tier ?? "FREE"]}: ${limit}.` }, { status: 409 });
        }
        return json({ ok: true, id }, { status: 201 });
      }
      return json({ error: "Method not allowed" }, { status: 405 });
    }
    const fm = /^\/api\/member\/staff\/([0-9a-f-]{36})\/foto$/i.exec(pathname);
    if (fm) {
      if (!(await staffExtraReady(env))) return json({ error: "Foto staf belum aktif (menunggu pembaruan database)." }, { status: 503 });
      const st = await env.DB.prepare("SELECT id, photo_key FROM shop_staff WHERE id = ? AND owner_id = ?").bind(fm[1], owner.id).first<{ id: string; photo_key: string | null }>();
      if (!st) return json({ error: "Akun tim tidak ditemukan." }, { status: 404 });
      if (request.method === "GET") {
        if (!st.photo_key) return json({ error: "Belum ada foto." }, { status: 404 });
        const obj = await env.FILES_BUCKET?.get(st.photo_key);
        if (!obj) return json({ error: "Foto tidak ada." }, { status: 404 });
        return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
      }
      if (request.method === "PUT") {
        if (!env.FILES_BUCKET) return json({ error: "Penyimpanan foto belum aktif." }, { status: 503 });
        const body = await parseJson<{ imageBase64?: unknown }>(request);
        if (typeof body.imageBase64 !== "string" || !body.imageBase64) return json({ error: "Foto wajib dikirim." }, { status: 400 });
        const b64 = body.imageBase64.replace(/^data:[^,]*,/, "").replace(/\s/g, "");
        if (b64.length > Math.ceil((MEMBER_PHOTO_MAX_BYTES * 4) / 3) + 100) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
        let bytes: Uint8Array;
        try { bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); } catch { return json({ error: "Foto tidak terbaca." }, { status: 400 }); }
        const type = sniffImageType(bytes);
        if (!type) return json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 400 });
        const key = `tim/${owner.id}/${st.id}/foto-${generateId().slice(0, 8)}`;
        await env.FILES_BUCKET.put(key, bytes, { httpMetadata: { contentType: type } });
        await env.DB.prepare("UPDATE shop_staff SET photo_key = ?, updated_at = ? WHERE id = ? AND owner_id = ?").bind(key, nowIso(), st.id, owner.id).run();
        if (st.photo_key) await env.FILES_BUCKET.delete(st.photo_key).catch(() => undefined);
        return json({ ok: true });
      }
      if (request.method === "DELETE") {
        await env.DB.prepare("UPDATE shop_staff SET photo_key = NULL, updated_at = ? WHERE id = ? AND owner_id = ?").bind(nowIso(), st.id, owner.id).run();
        if (st.photo_key) await env.FILES_BUCKET?.delete(st.photo_key).catch(() => undefined);
        return json({ ok: true });
      }
      return json({ error: "Method not allowed" }, { status: 405 });
    }
    const id = pathname.slice("/api/member/staff/".length);
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Not found" }, { status: 404 });
    const row = await env.DB.prepare("SELECT * FROM shop_staff WHERE id = ? AND owner_id = ?").bind(id, owner.id).first<StaffRow>();
    if (!row) return json({ error: "Akun tim tidak ditemukan." }, { status: 404 });
    const now = nowIso();
    const revoke = env.DB.prepare("UPDATE staff_sessions SET revoked_at = ? WHERE staff_id = ? AND revoked_at IS NULL").bind(now, id);
    if (request.method === "DELETE") {
      await kunciSetoranSolo(env, owner.id, staffShopIds(row));
      await env.DB.batch([revoke, env.DB.prepare("DELETE FROM shop_staff WHERE id = ? AND owner_id = ?").bind(id, owner.id)]);
      if (row.photo_key) await env.FILES_BUCKET?.delete(row.photo_key).catch(() => undefined);
      return json({ ok: true });
    }
    if (request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const sets: string[] = [];
      const vals: unknown[] = [];
      let kick = false;
      let usahaBaru: string[] = [];
      if (raw.name !== undefined) { const n = shopText(raw.name, 40); if (!n) return json({ error: "Isi nama anggota tim." }, { status: 400 }); sets.push("name = ?"); vals.push(n); }
      if (raw.password !== undefined) {
        if (typeof raw.password !== "string" || raw.password.length < 8 || raw.password.length > 100) return json({ error: "Sandi minimal 8 karakter." }, { status: 400 });
        sets.push("password_hash = ?"); vals.push(await hashPassword(env, raw.password)); kick = true;
      }
      if (raw.shop_ids !== undefined) {
        const mine = await ownShopIds();
        const shopIds = (Array.isArray(raw.shop_ids) ? raw.shop_ids : []).filter((x): x is string => typeof x === "string" && mine.has(x)).slice(0, SHOPS_MAX_PER_USER);
        if (!shopIds.length) return json({ error: "Pilih minimal satu usaha." }, { status: 400 });
        sets.push("shop_ids = ?"); vals.push(JSON.stringify(shopIds)); usahaBaru = shopIds;
      }
      if (raw.account_id !== undefined) { const a = await checkAccount(raw.account_id); if (!a) return json({ error: "Pilih rekening Rupiah." }, { status: 400 }); sets.push("account_id = ?"); vals.push(a.id); }
      if (raw.disabled !== undefined) { sets.push("disabled_at = ?"); vals.push(raw.disabled === true ? now : null); if (raw.disabled === true) kick = true; }
      if (await staffExtraReady(env)) {
        if (raw.role !== undefined) {
          if (!(STAFF_ROLES as readonly string[]).includes(raw.role as string)) return json({ error: "Jabatan tidak dikenal. Pilih Kasir atau Penagih." }, { status: 400 });
          sets.push("role = ?"); vals.push(raw.role); kick = kick || raw.role !== row.role;
        }
        if (raw.title !== undefined) { sets.push("title = ?"); vals.push(shopText(raw.title, 40) || null); }
        if (raw.kas !== undefined) {
          const ids = raw.shop_ids !== undefined ? (Array.isArray(raw.shop_ids) ? raw.shop_ids.filter((x): x is string => typeof x === "string") : []) : staffShopIds(row);
          const k = await sanitizeKas(raw.kas, ids);
          if (k.bad) return json({ error: "Kas usaha yang dipilih tidak ditemukan. Muat ulang lalu pilih lagi." }, { status: 400 });
          sets.push("kas_json = ?"); vals.push(JSON.stringify(k.map));
        }
        if (!row.staff_no) { sets.push("staff_no = (SELECT 'STF-' || printf('%03d', COALESCE(MAX(CAST(substr(staff_no, 5) AS INTEGER)), 0) + 1) FROM shop_staff WHERE owner_id = ? AND staff_no LIKE 'STF-%')"); vals.push(owner.id); }
      }
      if (!sets.length) return json({ error: "Tidak ada yang diubah." }, { status: 400 });
      if (raw.shop_ids !== undefined || raw.role !== undefined || raw.disabled !== undefined) await kunciSetoranSolo(env, owner.id, [...staffShopIds(row), ...usahaBaru]);
      await env.DB.batch([
        env.DB.prepare(`UPDATE shop_staff SET ${sets.join(", ")}, updated_at = ? WHERE id = ? AND owner_id = ?`).bind(...vals, now, id, owner.id),
        ...(kick ? [revoke] : []),
      ]);
      return json({ ok: true });
    }
    return json({ error: "Method not allowed" }, { status: 405 });
  } catch (e) {
    if (staffTableMissing(e)) return json({ error: STAFF_NOT_READY }, { status: 503 });
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}

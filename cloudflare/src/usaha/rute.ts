import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { USAHA_AI_MOVED, selectShops, sanitizeShopFields, SHOPS_MAX_PER_USER, styleColumnMissing, shopsTableMissing } from "./katalog";
import { stockTableMissing } from "./stok-balik";
import { todayWIB, generateId, nowIso } from "../dasar/umum";
import { bookTableMissing } from "./buku-pribadi";
import { handleShopBook } from "./buku";
import { handleShopSales, salesTableMissing, deleteNotaPhotos, NOTA_DIR } from "./pelanggan";
import { handleShopOps } from "./operasional";
import { handleShopLoans } from "./pinjaman";
import { handleShopStock, listMaterials, saleItems, saleStockMoves, expenseStockInput, STOCK_NOT_READY } from "./stok";
import { sanitizeKasirStyle, parseKasirStyle } from "./tampilan-kasir";
import { BOOK_NOT_READY, bonReady, shopBook, BON_NOT_READY, pickBookAccount } from "./kas";
import { isRealDateStr } from "../dasar/masukan";
import { parsePayload, isMissingColumn, shopText, shopSaleBuyerBad, shopMoney, KAS_KURANG } from "./dasar";
import { productUnitCosts, costTableMissing } from "./modal";
import { mcpRandomSecret } from "../mcp/rahasia";
import { sha256Hex } from "../dasar/kripto";
import { type SaleBook, parseSaleBook, recordShopSale, parseShopExpense, recordShopExpense } from "./penjualan";
import { isProUser } from "../langganan/hak";
import { staffTableMissing } from "./akun-tim";
import { recurringTableMissing } from "./biaya-rutin";
import { settingsTableMissing } from "./pinjaman-dasar";

export async function handleShopRoutes(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  try {
    if (pathname === "/api/member/shops/ideas") return json({ error: USAHA_AI_MOVED, code: "use_mcp" }, { status: 410 });
    if (pathname === "/api/member/shops") {
      if (request.method === "GET") {
        const items = await selectShops(env, userId);
        let low: Record<string, number> = {};
        try {
          const rows = (await env.DB.prepare("SELECT shop_id, COUNT(*) AS n FROM shop_materials WHERE owner_id = ? AND archived_at IS NULL AND (stock <= 0 OR (min_stock IS NOT NULL AND stock <= min_stock)) GROUP BY shop_id").bind(userId).all<{ shop_id: string; n: number }>()).results ?? [];
          low = Object.fromEntries(rows.map((r) => [r.shop_id, r.n]));
        } catch (e) { if (!stockTableMissing(e)) throw e; }
        let bookReady = true;
        let kasCount: Record<string, number> = {};
        let kasSum: Record<string, number> = {};
        let sums: Record<string, { day: number; month: number; cost: number }> = {};
        try {
          const rows = (await env.DB.prepare("SELECT shop_id, COUNT(*) AS n, COALESCE(SUM(balance), 0) AS bal FROM shop_accounts WHERE owner_id = ? AND archived_at IS NULL GROUP BY shop_id").bind(userId).all<{ shop_id: string; n: number; bal: number }>()).results ?? [];
          kasCount = Object.fromEntries(rows.map((r) => [r.shop_id, r.n]));
          kasSum = Object.fromEntries(rows.map((r) => [r.shop_id, r.bal]));
          const today = todayWIB();
          const s = (await env.DB.prepare(
            `SELECT shop_id, COALESCE(SUM(CASE WHEN date <> ? THEN 0 WHEN type = 'jual' THEN amount WHEN type = 'retur' THEN -amount END), 0) AS day,
                    COALESCE(SUM(CASE WHEN type = 'jual' THEN amount WHEN type = 'retur' THEN -amount END), 0) AS month,
                    COALESCE(SUM(CASE WHEN type = 'biaya' THEN amount WHEN type = 'jual' THEN fee WHEN type = 'tutup_kas' THEN -net END), 0) AS cost
               FROM shop_entries WHERE owner_id = ? AND date BETWEEN ? AND ? GROUP BY shop_id`
          ).bind(today, userId, `${today.slice(0, 8)}01`, today).all<{ shop_id: string; day: number; month: number; cost: number }>()).results ?? [];
          sums = Object.fromEntries(s.map((r) => [r.shop_id, { day: r.day, month: r.month, cost: r.cost }]));
        } catch (e) { if (bookTableMissing(e)) bookReady = false; else throw e; }
        return json({
          items: items.map((r) => {
            const sid = String(r.id);
            return { ...r, low_stock: low[sid] ?? 0, book_ready: bookReady, book_on: (kasCount[sid] ?? 0) > 0, book_kas: kasSum[sid] ?? 0, book_day: sums[sid]?.day ?? 0, book_month: sums[sid]?.month ?? 0, book_cost: sums[sid]?.cost ?? 0 };
          }),
        });
      }
      if (request.method === "POST") {
        const parsed = sanitizeShopFields(await parseJson<Record<string, unknown>>(request), true);
        if (!parsed.ok) return json({ error: parsed.error }, { status: 400 });
        const f = parsed.fields;
        const id = generateId();
        const now = nowIso();
        const res = await env.DB.prepare(
          `INSERT INTO shops (id, user_id, name, tagline, description, emoji, products_json, plan_json, contact_wa, payment_note, area, link_url, created_at, updated_at)
           SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM shops WHERE user_id = ?) < ?`
        )
          .bind(id, userId, f.name!, f.tagline ?? null, f.description ?? null, f.emoji ?? null, f.products_json!, f.plan_json ?? null, f.contact_wa ?? null, f.payment_note ?? null, f.area ?? null, f.link_url ?? null, now, now, userId, SHOPS_MAX_PER_USER)
          .run();
        if (!res.meta.changes) return json({ error: `Maksimal ${SHOPS_MAX_PER_USER} usaha.` }, { status: 409 });
        return json({ ok: true, id }, { status: 201 });
      }
      return json({ error: "Method not allowed" }, { status: 405 });
    }
    if (pathname === "/api/member/shops/omzet" && request.method === "GET") {
      const year = /^\d{4}$/.test(new URL(request.url).searchParams.get("year") ?? "") ? new URL(request.url).searchParams.get("year")! : todayWIB().slice(0, 4);
      try {
        const rows = (await env.DB.prepare(
          `SELECT substr(date, 6, 2) AS m, COALESCE(SUM(CASE WHEN type = 'jual' THEN amount END), 0) AS omzet,
                  COALESCE(SUM(CASE WHEN type = 'biaya' THEN amount END), 0) + COALESCE(SUM(CASE WHEN type = 'jual' THEN fee END), 0) AS biaya
             FROM shop_entries WHERE owner_id = ? AND substr(date, 1, 4) = ? GROUP BY m`
        ).bind(userId, year).all<{ m: string; omzet: number; biaya: number }>()).results ?? [];
        return json({ year, months: rows });
      } catch (e) {
        if (bookTableMissing(e)) return json({ year, months: [] });
        throw e;
      }
    }
    const rest = pathname.slice("/api/member/shops/".length);
    const [id, action, extra, ...more] = rest.split("/");
    if ((action === "book" || action === "accounts" || action === "transfer" || action === "entries" || action === "costs" || action === "orders") && /^[0-9a-f-]{36}$/i.test(id ?? "")) {
      const bookShop = await env.DB.prepare("SELECT id, name FROM shops WHERE id = ? AND user_id = ?").bind(id, userId).first<{ id: string; name: string }>();
      if (!bookShop) return json({ error: "Usaha tidak ditemukan." }, { status: 404 });
      return await handleShopBook(request, env, userId, bookShop, [action, extra, ...more].filter((x): x is string => Boolean(x)));
    }
    if ((action === "tutup" || action === "retur" || action === "arus" || action === "rutin" || action === "pelanggan" || action === "invoice" || action === "nota") && /^[0-9a-f-]{36}$/i.test(id ?? "")) {
      const opsShop = await env.DB.prepare("SELECT id, name, kind FROM shops WHERE id = ? AND user_id = ?").bind(id, userId).first<{ id: string; name: string; kind: string | null }>();
      if (!opsShop || opsShop.kind === "pinjaman") return json({ error: "Usaha tidak ditemukan." }, { status: 404 });
      const parts = [action, extra, ...more].filter((x): x is string => Boolean(x));
      if (action === "pelanggan" || action === "invoice" || action === "nota") return await handleShopSales(request, env, userId, { id: opsShop.id, name: opsShop.name }, parts);
      return await handleShopOps(request, env, userId, { id: opsShop.id, name: opsShop.name }, parts);
    }
    if (action === "pinjaman" && /^[0-9a-f-]{36}$/i.test(id ?? "")) {
      const loanShop = await env.DB.prepare("SELECT id, name FROM shops WHERE id = ? AND user_id = ?").bind(id, userId).first<{ id: string; name: string }>();
      if (!loanShop) return json({ error: "Usaha tidak ditemukan." }, { status: 404 });
      return await handleShopLoans(request, env, userId, loanShop, [extra, ...more].filter((x): x is string => Boolean(x)));
    }
    if (action === "stock" && /^[0-9a-f-]{36}$/i.test(id ?? "")) {
      const stockShop = await env.DB.prepare("SELECT id, name FROM shops WHERE id = ? AND user_id = ?").bind(id, userId).first<{ id: string; name: string }>();
      if (!stockShop) return json({ error: "Usaha tidak ditemukan." }, { status: 404 });
      return await handleShopStock(request, env, userId, stockShop, [extra, ...more].filter((x): x is string => Boolean(x)));
    }
    if (!id || extra !== undefined || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Not found" }, { status: 404 });
    const shop = await env.DB.prepare("SELECT id, name FROM shops WHERE id = ? AND user_id = ?").bind(id, userId).first<{ id: string; name: string }>();
    if (!shop) return json({ error: "Usaha tidak ditemukan." }, { status: 404 });

    if (!action && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      if (raw.style && typeof raw.style === "object") {
        const cur = await env.DB.prepare("SELECT style_json FROM shops WHERE id = ? AND user_id = ?").bind(id, userId).first<{ style_json: string | null }>().catch(() => null);
        if (cur) raw.style = sanitizeKasirStyle(raw.style, parseKasirStyle(cur.style_json));
      }
      const parsed = sanitizeShopFields(raw, false);
      if (!parsed.ok) return json({ error: parsed.error }, { status: 400 });
      const entries = Object.entries(parsed.fields);
      const promote = raw.promoted === true;
      if (!entries.length && !promote) return json({ error: "Tidak ada yang diubah." }, { status: 400 });
      try {
        await env.DB.prepare(
          `UPDATE shops SET ${[...entries.map(([k]) => `${k} = ?`), ...(promote ? ["promoted_at = COALESCE(promoted_at, ?)"] : [])].join(", ")}, updated_at = ? WHERE id = ? AND user_id = ?`
        )
          .bind(...entries.map(([, v]) => v), ...(promote ? [nowIso()] : []), nowIso(), id, userId)
          .run();
      } catch (error) {
        if (styleColumnMissing(error)) return json({ error: "Tampilan kasir belum aktif (menunggu pembaruan database). Coba lagi nanti." }, { status: 503 });
        if (error instanceof Error && /no such column: (kind|channels_json)/.test(error.message)) return json({ error: BOOK_NOT_READY }, { status: 503 });
        throw error;
      }
      return json({ ok: true });
    }
    if (!action && request.method === "DELETE") {
      try {
        const left = await env.DB.prepare("SELECT COALESCE(SUM(ABS(balance)), 0) AS n FROM shop_accounts WHERE owner_id = ? AND shop_id = ?").bind(userId, id).first<{ n: number }>();
        if (left && Number(left.n) > 0) return json({ error: "Kas usaha ini masih ada saldonya. Ambil dulu uangnya ke rekening pribadi (Usahaku › Kas) sebelum menghapus usaha." }, { status: 409 });
      } catch (e) { if (!bookTableMissing(e)) throw e; }
      const del = await env.DB.prepare("DELETE FROM shops WHERE id = ? AND user_id = ?").bind(id, userId).run();
      if (del.meta.changes) await deleteShopExtras(env, userId, id);
      return json({ ok: true });
    }
    if (action === "report" && request.method === "GET") {
      const q = new URL(request.url).searchParams;
      const today = todayWIB();
      const to = isRealDateStr(q.get("to")) && q.get("to")! <= today ? q.get("to")! : today;
      const fromRaw = q.get("from");
      let from = isRealDateStr(fromRaw) && fromRaw <= to ? fromRaw : `${to.slice(0, 8)}01`;
      const minFrom = new Date(Date.parse(`${to}T00:00:00Z`) - 400 * 86400e3).toISOString().slice(0, 10);
      if (from < minFrom) from = minFrom;
      const shopRow = (await selectShops(env, userId, " AND id = ?", [id]))[0] ?? {};
      const style = parseKasirStyle(shopRow.style_json);
      const REPORT_MAX = 5000;
      const rows = (await env.DB.prepare(
        `SELECT t.id, t.type, t.amount_idr AS amount, t.sub_category, substr(t.date, 1, 10) AS date, t.note, t.payload_json, t.created_at, a.name AS account_name
           FROM transactions t LEFT JOIN accounts a ON a.id = t.account_id AND a.user_id = t.user_id
          WHERE t.user_id = ? AND t.related_type = 'shop' AND t.related_id = ? AND substr(t.date, 1, 10) BETWEEN ? AND ?
          ORDER BY t.date ASC, t.created_at ASC LIMIT ?`
      ).bind(userId, id, from, to, REPORT_MAX + 1).all<{ id: string; type: string; amount: number; sub_category: string | null; date: string; note: string | null; payload_json: string | null; created_at: string; account_name: string | null }>()).results ?? [];
      const txt = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
      const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
      const sales: unknown[] = [];
      const expenses: unknown[] = [];
      for (const r of rows.slice(0, REPORT_MAX)) {
        let p: Record<string, unknown> = {};
        try { const v = r.payload_json ? JSON.parse(r.payload_json) : null; if (v && typeof v === "object") p = v as Record<string, unknown>; } catch {  }
        const base = { id: r.id, date: r.date, amount: Math.round(num(r.amount)), account: r.account_name ?? null, staff: txt(p.staffName, 60) || null };
        if (r.type === "pemasukan") {
          const items = Array.isArray(p.items)
            ? (p.items as unknown[]).slice(0, 60).flatMap((it) => {
                const o = it as Record<string, unknown>;
                const name = txt(o?.name, 80);
                return name ? [{ name, price: Math.round(num(o.price)), qty: Math.max(0, num(o.qty)), ...(txt(o.key, 170) ? { key: txt(o.key, 170) } : {}) }] : [];
              })
            : [];
          sales.push({ ...base, product: txt(p.product, 120) || null, qty: Math.max(0, num(p.qty)) || null, buyer: txt(p.buyer, 80) || null, source: p.source === "website" ? "website" : "kasir", items, note: r.note ?? "" });
        } else if (r.type === "pengeluaran") {
          expenses.push({ ...base, kind: r.sub_category || "Lainnya", item: txt(p.item, 80) || null, note: r.note ?? "" });
        }
      }
      let bookCount = 0;
      try {
        const ent = (await env.DB.prepare(
          `SELECT e.id, e.type, e.date, e.amount, e.fee, e.channel, e.channel_type, e.pay_method, e.status, e.category, e.buyer, e.reseller, e.note, e.payload_json, e.by_name, a.name AS account_name
             FROM shop_entries e LEFT JOIN shop_accounts a ON a.id = e.account_id AND a.owner_id = e.owner_id
            WHERE e.owner_id = ? AND e.shop_id = ? AND e.type IN ('jual', 'biaya') AND e.date BETWEEN ? AND ?
            ORDER BY e.date ASC, e.created_at ASC LIMIT ?`
        ).bind(userId, id, from, to, REPORT_MAX + 1).all<{ id: string; type: string; date: string; amount: number; fee: number; channel: string | null; channel_type: string | null; pay_method: string | null; status: string; category: string | null; buyer: string | null; reseller: number; note: string | null; payload_json: string | null; by_name: string | null; account_name: string | null }>()).results ?? [];
        bookCount = ent.length;
        const bonInfo = new Map<string, { paid: number; due: string | null }>();
        if (await bonReady(env)) {
          const rowsBon = (await env.DB.prepare(
            `SELECT s.id, s.due_date, COALESCE((SELECT SUM(q.amount) FROM shop_entries q WHERE q.owner_id = s.owner_id AND q.ref_id = s.id AND q.type IN ('bayar_piutang', 'bayar_utang')), 0) AS paid
               FROM shop_entries s WHERE s.owner_id = ? AND s.shop_id = ? AND ((s.type = 'jual' AND s.pay_method = 'bon') OR (s.type = 'biaya' AND s.pay_method = 'tempo')) AND s.date BETWEEN ? AND ?`
          ).bind(userId, id, from, to).all<{ id: string; due_date: string | null; paid: number }>()).results ?? [];
          for (const b of rowsBon) bonInfo.set(b.id, { paid: Number(b.paid) || 0, due: b.due_date });
        }
        for (const r of ent.slice(0, REPORT_MAX)) {
          let p: Record<string, unknown> = {};
          try { const v = r.payload_json ? JSON.parse(r.payload_json) : null; if (v && typeof v === "object") p = v as Record<string, unknown>; } catch {  }
          const base = { id: r.id, date: r.date, amount: Math.round(num(r.amount)), account: r.account_name ?? (r.pay_method === "bon" ? (r.status === "menunggu" ? "Bon (belum lunas)" : "Bon (lunas)") : r.pay_method === "tempo" ? (r.status === "menunggu" ? "Tempo (belum dibayar)" : "Tempo (lunas)") : r.status === "menunggu" ? "Belum cair" : null), staff: txt(r.by_name, 60) || null };
          if (r.type === "jual") {
            const items = Array.isArray(p.items)
              ? (p.items as unknown[]).slice(0, 60).flatMap((it) => {
                  const o = it as Record<string, unknown>;
                  const name = txt(o?.name, 80);
                  const key = txt(o.key, 170);
                  const cost = typeof o.cost === "number" && Number.isFinite(o.cost) && o.cost >= 0 ? o.cost : null;
                  return name ? [{ name, price: Math.round(num(o.price)), qty: Math.max(0, num(o.qty)), ...(key ? { key } : {}), ...(cost !== null ? { cost, costSrc: o.costSrc === "resep" ? "resep" : "manual" } : {}) }] : [];
                })
              : [];
            const cogs = typeof p.cogs === "number" && Number.isFinite(p.cogs) && p.cogs >= 0 ? Math.round(p.cogs) : null;
            const bi = r.pay_method === "bon" ? bonInfo.get(r.id) : undefined;
            sales.push({ ...base, product: txt(p.product, 120) || null, qty: Math.max(0, num(p.qty)) || null, buyer: txt(r.buyer, 80) || null, source: p.source === "website" ? "website" : "kasir", items, note: r.note ?? "", ...(cogs !== null ? { cogs, cogsSrc: p.cogsSrc === "transaksi" ? "transaksi" : "produk" } : {}), ...(r.pay_method === "bon" ? { paid: bi?.paid ?? 0, due: bi?.due ?? null } : {}), channel: r.channel ?? null, channelType: r.channel_type ?? null, payMethod: r.pay_method ?? null, fee: Math.round(num(r.fee)), status: r.status, reseller: r.reseller === 1 });
            if (num(r.fee) > 0) {
              const fees = Array.isArray(p.fees) ? (p.fees as Array<Record<string, unknown>>).map((f) => txt(f?.label, 60)).filter(Boolean).join(", ") : "";
              expenses.push({ ...base, id: `${r.id}:fee`, amount: Math.round(num(r.fee)), kind: "Potongan marketplace", item: `${r.channel ?? "Marketplace"}${fees ? ` · ${fees}` : ""}`.slice(0, 80), note: "" });
            }
          } else {
            const ui = r.pay_method === "tempo" ? bonInfo.get(r.id) : undefined;
            expenses.push({ ...base, kind: r.category || "Lainnya", item: txt(p.item, 80) || r.note || null, note: r.note ?? "", ...(r.pay_method === "tempo" ? { tempo: true, status: r.status, supplier: txt(r.buyer, 60) || null, paid: ui?.paid ?? 0, due: ui?.due ?? null } : {}) });
          }
        }
        const byDate = (a: unknown, b: unknown) => String((a as { date: string }).date).localeCompare(String((b as { date: string }).date));
        sales.sort(byDate);
        expenses.sort(byDate);
      } catch (e) { if (!bookTableMissing(e)) throw e; }
      const returs: unknown[] = [];
      const selisih: unknown[] = [];
      try {
        const rowsOps = (await env.DB.prepare(
          "SELECT id, type, date, amount, net, channel, note, by_name, payload_json FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type IN ('retur', 'tutup_kas') AND date BETWEEN ? AND ? ORDER BY date ASC, created_at ASC LIMIT ?"
        ).bind(userId, id, from, to, REPORT_MAX).all<{ id: string; type: string; date: string; amount: number; net: number; channel: string | null; note: string | null; by_name: string | null; payload_json: string | null }>()).results ?? [];
        for (const r of rowsOps) {
          const p = parsePayload(r.payload_json);
          if (r.type === "tutup_kas") { if (num(r.net) !== 0) selisih.push({ id: r.id, date: r.date, amount: Math.round(num(r.net)), staff: txt(p.jaga, 40) || txt(r.by_name, 60) || null }); continue; }
          const items = (Array.isArray(p.items) ? (p.items as Record<string, unknown>[]) : []).flatMap((o) => { const name = txt(o?.name, 80); return name ? [{ name, price: Math.round(num(o.price)), qty: Math.max(0, num(o.qty)), ...(txt(o.key, 170) ? { key: txt(o.key, 170) } : {}), ...(typeof o.cost === "number" && o.cost >= 0 ? { cost: o.cost } : {}) }] : []; });
          returs.push({ id: r.id, date: r.date, amount: Math.round(num(r.amount)), channel: r.channel ?? null, staff: txt(p.saleStaff, 60) || null, product: txt(p.product, 120) || null, note: r.note ?? "", restock: p.restock === true, items, ...(typeof p.cogs === "number" ? { cogs: Math.round(p.cogs) } : {}) });
        }
      } catch (e) { if (!bookTableMissing(e)) throw e; }
      let materials: unknown[] = [];
      let moves: unknown[] = [];
      try {
        materials = (await listMaterials(env, userId, [id], false)).map((m) => ({ id: m.id, name: m.name, unit: m.unit, stock: m.stock, min_stock: m.min_stock }));
        moves = (await env.DB.prepare(
          `SELECT material_id, kind, qty, cost, note, by_name, date FROM shop_stock_moves WHERE owner_id = ? AND shop_id = ? AND reverted_at IS NULL AND date BETWEEN ? AND ? ORDER BY date ASC, created_at ASC LIMIT 2000`
        ).bind(userId, id, from, to).all()).results ?? [];
      } catch (e) { if (!stockTableMissing(e)) throw e; }
      return json({
        shop: {
          id, name: shop.name, tagline: shopRow.tagline ?? null, emoji: shopRow.emoji ?? null, contact_wa: shopRow.contact_wa ?? null,
          area: shopRow.area ?? null, link_url: shopRow.link_url ?? null, theme: style.theme, logo_url: style.logoUrl || null, receipt_footer: style.receiptFooter || null,
        },
        range: { from, to },
        sales,
        expenses,
        returs,
        selisih,
        materials,
        moves,
        truncated: rows.length > REPORT_MAX || bookCount > REPORT_MAX,
        orders: await (async () => {
          try {
            if (!(await bonReady(env))) return { count: 0, total: 0, dp: 0 };
            const o = await env.DB.prepare(
              `SELECT COUNT(*) AS n, COALESCE(SUM(o.amount), 0) AS total, COALESCE(SUM((SELECT COALESCE(SUM(d.amount), 0) FROM shop_entries d WHERE d.owner_id = o.owner_id AND d.ref_id = o.id AND d.type = 'dp')), 0) AS dp
                 FROM shop_entries o WHERE o.owner_id = ? AND o.shop_id = ? AND o.type = 'pesanan' AND o.status = 'menunggu'`
            ).bind(userId, id).first<{ n: number; total: number; dp: number }>();
            return { count: Number(o?.n) || 0, total: Number(o?.total) || 0, dp: Number(o?.dp) || 0 };
          } catch { return { count: 0, total: 0, dp: 0 }; }
        })(),
        costs: await (async () => {
          try {
            const unit = await productUnitCosts(env, userId, id);
            const byKey = Object.fromEntries([...unit].map(([k, v]) => [k, v.cost]));
            const byName: Record<string, number> = {};
            for (const [k, v] of unit) { const n = k.split("|").slice(1).join("|").trim().toLowerCase(); if (n && !(n in byName)) byName[n] = v.cost; }
            return { byKey, byName };
          } catch (e) {
            console.error("Modal produk untuk laporan gagal:", e instanceof Error ? e.message : e);
            return { byKey: {}, byName: {} };
          }
        })(),
      });
    }
    if (action === "hook" && (request.method === "POST" || request.method === "DELETE")) {
      try {
        if (request.method === "DELETE") {
          await env.DB.prepare("UPDATE shops SET hook_hash = NULL, updated_at = ? WHERE id = ? AND user_id = ?").bind(nowIso(), id, userId).run();
          return json({ ok: true });
        }
        const raw = await parseJson<{ account_id?: unknown }>(request);
        const account = typeof raw.account_id === "string" && raw.account_id
          ? await env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR'").bind(raw.account_id, userId).first<{ id: string }>()
          : null;
        if (!account) return json({ error: "Pilih rekening Rupiah tujuan penjualan." }, { status: 400 });
        const secret = mcpRandomSecret("lsq_shk_");
        await env.DB.prepare("UPDATE shops SET hook_hash = ?, hook_account_id = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(await sha256Hex(secret), account.id, nowIso(), id, userId).run();
        return json({ ok: true, key: secret, url: `${new URL(request.url).origin}/api/hooks/shop/${id}` }, { status: 201 });
      } catch (e) {
        if (isMissingColumn(e)) return json({ error: "Sambungan website belum aktif (menunggu pembaruan database). Coba lagi nanti." }, { status: 503 });
        throw e;
      }
    }
    if (action === "import-prices" || action === "import-pages") return json({ error: USAHA_AI_MOVED, code: "use_mcp" }, { status: 410 });
    if (action === "sale" && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const amount = typeof raw.amount === "number" && Number.isFinite(raw.amount) ? Math.round(raw.amount) : 0;
      if (amount < 1 || amount > 1e11) return json({ error: "Isi nominal penjualannya." }, { status: 400 });
      const qty = Number.isInteger(raw.qty) && (raw.qty as number) >= 1 && (raw.qty as number) <= 9999 ? (raw.qty as number) : 1;
      const product = shopText(raw.product, 80);
      const buyer = shopText(raw.buyer, 60);
      const items = saleItems(raw.items);
      if (shopSaleBuyerBad(buyer)) return json({ error: "Jangan tulis PIN, password, atau OTP di sini." }, { status: 400 });
      const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
      if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
      const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
      const book = await shopBook(env, userId, shop.id);
      let saleBook: SaleBook | undefined;
      let account: { id: string } | null = null;
      if (book.on) {
        if (raw.bon && raw.channel_type !== "marketplace" && !(await bonReady(env))) return json({ error: BON_NOT_READY }, { status: 503 });
        const sb = parseSaleBook(raw, book, amount);
        if (typeof sb === "string") return json({ error: sb }, { status: 400 });
        saleBook = sb;
      } else {
        account = typeof raw.account_id === "string" && raw.account_id
          ? await env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR'").bind(raw.account_id, userId).first<{ id: string }>()
          : null;
        if (!account) return json({ error: "Pilih rekening Rupiah." }, { status: 400 });
      }
      let modal: number | null = null;
      if (saleBook && raw.modal !== undefined && raw.modal !== null && raw.modal !== "") {
        if (!(await isProUser(env, userId))) return json({ error: "Modal per pesanan khusus PRO." }, { status: 403 });
        const okText = typeof raw.modal === "number" || (typeof raw.modal === "string" && /^\s*\d[\d.,\s]*$/.test(raw.modal));
        modal = okText ? shopMoney(raw.modal) : null;
        if (modal === null) return json({ error: "Modal pesanan tidak valid." }, { status: 400 });
      }
      const stock = await saleStockMoves(env, userId, shop.id, items, requestId);
      const res = await recordShopSale(env, userId, shop, { saleKey: requestId, amount, qty, product, buyer, items, accountId: account?.id ?? "", date, stock, book: saleBook, modal });
      if (!res.ok) return json({ error: "Penjualan ini sudah tercatat." }, { status: 409 });
      return json({ ok: true, id: res.id }, { status: 201 });
    }
    if (action === "expense" && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const e = parseShopExpense(raw);
      if (typeof e === "string") return json({ error: e }, { status: 400 });
      const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
      const book = await shopBook(env, userId, shop.id);
      let tempo: { party: string; due: string | null } | undefined;
      if (book.on && raw.tempo && typeof raw.tempo === "object") {
        if (!(await bonReady(env))) return json({ error: "Utang supplier belum aktif (menunggu pembaruan database). Coba lagi nanti." }, { status: 503 });
        if (!(await isProUser(env, userId))) return json({ error: "Utang ke supplier khusus PRO." }, { status: 403 });
        const t = raw.tempo as Record<string, unknown>;
        const party = shopText(t.party, 60);
        if (!party) return json({ error: "Isi nama supplier." }, { status: 400 });
        tempo = { party, due: isRealDateStr(t.due) && t.due >= "2000-01-01" && t.due <= "2100-12-31" ? t.due : null };
      }
      const kas = book.on && !tempo ? pickBookAccount(raw.shop_account_id, book) : null;
      if (book.on && !tempo && !kas) return json({ error: "Pilih kas usaha." }, { status: 400 });
      const account = book.on
        ? null
        : typeof raw.account_id === "string" && raw.account_id
          ? await env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR'").bind(raw.account_id, userId).first<{ id: string }>()
          : null;
      if (!book.on && !account) return json({ error: "Pilih rekening Rupiah." }, { status: 400 });
      const st = await expenseStockInput(env, userId, shop.id, raw.stock);
      if (typeof st === "string") return json({ error: st }, { status: st === STOCK_NOT_READY ? 503 : 400 });
      const res = await recordShopExpense(env, userId, shop, { expenseKey: e.requestId, amount: e.amount, item: e.item, kind: e.kind, accountId: account?.id ?? "", date, stock: st, bookAccountId: kas?.id, tempo });
      if (!res.ok) return json({ error: "error" in res && res.error ? res.error : "Pengeluaran ini sudah tercatat.", ...("error" in res && res.error ? { code: KAS_KURANG } : {}) }, { status: 409 });
      return json({ ok: true, id: res.id }, { status: 201 });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (shopsTableMissing(error)) {
      console.error("Usahaku: tabel belum ada (migrasi 0027 belum diterapkan)");
      return json({ error: "Fitur Usahaku belum aktif. Coba lagi nanti." }, { status: 503 });
    }
    if (error instanceof Error && error.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw error;
  }
}

const deleteShopExtras = async (env: Env, userId: string, shopId: string) => {
  const stmts: [string, unknown[]][] = [
    ["DELETE FROM shop_entries WHERE owner_id = ? AND shop_id = ?", [userId, shopId]],
    ["DELETE FROM shop_accounts WHERE owner_id = ? AND shop_id = ?", [userId, shopId]],
    ["DELETE FROM shop_costs WHERE owner_id = ? AND shop_id = ?", [userId, shopId]],
    ["DELETE FROM shop_recurring WHERE owner_id = ? AND shop_id = ?", [userId, shopId]],
    ["DELETE FROM shop_customers WHERE owner_id = ? AND shop_id = ?", [userId, shopId]],
    ["DELETE FROM shop_invoices WHERE owner_id = ? AND shop_id = ?", [userId, shopId]],
    ["DELETE FROM shop_loan_settings WHERE owner_id = ? AND shop_id = ?", [userId, shopId]],
    ["DELETE FROM shop_recipes WHERE owner_id = ? AND shop_id = ?", [userId, shopId]],
    ["DELETE FROM shop_stock_moves WHERE owner_id = ? AND shop_id = ?", [userId, shopId]],
    ["DELETE FROM shop_materials WHERE owner_id = ? AND shop_id = ?", [userId, shopId]],
    [
      `UPDATE shop_staff SET shop_ids = (SELECT json_group_array(value) FROM json_each(shop_staff.shop_ids) WHERE value != ?), updated_at = ?
        WHERE owner_id = ? AND json_valid(shop_ids) AND EXISTS (SELECT 1 FROM json_each(shop_staff.shop_ids) WHERE value = ?)`,
      [shopId, nowIso(), userId, shopId],
    ],
  ];
  for (const [sql, args] of stmts) {
    try { await env.DB.prepare(sql).bind(...args).run(); } catch (e) {
      if (!staffTableMissing(e) && !stockTableMissing(e) && !bookTableMissing(e) && !costTableMissing(e) && !recurringTableMissing(e) && !salesTableMissing(e) && !settingsTableMissing(e)) console.error("Hapus data usaha gagal:", e instanceof Error ? e.message : e);
    }
  }
  await deleteNotaPhotos(env, `${NOTA_DIR}/${userId}/${shopId}/`);
};

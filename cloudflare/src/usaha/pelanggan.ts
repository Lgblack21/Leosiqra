import { shopText, parsePayload, waNumber, shopSaleBuyerBad, SALE_LINES_MAX, finiteNum } from "./dasar";
import { type Env } from "../dasar/env";
import { todayWIB, generateId, nowIso } from "../dasar/umum";
import { json, parseJson } from "../dasar/http";
import { sniffImageType, deleteItemPhotos } from "../dasar/gambar";
import { publishShopBook, bonReady, ORDER_DP_SQL, BOOK_NOT_READY } from "./kas";
import { bookTableMissing } from "./buku-pribadi";

export const salesTableMissing = (e: unknown) => e instanceof Error && /no such table: shop_(customers|invoices)/i.test(e.message);
const SALES_NOT_READY = "Fitur ini menunggu pembaruan database. Coba lagi nanti.";
export const NOTA_DIR = "nota";
const NOTA_MAX_BYTES = 2 * 1024 * 1024;
const CUSTOMERS_MAX = 2000;
const customerKey = (v: unknown) => shopText(v, 60).toLowerCase();

export const deleteNotaPhotos = async (env: Env, prefix: string) => {
  if (!env.FILES_BUCKET) return;
  try {
    for (;;) {
      const page = await env.FILES_BUCKET.list({ prefix, limit: 500 });
      if (!page.objects.length) return;
      await env.FILES_BUCKET.delete(page.objects.map((o) => o.key));
      if (!page.truncated) return;
    }
  } catch (e) { console.error("Hapus foto nota gagal:", e instanceof Error ? e.message : e); }
};

export const putNota = async (request: Request, env: Env, ownerId: string, shopId: string, entryId: string, staffId?: string) => {
  const entry = await env.DB.prepare(`SELECT id, payload_json FROM shop_entries WHERE id = ? AND owner_id = ? AND shop_id = ? AND type = 'biaya'${staffId ? " AND by_staff_id = ? AND date = ?" : ""}`)
    .bind(entryId, ownerId, shopId, ...(staffId ? [staffId, todayWIB()] : [])).first<{ id: string; payload_json: string | null }>();
  if (!entry) return json({ error: "Catatan biaya tidak ditemukan." }, { status: 404 });
  if (!env.FILES_BUCKET) return json({ error: "Penyimpanan foto belum aktif." }, { status: 503 });
  const body = await parseJson<{ imageBase64?: unknown }>(request);
  if (typeof body.imageBase64 !== "string" || !body.imageBase64) return json({ error: "Foto wajib dikirim." }, { status: 400 });
  const b64 = body.imageBase64.replace(/^data:[^,]*,/, "").replace(/\s/g, "");
  if (b64.length > Math.ceil((NOTA_MAX_BYTES * 4) / 3) + 100) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
  let bytes: Uint8Array;
  try { bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); } catch { return json({ error: "Foto tidak terbaca." }, { status: 400 }); }
  const type = sniffImageType(bytes);
  if (!type) return json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 400 });
  const key = `${NOTA_DIR}/${ownerId}/${shopId}/${entry.id}-${generateId().slice(0, 8)}`;
  await env.FILES_BUCKET.put(key, bytes, { httpMetadata: { contentType: type } });
  const res = await env.DB.prepare("UPDATE shop_entries SET payload_json = json_set(CASE WHEN json_valid(payload_json) THEN payload_json ELSE '{}' END, '$.nota', ?) WHERE id = ? AND owner_id = ? AND type = 'biaya'").bind(key, entry.id, ownerId).run();
  if (!res.meta.changes) {
    await deleteItemPhotos(env, [key]);
    return json({ error: "Catatan biaya tidak ditemukan." }, { status: 404 });
  }
  const old = parsePayload(entry.payload_json).nota;
  if (typeof old === "string") await deleteItemPhotos(env, [old]);
  await publishShopBook(env, ownerId, shopId);
  return json({ ok: true });
};

type InvoiceRow = { id: string; entry_id: string; year: number; seq: number; party: string | null; amount: number; note: string | null; created_at: string };
const invoiceNumber = (r: { year: number; seq: number }) => `INV/${r.year}/${String(r.seq).padStart(4, "0")}`;
const RETUR_SUM_SQL = (id: string) => `(SELECT COALESCE(SUM(r.amount), 0) FROM shop_entries r WHERE r.owner_id = ${id}.owner_id AND r.ref_id = ${id}.id AND r.type = 'retur')`;
const PAID_SUM_SQL = (id: string) => `(SELECT COALESCE(SUM(b.amount), 0) FROM shop_entries b WHERE b.owner_id = ${id}.owner_id AND b.ref_id = ${id}.id AND b.type = 'bayar_piutang')`;

export async function handleShopSales(request: Request, env: Env, ownerId: string, shop: { id: string; name: string }, parts: string[]) {
  const [action, sub] = parts;
  const isId = /^[0-9a-f-]{36}$/i.test(sub ?? "");
  if (parts.length > 2) return json({ error: "Not found" }, { status: 404 });
  try {
    if (!(await bonReady(env))) return json({ error: SALES_NOT_READY }, { status: 503 });

    if (action === "nota" && isId) {
      if (request.method === "PUT") return await putNota(request, env, ownerId, shop.id, sub);
      const entry = await env.DB.prepare("SELECT payload_json FROM shop_entries WHERE id = ? AND owner_id = ? AND shop_id = ? AND type = 'biaya'").bind(sub, ownerId, shop.id).first<{ payload_json: string | null }>();
      const key = parsePayload(entry?.payload_json ?? null).nota;
      if (typeof key !== "string") return json({ error: "Belum ada foto nota." }, { status: 404 });
      if (request.method === "GET") {
        const obj = await env.FILES_BUCKET?.get(key);
        if (!obj) return json({ error: "Foto tidak ada." }, { status: 404 });
        return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
      }
      if (request.method === "DELETE") {
        await env.DB.prepare("UPDATE shop_entries SET payload_json = json_remove(payload_json, '$.nota') WHERE id = ? AND owner_id = ? AND json_valid(payload_json)").bind(sub, ownerId).run();
        await deleteItemPhotos(env, [key]);
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true });
      }
      return json({ error: "Method not allowed" }, { status: 405 });
    }

    if (action === "pelanggan") {
      const contacts = async () => (await env.DB.prepare("SELECT id, name, name_key, wa, address, note FROM shop_customers WHERE owner_id = ? AND shop_id = ? LIMIT ?").bind(ownerId, shop.id, CUSTOMERS_MAX).all<{ id: string; name: string; name_key: string; wa: string | null; address: string | null; note: string | null }>()).results ?? [];
      const spellings = async (key: string) =>
        ((await env.DB.prepare("SELECT DISTINCT COALESCE(party, buyer) AS n FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type IN ('jual', 'pesanan') AND COALESCE(party, buyer) IS NOT NULL").bind(ownerId, shop.id).all<{ n: string }>()).results ?? [])
          .map((r) => r.n).filter((n) => customerKey(n) === key).slice(0, 40);
      if (!sub && request.method === "GET") {
        const rows = (await env.DB.prepare(
          `SELECT COALESCE(s.party, s.buyer) AS name, COUNT(CASE WHEN s.type = 'jual' THEN 1 END) AS nota,
                  COALESCE(SUM(CASE WHEN s.type = 'jual' THEN s.amount - ${RETUR_SUM_SQL("s")} END), 0) AS belanja,
                  COALESCE(SUM(CASE WHEN s.type = 'jual' AND s.pay_method = 'bon' AND s.status = 'menunggu' THEN s.amount - ${PAID_SUM_SQL("s")} END), 0) AS bon,
                  COUNT(CASE WHEN s.type = 'pesanan' THEN 1 END) AS pesanan, MAX(s.date) AS last,
                  MAX(CASE WHEN json_valid(s.payload_json) THEN json_extract(s.payload_json, '$.wa') END) AS wa
             FROM shop_entries s
            WHERE s.owner_id = ? AND s.shop_id = ? AND COALESCE(s.party, s.buyer) IS NOT NULL
              AND ((s.type = 'jual' AND COALESCE(s.pay_method, '') <> 'dp') OR (s.type = 'pesanan' AND s.status = 'menunggu'))
            GROUP BY COALESCE(s.party, s.buyer) ORDER BY last DESC LIMIT 5000`
        ).bind(ownerId, shop.id).all<{ name: string; nota: number; belanja: number; bon: number; pesanan: number; last: string; wa: string | null }>()).results ?? [];
        type Cust = { id: string | null; name: string; wa: string | null; address: string | null; note: string | null; nota: number; belanja: number; bon: number; pesanan: number; last: string | null };
        const out = new Map<string, Cust>();
        for (const r of rows) {
          const key = customerKey(r.name);
          if (!key) continue;
          const c = out.get(key);
          if (!c) out.set(key, { id: null, name: r.name, wa: r.wa, address: null, note: null, nota: r.nota, belanja: r.belanja, bon: r.bon, pesanan: r.pesanan, last: r.last });
          else { c.nota += r.nota; c.belanja += r.belanja; c.bon += r.bon; c.pesanan += r.pesanan; c.wa ??= r.wa; if (r.last > (c.last ?? "")) c.last = r.last; }
        }
        let ready = true;
        try {
          for (const k of await contacts()) {
            const c = out.get(k.name_key);
            const kontak = { id: k.id, name: k.name, address: k.address, note: k.note };
            out.set(k.name_key, c ? { ...c, ...kontak, wa: k.wa ?? c.wa } : { ...kontak, wa: k.wa, nota: 0, belanja: 0, bon: 0, pesanan: 0, last: null });
          }
        } catch (e) { if (salesTableMissing(e)) ready = false; else throw e; }
        return json({ ready, items: [...out.values()] });
      }
      if (sub === "riwayat" && request.method === "GET") {
        const key = customerKey(new URL(request.url).searchParams.get("nama") ?? "");
        const names = key ? await spellings(key) : [];
        if (!names.length) return json({ entries: [], paid: {} });
        const entries = (await env.DB.prepare(
          `SELECT s.id, s.type, s.date, s.amount, s.fee, s.net, s.account_id, s.to_account_id, s.channel, s.channel_type, s.pay_method, s.status, s.category, s.buyer, s.reseller, s.note, s.payload_json, s.by_name, s.created_at, s.ref_id, s.due_date, s.party,
                  ${PAID_SUM_SQL("s")} AS paid, ${RETUR_SUM_SQL("s")} AS retur
             FROM shop_entries s
            WHERE s.owner_id = ? AND s.shop_id = ? AND COALESCE(s.party, s.buyer) IN (${names.map(() => "?").join(",")})
              AND ((s.type = 'jual' AND COALESCE(s.pay_method, '') <> 'dp') OR (s.type = 'pesanan' AND s.status = 'menunggu'))
            ORDER BY s.date DESC, s.created_at DESC LIMIT 200`
        ).bind(ownerId, shop.id, ...names).all()).results ?? [];
        return json({ entries });
      }
      if (!sub && request.method === "PUT") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const name = shopText(raw.name, 60);
        const key = customerKey(name);
        if (!key) return json({ error: "Isi nama pelanggan." }, { status: 400 });
        const waRaw = typeof raw.wa === "string" ? raw.wa.trim() : "";
        const wa = waRaw ? waNumber(waRaw) : null;
        if (waRaw && !wa) return json({ error: "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890" }, { status: 400 });
        const address = shopText(raw.address, 200) || null;
        const note = shopText(raw.note, 200) || null;
        if (shopSaleBuyerBad(note ?? "")) return json({ error: "Jangan tulis PIN, password, atau OTP di sini." }, { status: 400 });
        const from = customerKey(raw.dari);
        const pindah = Boolean(from) && from !== key;
        const all = await contacts();
        const target = all.find((c) => c.name_key === key);
        const taken = Boolean(target) || (await spellings(key)).length > 0;
        if (!from && target) return json({ error: `${target.name} sudah ada di daftar pelanggan.`, code: "exists" }, { status: 409 });
        if (pindah && taken && raw.gabung !== true) return json({ error: `Sudah ada pelanggan bernama ${target?.name ?? name}. Gabungkan riwayat keduanya?`, code: "exists" }, { status: 409 });
        if (!target && all.length >= CUSTOMERS_MAX) return json({ error: `Maksimal ${CUSTOMERS_MAX} pelanggan tersimpan.` }, { status: 409 });
        const now = nowIso();
        const stmts: D1PreparedStatement[] = [];
        if (pindah) {
          const names = await spellings(from);
          if (names.length) {
            const inList = names.map(() => "?").join(",");
            stmts.push(env.DB.prepare(
              `UPDATE shop_entries SET party = CASE WHEN party IS NULL THEN NULL ELSE ? END, buyer = CASE WHEN buyer IS NULL THEN NULL ELSE ? END
                WHERE owner_id = ? AND shop_id = ? AND type IN ('jual', 'pesanan', 'dp', 'bayar_piutang', 'retur') AND COALESCE(party, buyer) IN (${inList})`
            ).bind(name, name, ownerId, shop.id, ...names));
          }
          stmts.push(env.DB.prepare("DELETE FROM shop_customers WHERE owner_id = ? AND shop_id = ? AND name_key = ?").bind(ownerId, shop.id, from));
        }
        const keep = pindah && target ? (c: string) => `${c} = COALESCE(excluded.${c}, shop_customers.${c})` : (c: string) => `${c} = excluded.${c}`;
        stmts.push(env.DB.prepare(
          `INSERT INTO shop_customers (id, owner_id, shop_id, name, name_key, wa, address, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(owner_id, shop_id, name_key) DO UPDATE SET name = excluded.name, ${["wa", "address", "note"].map(keep).join(", ")}, updated_at = excluded.updated_at`
        ).bind(generateId(), ownerId, shop.id, name, key, wa, address, note, now, now));
        await env.DB.batch(stmts);
        if (pindah) await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, name });
      }
      if (isId && request.method === "DELETE") {
        const res = await env.DB.prepare("DELETE FROM shop_customers WHERE id = ? AND owner_id = ? AND shop_id = ?").bind(sub, ownerId, shop.id).run();
        return res.meta.changes ? json({ ok: true }) : json({ error: "Kontak tidak ditemukan." }, { status: 404 });
      }
      return json({ error: "Not found" }, { status: 404 });
    }

    if (action === "invoice" && !sub && request.method === "GET") {
      const rows = (await env.DB.prepare(
        `SELECT i.id, i.entry_id, i.year, i.seq, i.party, i.amount, i.note, i.created_at, e.type, e.status, e.ref_id, e.due_date, COALESCE(e.party, e.buyer) AS nama
           FROM shop_invoices i LEFT JOIN shop_entries e ON e.id = i.entry_id AND e.owner_id = i.owner_id
          WHERE i.owner_id = ? AND i.shop_id = ? ORDER BY i.year DESC, i.seq DESC LIMIT 300`
      ).bind(ownerId, shop.id).all<InvoiceRow & { type: string | null; status: string | null; ref_id: string | null; nama: string | null }>()).results ?? [];
      const open = new Map(((await env.DB.prepare(
        `SELECT s.id, s.amount - ${PAID_SUM_SQL("s")} AS sisa FROM shop_entries s WHERE s.owner_id = ? AND s.shop_id = ? AND s.type = 'jual' AND s.pay_method = 'bon' AND s.status = 'menunggu'
         UNION ALL SELECT s.id, s.amount - (SELECT COALESCE(SUM(d.amount), 0) FROM shop_entries d WHERE d.owner_id = s.owner_id AND d.ref_id = s.id AND d.type = 'dp') FROM shop_entries s WHERE s.owner_id = ? AND s.shop_id = ? AND s.type = 'pesanan' AND s.status = 'menunggu'`
      ).bind(ownerId, shop.id, ownerId, shop.id).all<{ id: string; sisa: number }>()).results ?? []).map((r) => [r.id, r.sisa]));
      return json({
        items: rows.map((r) => ({
          entry_id: r.entry_id, number: invoiceNumber(r), party: r.nama ?? r.party, amount: r.amount, created_at: r.created_at,
          batal: !r.type || r.status === "batal",
          sisa: Math.max(0, open.get(r.type === "pesanan" && r.status === "selesai" && r.ref_id ? r.ref_id : r.entry_id) ?? 0),
        })),
      });
    }
    if (action === "invoice" && isId && (request.method === "GET" || request.method === "POST")) {
      type Src = { id: string; type: string; date: string; amount: number; status: string; pay_method: string | null; channel_type: string | null; party: string | null; buyer: string | null; note: string | null; due_date: string | null; ref_id: string | null; payload_json: string | null };
      const read = (x: string) => env.DB.prepare("SELECT id, type, date, amount, status, pay_method, channel_type, party, buyer, note, due_date, ref_id, payload_json FROM shop_entries WHERE id = ? AND owner_id = ? AND shop_id = ? AND type IN ('jual', 'pesanan')").bind(x, ownerId, shop.id).first<Src>();
      const asked = await read(sub);
      if (!asked || asked.pay_method === "dp") return json({ error: "Penjualan tidak ditemukan." }, { status: 404 });
      const fromOrder = asked.type === "jual" ? parsePayload(asked.payload_json).fromOrder : null;
      const order = asked.type === "pesanan" ? asked : typeof fromOrder === "string" ? await read(fromOrder) : null;
      const root = order ?? asked;
      const sale = asked.type === "jual" ? asked : asked.status === "selesai" && asked.ref_id ? await read(asked.ref_id) : null;
      const src = sale ?? root;
      const batal = !sale && src.status === "batal";
      const who = src.party || src.buyer;
      if (request.method === "POST") {
        if (batal) return json({ error: "Pesanan ini sudah dibatalkan." }, { status: 409 });
        const year = Number(todayWIB().slice(0, 4));
        const raw = await parseJson<Record<string, unknown>>(request);
        const note = shopText(raw.note, 200) || null;
        await env.DB.prepare(
          `INSERT INTO shop_invoices (id, owner_id, shop_id, entry_id, year, seq, party, amount, note, created_at)
           SELECT ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(seq), 0) + 1 FROM shop_invoices WHERE shop_id = ? AND year = ?), ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)
           ON CONFLICT(owner_id, entry_id) DO UPDATE SET note = excluded.note`
        ).bind(generateId(), ownerId, shop.id, root.id, year, shop.id, year, who, src.amount, note, nowIso(), root.id, ownerId).run();
      }
      const inv = await env.DB.prepare("SELECT id, entry_id, year, seq, party, amount, note, created_at FROM shop_invoices WHERE owner_id = ? AND entry_id = ?").bind(ownerId, root.id).first<InvoiceRow>();
      const p = parsePayload(src.payload_json);
      const items = (Array.isArray(p.items) ? (p.items as Record<string, unknown>[]) : []).slice(0, SALE_LINES_MAX)
        .map((x) => ({ name: shopText(x?.name, 80), price: Math.round(finiteNum(x?.price)), qty: finiteNum(x?.qty) })).filter((x) => x.name && x.qty > 0);
      const sums = await env.DB.prepare(`SELECT ${RETUR_SUM_SQL("s")} AS retur, ${PAID_SUM_SQL("s")} AS paid, ${ORDER_DP_SQL} AS dp FROM shop_entries s WHERE s.id = ? AND s.owner_id = ?`).bind(ownerId, src.id, src.id, ownerId).first<{ retur: number; paid: number; dp: number }>();
      const retur = Number(sums?.retur) || 0;
      const total = src.amount - retur;
      const sisa = batal ? 0 : src.type === "pesanan" ? Math.max(0, src.amount - (Number(sums?.dp) || 0)) : src.pay_method === "bon" && src.status === "menunggu" ? Math.max(0, src.amount - (Number(sums?.paid) || 0)) : 0;
      const kontak = who ? await env.DB.prepare("SELECT wa, address FROM shop_customers WHERE owner_id = ? AND shop_id = ? AND name_key = ?").bind(ownerId, shop.id, customerKey(who)).first<{ wa: string | null; address: string | null }>() : null;
      return json({
        number: inv ? invoiceNumber(inv) : null, created_at: inv?.created_at ?? null, note: inv?.note ?? null, date: src.date, order: src.type === "pesanan", batal,
        party: who, wa: kontak?.wa ?? (typeof p.wa === "string" ? p.wa : null), address: kontak?.address ?? null, due: src.due_date,
        items: items.length ? items : [{ name: shopText(p.product, 80) || src.note || "Penjualan", price: src.amount, qty: 1 }],
        amount: src.amount, retur, total, sisa, dibayar: batal ? 0 : total - sisa,
      });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (salesTableMissing(e)) return json({ error: SALES_NOT_READY }, { status: 503 });
    if (bookTableMissing(e)) return json({ error: BOOK_NOT_READY }, { status: 503 });
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}

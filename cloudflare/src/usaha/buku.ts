import { type Env } from "../dasar/env";
import { todayWIB, generateId, nowIso } from "../dasar/umum";
import { isRealDateStr } from "../dasar/masukan";
import {
  listShopAccounts,
  bonReady,
  SHOP_ACCOUNT_KINDS,
  SHOP_ACCOUNTS_MAX,
  kasDelta,
  publishShopBook,
  shopBook,
  pickBookAccount,
  bookInsert,
  cashEnough,
  transferRejected,
  ORDER_NOT_READY,
  type BookEntryType,
  ORDER_DP_SQL,
  BON_PAID_SQL,
  type ShopAccountRow,
  BON_NOT_READY,
  UTANG_PAID_SQL,
  kasShort,
  BOOK_NOT_READY,
} from "./kas";
import { json, parseJson } from "../dasar/http";
import { shopText, shopMoney, waNumber, KAS_KURANG, parsePayload } from "./dasar";
import { isProUser } from "../langganan/hak";
import { saleItems, saleStockMoves, stockMoveStatements } from "./stok";
import { costSources, costTableMissing, r2, saleCost, COST_NOT_READY } from "./modal";
import { SHOP_PRODUCTS_MAX } from "./katalog";
import { stockRevertStatements } from "./stok-balik";
import { deleteItemPhotos } from "../dasar/gambar";
import { bookTableMissing } from "./buku-pribadi";

export async function handleShopBook(request: Request, env: Env, ownerId: string, shop: { id: string; name: string }, parts: string[]) {
  const [action, sub, op] = parts;
  try {
    if (action === "book" && !sub && request.method === "GET") {
      const q = new URL(request.url).searchParams;
      const today = todayWIB();
      const to = isRealDateStr(q.get("to")) && q.get("to")! <= today ? q.get("to")! : today;
      const fromRaw = q.get("from");
      let from = isRealDateStr(fromRaw) && fromRaw <= to ? fromRaw : `${to.slice(0, 8)}01`;
      const minFrom = new Date(Date.parse(`${to}T00:00:00Z`) - 400 * 86400e3).toISOString().slice(0, 10);
      if (from < minFrom) from = minFrom;
      const accounts = await listShopAccounts(env, ownerId, shop.id);
      const bonOn = await bonReady(env);
      const cols = `id, type, date, amount, fee, net, account_id, to_account_id, personal_account_id, channel, channel_type, pay_method, status, settled_at, category, buyer, reseller, note, payload_json, by_name, created_at${bonOn ? ", ref_id, due_date, party" : ""}`;
      const entries = (await env.DB.prepare(`SELECT ${cols} FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND date BETWEEN ? AND ? ORDER BY date DESC, created_at DESC LIMIT 1000`).bind(ownerId, shop.id, from, to).all()).results ?? [];
      const pending = (await env.DB.prepare(`SELECT ${cols} FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND status = 'menunggu' ORDER BY ${bonOn ? "COALESCE(due_date, date)" : "date"} ASC, created_at ASC LIMIT 300`).bind(ownerId, shop.id).all()).results ?? [];
      const sum = async (a: string, b: string) =>
        (await env.DB.prepare(
          `SELECT COALESCE(SUM(CASE WHEN type = 'jual' THEN amount WHEN type = 'retur' THEN -amount END), 0) AS omzet, COALESCE(SUM(CASE WHEN type = 'jual' THEN fee END), 0) AS fee,
                  COALESCE(SUM(CASE WHEN type = 'biaya' THEN amount END), 0) AS biaya, COALESCE(SUM(CASE WHEN type = 'tutup_kas' THEN net END), 0) AS selisih, COUNT(CASE WHEN type = 'jual' THEN 1 END) AS nota
             FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND date BETWEEN ? AND ?`
        ).bind(ownerId, shop.id, a, b).first<{ omzet: number; fee: number; biaya: number; selisih: number; nota: number }>()) ?? { omzet: 0, fee: 0, biaya: 0, selisih: 0, nota: 0 };
      const bonIds = pending.filter((e) => ["bon", "tempo"].includes(String((e as { pay_method?: string }).pay_method)) || (e as { type?: string }).type === "pesanan").map((e) => String((e as { id: string }).id));
      const paid: Record<string, number> = {};
      if (bonOn && bonIds.length) {
        const rows = (await env.DB.prepare(`SELECT ref_id, SUM(amount) AS n FROM shop_entries WHERE owner_id = ? AND type IN ('bayar_piutang', 'dp', 'bayar_utang') AND ref_id IN (${bonIds.map(() => "?").join(",")}) GROUP BY ref_id`).bind(ownerId, ...bonIds).all<{ ref_id: string; n: number }>()).results ?? [];
        for (const r of rows) paid[r.ref_id] = Number(r.n) || 0;
      }
      return json({ ready: true, bonReady: bonOn, paid, accounts, entries, pending, range: { from, to }, today: await sum(today, today), month: await sum(`${today.slice(0, 8)}01`, today), period: await sum(from, to), truncated: entries.length >= 1000 });
    }

    if (action === "accounts") {
      if (!sub && request.method === "POST") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const name = shopText(raw.name, 40);
        if (!name) return json({ error: "Beri nama kas, mis. Kas toko atau BCA Usaha." }, { status: 400 });
        const kind = (SHOP_ACCOUNT_KINDS as readonly string[]).includes(raw.kind as string) ? (raw.kind as string) : "kas";
        const opening = raw.opening === undefined || raw.opening === null || raw.opening === "" ? 0 : shopMoney(raw.opening);
        if (opening === null) return json({ error: "Saldo awal tidak valid." }, { status: 400 });
        const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const id = generateId();
        const now = nowIso();
        const entryId = generateId();
        const results = await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO shop_accounts (id, owner_id, shop_id, name, kind, balance, is_default, created_at, updated_at)
             SELECT ?, ?, ?, ?, ?, 0, CASE WHEN EXISTS (SELECT 1 FROM shop_accounts WHERE owner_id = ? AND shop_id = ? AND archived_at IS NULL) THEN 0 ELSE 1 END, ?, ?
              WHERE (SELECT COUNT(*) FROM shop_accounts WHERE owner_id = ? AND shop_id = ? AND archived_at IS NULL) < ?
                AND NOT EXISTS (SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?)`
          ).bind(id, ownerId, shop.id, name, kind, ownerId, shop.id, now, now, ownerId, shop.id, SHOP_ACCOUNTS_MAX, ownerId, `acc:${requestId}`),
          env.DB.prepare(
            `INSERT OR IGNORE INTO shop_entries (id, owner_id, shop_id, entry_key, type, date, amount, fee, net, account_id, status, note, created_at)
             SELECT ?, ?, ?, ?, 'saldo_awal', ?, ?, 0, ?, ?, 'selesai', ?, ? WHERE EXISTS (SELECT 1 FROM shop_accounts WHERE id = ?)`
          ).bind(entryId, ownerId, shop.id, `acc:${requestId}`, todayWIB(), opening, opening, id, `Saldo awal ${name}`, now, id),
          kasDelta(env, ownerId, id, opening, entryId),
        ]);
        if (!results[0]?.meta.changes) return json({ error: `Maksimal ${SHOP_ACCOUNTS_MAX} kas per usaha (atau sudah tersimpan).` }, { status: 409 });
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, id }, { status: 201 });
      }
      if (sub && !op && (request.method === "PUT" || request.method === "DELETE")) {
        const acc = await env.DB.prepare("SELECT id, balance, is_default, archived_at FROM shop_accounts WHERE id = ? AND owner_id = ? AND shop_id = ?").bind(sub, ownerId, shop.id).first<{ id: string; balance: number; is_default: number; archived_at: string | null }>();
        if (!acc || acc.archived_at) return json({ error: "Kas tidak ditemukan." }, { status: 404 });
        if (request.method === "PUT") {
          const raw = await parseJson<Record<string, unknown>>(request);
          const stmts: D1PreparedStatement[] = [];
          if (raw.name !== undefined) {
            const name = shopText(raw.name, 40);
            if (!name) return json({ error: "Nama kas wajib diisi." }, { status: 400 });
            stmts.push(env.DB.prepare("UPDATE shop_accounts SET name = ?, updated_at = ? WHERE id = ? AND owner_id = ?").bind(name, nowIso(), sub, ownerId));
          }
          if (raw.kind !== undefined && (SHOP_ACCOUNT_KINDS as readonly string[]).includes(raw.kind as string)) stmts.push(env.DB.prepare("UPDATE shop_accounts SET kind = ?, updated_at = ? WHERE id = ? AND owner_id = ?").bind(raw.kind, nowIso(), sub, ownerId));
          if (raw.is_default === true) {
            stmts.push(env.DB.prepare("UPDATE shop_accounts SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE owner_id = ? AND shop_id = ?").bind(sub, ownerId, shop.id));
          }
          if (!stmts.length) return json({ error: "Tidak ada yang diubah." }, { status: 400 });
          await env.DB.batch(stmts);
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        if (Number(acc.balance) !== 0) return json({ error: "Saldo kas ini belum nol. Pindahkan dulu saldonya ke kas lain atau ambil ke rekening pribadi." }, { status: 409 });
        const used = await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND (account_id = ? OR to_account_id = ?) AND type != 'saldo_awal' LIMIT 1").bind(ownerId, sub, sub).first();
        const stmts = used
          ? [env.DB.prepare("UPDATE shop_accounts SET archived_at = ?, is_default = 0, updated_at = ? WHERE id = ? AND owner_id = ? AND balance = 0").bind(nowIso(), nowIso(), sub, ownerId)]
          : [
              env.DB.prepare("DELETE FROM shop_entries WHERE owner_id = ? AND account_id = ? AND type = 'saldo_awal' AND amount = 0").bind(ownerId, sub),
              env.DB.prepare("DELETE FROM shop_accounts WHERE id = ? AND owner_id = ? AND balance = 0").bind(sub, ownerId),
            ];
        await env.DB.batch(stmts);
        if (acc.is_default) await env.DB.prepare("UPDATE shop_accounts SET is_default = 1 WHERE id = (SELECT id FROM shop_accounts WHERE owner_id = ? AND shop_id = ? AND archived_at IS NULL ORDER BY created_at ASC LIMIT 1)").bind(ownerId, shop.id).run();
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true });
      }
    }

    if (action === "transfer" && !sub && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const direction = raw.direction === "setor" || raw.direction === "ambil" || raw.direction === "pindah" ? raw.direction : null;
      if (!direction) return json({ error: "Pilih jenis pemindahan." }, { status: 400 });
      const amount = shopMoney(raw.amount);
      if (!amount || amount < 1) return json({ error: "Isi nominalnya." }, { status: 400 });
      const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
      if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
      const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
      const book = await shopBook(env, ownerId, shop.id);
      const kas = pickBookAccount(raw.shop_account_id, book);
      if (!kas) return json({ error: "Pilih kas usaha." }, { status: 400 });
      const note = shopText(raw.note, 80) || null;
      const id = generateId();
      const key = `trf:${requestId}`;
      if (direction === "pindah") {
        const dest = book.accounts.find((a) => a.id === raw.to_account_id);
        if (!dest || dest.id === kas.id) return json({ error: "Pilih kas tujuan yang berbeda." }, { status: 400 });
        const r = await env.DB.batch([
          bookInsert(env, ownerId, shop.id, { id, key, type: "pindah", date, amount, net: amount, accountId: kas.id, toAccountId: dest.id, note: note ?? `${kas.name} → ${dest.name}` }, cashEnough(ownerId, kas.id, amount)),
          kasDelta(env, ownerId, kas.id, -amount, id),
          kasDelta(env, ownerId, dest.id, amount, id),
        ]);
        if (!r[0]?.meta.changes) return await transferRejected(env, ownerId, key, kas);
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, id }, { status: 201 });
      }
      const personal = typeof raw.personal_account_id === "string" && raw.personal_account_id
        ? await env.DB.prepare("SELECT id, name, type FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR'").bind(raw.personal_account_id, ownerId).first<{ id: string; name: string; type: string }>()
        : null;
      if (!personal) return json({ error: "Pilih rekening pribadi (Rupiah)." }, { status: 400 });
      const setor = direction === "setor";
      const txId = generateId();
      const now = nowIso();
      const label = setor ? "Setor modal" : "Ambil uang usaha";
      const txNote = `[${label}] ${setor ? `ke ${shop.name} · ${kas.name}` : `dari ${shop.name} · ${kas.name}`}${note ? ` · ${note}` : ""}`.slice(0, 200);
      const r = await env.DB.batch([
        bookInsert(env, ownerId, shop.id, { id, key, type: setor ? "setor" : "ambil", date, amount, net: amount, accountId: kas.id, personalAccountId: personal.id, personalTxId: txId, note: note ?? `${label} · ${personal.name}` }, setor ? undefined : cashEnough(ownerId, kas.id, amount)),
        env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, date, display_date, note, status, related_id, related_type, payload_json, created_at, updated_at)
           SELECT ?, ?, 'transfer', ?, ?, 'Transfer', ?, 'IDR', ?, ?, ?, ?, 'VERIFIED', ?, 'shop', ?, ?, ? WHERE EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)`
        ).bind(txId, ownerId, amount, amount, setor ? "Transfer Keluar" : "Transfer Masuk", personal.id, date, date, txNote, shop.id, JSON.stringify({ shopEntryId: id, shopTransfer: direction }), now, now, id, ownerId),
        env.DB.prepare("UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ? AND EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)").bind(setor ? -amount : amount, personal.id, ownerId, txId, ownerId),
        kasDelta(env, ownerId, kas.id, setor ? amount : -amount, id),
      ]);
      if (!r[0]?.meta.changes) return await transferRejected(env, ownerId, key, kas);
      await publishShopBook(env, ownerId, shop.id);
      try {
        const durableId = env.REALTIME_ROOM.idFromName(`member:${ownerId}`);
        await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", { method: "POST", body: JSON.stringify({ event: "transaction.created", payload: { id: txId, userId: ownerId } }) });
      } catch {  }
      return json({ ok: true, id }, { status: 201 });
    }

    if (action === "orders" && !sub && request.method === "POST") {
      if (!(await bonReady(env))) return json({ error: ORDER_NOT_READY }, { status: 503 });
      if (!(await isProUser(env, ownerId))) return json({ error: "Pesanan & DP khusus PRO." }, { status: 403 });
      const raw = await parseJson<Record<string, unknown>>(request);
      const amount = typeof raw.amount === "number" && Number.isFinite(raw.amount) ? Math.round(raw.amount) : 0;
      if (amount < 1 || amount > 1e11) return json({ error: "Isi total pesanan." }, { status: 400 });
      const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
      if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
      const party = shopText(raw.party, 60);
      if (!party) return json({ error: "Isi nama pemesan." }, { status: 400 });
      const pickup = isRealDateStr(raw.pickup) && raw.pickup >= "2000-01-01" && raw.pickup <= "2100-12-31" ? raw.pickup : null;
      if (!pickup) return json({ error: "Isi tanggal ambil." }, { status: 400 });
      const items = saleItems(raw.items);
      const qty = items.reduce((a, i) => a + i.qty, 0) || 1;
      const product = shopText(raw.product, 80) || items.map((i) => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ""}`).join(", ").slice(0, 80) || "Pesanan";
      const dp = raw.dp === undefined || raw.dp === null || raw.dp === "" ? 0 : shopMoney(raw.dp);
      if (dp === null) return json({ error: "DP tidak valid." }, { status: 400 });
      if (dp > amount) return json({ error: "DP lebih besar dari total pesanan." }, { status: 400 });
      const book = await shopBook(env, ownerId, shop.id);
      const kas = dp > 0 ? pickBookAccount(raw.shop_account_id, book) : null;
      if (dp > 0 && !kas) return json({ error: "Pilih kas yang menerima DP." }, { status: 400 });
      const id = generateId();
      const dpId = generateId();
      const r = await env.DB.batch([
        bookInsert(env, ownerId, shop.id, {
          id, key: `order:${requestId}`, type: "pesanan", date: todayWIB(), amount, net: 0, accountId: null, status: "menunggu", buyer: party, party, dueDate: pickup,
          note: product, payload: { product, qty, items, ...(waNumber(raw.wa) ? { wa: waNumber(raw.wa) } : {}), ...(shopText(raw.note, 120) ? { note: shopText(raw.note, 120) } : {}) },
        }),
        ...(dp > 0 && kas
          ? [
              bookInsert(env, ownerId, shop.id, { id: dpId, key: `dp:${requestId}`, type: "dp", date: todayWIB(), amount: dp, net: dp, accountId: kas.id, refId: id, party, buyer: party, note: `DP pesanan · ${party}` }, { sql: "EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)", binds: [id, ownerId] }),
              kasDelta(env, ownerId, kas.id, dp, dpId),
            ]
          : []),
      ]);
      if (!r[0]?.meta.changes) return json({ error: "Sudah tercatat." }, { status: 409 });
      await publishShopBook(env, ownerId, shop.id);
      return json({ ok: true, id }, { status: 201 });
    }

    if (action === "costs" && !sub) {
      if (request.method === "GET") {
        const src = await costSources(env, ownerId, shop.id);
        const manual = Object.fromEntries(src.manual);
        const recipe = Object.fromEntries(src.recipe);
        let ready = true;
        try { await env.DB.prepare("SELECT 1 FROM shop_costs LIMIT 1").first(); } catch (e) { if (costTableMissing(e)) ready = false; else throw e; }
        return json({ ready, manual, recipe });
      }
      if (request.method === "PUT") {
        if (!(await isProUser(env, ownerId))) return json({ error: "Harga modal & laba per produk khusus PRO." }, { status: 403 });
        const raw = await parseJson<{ costs?: unknown }>(request);
        const list = (Array.isArray(raw.costs) ? raw.costs : []).slice(0, SHOP_PRODUCTS_MAX).map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {}));
        const stmts: D1PreparedStatement[] = [];
        const now = nowIso();
        for (const x of list) {
          const key = typeof x.key === "string" ? x.key.slice(0, 170) : "";
          if (!key || !key.includes("|")) continue;
          if (x.cost === null || x.cost === undefined || x.cost === "") {
            stmts.push(env.DB.prepare("DELETE FROM shop_costs WHERE shop_id = ? AND owner_id = ? AND product_key = ?").bind(shop.id, ownerId, key));
            continue;
          }
          const n = typeof x.cost === "number" ? x.cost : Number(x.cost);
          if (!Number.isFinite(n) || n < 0 || n > 1e10) return json({ error: "Harga modal tidak valid." }, { status: 400 });
          stmts.push(env.DB.prepare(
            `INSERT INTO shop_costs (shop_id, product_key, owner_id, cost, updated_at) VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(shop_id, product_key) DO UPDATE SET cost = excluded.cost, updated_at = excluded.updated_at WHERE shop_costs.owner_id = excluded.owner_id`
          ).bind(shop.id, key, ownerId, r2(n), now));
        }
        if (stmts.length) await env.DB.batch(stmts);
        return json({ ok: true, saved: stmts.length });
      }
    }

    if (action === "entries" && sub && /^[0-9a-f-]{36}$/i.test(sub)) {
      const entry = await env.DB.prepare("SELECT id, type, amount, fee, net, account_id, to_account_id, personal_account_id, personal_tx_id, status, pay_method, category, buyer, payload_json, created_at FROM shop_entries WHERE id = ? AND owner_id = ? AND shop_id = ?").bind(sub, ownerId, shop.id).first<{ id: string; category: string | null; type: BookEntryType; amount: number; fee: number; net: number; account_id: string | null; to_account_id: string | null; personal_account_id: string | null; personal_tx_id: string | null; status: string; pay_method: string | null; buyer: string | null; payload_json: string | null; created_at: string }>();
      if (!entry) return json({ error: "Catatan tidak ditemukan." }, { status: 404 });
      if ((op === "dp" || op === "ambil" || op === "batal") && request.method === "POST") {
        if (!(await bonReady(env))) return json({ error: ORDER_NOT_READY }, { status: 503 });
        if (entry.type !== "pesanan") return json({ error: "Ini bukan pesanan." }, { status: 409 });
        if (entry.status !== "menunggu") return json({ error: "Pesanan ini sudah diambil atau dibatalkan." }, { status: 409 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const o = await env.DB.prepare("SELECT party, payload_json FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId).first<{ party: string | null; payload_json: string | null }>();
        let op_: Record<string, unknown> = {};
        try { const v = o?.payload_json ? JSON.parse(o.payload_json) : null; if (v && typeof v === "object") op_ = v as Record<string, unknown>; } catch {  }
        const party = o?.party || entry.buyer || "Pemesan";
        const book = await shopBook(env, ownerId, shop.id);
        const now = nowIso();
        const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
        const dpSum = Number((await env.DB.prepare(`SELECT ${ORDER_DP_SQL} AS n`).bind(ownerId, entry.id).first<{ n: number }>())?.n) || 0;

        if (op === "dp") {
          const amount = shopMoney(raw.amount);
          if (!amount || amount < 1) return json({ error: "Isi nominal DP." }, { status: 400 });
          const kas = pickBookAccount(raw.shop_account_id, book);
          if (!kas) return json({ error: "Pilih kas yang menerima DP." }, { status: 400 });
          const id = generateId();
          const key = `dp:${requestId}`;
          const r = await env.DB.batch([
            bookInsert(env, ownerId, shop.id, { id, key, type: "dp", date, amount, net: amount, accountId: kas.id, refId: entry.id, party, buyer: party, note: `DP pesanan · ${party}` }, {
              sql: `EXISTS (SELECT 1 FROM shop_entries o WHERE o.id = ? AND o.owner_id = ? AND o.type = 'pesanan' AND o.status = 'menunggu' AND o.amount - ${ORDER_DP_SQL} >= ?)`,
              binds: [entry.id, ownerId, ownerId, entry.id, amount],
            }),
            kasDelta(env, ownerId, kas.id, amount, id),
          ]);
          if (!r[0]?.meta.changes) {
            if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first()) return json({ error: "Sudah tercatat." }, { status: 409 });
            return json({ error: `DP melebihi total pesanan. Sisa yang bisa dibayar Rp${Math.max(0, entry.amount - dpSum).toLocaleString("id-ID")}.` }, { status: 409 });
          }
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true, id }, { status: 201 });
        }

        if (op === "ambil") {
          const payNow = raw.pay_now === undefined || raw.pay_now === null || raw.pay_now === "" ? 0 : shopMoney(raw.pay_now);
          if (payNow === null) return json({ error: "Nominal pembayaran tidak valid." }, { status: 400 });
          if (payNow > entry.amount - dpSum) return json({ error: `Melebihi sisa pesanan. Sisanya Rp${Math.max(0, entry.amount - dpSum).toLocaleString("id-ID")}.` }, { status: 400 });
          const kas = payNow > 0 ? pickBookAccount(raw.shop_account_id, book) : null;
          if (payNow > 0 && !kas) return json({ error: "Pilih kas yang menerima uangnya." }, { status: 400 });
          const due = isRealDateStr(raw.due) && raw.due >= "2000-01-01" && raw.due <= "2100-12-31" ? raw.due : null;
          const items = saleItems(op_.items);
          const product = typeof op_.product === "string" ? op_.product.slice(0, 80) : entry.buyer || "Pesanan";
          const saleId = generateId();
          const payId = generateId();
          const cost = await saleCost(env, ownerId, shop.id, items);
          const stock = await saleStockMoves(env, ownerId, shop.id, items, `order:${entry.id}`);
          const orderOpen = { sql: "EXISTS (SELECT 1 FROM shop_entries o WHERE o.id = ? AND o.owner_id = ? AND o.type = 'pesanan' AND o.status = 'menunggu')", binds: [entry.id, ownerId] };
          const r = await env.DB.batch([
            bookInsert(env, ownerId, shop.id, {
              id: saleId, key: `ambil:${entry.id}`, type: "jual", date, amount: entry.amount, net: entry.amount, accountId: null, channel: "Pesanan", channelType: "langsung",
              payMethod: "bon", status: "menunggu", buyer: party, party, dueDate: due, refId: entry.id, note: product,
              payload: { product, qty: Number(op_.qty) || 1, ...(cost.items.length ? { items: cost.items } : {}), ...(cost.cogs !== null ? { cogs: cost.cogs, cogsSrc: cost.src } : {}), ...(typeof op_.wa === "string" ? { wa: op_.wa } : {}), fromOrder: entry.id },
            }, orderOpen),
            env.DB.prepare("UPDATE shop_entries SET type = 'bayar_piutang', ref_id = ? WHERE owner_id = ? AND ref_id = ? AND type = 'dp' AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)").bind(saleId, ownerId, entry.id, saleId, ownerId),
            ...(payNow > 0 && kas
              ? [
                  bookInsert(env, ownerId, shop.id, { id: payId, key: `ambilbayar:${entry.id}`, type: "bayar_piutang", date, amount: payNow, net: payNow, accountId: kas.id, refId: saleId, party, buyer: party, note: `Pelunasan pesanan · ${party}` }, {
                    sql: `EXISTS (SELECT 1 FROM shop_entries s WHERE s.id = ? AND s.owner_id = ? AND s.amount - ${BON_PAID_SQL} >= ?)`,
                    binds: [saleId, ownerId, ownerId, saleId, payNow],
                  }),
                  kasDelta(env, ownerId, kas.id, payNow, payId),
                ]
              : []),
            env.DB.prepare(`UPDATE shop_entries SET status = 'selesai', settled_at = ? WHERE id = ? AND owner_id = ? AND status = 'menunggu' AND amount <= ${BON_PAID_SQL}`).bind(now, saleId, ownerId, ownerId, saleId),
            env.DB.prepare("UPDATE shop_entries SET status = 'selesai', settled_at = ?, ref_id = ? WHERE id = ? AND owner_id = ? AND status = 'menunggu' AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)").bind(now, saleId, entry.id, ownerId, saleId, ownerId),
            ...stock.flatMap((m) => stockMoveStatements(env, ownerId, shop.id, m, date, saleId, "shop_entries")),
          ]);
          if (!r[0]?.meta.changes) return json({ error: "Pesanan ini sudah diambil atau dibatalkan." }, { status: 409 });
          await publishShopBook(env, ownerId, shop.id);
          const sisa = Math.max(0, entry.amount - dpSum - payNow);
          return json({ ok: true, id: saleId, sisa }, { status: 201 });
        }

        const tahan = raw.dp_action === "tahan";
        const dps = (await env.DB.prepare("SELECT id, amount, account_id FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'dp'").bind(ownerId, entry.id).all<{ id: string; amount: number; account_id: string | null }>()).results ?? [];
        if (!tahan) {
          const need = new Map<string, number>();
          for (const d of dps) if (d.account_id) need.set(d.account_id, (need.get(d.account_id) ?? 0) + Number(d.amount));
          for (const [accId, n] of need) {
            const a = book.accounts.find((x) => x.id === accId) ?? (await env.DB.prepare("SELECT id, name, kind, balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(accId, ownerId).first<ShopAccountRow>());
            if (a && a.kind === "kas" && Number(a.balance) < n) return json({ error: `Saldo ${a.name} kurang untuk mengembalikan DP (${n.toLocaleString("id-ID")}). Pilih tahan DP, atau tambah kas dulu.`, code: KAS_KURANG }, { status: 409 });
          }
        }
        const batal = "EXISTS (SELECT 1 FROM shop_entries o WHERE o.id = ? AND o.owner_id = ? AND o.status = 'batal')";
        const stmts: D1PreparedStatement[] = [env.DB.prepare("UPDATE shop_entries SET status = 'batal', settled_at = ? WHERE id = ? AND owner_id = ? AND status = 'menunggu'").bind(now, entry.id, ownerId)];
        if (tahan) {
          stmts.push(env.DB.prepare(`UPDATE shop_entries SET type = 'jual', pay_method = 'dp', channel = 'DP hangus', channel_type = 'langsung', status = 'selesai', note = ? WHERE owner_id = ? AND ref_id = ? AND type = 'dp' AND ${batal}`).bind(`DP hangus · pesanan ${party}`.slice(0, 200), ownerId, entry.id, entry.id, ownerId));
        } else {
          for (const d of dps) {
            if (d.account_id) stmts.push(env.DB.prepare(`UPDATE shop_accounts SET balance = balance - ?, updated_at = ? WHERE id = ? AND owner_id = ? AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ? AND type = 'dp') AND ${batal}`).bind(Number(d.amount), now, d.account_id, ownerId, d.id, ownerId, entry.id, ownerId));
          }
          stmts.push(env.DB.prepare(`DELETE FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'dp' AND ${batal}`).bind(ownerId, entry.id, entry.id, ownerId));
        }
        const r = await env.DB.batch(stmts);
        if (!r[0]?.meta.changes) return json({ error: "Pesanan ini sudah diambil atau dibatalkan." }, { status: 409 });
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, dp: dps.reduce((a, d) => a + Number(d.amount), 0), tahan });
      }

      if (op === "pay" && request.method === "POST") {
        if (!(await bonReady(env))) return json({ error: BON_NOT_READY }, { status: 503 });
        if (entry.type === "biaya" && entry.pay_method === "tempo") {
          if (entry.status !== "menunggu") return json({ error: "Utang ini sudah lunas." }, { status: 409 });
          const raw = await parseJson<Record<string, unknown>>(request);
          const amount = shopMoney(raw.amount);
          if (!amount || amount < 1) return json({ error: "Isi nominal yang dibayar." }, { status: 400 });
          const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
          if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
          const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
          const book = await shopBook(env, ownerId, shop.id);
          const kas = pickBookAccount(raw.shop_account_id, book);
          if (!kas) return json({ error: "Pilih kas yang dipakai bayar." }, { status: 400 });
          const id = generateId();
          const key = `utang:${requestId}`;
          const party = entry.buyer || "supplier";
          const cash = cashEnough(ownerId, kas.id, amount);
          const r = await env.DB.batch([
            bookInsert(env, ownerId, shop.id, { id, key, type: "bayar_utang", date, amount, net: amount, accountId: kas.id, refId: entry.id, party, buyer: party, note: `Bayar utang · ${party}` }, {
              sql: `EXISTS (SELECT 1 FROM shop_entries s WHERE s.id = ? AND s.owner_id = ? AND s.type = 'biaya' AND s.pay_method = 'tempo' AND s.status = 'menunggu' AND s.amount - ${UTANG_PAID_SQL} >= ?) AND ${cash.sql}`,
              binds: [entry.id, ownerId, ownerId, entry.id, amount, ...cash.binds],
            }),
            kasDelta(env, ownerId, kas.id, -amount, id),
            env.DB.prepare(`UPDATE shop_entries SET status = 'selesai', settled_at = ? WHERE id = ? AND owner_id = ? AND status = 'menunggu' AND amount <= ${UTANG_PAID_SQL}`).bind(nowIso(), entry.id, ownerId, ownerId, entry.id),
          ]);
          if (!r[0]?.meta.changes) {
            if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first()) return json({ error: "Sudah tercatat." }, { status: 409 });
            const left = await env.DB.prepare(`SELECT amount - ${UTANG_PAID_SQL} AS sisa, status FROM shop_entries WHERE id = ? AND owner_id = ?`).bind(ownerId, entry.id, entry.id, ownerId).first<{ sisa: number; status: string }>();
            if (left?.status !== "menunggu") return json({ error: "Utang ini sudah lunas." }, { status: 409 });
            if (amount > Number(left.sisa)) return json({ error: `Melebihi sisa utang. Sisanya Rp${Math.max(0, Math.round(Number(left.sisa) || 0)).toLocaleString("id-ID")}.` }, { status: 409 });
            const k = await env.DB.prepare("SELECT name, balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(kas.id, ownerId).first<{ name: string; balance: number }>();
            return json({ error: `Saldo ${k?.name ?? "kas"} cuma Rp${Math.max(0, Math.round(Number(k?.balance) || 0)).toLocaleString("id-ID")}. Kas tunai tidak bisa minus — bayar dari kas lain.`, code: KAS_KURANG }, { status: 409 });
          }
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true, id, lunas: (r[2]?.meta.changes ?? 0) > 0 }, { status: 201 });
        }
        if (entry.type !== "jual" || entry.pay_method !== "bon" || entry.status !== "menunggu") return json({ error: "Bon ini sudah lunas." }, { status: 409 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const amount = shopMoney(raw.amount);
        if (!amount || amount < 1) return json({ error: "Isi nominal yang dibayar." }, { status: 400 });
        const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
        const book = await shopBook(env, ownerId, shop.id);
        const kas = pickBookAccount(raw.shop_account_id, book);
        if (!kas) return json({ error: "Pilih kas yang menerima uangnya." }, { status: 400 });
        const id = generateId();
        const key = `bon:${requestId}`;
        const party = entry.buyer || "pelanggan";
        const now = nowIso();
        const r = await env.DB.batch([
          bookInsert(env, ownerId, shop.id, { id, key, type: "bayar_piutang", date, amount, net: amount, accountId: kas.id, refId: entry.id, party, buyer: party, note: `Bayar bon · ${party}` }, {
            sql: `EXISTS (SELECT 1 FROM shop_entries s WHERE s.id = ? AND s.owner_id = ? AND s.type = 'jual' AND s.pay_method = 'bon' AND s.status = 'menunggu' AND s.amount - ${BON_PAID_SQL} >= ?)`,
            binds: [entry.id, ownerId, ownerId, entry.id, amount],
          }),
          kasDelta(env, ownerId, kas.id, amount, id),
          env.DB.prepare(`UPDATE shop_entries SET status = 'selesai', settled_at = ? WHERE id = ? AND owner_id = ? AND status = 'menunggu' AND amount <= ${BON_PAID_SQL}`).bind(now, entry.id, ownerId, ownerId, entry.id),
        ]);
        if (!r[0]?.meta.changes) {
          if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first()) return json({ error: "Sudah tercatat." }, { status: 409 });
          const left = await env.DB.prepare(`SELECT amount - ${BON_PAID_SQL} AS sisa, status FROM shop_entries WHERE id = ? AND owner_id = ?`).bind(ownerId, entry.id, entry.id, ownerId).first<{ sisa: number; status: string }>();
          if (left?.status !== "menunggu") return json({ error: "Bon ini sudah lunas." }, { status: 409 });
          return json({ error: `Melebihi sisa bon. Sisanya Rp${Math.max(0, Math.round(Number(left?.sisa) || 0)).toLocaleString("id-ID")}.` }, { status: 409 });
        }
        await publishShopBook(env, ownerId, shop.id);
        const done = (r[2]?.meta.changes ?? 0) > 0;
        return json({ ok: true, id, lunas: done }, { status: 201 });
      }
      if (op === "settle" && request.method === "POST") {
        if (entry.pay_method === "bon") return json({ error: "Bon dilunasi lewat Terima bayaran." }, { status: 409 });
        if (entry.type !== "jual" || entry.status !== "menunggu") return json({ error: "Penjualan ini sudah cair." }, { status: 409 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const book = await shopBook(env, ownerId, shop.id);
        const kas = pickBookAccount(raw.shop_account_id, book);
        if (!kas) return json({ error: "Pilih kas tujuan." }, { status: 400 });
        const net = raw.net === undefined ? entry.net : shopMoney(raw.net);
        if (net === null || net > entry.amount) return json({ error: "Uang cair tidak boleh lebih besar dari harga jual." }, { status: 400 });
        const now = nowIso();
        await env.DB.batch([
          env.DB.prepare("UPDATE shop_accounts SET balance = balance + ?, updated_at = ? WHERE id = ? AND owner_id = ? AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ? AND status = 'menunggu')").bind(net, now, kas.id, ownerId, entry.id, ownerId),
          env.DB.prepare("UPDATE shop_entries SET status = 'selesai', settled_at = ?, account_id = ?, net = ?, fee = amount - ? WHERE id = ? AND owner_id = ? AND status = 'menunggu'").bind(now, kas.id, net, net, entry.id, ownerId),
        ]);
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true });
      }
      if (!op && request.method === "DELETE") {
        const kasIds = [entry.account_id, entry.to_account_id].filter((x): x is string => Boolean(x));
        if (kasIds.length) {
          const archived = await env.DB.prepare(`SELECT name FROM shop_accounts WHERE owner_id = ? AND id IN (${kasIds.map(() => "?").join(",")}) AND archived_at IS NOT NULL LIMIT 1`).bind(ownerId, ...kasIds).first<{ name: string }>();
          if (archived) return json({ error: `Catatan ini memakai kas "${archived.name}" yang sudah dihapus, jadi tidak bisa dihapus. Catat koreksinya sebagai catatan baru.` }, { status: 409 });
        }
        if (entry.type === "pinjam_cair" || entry.type === "pinjam_admin" || entry.type === "simpanan_masuk") return json({ error: "Catatan ini bagian dari pinjaman. Hapus lewat menu Pinjaman." }, { status: 409 });
        const linked = parsePayload(entry.payload_json);
        if (entry.type === "pindah" && linked.tutupId) return json({ error: "Pemindahan ini bagian dari tutup kasir. Hapus tutup kasirnya kalau mau membatalkan." }, { status: 409 });
        if (entry.type === "bayar_piutang" && linked.returId) return json({ error: "Potongan bon ini berasal dari retur. Hapus returnya kalau mau membatalkan." }, { status: 409 });
        if (entry.type === "tutup_kas" && (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND account_id = ? AND type = 'tutup_kas' AND created_at > ? LIMIT 1").bind(ownerId, entry.account_id, entry.created_at).first())) {
          return json({ error: "Yang bisa dihapus hanya tutup kasir terakhir." }, { status: 409 });
        }
        if (entry.type === "jual" && (await bonReady(env)) && (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'retur' LIMIT 1").bind(ownerId, entry.id).first())) {
          return json({ error: "Penjualan ini sudah ada returnya. Hapus returnya dulu." }, { status: 409 });
        }
        if (entry.type === "pinjam_bunga") return json({ error: "Bayar bunga dihapus lewat detail pinjaman (supaya jadwalnya ikut kembali)." }, { status: 409 });
        if (entry.type === "pinjam_diskon") return json({ error: "Potongan ini bagian dari pelunasan. Hapus angsuran pelunasannya kalau mau membatalkan." }, { status: 409 });
        if (entry.type === "simpanan_pakai") return json({ error: "Ini simpanan yang dipakai bayar angsuran. Hapus angsurannya kalau mau membatalkan." }, { status: 409 });
        if (entry.type === "setor_tim") {
          if (entry.category === "mulai") return json({ error: "Ini titik awal hitungan setoran, jadi tidak bisa dihapus." }, { status: 409 });
          const st: D1PreparedStatement[] = [];
          if (entry.account_id && entry.to_account_id) {
            const short = await kasShort(env, ownerId, entry.to_account_id, entry.net);
            if (short) return json({ error: `Saldo ${short} kurang untuk membatalkan setoran ini.`, code: KAS_KURANG }, { status: 409 });
            st.push(kasDelta(env, ownerId, entry.account_id, entry.net, entry.id), kasDelta(env, ownerId, entry.to_account_id, -entry.net, entry.id));
          }
          st.push(env.DB.prepare("DELETE FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId));
          await env.DB.batch(st);
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        if (entry.type === "pinjam_denda") {
          const st: D1PreparedStatement[] = [];
          if (entry.account_id) {
            const short = await kasShort(env, ownerId, entry.account_id, entry.net);
            if (short) return json({ error: `Saldo ${short} kurang untuk membatalkan denda ini.`, code: KAS_KURANG }, { status: 409 });
            st.push(kasDelta(env, ownerId, entry.account_id, -entry.net, entry.id));
          }
          st.push(env.DB.prepare("DELETE FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId));
          await env.DB.batch(st);
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        if (entry.type === "simpanan_tarik") {
          const st: D1PreparedStatement[] = [];
          if (entry.account_id) st.push(kasDelta(env, ownerId, entry.account_id, entry.net, entry.id));
          st.push(env.DB.prepare("DELETE FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId));
          await env.DB.batch(st);
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        if (entry.type === "angsuran") {
          const lr = await env.DB.prepare("SELECT l.id, l.status, l.borrower_id FROM shop_entries e JOIN shop_loans l ON l.id = e.ref_id WHERE e.id = ? AND e.owner_id = ?").bind(entry.id, ownerId).first<{ id: string; status: string; borrower_id: string }>();
          if (lr?.status === "lunas" && (await env.DB.prepare("SELECT 1 FROM shop_loans WHERE owner_id = ? AND shop_id = ? AND borrower_id = ? AND status = 'aktif'").bind(ownerId, shop.id, lr.borrower_id).first())) {
            return json({ error: "Peminjam ini sudah punya pinjaman baru yang aktif, jadi angsuran pinjaman lamanya tidak bisa dihapus." }, { status: 409 });
          }
          const dn = await env.DB.prepare("SELECT id, net FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'pinjam_denda' AND json_extract(payload_json, '$.payId') = ?").bind(ownerId, shop.id, entry.id).first<{ id: string; net: number }>();
          if (entry.account_id) {
            const a = await env.DB.prepare("SELECT name, kind, balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(entry.account_id, ownerId).first<{ name: string; kind: string; balance: number }>();
            if (a?.kind === "kas" && Number(a.balance) < entry.net + (Number(dn?.net) || 0)) return json({ error: `Saldo ${a.name} kurang untuk membatalkan angsuran ini.`, code: KAS_KURANG }, { status: 409 });
          }
          const stmts2: D1PreparedStatement[] = [];
          if (dn) {
            if (entry.account_id) stmts2.push(kasDelta(env, ownerId, entry.account_id, -Number(dn.net), dn.id));
            stmts2.push(env.DB.prepare("DELETE FROM shop_entries WHERE id = ? AND owner_id = ?").bind(dn.id, ownerId));
          }
          if (entry.account_id) stmts2.push(kasDelta(env, ownerId, entry.account_id, -entry.net, entry.id));
          let disc = 0;
          try {
            disc = Number((JSON.parse((await env.DB.prepare("SELECT payload_json FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId).first<{ payload_json: string | null }>())?.payload_json || "{}") as { settleDiscount?: number }).settleDiscount) || 0;
          } catch {
            disc = 0;
          }
          stmts2.push(env.DB.prepare("DELETE FROM shop_entries WHERE owner_id = ? AND type = 'simpanan_pakai' AND json_extract(payload_json, '$.payId') = ? AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)").bind(ownerId, entry.id, entry.id, ownerId));
          if (lr && disc > 0) {
            stmts2.push(env.DB.prepare("UPDATE shop_loans SET total = total + ? WHERE id = ? AND owner_id = ? AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)").bind(disc, lr.id, ownerId, entry.id, ownerId));
            stmts2.push(env.DB.prepare("DELETE FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'pinjam_diskon' AND json_extract(payload_json, '$.payId') = ? AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)").bind(ownerId, lr.id, entry.id, entry.id, ownerId));
          }
          if (lr) stmts2.push(env.DB.prepare("UPDATE shop_loans SET status = 'aktif', closed_at = NULL WHERE id = ? AND owner_id = ? AND status = 'lunas' AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)").bind(lr.id, ownerId, entry.id, ownerId));
          stmts2.push(env.DB.prepare("DELETE FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId));
          await env.DB.batch(stmts2);
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        if (entry.type === "pesanan") {
          if (entry.status === "selesai") return json({ error: "Pesanan ini sudah diambil. Hapus penjualannya dulu kalau mau membatalkan." }, { status: 409 });
          if (entry.status === "menunggu" && (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'dp' LIMIT 1").bind(ownerId, entry.id).first())) {
            return json({ error: "Pesanan ini sudah ada DP-nya. Batalkan pesanan dulu (DP dikembalikan atau ditahan)." }, { status: 409 });
          }
        }
        const isTempo = entry.type === "biaya" && entry.pay_method === "tempo";
        if (isTempo && (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'bayar_utang' LIMIT 1").bind(ownerId, entry.id).first())) {
          return json({ error: "Utang ini sudah ada pembayarannya. Hapus pembayarannya dulu." }, { status: 409 });
        }
        const isBon = entry.type === "jual" && entry.pay_method === "bon";
        if (isBon && (await bonReady(env)) && (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'bayar_piutang' LIMIT 1").bind(ownerId, entry.id).first())) {
          return json({ error: "Bon ini sudah ada pembayarannya. Hapus pembayarannya dulu." }, { status: 409 });
        }
        const stmts: D1PreparedStatement[] = [...(await stockRevertStatements(env, ownerId, [entry.id], "shop_entries"))];
        if (entry.type === "tutup_kas" && entry.account_id) {
          const move = await env.DB.prepare("SELECT id, account_id, to_account_id, net FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'pindah' AND json_valid(payload_json) AND json_extract(payload_json, '$.tutupId') = ?").bind(ownerId, shop.id, entry.id).first<{ id: string; account_id: string; to_account_id: string; net: number }>();
          stmts.push(kasDelta(env, ownerId, entry.account_id, -entry.net, entry.id));
          if (move) {
            const gone = await env.DB.prepare("SELECT name FROM shop_accounts WHERE id = ? AND owner_id = ? AND archived_at IS NOT NULL").bind(move.to_account_id, ownerId).first<{ name: string }>();
            if (gone) return json({ error: `Tutup kasir ini memindahkan uang ke kas "${gone.name}" yang sudah dihapus, jadi tidak bisa dihapus.` }, { status: 409 });
            stmts.push(kasDelta(env, ownerId, move.account_id, move.net, move.id), kasDelta(env, ownerId, move.to_account_id, -move.net, move.id), env.DB.prepare("DELETE FROM shop_entries WHERE id = ? AND owner_id = ?").bind(move.id, ownerId));
          }
        }
        if (entry.type === "retur") {
          if (entry.account_id) stmts.push(kasDelta(env, ownerId, entry.account_id, entry.net, entry.id));
          const ref = await env.DB.prepare("SELECT ref_id FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId).first<{ ref_id: string | null }>();
          if (ref?.ref_id && linked.potongBon) {
            stmts.push(
              env.DB.prepare("DELETE FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'bayar_piutang' AND json_valid(payload_json) AND json_extract(payload_json, '$.returId') = ?").bind(ownerId, ref.ref_id, entry.id),
              env.DB.prepare(`UPDATE shop_entries SET status = 'menunggu', settled_at = NULL WHERE id = ? AND owner_id = ? AND pay_method = 'bon' AND amount > ${BON_PAID_SQL}`).bind(ref.ref_id, ownerId, ownerId, ref.ref_id),
            );
          }
        }
        if (entry.type === "bayar_utang" && entry.account_id) {
          const ref = await env.DB.prepare("SELECT ref_id FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId).first<{ ref_id: string | null }>();
          stmts.push(kasDelta(env, ownerId, entry.account_id, entry.net, entry.id));
          if (ref?.ref_id) stmts.push(env.DB.prepare("UPDATE shop_entries SET status = 'menunggu', settled_at = NULL WHERE id = ? AND owner_id = ? AND pay_method = 'tempo' AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)").bind(ref.ref_id, ownerId, entry.id, ownerId));
        }
        if (entry.type === "dp" && entry.account_id) stmts.push(kasDelta(env, ownerId, entry.account_id, -entry.net, entry.id));
        if (isBon && (await bonReady(env))) {
          const ref = await env.DB.prepare("SELECT ref_id FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId).first<{ ref_id: string | null }>();
          if (ref?.ref_id) stmts.push(env.DB.prepare("UPDATE shop_entries SET status = 'menunggu', settled_at = NULL, ref_id = NULL WHERE id = ? AND owner_id = ? AND type = 'pesanan' AND status = 'selesai' AND NOT EXISTS (SELECT 1 FROM shop_entries p WHERE p.owner_id = ? AND p.ref_id = ? AND p.type = 'bayar_piutang')").bind(ref.ref_id, ownerId, ownerId, entry.id));
        }
        if (entry.type === "bayar_piutang" && entry.account_id) {
          const ref = await env.DB.prepare("SELECT ref_id FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId).first<{ ref_id: string | null }>();
          stmts.push(kasDelta(env, ownerId, entry.account_id, -entry.net, entry.id));
          if (ref?.ref_id) stmts.push(env.DB.prepare("UPDATE shop_entries SET status = 'menunggu', settled_at = NULL WHERE id = ? AND owner_id = ? AND pay_method = 'bon' AND EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)").bind(ref.ref_id, ownerId, entry.id, ownerId));
        }
        if (entry.type === "jual") {
          const live = "FROM shop_entries WHERE id = ? AND owner_id = ? AND status = 'selesai'";
          stmts.push(env.DB.prepare(`UPDATE shop_accounts SET balance = balance - (SELECT net ${live}), updated_at = ? WHERE owner_id = ? AND id = (SELECT account_id ${live})`).bind(entry.id, ownerId, nowIso(), ownerId, entry.id, ownerId));
        }
        if ((entry.type === "biaya") && entry.account_id) stmts.push(kasDelta(env, ownerId, entry.account_id, entry.net, entry.id));
        if (entry.type === "saldo_awal" && entry.account_id) stmts.push(kasDelta(env, ownerId, entry.account_id, -entry.net, entry.id));
        if (entry.type === "pindah" && entry.account_id && entry.to_account_id) stmts.push(kasDelta(env, ownerId, entry.account_id, entry.net, entry.id), kasDelta(env, ownerId, entry.to_account_id, -entry.net, entry.id));
        if ((entry.type === "setor" || entry.type === "ambil") && entry.account_id) {
          const setor = entry.type === "setor";
          stmts.push(kasDelta(env, ownerId, entry.account_id, setor ? -entry.net : entry.net, entry.id));
          if (entry.personal_tx_id && entry.personal_account_id) {
            stmts.push(
              env.DB.prepare("UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ? AND EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)").bind(setor ? entry.net : -entry.net, entry.personal_account_id, ownerId, entry.personal_tx_id, ownerId),
              env.DB.prepare("DELETE FROM transactions WHERE id = ? AND user_id = ?").bind(entry.personal_tx_id, ownerId),
            );
          }
        }
        stmts.push(
          isTempo
            ? env.DB.prepare("DELETE FROM shop_entries WHERE id = ? AND owner_id = ? AND NOT EXISTS (SELECT 1 FROM shop_entries p WHERE p.owner_id = ? AND p.ref_id = ? AND p.type = 'bayar_utang')").bind(entry.id, ownerId, ownerId, entry.id)
            : isBon && (await bonReady(env))
            ? env.DB.prepare("DELETE FROM shop_entries WHERE id = ? AND owner_id = ? AND NOT EXISTS (SELECT 1 FROM shop_entries p WHERE p.owner_id = ? AND p.ref_id = ? AND p.type = 'bayar_piutang')").bind(entry.id, ownerId, ownerId, entry.id)
            : env.DB.prepare("DELETE FROM shop_entries WHERE id = ? AND owner_id = ?").bind(entry.id, ownerId)
        );
        const res = await env.DB.batch(stmts);
        if (typeof linked.nota === "string" && res[res.length - 1]?.meta.changes) await deleteItemPhotos(env, [linked.nota]);
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true });
      }
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (bookTableMissing(e)) return json({ error: BOOK_NOT_READY }, { status: 503 });
    if (costTableMissing(e)) return json({ error: COST_NOT_READY }, { status: 503 });
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}

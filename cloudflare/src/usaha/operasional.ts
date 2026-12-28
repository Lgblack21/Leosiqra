import { type Env } from "../dasar/env";
import {
  shopBook,
  bonReady,
  BON_PAID_SQL,
  pickBookAccount,
  cashEnough,
  bookInsert,
  kasDelta,
  transferRejected,
  publishShopBook,
  listShopAccounts,
  BOOK_NOT_READY,
} from "./kas";
import { json, parseJson } from "../dasar/http";
import { isRealDateStr } from "../dasar/masukan";
import { todayWIB, generateId, nowIso } from "../dasar/umum";
import { cashState, closeCash } from "./tutup-kas";
import { parsePayload, finiteNum, reqId, shopMoney, shopText, SALE_LINES_MAX, rp, KAS_KURANG } from "./dasar";
import { type StockMoveInput, saleStockMoves, r3, stockMoveStatements } from "./stok";
import { stockTableMissing } from "./stok-balik";
import { shopExpenseKind } from "./penjualan";
import {
  recurringTableMissing,
  firstRecurring,
  RECURRING_MAX,
  type ShopRutinRow,
  nextRecurring,
  recordRecurring,
  RECURRING_NOT_READY,
} from "./biaya-rutin";
import { bookTableMissing } from "./buku-pribadi";

export async function handleShopOps(request: Request, env: Env, ownerId: string, shop: { id: string; name: string }, parts: string[]) {
  const [action, sub, op] = parts;
  try {
    const book = await shopBook(env, ownerId, shop.id);
    if (!book.on) return json({ error: "Aktifkan buku usaha dulu." }, { status: 409 });
    const dateIn = (v: unknown, min = "2000-01-01") => (isRealDateStr(v) && v <= todayWIB() && v >= min ? v : todayWIB());

    if (action === "tutup" && !sub) {
      if (request.method === "GET") {
        const kas = [];
        for (const k of book.accounts.filter((a) => a.kind === "kas")) {
          const s = await cashState(env, ownerId, k.id);
          kas.push({ id: k.id, name: k.name, balance: s.balance, non_tunai: s.nonTunai, last_at: s.last?.created_at ?? null, last_amount: s.last?.amount ?? null });
        }
        const rows = (await env.DB.prepare(
          "SELECT id, date, amount, net, account_id, note, by_name, created_at, payload_json FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'tutup_kas' ORDER BY created_at DESC LIMIT 60"
        ).bind(ownerId, shop.id).all<{ payload_json: string | null }>()).results ?? [];
        return json({ kas, history: rows.map(({ payload_json, ...r }) => { const p = parsePayload(payload_json); return { ...r, expected: finiteNum(p.expected), non_tunai: finiteNum(p.nonTunai), jaga: typeof p.jaga === "string" ? p.jaga : null }; }) });
      }
      if (request.method === "POST") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const requestId = reqId(raw.request_id);
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const kas = book.accounts.find((a) => a.id === raw.shop_account_id && a.kind === "kas");
        if (!kas) return json({ error: "Pilih kas tunai yang dihitung." }, { status: 400 });
        const counted = typeof raw.counted === "number" ? shopMoney(raw.counted) : null;
        if (counted === null) return json({ error: "Isi jumlah uang di laci." }, { status: 400 });
        const nonTunai = raw.non_tunai === undefined ? 0 : typeof raw.non_tunai === "number" ? shopMoney(raw.non_tunai) : null;
        if (nonTunai === null) return json({ error: "Nominal QRIS/transfer tidak valid." }, { status: 400 });
        const dest = nonTunai > 0 ? book.accounts.find((a) => a.id === raw.to_account_id && a.id !== kas.id) ?? null : null;
        if (nonTunai > 0 && !dest) return json({ error: "Pilih kas tujuan untuk uang QRIS/transfer." }, { status: 400 });
        const balance = typeof raw.balance === "number" && Number.isFinite(raw.balance) ? Math.round(raw.balance) : null;
        if (balance === null) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        return await closeCash(env, ownerId, shop.id, { requestId, kas, counted, nonTunai, dest, jaga: shopText(raw.jaga, 40), balance });
      }
    }

    if (action === "retur" && sub && /^[0-9a-f-]{36}$/i.test(sub) && !op) {
      if (!(await bonReady(env))) return json({ error: "Retur belum aktif (menunggu pembaruan database). Coba lagi nanti." }, { status: 503 });
      const sale = await env.DB.prepare("SELECT id, type, date, amount, status, pay_method, channel, channel_type, buyer, by_name, note, payload_json FROM shop_entries WHERE id = ? AND owner_id = ? AND shop_id = ?").bind(sub, ownerId, shop.id).first<{ id: string; type: string; date: string; amount: number; status: string; pay_method: string | null; channel: string | null; channel_type: string | null; buyer: string | null; by_name: string | null; note: string | null; payload_json: string | null }>();
      if (!sale || sale.type !== "jual" || sale.pay_method === "dp") return json({ error: "Penjualan tidak ditemukan." }, { status: 404 });
      const p = parsePayload(sale.payload_json);
      const items = (Array.isArray(p.items) ? (p.items as Record<string, unknown>[]) : []).slice(0, SALE_LINES_MAX).map((x) => ({
        name: shopText(x?.name, 80), price: Math.round(finiteNum(x?.price)), qty: finiteNum(x?.qty), key: typeof x?.key === "string" ? x.key : "",
        ...(typeof x?.cost === "number" && Number.isFinite(x.cost) && x.cost >= 0 ? { cost: x.cost, costSrc: x.costSrc === "resep" ? "resep" : "manual" } : {}),
      }));
      const prior = (await env.DB.prepare("SELECT id, amount, payload_json FROM shop_entries WHERE owner_id = ? AND ref_id = ? AND type = 'retur'").bind(ownerId, sale.id).all<{ id: string; amount: number; payload_json: string | null }>()).results ?? [];
      const back = items.map(() => 0);
      let backAmount = 0;
      for (const r of prior) {
        backAmount += Number(r.amount) || 0;
        const list = parsePayload(r.payload_json).items;
        for (const it of Array.isArray(list) ? (list as Record<string, unknown>[]) : []) if (typeof it.i === "number" && it.i in back) back[it.i] += finiteNum(it.qty);
      }
      const isBon = sale.pay_method === "bon";
      const paid = isBon ? Number((await env.DB.prepare(`SELECT ${BON_PAID_SQL} AS n`).bind(ownerId, sale.id).first<{ n: number }>())?.n) || 0 : sale.amount;
      const sisaBon = isBon ? Math.max(0, sale.amount - paid) : 0;
      const belumCair = !isBon && sale.status === "menunggu";
      if (request.method === "GET") {
        return json({
          date: sale.date, amount: sale.amount, returned: backAmount, product: sale.note, buyer: sale.buyer, sisa_bon: sisaBon, belum_cair: belumCair,
          items: items.map((x, i) => ({ i, name: x.name, price: x.price, qty: x.qty, left: Math.max(0, x.qty - back[i]) })),
        });
      }
      if (request.method === "POST") {
        if (belumCair) return json({ error: "Uang penjualan ini belum cair. Kalau semua barangnya balik, hapus penjualannya. Kalau cuma sebagian, tandai cair dulu lalu catat returnya." }, { status: 409 });
        const raw = await parseJson<Record<string, unknown>>(request);
        const requestId = reqId(raw.request_id);
        if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const amount = typeof raw.amount === "number" ? shopMoney(raw.amount) : null;
        if (!amount) return json({ error: "Isi nominal yang dikembalikan." }, { status: 400 });
        if (amount > sale.amount - backAmount) return json({ error: `Melebihi sisa penjualan ini (${rp(Math.max(0, sale.amount - backAmount))}).` }, { status: 400 });
        const picked: { i: number; qty: number }[] = [];
        for (const it of (Array.isArray(raw.items) ? (raw.items as Record<string, unknown>[]) : []).slice(0, SALE_LINES_MAX)) {
          const i = it?.i;
          const qty = it?.qty;
          if (typeof i !== "number" || !(i in items) || picked.some((x) => x.i === i) || !Number.isInteger(qty) || (qty as number) < 1) return json({ error: "Jumlah barang tidak valid." }, { status: 400 });
          if ((qty as number) > items[i].qty - back[i]) return json({ error: `${items[i].name} yang bisa diretur tinggal ${Math.max(0, items[i].qty - back[i])}.` }, { status: 400 });
          picked.push({ i, qty: qty as number });
        }
        if (items.length && !picked.length) return json({ error: "Pilih barang yang dikembalikan." }, { status: 400 });
        const restock = raw.restock === true;
        const potongBon = Math.min(amount, sisaBon);
        const cash = amount - potongBon;
        const kas = cash > 0 ? pickBookAccount(raw.shop_account_id, book) : null;
        if (cash > 0 && !kas) return json({ error: "Pilih kas yang dipakai mengembalikan uang." }, { status: 400 });
        const lines = picked.map(({ i, qty }) => ({ i, ...items[i], qty }));
        const total = items.reduce((a, x) => a + x.price * x.qty, 0);
        const share = total > 0 ? lines.reduce((a, x) => a + x.price * x.qty, 0) / total : amount / sale.amount;
        const cogs = p.cogsSrc === "transaksi" && typeof p.cogs === "number" && Number.isFinite(p.cogs) ? Math.round(p.cogs * share) : null;
        const id = generateId();
        const key = `retur:${requestId}`;
        const date = dateIn(raw.date, sale.date);
        const moves: StockMoveInput[] = [];
        if (restock && lines.length) {
          try {
            const ids = [sale.id, ...prior.map((x) => x.id)];
            const used = new Map(((await env.DB.prepare(`SELECT material_id, SUM(qty) AS n FROM shop_stock_moves WHERE owner_id = ? AND ref_tx_id IN (${ids.map(() => "?").join(",")}) AND reverted_at IS NULL GROUP BY material_id`).bind(ownerId, ...ids).all<{ material_id: string; n: number }>()).results ?? []).map((x) => [x.material_id, -Number(x.n)]));
            const habis = items.every((x, i) => back[i] + (picked.find((k) => k.i === i)?.qty ?? 0) >= x.qty);
            const want = habis && !prior.length
              ? [...used].map(([materialId, qty]) => ({ materialId, qty }))
              : (await saleStockMoves(env, ownerId, shop.id, lines, requestId)).map((m) => ({ materialId: m.materialId, qty: -m.qty }));
            for (const m of want) {
              const qty = r3(Math.min(m.qty, used.get(m.materialId) ?? 0));
              if (qty > 0) moves.push({ materialId: m.materialId, qty, kind: "masuk", key: `retur:${requestId}:${m.materialId}`, note: "Retur penjualan" });
            }
          } catch (e) { if (!stockTableMissing(e)) throw e; }
        }
        const RETUR_SQL = "FROM shop_entries r WHERE r.owner_id = ? AND r.ref_id = ? AND r.type = 'retur'";
        const cek = kas ? cashEnough(ownerId, kas.id, cash) : null;
        const party = sale.buyer || "pelanggan";
        const res = await env.DB.batch([
          bookInsert(env, ownerId, shop.id, {
            id, key, type: "retur", date, amount, net: cash, accountId: kas?.id ?? null, refId: sale.id, channel: sale.channel, channelType: sale.channel_type === "marketplace" ? "marketplace" : "langsung",
            buyer: sale.buyer, note: [lines.map((x) => `${x.name} ${x.qty}×`).join(", ") || sale.note || "Penjualan", shopText(raw.note, 80)].filter(Boolean).join(" · ").slice(0, 200),
            payload: { items: lines, restock, ...(cogs !== null ? { cogs } : {}), ...(potongBon ? { potongBon } : {}), saleDate: sale.date, saleStaff: p.source === "website" ? "Website" : sale.by_name || "Pemilik", product: typeof p.product === "string" ? p.product : null },
          }, {
            sql: `EXISTS (SELECT 1 FROM shop_entries s WHERE s.id = ? AND s.owner_id = ? AND s.type = 'jual' AND s.status = ?) AND (SELECT COUNT(*) ${RETUR_SQL}) = ?${isBon ? ` AND ${BON_PAID_SQL} = ?` : ""}${cek ? ` AND ${cek.sql}` : ""}`,
            binds: [sale.id, ownerId, sale.status, ownerId, sale.id, prior.length, ...(isBon ? [ownerId, sale.id, paid] : []), ...(cek?.binds ?? [])],
          }),
          ...(kas ? [kasDelta(env, ownerId, kas.id, -cash, id)] : []),
          ...(potongBon
            ? [
                bookInsert(env, ownerId, shop.id, { id: generateId(), key: `returbon:${requestId}`, type: "bayar_piutang", date, amount: potongBon, net: potongBon, accountId: null, refId: sale.id, party, buyer: party, note: `Bon dipotong retur · ${party}`, payload: { returId: id } }, { sql: "EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)", binds: [id, ownerId] }),
                env.DB.prepare(`UPDATE shop_entries SET status = 'selesai', settled_at = ? WHERE id = ? AND owner_id = ? AND status = 'menunggu' AND amount <= ${BON_PAID_SQL}`).bind(nowIso(), sale.id, ownerId, ownerId, sale.id),
              ]
            : []),
          ...moves.flatMap((m) => stockMoveStatements(env, ownerId, shop.id, m, date, id, "shop_entries")),
        ]);
        if (!res[0]?.meta.changes) return kas ? await transferRejected(env, ownerId, key, kas, cash) : json({ error: "Data penjualan ini baru saja berubah. Tutup lalu buka lagi returnya." }, { status: 409 });
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, id, cash, potong_bon: potongBon, stok: moves.length }, { status: 201 });
      }
    }

    if (action === "arus" && !sub && request.method === "GET") {
      const rows = (await env.DB.prepare(
        `SELECT CASE WHEN type = 'jual' AND channel_type = 'marketplace' AND settled_at IS NOT NULL THEN strftime('%Y-%m', settled_at, '+7 hours') ELSE substr(date, 1, 7) END AS m, type,
                CASE WHEN type = 'biaya' THEN COALESCE(category, 'Lainnya') WHEN type = 'jual' THEN COALESCE(channel_type, 'langsung') WHEN type = 'tutup_kas' THEN CASE WHEN net < 0 THEN 'kurang' ELSE 'lebih' END ELSE '' END AS cat,
                SUM(CASE WHEN type IN ('biaya', 'bayar_utang', 'ambil', 'retur') THEN -net ELSE net END) AS total
           FROM shop_entries
          WHERE owner_id = ? AND shop_id = ? AND account_id IS NOT NULL AND status = 'selesai' AND type IN ('jual', 'biaya', 'setor', 'ambil', 'saldo_awal', 'bayar_piutang', 'dp', 'bayar_utang', 'retur', 'tutup_kas')
          GROUP BY m, type, cat ORDER BY m`
      ).bind(ownerId, shop.id).all<{ m: string; type: string; cat: string; total: number }>()).results ?? [];
      const saldo = (await listShopAccounts(env, ownerId, shop.id)).reduce((a, k) => a + (Number(k.balance) || 0), 0);
      return json({ saldo, today: todayWIB(), rows });
    }

    if (action === "rutin") {
      const read = async (raw: Record<string, unknown>) => {
        const name = shopText(raw.name, 60);
        if (!name) return "Isi nama biayanya, mis. Sewa kios.";
        const amount = typeof raw.amount === "number" ? shopMoney(raw.amount) : null;
        if (!amount) return "Isi nominalnya.";
        const freq = raw.freq === "mingguan" ? "mingguan" : "bulanan";
        const day = raw.day;
        if (!Number.isInteger(day) || (day as number) < 1 || (day as number) > (freq === "mingguan" ? 7 : 31)) return "Pilih harinya.";
        const kas = pickBookAccount(raw.shop_account_id, book);
        if (!kas) return "Pilih kas usaha.";
        return { name, amount, freq, day: day as number, kind: shopExpenseKind(raw.kind), mode: raw.mode === "otomatis" ? "otomatis" : "ingatkan", accountId: kas.id };
      };
      if (!sub && request.method === "GET") {
        try {
          const items = (await env.DB.prepare("SELECT id, name, kind, amount, account_id, freq, day, mode, next_date FROM shop_recurring WHERE owner_id = ? AND shop_id = ? ORDER BY next_date ASC, created_at ASC").bind(ownerId, shop.id).all()).results ?? [];
          return json({ ready: true, today: todayWIB(), items });
        } catch (e) { if (recurringTableMissing(e)) return json({ ready: false, today: todayWIB(), items: [] }); throw e; }
      }
      if (!sub && request.method === "POST") {
        const raw = await parseJson<Record<string, unknown>>(request);
        const id = reqId(raw.request_id);
        if (!id) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
        const f = await read(raw);
        if (typeof f === "string") return json({ error: f }, { status: 400 });
        const now = nowIso();
        const r = await env.DB.prepare(
          `INSERT OR IGNORE INTO shop_recurring (id, owner_id, shop_id, name, kind, amount, account_id, freq, day, mode, next_date, created_at, updated_at)
           SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM shop_recurring WHERE owner_id = ? AND shop_id = ?) < ?`
        ).bind(id, ownerId, shop.id, f.name, f.kind, f.amount, f.accountId, f.freq, f.day, f.mode, firstRecurring(f.freq, f.day, todayWIB()), now, now, ownerId, shop.id, RECURRING_MAX).run();
        if (!r.meta.changes) return json({ error: `Maksimal ${RECURRING_MAX} biaya rutin per usaha (atau sudah tersimpan).` }, { status: 409 });
        await publishShopBook(env, ownerId, shop.id);
        return json({ ok: true, id }, { status: 201 });
      }
      if (sub && /^[0-9a-f-]{36}$/i.test(sub)) {
        const row = await env.DB.prepare("SELECT id, owner_id, shop_id, name, kind, amount, account_id, freq, day, mode, next_date, notified_for FROM shop_recurring WHERE id = ? AND owner_id = ? AND shop_id = ?").bind(sub, ownerId, shop.id).first<ShopRutinRow>();
        if (!row) return json({ error: "Biaya rutin tidak ditemukan." }, { status: 404 });
        if (!op && request.method === "PUT") {
          const f = await read(await parseJson<Record<string, unknown>>(request));
          if (typeof f === "string") return json({ error: f }, { status: 400 });
          const next = f.freq !== row.freq || f.day !== row.day ? firstRecurring(f.freq, f.day, todayWIB()) : row.next_date;
          await env.DB.prepare("UPDATE shop_recurring SET name = ?, kind = ?, amount = ?, account_id = ?, freq = ?, day = ?, mode = ?, next_date = ?, notified_for = NULL, updated_at = ? WHERE id = ? AND owner_id = ?").bind(f.name, f.kind, f.amount, f.accountId, f.freq, f.day, f.mode, next, nowIso(), sub, ownerId).run();
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        if (!op && request.method === "DELETE") {
          await env.DB.prepare("DELETE FROM shop_recurring WHERE id = ? AND owner_id = ?").bind(sub, ownerId).run();
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true });
        }
        if ((op === "catat" || op === "lewati") && request.method === "POST") {
          const raw = await parseJson<Record<string, unknown>>(request);
          if (raw.due !== row.next_date) return json({ error: "Biaya ini sudah dicatat atau jadwalnya berubah. Muat ulang halaman." }, { status: 409 });
          if (op === "lewati") {
            await env.DB.prepare("UPDATE shop_recurring SET next_date = ?, notified_for = NULL, updated_at = ? WHERE id = ? AND owner_id = ? AND next_date = ?").bind(nextRecurring(row.freq, row.day, row.next_date), nowIso(), sub, ownerId, row.next_date).run();
            await publishShopBook(env, ownerId, shop.id);
            return json({ ok: true });
          }
          const amount = typeof raw.amount === "number" ? shopMoney(raw.amount) : null;
          if (!amount) return json({ error: "Isi nominalnya." }, { status: 400 });
          const kas = pickBookAccount(raw.shop_account_id, book);
          if (!kas) return json({ error: "Pilih kas usaha." }, { status: 400 });
          const r = await recordRecurring(env, row, shop.name, { amount, accountId: kas.id, date: dateIn(raw.date) });
          if (!r.ok) return json({ error: r.error, code: KAS_KURANG }, { status: 409 });
          await publishShopBook(env, ownerId, shop.id);
          return json({ ok: true }, { status: 201 });
        }
      }
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (bookTableMissing(e)) return json({ error: BOOK_NOT_READY }, { status: 503 });
    if (recurringTableMissing(e)) return json({ error: RECURRING_NOT_READY }, { status: 503 });
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}

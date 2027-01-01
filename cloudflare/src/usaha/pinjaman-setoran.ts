import { type Env } from "../dasar/env";
import { staffTableMissing, staffShopIds, staffKas } from "./akun-tim";
import { type ShopAccountRow, shopBook, bookInsert, publishShopBook, pickBookAccount, cashEnough, kasDelta } from "./kas";
import { todayWIB, generateId } from "../dasar/umum";
import { isRealDateStr } from "../dasar/masukan";
import { json, parseJson } from "../dasar/http";
import { shopMoney, reqId, shopText, rp, KAS_KURANG } from "./dasar";

const STAFF_CASH_TYPES = "'angsuran', 'pinjam_bunga', 'pinjam_admin', 'pinjam_denda', 'pinjam_cair'";

const STAFF_HELD_SQL = `((SELECT COALESCE(SUM(CASE WHEN h.type = 'pinjam_cair' THEN -h.net ELSE h.net END), 0) FROM shop_entries h JOIN shop_accounts ha ON ha.id = h.account_id AND ha.owner_id = h.owner_id AND ha.kind = 'kas'
     WHERE h.owner_id = ? AND h.shop_id = ? AND h.by_staff_id = ? AND h.type IN (${STAFF_CASH_TYPES}))
  - (SELECT COALESCE(SUM(CASE WHEN g.category = 'kasih' THEN -g.amount ELSE g.amount END), 0) FROM shop_entries g WHERE g.owner_id = ? AND g.shop_id = ? AND g.ref_id = ? AND g.type = 'setor_tim'))`;

const setoranStarted = async (env: Env, ownerId: string, shopId: string) =>
  Boolean(await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'setor_tim' AND category = 'mulai' LIMIT 1").bind(ownerId, shopId).first());

const staffHeld = async (env: Env, ownerId: string, shopId: string, staffId: string) =>
  Number((await env.DB.prepare(`SELECT ${STAFF_HELD_SQL} AS n`).bind(ownerId, shopId, staffId, ownerId, shopId, staffId).first<{ n: number }>())?.n) || 0;

const satuSatunya = (staff: LoanStaffRow[]) => {
  const aktif = staff.filter((m) => !m.disabled_at);
  return aktif.length === 1 ? aktif[0] : null;
};

const kasTunai = (book: { accounts: ShopAccountRow[] }) => Math.round(book.accounts.reduce((a, k) => a + (k.kind === "kas" ? Number(k.balance) || 0 : 0), 0));

export const staffPegang = async (env: Env, ownerId: string, shopId: string, staffId: string) => {
  const solo = satuSatunya(await loanStaff(env, ownerId, shopId))?.id === staffId;
  if (!solo && !(await setoranStarted(env, ownerId, shopId))) return null;
  const last = await env.DB.prepare("SELECT date, amount FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND ref_id = ? AND type = 'setor_tim' AND category = 'terima' ORDER BY created_at DESC LIMIT 1").bind(ownerId, shopId, staffId).first<{ date: string; amount: number }>();
  return { held: solo ? kasTunai(await shopBook(env, ownerId, shopId)) : await staffHeld(env, ownerId, shopId, staffId), last: last ?? null, solo };
};

type LoanStaffRow = { id: string; name: string; role: string; disabled_at: string | null; kas_json?: string | null };

const loanStaff = async (env: Env, ownerId: string, shopId: string) => {
  let rows: (LoanStaffRow & { shop_ids: string })[] = [];
  try { rows = (await env.DB.prepare("SELECT * FROM shop_staff WHERE owner_id = ?").bind(ownerId).all<LoanStaffRow & { shop_ids: string }>()).results ?? []; }
  catch (e) { if (!staffTableMissing(e)) throw e; }
  const seen = (await env.DB.prepare(`SELECT by_staff_id AS id, MAX(by_name) AS name FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND by_staff_id IS NOT NULL AND type IN (${STAFF_CASH_TYPES}) GROUP BY by_staff_id`).bind(ownerId, shopId).all<{ id: string; name: string | null }>()).results ?? [];
  const list: LoanStaffRow[] = rows.filter((x) => x.role !== "kasir" && staffShopIds(x).includes(shopId));
  for (const x of seen) if (!list.some((y) => y.id === x.id)) list.push(rows.find((y) => y.id === x.id) ?? { id: x.id, name: x.name ?? "Akun lama", role: "", disabled_at: "hapus" });
  return list;
};

export const kunciSetoranSolo = async (env: Env, ownerId: string, shopIds: string[]) => {
  for (const shopId of new Set(shopIds)) {
    if (!(await env.DB.prepare("SELECT 1 FROM shops WHERE id = ? AND user_id = ? AND kind = 'pinjaman'").bind(shopId, ownerId).first())) continue;
    const staff = await loanStaff(env, ownerId, shopId);
    const solo = satuSatunya(staff);
    const book = solo ? await shopBook(env, ownerId, shopId) : null;
    if (!solo || !book?.on) continue;
    const mulai = await setoranStarted(env, ownerId, shopId);
    const st: D1PreparedStatement[] = [];
    for (const m of staff) {
      const selisih = (await staffHeld(env, ownerId, shopId, m.id)) - (m.id === solo.id ? kasTunai(book) : 0);
      if (mulai && !selisih) continue;
      const id = generateId();
      st.push(bookInsert(env, ownerId, shopId, { id, key: `setorsolo:${id}`, type: "setor_tim", date: todayWIB(), amount: selisih, net: 0, accountId: null, category: "mulai", refId: m.id, party: m.name, note: `Samakan dengan kas · ${m.name}` }));
    }
    if (st.length) await env.DB.batch(st);
  }
};

export async function handleLoanTeam(request: Request, env: Env, ownerId: string, shop: { id: string; name: string }, op?: string) {
  const staff = await loanStaff(env, ownerId, shop.id);
  const book = await shopBook(env, ownerId, shop.id);
  const solo = satuSatunya(staff);
  if (request.method === "GET" && !op) {
    const q = new URL(request.url).searchParams;
    const today = todayWIB();
    const to = isRealDateStr(q.get("to")) && q.get("to")! <= today ? q.get("to")! : today;
    let from = isRealDateStr(q.get("from")) && q.get("from")! <= to ? q.get("from")! : `${to.slice(0, 8)}01`;
    const minFrom = new Date(Date.parse(`${to}T00:00:00Z`) - 400 * 86400e3).toISOString().slice(0, 10);
    if (from < minFrom) from = minFrom;
    const members = [];
    for (const m of staff) members.push({ id: m.id, name: m.name, role: m.role, active: !m.disabled_at, kas_name: m.disabled_at ? null : staffKas(m, shop.id, book)?.name ?? null, kas_id: m.disabled_at ? null : staffKas(m, shop.id, book)?.id ?? null, held: !solo ? await staffHeld(env, ownerId, shop.id, m.id) : m.id === solo.id ? kasTunai(book) : 0 });
    const rekap = (await env.DB.prepare(
      `SELECT date, by_staff_id AS staff_id, type, COUNT(*) AS n, COALESCE(SUM(CASE WHEN type = 'pinjam_cair' THEN net ELSE amount END), 0) AS total
         FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND date BETWEEN ? AND ? AND type IN (${STAFF_CASH_TYPES}) AND (type = 'pinjam_cair' OR account_id IS NOT NULL)
        GROUP BY date, by_staff_id, type ORDER BY date DESC LIMIT 5000`
    ).bind(ownerId, shop.id, from, to).all()).results ?? [];
    const setoran = (await env.DB.prepare(
      "SELECT id, ref_id AS staff_id, party, date, category, amount, account_id, to_account_id, note, created_at FROM shop_entries WHERE owner_id = ? AND shop_id = ? AND type = 'setor_tim' AND category <> 'mulai' ORDER BY created_at DESC LIMIT 100"
    ).bind(ownerId, shop.id).all()).results ?? [];
    return json({ today, range: { from, to }, started: Boolean(solo) || (await setoranStarted(env, ownerId, shop.id)), solo: Boolean(solo), members, rekap, setoran });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed" }, { status: 405 });
  const raw = await parseJson<Record<string, unknown>>(request);
  if (op === "mulai") {
    if (!staff.length) return json({ error: "Belum ada akun Petugas atau Penagih di usaha ini." }, { status: 409 });
    if (await setoranStarted(env, ownerId, shop.id)) return json({ error: "Setoran tim sudah dimulai. Muat ulang halaman." }, { status: 409 });
    const sisa = raw.sisa && typeof raw.sisa === "object" ? (raw.sisa as Record<string, unknown>) : {};
    const st: D1PreparedStatement[] = [];
    for (const m of staff) {
      const v = sisa[m.id] === undefined || sisa[m.id] === "" ? 0 : shopMoney(sisa[m.id]);
      if (v === null || v < 0) return json({ error: `Isi uang yang dipegang ${m.name} dengan angka.` }, { status: 400 });
      const n = (await staffHeld(env, ownerId, shop.id, m.id)) - v;
      st.push(bookInsert(env, ownerId, shop.id, { id: generateId(), key: `setormulai:${shop.id}:${m.id}`, type: "setor_tim", date: todayWIB(), amount: n, net: 0, accountId: null, category: "mulai", refId: m.id, party: m.name, note: `Mulai hitung setoran · ${m.name}` }));
    }
    await env.DB.batch(st);
    await publishShopBook(env, ownerId, shop.id);
    return json({ ok: true }, { status: 201 });
  }
  if (op) return json({ error: "Not found" }, { status: 404 });
  if (solo) return json({ error: "Tim baru satu orang, jadi uang tunainya otomatis sama dengan saldo Kas. Pakai Ambil uang, Setor modal, atau Pindah kas di menu Kas." }, { status: 409 });
  const requestId = reqId(raw.request_id);
  if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
  const m = staff.find((x) => x.id === raw.staff_id);
  if (!m) return json({ error: "Pilih anggota tim." }, { status: 400 });
  if (!(await setoranStarted(env, ownerId, shop.id))) return json({ error: "Mulai hitung setoran dulu." }, { status: 409 });
  const amount = shopMoney(raw.amount);
  if (!amount || amount < 1 || amount > 1e10) return json({ error: "Isi jumlah uangnya." }, { status: 400 });
  const kasih = raw.arah === "kasih";
  const mine = typeof raw.shop_account_id === "string" && raw.shop_account_id ? pickBookAccount(raw.shop_account_id, book) : null;
  if (raw.shop_account_id && !mine) return json({ error: "Kas yang dipilih tidak ada." }, { status: 400 });
  const theirs = staffKas(m, shop.id, book);
  const move = mine && theirs && mine.id !== theirs.id ? (kasih ? { from: mine.id, to: theirs.id } : { from: theirs.id, to: mine.id }) : null;
  const id = generateId();
  const key = `setor:${requestId}`;
  const conds: { sql: string; binds: unknown[] }[] = [];
  if (!kasih) conds.push({ sql: `${STAFF_HELD_SQL} >= ?`, binds: [ownerId, shop.id, m.id, ownerId, shop.id, m.id, amount] });
  if (move) conds.push(cashEnough(ownerId, move.from, amount));
  const r = await env.DB.batch([
    bookInsert(env, ownerId, shop.id, {
      id, key, type: "setor_tim", date: todayWIB(), amount, net: move ? amount : 0, accountId: move?.from ?? null, toAccountId: move?.to ?? null, category: kasih ? "kasih" : "terima", refId: m.id, party: m.name,
      note: `${kasih ? "Modal untuk" : "Setoran"} ${m.name}${shopText(raw.note, 80) ? ` · ${shopText(raw.note, 80)}` : ""}`,
    }, conds.length ? { sql: conds.map((c) => c.sql).join(" AND "), binds: conds.flatMap((c) => c.binds) } : undefined),
    ...(move ? [kasDelta(env, ownerId, move.from, -amount, id), kasDelta(env, ownerId, move.to, amount, id)] : []),
  ]);
  if (!r[0]?.meta.changes) {
    if (await env.DB.prepare("SELECT 1 FROM shop_entries WHERE owner_id = ? AND entry_key = ?").bind(ownerId, key).first()) return json({ error: "Sudah tercatat." }, { status: 409 });
    const held = await staffHeld(env, ownerId, shop.id, m.id);
    if (!kasih && held < amount) return json({ error: `Yang tercatat dipegang ${m.name} cuma ${rp(held)}.` }, { status: 409 });
    const k = await env.DB.prepare("SELECT name, balance FROM shop_accounts WHERE id = ? AND owner_id = ?").bind(move?.from ?? "", ownerId).first<{ name: string; balance: number }>();
    return json({ error: `Saldo ${k?.name ?? "kas"} cuma ${rp(Number(k?.balance) || 0)}. Kas tunai tidak bisa minus.`, code: KAS_KURANG }, { status: 409 });
  }
  await publishShopBook(env, ownerId, shop.id);
  return json({ ok: true, id }, { status: 201 });
}

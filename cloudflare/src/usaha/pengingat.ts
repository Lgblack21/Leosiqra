import { type Env } from "../dasar/env";
import { todayWIB } from "../dasar/umum";
import { formatRupiahForPush, sendWebPushToUser } from "../notifikasi/push";
import { shiftDateStr } from "../dasar/tanggal";

export const CRON_PER_USER_DEBTS = 20;

export const sendShopLoanDigest = async (env: Env) => {
  const today = todayWIB();
  type Row = { owner_id: string; shop_id: string; shop_name: string; installment: number; total: number; jatuh: number; hari_ini: number; paid: number };
  let rows: Row[];
  try {
    rows = (await env.DB.prepare(
      `SELECT l.owner_id, l.shop_id, s.name AS shop_name, l.installment, l.total,
              (SELECT COUNT(*) FROM json_each(l.due_dates_json) WHERE value <= ?) AS jatuh,
              (SELECT COUNT(*) FROM json_each(l.due_dates_json) WHERE value = ?) AS hari_ini,
              (SELECT COALESCE(SUM(a.amount), 0) FROM shop_entries a WHERE a.owner_id = l.owner_id AND a.ref_id = l.id AND a.type = 'angsuran') AS paid
         FROM shop_loans l JOIN shops s ON s.id = l.shop_id AND s.user_id = l.owner_id JOIN users u ON u.id = l.owner_id
        WHERE l.status = 'aktif' AND json_valid(l.due_dates_json)
          AND COALESCE(u.status, '') <> 'NONAKTIF'
          AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.prefs.notify.loans') END, 1) <> 0
          AND COALESCE(CASE WHEN json_valid(u.metadata_json) THEN json_extract(u.metadata_json, '$.loanDigestSent') END, '') <> ?
        LIMIT 20000`
    ).bind(today, today, today).all<Row>()).results ?? [];
  } catch (e) {
    if (e instanceof Error && /no such column|no such table/i.test(e.message)) return;
    throw e;
  }
  type Agg = { orang: number; total: number; nunggak: number; nunggakRp: number; jadwal: boolean; shops: Map<string, { name: string; total: number }> };
  const byOwner = new Map<string, Agg>();
  for (const r of rows) {
    const inst = Number(r.installment) || 0;
    const tagihan = Math.max(0, Math.min(Number(r.total) || 0, inst * (Number(r.jatuh) || 0)) - (Number(r.paid) || 0));
    if (tagihan <= 0) continue;
    const a = byOwner.get(r.owner_id) ?? { orang: 0, total: 0, nunggak: 0, nunggakRp: 0, jadwal: false, shops: new Map() };
    const hariIni = Number(r.hari_ini) > 0;
    const lama = Math.max(0, tagihan - (hariIni ? inst : 0));
    a.orang += 1;
    a.total += tagihan;
    if (lama > 0) {
      a.nunggak += 1;
      a.nunggakRp += lama;
    }
    if (hariIni) a.jadwal = true;
    const sh = a.shops.get(r.shop_id) ?? { name: r.shop_name, total: 0 };
    sh.total += tagihan;
    a.shops.set(r.shop_id, sh);
    byOwner.set(r.owner_id, a);
  }
  for (const [ownerId, a] of byOwner) {
    try {
      const claim = await env.DB.prepare(
        `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, '$.loanDigestSent', ?)
          WHERE id = ? AND COALESCE(CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.loanDigestSent') END, '') <> ?`
      ).bind(today, ownerId, today).run();
      if (!claim.meta.changes) continue;
      const top = [...a.shops.entries()].sort((x, y) => y[1].total - x[1].total)[0];
      const where = a.shops.size > 1 ? `${a.shops.size} usaha` : top[1].name;
      const title = a.jadwal
        ? `🤝 Tagihan hari ini: ${a.orang} peminjam · ${formatRupiahForPush(a.total)}`
        : `🤝 Tidak ada jadwal tagih hari ini · ${a.nunggak} tunggakan`;
      const body = a.jadwal
        ? `${a.nunggak ? `${a.nunggak} orang nunggak (${formatRupiahForPush(a.nunggakRp)}). ` : "Semua lancar. "}Buka Tagihan hari ini di ${where}.`
        : `Hari ini libur atau memang tidak ada jadwal. Tunggakan ${formatRupiahForPush(a.total)} masih bisa ditagih di ${where}.`;
      await sendWebPushToUser(env, ownerId, title, body, `/usahaku?id=${encodeURIComponent(top[0])}#tagihan`);
    } catch (error) {
      console.error(`Ringkasan tagihan pinjaman ${ownerId} gagal:`, error);
    }
  }
};

export const sendShopUtangReminders = async (env: Env) => {
  const today = todayWIB();
  const t3 = shiftDateStr(today, 3);
  const t1 = shiftDateStr(today, 1);
  let rows: { id: string; owner_id: string; shop_id: string; amount: number; buyer: string | null; due_date: string; reminded: string; paid: number }[];
  try {
    rows = (await env.DB.prepare(
      `SELECT * FROM (
         SELECT e.id, e.owner_id, e.shop_id, e.amount, e.buyer, e.due_date,
                COALESCE(CASE WHEN json_valid(e.payload_json) THEN json_extract(e.payload_json, '$.dueRemindedFor') END, '') AS reminded,
                COALESCE((SELECT SUM(u.amount) FROM shop_entries u WHERE u.owner_id = e.owner_id AND u.ref_id = e.id AND u.type = 'bayar_utang'), 0) AS paid,
                ROW_NUMBER() OVER (PARTITION BY e.owner_id ORDER BY e.due_date, e.id) AS rn
           FROM shop_entries e JOIN users us ON us.id = e.owner_id
          WHERE e.type = 'biaya' AND e.pay_method = 'tempo' AND e.status = 'menunggu' AND e.due_date IN (?, ?)
            AND COALESCE(us.status, '') <> 'NONAKTIF'
            AND COALESCE(CASE WHEN json_valid(us.metadata_json) THEN json_extract(us.metadata_json, '$.prefs.notify.bills') END, 1) <> 0
       ) WHERE rn <= ? LIMIT 2000`
    ).bind(t3, t1, CRON_PER_USER_DEBTS).all<{ id: string; owner_id: string; shop_id: string; amount: number; buyer: string | null; due_date: string; reminded: string; paid: number }>()).results ?? [];
  } catch (e) {
    if (e instanceof Error && /no such column|no such table/i.test(e.message)) return;
    throw e;
  }
  for (const r of rows) {
    try {
      const stage = r.due_date === t3 ? "h3" : r.due_date === t1 ? "h1" : null;
      if (!stage) continue;
      const marker = `${r.due_date}|${stage}`;
      if (r.reminded === marker) continue;
      const sisa = Math.max(0, (Number(r.amount) || 0) - (Number(r.paid) || 0));
      if (sisa <= 0) continue;
      const claim = await env.DB.prepare(
        `UPDATE shop_entries SET payload_json = json_set(CASE WHEN json_valid(payload_json) THEN payload_json ELSE '{}' END, '$.dueRemindedFor', ?)
          WHERE id = ? AND owner_id = ? AND COALESCE(CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.dueRemindedFor') END, '') <> ?`
      ).bind(marker, r.id, r.owner_id, marker).run();
      if (!claim.meta.changes) continue;
      const who = r.buyer?.trim() || "supplier";
      await sendWebPushToUser(
        env,
        r.owner_id,
        `🧾 Utang ke ${who} jatuh tempo ${stage === "h1" ? "besok" : "3 hari lagi"}`,
        `Sisa ${formatRupiahForPush(sisa)}, jatuh tempo ${r.due_date.split("-").reverse().slice(0, 2).join("/")}. Bayar & catat di Usahaku.`,
        `/usahaku?id=${encodeURIComponent(r.shop_id)}`
      );
    } catch (error) {
      console.error(`Pengingat utang supplier ${r.id} gagal:`, error);
    }
  }
};

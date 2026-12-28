import { BANK_EMAIL, bankDariAplikasi } from "../../../src/lib/bankEmail";

export type BarisInbox = { id: string; source: string; status: string; title: string | null; sender: string | null; suggestion_json: string | null; received_at: string | null; created_at: string; transaction_id: string | null };
type Usulan = { type?: unknown; amount?: unknown; category?: string | null; sub_category?: string | null; note?: string | null; account_id?: string | null; mungkin_transfer?: boolean };
type Isi = { r: BarisInbox; suggestion: Usulan | null; pada: number };

export const KOLOM_INBOX = "id, source, status, title, sender, suggestion_json, received_at, created_at, transaction_id";
const PASTI_MS = 15 * 60_000;
const MUNGKIN_MS = 3 * 3600_000;
const KATA_UMUM = new Set(
  "transfer pembayaran bayar pembelian belanja transaksi qris debit kredit kartu bank bca bri bni bsi btn mandiri tarik tunai top topup saldo uang dana masuk keluar dari kepada untuk merchant toko warung indonesia payment purchase".split(" "),
);

const buka = (baris: BarisInbox[]): Isi[] =>
  baris.map((r) => {
    let suggestion: Usulan | null = null;
    try {
      suggestion = r.suggestion_json ? JSON.parse(r.suggestion_json) : null;
    } catch {
      suggestion = null;
    }
    return { r, suggestion, pada: Date.parse(r.received_at ?? r.created_at) };
  });

const bank = ({ source, sender }: BarisInbox) =>
  source === "notif" ? bankDariAplikasi(sender ?? "") : source === "email" ? (BANK_EMAIL.find((b) => b.nama === sender)?.nama ?? null) : null;

const kataNama = (note: string | null | undefined) => (note ?? "").toLowerCase().split(/[^\p{L}\d]+/u).filter((k) => k.length > 2 && !KATA_UMUM.has(k));
const namaBerbeda = (a: Usulan, b: Usulan) => {
  const [x, y] = [kataNama(a.note), kataNama(b.note)];
  if (!x.length || !y.length || x.some((k) => y.includes(k))) return false;
  const [p, q] = [x.join(""), y.join("")];
  return !p.includes(q) && !q.includes(p);
};

const mirip = (a: Isi, b: Isi, jarak: number) =>
  a.r.source !== b.r.source && Boolean(a.suggestion && b.suggestion) && a.suggestion?.type === b.suggestion?.type && a.suggestion?.amount === b.suggestion?.amount && Math.abs(a.pada - b.pada) <= jarak;

const pasanganPasti = (semua: Isi[]) => {
  const calon = new Map<Isi, Isi[]>();
  for (const a of semua) {
    const bankA = bank(a.r);
    calon.set(a, bankA ? semua.filter((b) => mirip(a, b, PASTI_MS) && bank(b.r) === bankA && !namaBerbeda(a.suggestion!, b.suggestion!)) : []);
  }
  const pasangan = new Map<string, Isi>();
  for (const [a, daftar] of calon) if (daftar.length === 1 && calon.get(daftar[0])?.length === 1) pasangan.set(a.r.id, daftar[0]);
  return pasangan;
};

const lengkapi = (utama: Usulan, kedua: Usulan): Usulan => ({
  ...utama,
  note: utama.note || (kedua.note ?? null),
  ...(utama.category ? {} : { category: kedua.category ?? null, sub_category: kedua.sub_category ?? null }),
  ...(utama.account_id || !kedua.account_id ? {} : { account_id: kedua.account_id }),
  ...(utama.mungkin_transfer || kedua.mungkin_transfer ? { mungkin_transfer: true } : {}),
});

export const susunInbox = (baris: BarisInbox[]) => {
  const semua = buka(baris);
  const pasangan = pasanganPasti(semua);
  return semua.flatMap((x) => {
    const { r } = x;
    if (r.status !== "BARU") return [];
    const p = pasangan.get(r.id);
    const gabung = p?.r.status === "BARU" ? p : undefined;
    if (gabung && r.source === "notif") return [];
    const kembar = gabung ? undefined : semua.find((y) => y.r.status !== "DIABAIKAN" && mirip(x, y, MUNGKIN_MS));
    return [{
      id: r.id, source: r.source, title: r.title, sender: r.sender, receivedAt: r.received_at ?? r.created_at,
      suggestion: gabung ? lengkapi(x.suggestion!, gabung.suggestion!) : x.suggestion,
      kembar: kembar ? { source: kembar.r.source, tersimpan: kembar.r.status === "DISIMPAN" } : null,
      gabungan: gabung ? { id: gabung.r.id, source: gabung.r.source, sender: gabung.r.sender } : null,
    }];
  });
};

export const rapikanKembar = async (db: D1Database, userId: string, waktu: string[]): Promise<Set<string>> => {
  const beres = new Set<string>();
  const ms = waktu.map((w) => Date.parse(w)).filter(Number.isFinite);
  if (!ms.length) return beres;
  try {
    const batas = (n: number) => new Date(n).toISOString();
    const { results } = await db
      .prepare(`SELECT ${KOLOM_INBOX} FROM inbox_items WHERE user_id = ? AND status IN ('BARU', 'DISIMPAN', 'DIABAIKAN') AND received_at BETWEEN ? AND ?`)
      .bind(userId, batas(Math.min(...ms) - 2 * PASTI_MS), batas(Math.max(...ms) + 2 * PASTI_MS))
      .all<BarisInbox>();
    const semua = buka(results ?? []);
    const pasangan = pasanganPasti(semua);
    const terlambat: { id: string; tx: string }[] = [];
    for (const { r } of semua) {
      const p = pasangan.get(r.id)?.r;
      if (r.status !== "BARU" || !p) continue;
      if (p.status === "BARU") beres.add(r.id);
      else if (p.status === "DISIMPAN" && p.transaction_id) terlambat.push({ id: r.id, tx: p.transaction_id });
    }
    if (terlambat.length) {
      const { results: diserap } = await db
        .prepare(
          `UPDATE inbox_items SET status = 'DISIMPAN', decided_at = ?1,
                  transaction_id = (SELECT j.value ->> 'tx' FROM json_each(?2) j WHERE j.value ->> 'id' = inbox_items.id)
            WHERE user_id = ?3 AND status = 'BARU'
              AND id IN (SELECT j.value ->> 'id' FROM json_each(?2) j JOIN transactions t ON t.id = j.value ->> 'tx' AND t.user_id = ?3)
            RETURNING id`,
        )
        .bind(new Date().toISOString(), JSON.stringify(terlambat), userId)
        .all<{ id: string }>();
      for (const { id } of diserap ?? []) beres.add(id);
    }
  } catch (error) {
    console.error("Kotak Masuk, usulan kembar:", error instanceof Error ? error.message : error);
  }
  return beres;
};

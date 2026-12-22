import { cloudflareApi } from '../cloudflare-api';
import { notifyCollectionChanged } from '../cf-firestore';
import { formatIDR } from '../utils';

// Usahaku › tutup kasir, retur, arus kas, biaya rutin (Worker handleShopOps). Bukan untuk usaha pinjaman.

/** Hasil tutup kasir dalam kata-kata, dipakai pemilik & akun tim. */
export const teksSelisih = (diff: number) =>
  diff === 0 ? 'Uangnya pas' : `${diff < 0 ? 'Kurang' : 'Lebih'} ${formatIDR(Math.abs(diff))}`;

type Row = Record<string, unknown>;
const num = (v: unknown) => Number(v) || 0;
const str = (v: unknown) => (typeof v === 'string' && v ? v : null);
const changed = () => {
  notifyCollectionChanged('shop_book');
  notifyCollectionChanged('shops');
};

export type KasLaci = {
  id: string;
  name: string;
  /** Saldo tercatat, termasuk QRIS/transfer yang ikut masuk kas ini. */
  balance: number;
  /** Penjualan QRIS/transfer sejak tutup terakhir (uangnya tidak ada di laci). */
  nonTunai: number;
  lastAt: string | null;
  lastAmount: number | null;
};
export type TutupKasir = {
  id: string;
  date: string;
  createdAt: string;
  accountId: string;
  counted: number;
  expected: number;
  diff: number;
  nonTunai: number;
  jaga: string;
};
export type ReturInfo = {
  amount: number;
  returned: number;
  sisaBon: number;
  belumCair: boolean;
  items: { i: number; name: string; price: number; qty: number; left: number }[];
};
export type ArusRow = { month: string; type: string; cat: string; total: number };
export type BiayaRutin = {
  id: string;
  name: string;
  kind: string;
  amount: number;
  accountId: string | null;
  freq: 'bulanan' | 'mingguan';
  day: number;
  mode: 'otomatis' | 'ingatkan';
  nextDate: string;
};
export type BiayaRutinInput = Omit<BiayaRutin, 'id' | 'nextDate'>;

const rutinBody = (x: BiayaRutinInput) => ({
  name: x.name,
  kind: x.kind,
  amount: x.amount,
  shop_account_id: x.accountId,
  freq: x.freq,
  day: x.day,
  mode: x.mode,
});

export const shopOpsService = {
  async tutup(shopId: string): Promise<{ kas: KasLaci[]; history: TutupKasir[] }> {
    const r = await cloudflareApi<{ kas: Row[]; history: Row[] }>(`/api/member/shops/${shopId}/tutup`);
    return {
      kas: r.kas.map((k) => ({
        id: String(k.id),
        name: String(k.name),
        balance: num(k.balance),
        nonTunai: num(k.non_tunai),
        lastAt: str(k.last_at),
        lastAmount: k.last_amount === null ? null : num(k.last_amount),
      })),
      history: r.history.map((h) => ({
        id: String(h.id),
        date: String(h.date),
        createdAt: String(h.created_at),
        accountId: String(h.account_id),
        counted: num(h.amount),
        expected: num(h.expected),
        diff: num(h.net),
        nonTunai: num(h.non_tunai),
        jaga: str(h.jaga) ?? str(h.by_name) ?? 'Pemilik',
      })),
    };
  },
  async simpanTutup(
    shopId: string,
    input: { requestId: string; kas: KasLaci; counted: number; nonTunai: number; toAccountId: string | null; jaga: string },
  ) {
    const r = await cloudflareApi<{ diff: number }>(`/api/member/shops/${shopId}/tutup`, {
      method: 'POST',
      json: {
        request_id: input.requestId,
        shop_account_id: input.kas.id,
        balance: input.kas.balance,
        counted: input.counted,
        non_tunai: input.nonTunai,
        to_account_id: input.toAccountId,
        jaga: input.jaga,
      },
    });
    changed();
    return r;
  },
  async retur(shopId: string, saleId: string): Promise<ReturInfo> {
    const r = await cloudflareApi<Row>(`/api/member/shops/${shopId}/retur/${saleId}`);
    return {
      amount: num(r.amount),
      returned: num(r.returned),
      sisaBon: num(r.sisa_bon),
      belumCair: r.belum_cair === true,
      items: ((r.items as Row[]) ?? []).map((x) => ({ i: num(x.i), name: String(x.name), price: num(x.price), qty: num(x.qty), left: num(x.left) })),
    };
  },
  async simpanRetur(
    shopId: string,
    saleId: string,
    input: { requestId: string; amount: number; items: { i: number; qty: number }[]; restock: boolean; accountId: string; date: string; note: string },
  ) {
    const r = await cloudflareApi<{ cash: number; potong_bon: number; stok: number }>(`/api/member/shops/${shopId}/retur/${saleId}`, {
      method: 'POST',
      json: {
        request_id: input.requestId,
        amount: input.amount,
        items: input.items,
        restock: input.restock,
        shop_account_id: input.accountId,
        date: input.date,
        note: input.note,
      },
    });
    changed();
    notifyCollectionChanged('shop_stock');
    return { cash: num(r.cash), potongBon: num(r.potong_bon), stok: num(r.stok) };
  },
  async arus(shopId: string): Promise<{ saldo: number; today: string; rows: ArusRow[] }> {
    const r = await cloudflareApi<{ saldo: number; today: string; rows: Row[] }>(`/api/member/shops/${shopId}/arus`);
    return {
      saldo: num(r.saldo),
      today: r.today,
      rows: r.rows.map((x) => ({ month: String(x.m), type: String(x.type), cat: String(x.cat ?? ''), total: num(x.total) })),
    };
  },
  async rutin(shopId: string): Promise<{ ready: boolean; today: string; items: BiayaRutin[] }> {
    const r = await cloudflareApi<{ ready: boolean; today: string; items: Row[] }>(`/api/member/shops/${shopId}/rutin`);
    return {
      ready: r.ready,
      today: r.today,
      items: r.items.map((x) => ({
        id: String(x.id),
        name: String(x.name),
        kind: String(x.kind),
        amount: num(x.amount),
        accountId: str(x.account_id),
        freq: x.freq === 'mingguan' ? 'mingguan' : 'bulanan',
        day: num(x.day),
        mode: x.mode === 'otomatis' ? 'otomatis' : 'ingatkan',
        nextDate: String(x.next_date),
      })),
    };
  },
  async tambahRutin(shopId: string, requestId: string, input: BiayaRutinInput) {
    await cloudflareApi(`/api/member/shops/${shopId}/rutin`, { method: 'POST', json: { request_id: requestId, ...rutinBody(input) } });
    changed();
  },
  async ubahRutin(shopId: string, id: string, input: BiayaRutinInput) {
    await cloudflareApi(`/api/member/shops/${shopId}/rutin/${id}`, { method: 'PUT', json: rutinBody(input) });
    changed();
  },
  async hapusRutin(shopId: string, id: string) {
    await cloudflareApi(`/api/member/shops/${shopId}/rutin/${id}`, { method: 'DELETE' });
    changed();
  },
  /** `due` = jatuh tempo yang dilihat di layar; server menolak kalau sudah dicatat dari tempat lain. */
  async catatRutin(shopId: string, id: string, input: { due: string; amount: number; accountId: string; date: string }) {
    await cloudflareApi(`/api/member/shops/${shopId}/rutin/${id}/catat`, {
      method: 'POST',
      json: { due: input.due, amount: input.amount, shop_account_id: input.accountId, date: input.date },
    });
    changed();
  },
  async lewatiRutin(shopId: string, id: string, due: string) {
    await cloudflareApi(`/api/member/shops/${shopId}/rutin/${id}/lewati`, { method: 'POST', json: { due } });
    changed();
  },
};

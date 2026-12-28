import { dueFromPayload, type DebtDue } from '@/lib/debtDue';
import { cloudflareApi } from '../cloudflare-api';
import { notifyCollectionChanged } from '../cf-firestore';
import { peekLast, rememberLast } from '../lastData';
import { batalkanAntrean, cekMasihAntre, kirimCatatan } from '../offline/antrean';

export type TransactionType = 'pemasukan' | 'pengeluaran' | 'transfer' | 'topup' | 'debt' | 'investasi' | 'tabungan';

export interface Transaction {
  id?: string;
  userId: string;
  type: TransactionType;
  amount: number;
  amountIDR?: number;
  category: string;
  subCategory?: string;
  currency?: string;
  accountId: string;
  targetAccountId?: string; // Untuk transfer/topup
  lenderName?: string;
  totalDebt?: number;
  installmentTenor?: number;
  monthlyInterest?: number;
  totalInterest?: number;
  date: Date;
  displayDate?: string;
  note?: string;
  status: 'PENDING' | 'VERIFIED' | 'FAILED';
  paymentStatus?: 'lunas' | 'belum';
  relatedId?: string; // ID of the related entity (e.g., investmentId)
  relatedType?: 'investasi' | 'tabungan' | 'debt' | 'item' | 'shop' | 'import';
  // Hutang/piutang: saldo rekening langsung ikut berubah saat dicatat (server).
  applyBalance?: boolean;
  // Label bebas di luar kategori (payload_json.tags di server).
  tags?: string[];
  // Sudah dicek user di "Cek hari" Laporan (payload_json.reviewed). Bukan data uang.
  reviewed?: boolean;
  // Hutang/piutang: jatuh tempo opsional (payload_json.due). null saat update = hapus.
  due?: DebtDue | null;
  createdAt: Date;
}

const reviewedFromPayload = (raw: unknown): boolean => typeof raw === 'string' && /"reviewed"\s*:\s*true/.test(raw);

const tagsFromPayload = (raw: unknown): string[] | undefined => {
  if (typeof raw !== 'string' || !raw.includes('"tags"')) return undefined;
  try {
    const t = (JSON.parse(raw) as { tags?: unknown }).tags;
    return Array.isArray(t) ? t.filter((x): x is string => typeof x === 'string') : undefined;
  } catch {
    return undefined;
  }
};

export const transactionService = {
  // bolehAntre: simpan di HP kalau tidak ada internet (PWA/APK). Hanya untuk catatan yang selesai dalam SATU
  // permintaan ini; alur yang masih mengubah saldo/total lewat permintaan lain tidak boleh, bisa setengah jadi.
  async createTransaction(data: Omit<Transaction, 'id' | 'createdAt'>, opsi: { bolehAntre?: boolean } = {}) {
    const json = {
      type: data.type,
      amount: Number(data.amount) || 0,
      // amountIDR gagal dihitung klien → biarkan kosong supaya backend konversi
      // sendiri (fetchIdrConversionRate). Jangan isi `data.amount` mentah: backend
      // akan menganggapnya IDR final dan tidak pernah mengoreksinya.
      ...(typeof data.amountIDR === 'number' && Number.isFinite(data.amountIDR) ? { amount_idr: data.amountIDR } : {}),
      category: data.category,
      sub_category: data.subCategory,
      currency: data.currency || 'IDR',
      account_id: data.accountId,
      target_account_id: data.targetAccountId,
      lender_name: data.lenderName,
      total_debt: typeof data.totalDebt === 'number' ? data.totalDebt : undefined,
      installment_tenor: typeof data.installmentTenor === 'number' ? data.installmentTenor : undefined,
      monthly_interest: typeof data.monthlyInterest === 'number' ? data.monthlyInterest : undefined,
      total_interest: typeof data.totalInterest === 'number' ? data.totalInterest : undefined,
      payment_status: data.paymentStatus,
      related_id: data.relatedId,
      related_type: data.relatedType,
      date: data.date.toISOString(),
      display_date: data.displayDate || data.date.toISOString(),
      note: data.note || null,
      status: data.status,
      ...(data.applyBalance ? { apply_balance: true } : {}),
      ...(data.tags?.length ? { tags: data.tags } : {}),
      ...(data.type === 'debt' && data.due ? { due: data.due } : {}),
    };
    const result = opsi.bolehAntre
      ? await kirimCatatan({ jenis: 'transaksi', path: '/api/member/transactions', json })
      : await cloudflareApi<{ id: string }>('/api/member/transactions', { method: 'POST', json });
    notifyCollectionChanged('transactions');
    if (data.applyBalance) notifyCollectionChanged('accounts');
    return result.id;
  },

  async getUserTransactions(_userId: string) {
    void _userId;
    // limit tinggi agar laporan bulanan/tahunan tidak kehilangan transaksi lama.
    const result = await cloudflareApi<{ items: Record<string, unknown>[] }>('/api/member/transactions?limit=2000');
    const items = result.items.map((data) => {
      return {
        ...data,
        id: String(data.id ?? ''),
        userId: String(data.user_id ?? ''),
        type: String(data.type ?? 'pengeluaran') as Transaction['type'],
        amount: Number(data.amount) || 0,
        amountIDR: Number(data.amount_idr) || Number(data.amount) || 0,
        category: String(data.category ?? ''),
        subCategory: (data.sub_category as string | undefined) ?? undefined,
        accountId: (data.account_id as string | undefined) ?? '',
        targetAccountId: (data.target_account_id as string | undefined) ?? undefined,
        lenderName: (data.lender_name as string | undefined) ?? undefined,
        totalDebt: typeof data.total_debt === 'number' ? data.total_debt : Number(data.total_debt) || 0,
        installmentTenor:
          typeof data.installment_tenor === 'number' ? data.installment_tenor : Number(data.installment_tenor) || 0,
        monthlyInterest:
          typeof data.monthly_interest === 'number' ? data.monthly_interest : Number(data.monthly_interest) || 0,
        totalInterest: typeof data.total_interest === 'number' ? data.total_interest : Number(data.total_interest) || 0,
        status: (data.status as Transaction['status']) ?? 'VERIFIED',
        paymentStatus: (data.payment_status as 'lunas' | 'belum' | undefined) ?? undefined,
        displayDate: (data.display_date as string | undefined) ?? undefined,
        relatedId: (data.related_id as string | undefined) ?? undefined,
        relatedType: (data.related_type as 'investasi' | 'tabungan' | 'debt' | undefined) ?? undefined,
        note: (data.note as string | undefined) ?? undefined,
        tags: tagsFromPayload(data.payload_json),
        reviewed: reviewedFromPayload(data.payload_json),
        due: dueFromPayload(data.payload_json),
        currency: (data.currency as string | undefined) ?? 'IDR',
        date: data.date ? new Date(String(data.date)) : new Date(),
        createdAt: data.created_at ? new Date(String(data.created_at)) : new Date(),
      } as Transaction;
    });
    return rememberLast('transactions', items);
  },

  /** Daftar transaksi dari fetch terakhir sesi ini (untuk isi awal layar HP), atau undefined. */
  cachedUserTransactions() {
    return peekLast<Transaction[]>('transactions');
  },

  async getTransactionsByType(userId: string, type: string) {
    const items = await this.getUserTransactions(userId);
    return items.filter((item) => item.type === type);
  },

  async updateTransaction(id: string, data: Partial<Omit<Transaction, 'id' | 'createdAt'>>) {
    if (await cekMasihAntre(id))
      throw new Error('Catatan ini belum terkirim ke server. Ubah lagi setelah internet tersambung.');
    await cloudflareApi(`/api/member/transactions/${id}`, {
      method: 'PUT',
      json: {
        ...(data.type ? { type: data.type } : {}),
        ...(typeof data.amount === 'number' ? { amount: data.amount } : {}),
        ...(typeof data.amountIDR === 'number' ? { amount_idr: data.amountIDR } : {}),
        ...(data.category ? { category: data.category } : {}),
        ...(data.subCategory ? { sub_category: data.subCategory } : {}),
        ...(data.currency ? { currency: data.currency } : {}),
        ...(data.accountId ? { account_id: data.accountId } : {}),
        ...(data.targetAccountId ? { target_account_id: data.targetAccountId } : {}),
        ...(data.lenderName !== undefined ? { lender_name: data.lenderName } : {}),
        ...(typeof data.totalDebt === 'number' ? { total_debt: data.totalDebt } : {}),
        ...(typeof data.installmentTenor === 'number' ? { installment_tenor: data.installmentTenor } : {}),
        ...(typeof data.monthlyInterest === 'number' ? { monthly_interest: data.monthlyInterest } : {}),
        ...(typeof data.totalInterest === 'number' ? { total_interest: data.totalInterest } : {}),
        ...(data.paymentStatus ? { payment_status: data.paymentStatus } : {}),
        ...(data.status ? { status: data.status } : {}),
        ...(data.date ? { date: data.date.toISOString() } : {}),
        ...(data.displayDate ? { display_date: data.displayDate } : {}),
        ...(data.note !== undefined ? { note: data.note } : {}),
        ...(data.tags !== undefined ? { tags: data.tags } : {}),
        ...(data.reviewed !== undefined ? { reviewed: data.reviewed } : {}),
        ...(data.due !== undefined ? { due: data.due } : {}),
      },
    });
    notifyCollectionChanged('transactions');
  },

  // Hapus + balikkan efek saldo rekening & total member dikerjakan backend
  // dalam SATU batch D1 (atomik, aman kalau request terkirim dua kali), dan
  // untuk transfer antar rekening sendiri sisi pasangannya ("Masuk"/"Keluar")
  // ikut dihapus & dibalikkan. Flag ?reverse=1 wajib — tanpa itu backend
  // memakai perilaku lama (hapus saja) demi client versi lama yang masih
  // membalikkan saldo sendiri. Lihat handleDeleteTransaction di worker.
  async deleteTransaction(tx: Transaction) {
    if (tx.id && (await batalkanAntrean(tx.id))) {
      notifyCollectionChanged('accounts');
      notifyCollectionChanged('transactions');
      return [];
    }
    const result = await cloudflareApi<{ ok: boolean; deletedIds?: string[] }>(
      `/api/member/transactions/${tx.id}?reverse=1`,
      { method: 'DELETE' },
    );
    notifyCollectionChanged('accounts');
    notifyCollectionChanged('transactions');
    return result.deletedIds ?? [];
  },
};

type AddTransactionInput = {
  type?: string;
  amount?: number;
  actual?: number;
  amountIDR?: number;
  userId?: string;
  category?: string;
  accountId?: string;
  date?: Date;
  currency?: string;
  subCategory?: string;
  targetAccountId?: string;
  displayDate?: string;
  note?: string;
  item?: string;
  status?: string;
  [key: string]: unknown;
};

export const addTransaction = (data: AddTransactionInput) => {
  const normalizedType = data.type === 'pemasukkan' ? 'pemasukan' : data.type;
  const normalizedStatus: Transaction['status'] =
    data.status === 'PENDING' || data.status === 'FAILED' || data.status === 'VERIFIED' ? data.status : 'VERIFIED';
  const mappedData: Omit<Transaction, 'id' | 'createdAt'> = {
    ...data,
    userId: data.userId || '',
    type: (normalizedType as Transaction['type']) || 'pengeluaran',
    amount: data.amount || data.actual || 0,
    // Jangan paksa fallback ke amount mentah kalau amountIDR memang belum
    // berhasil dihitung (undefined) — biarkan backend yang menghitung ulang
    // lewat kurs server-side (lihat resolveIdrAmount/insertTransactionRecord).
    amountIDR: typeof data.amountIDR === 'number' ? data.amountIDR : undefined,
    category: data.category || 'Umum',
    accountId: data.accountId || 'General',
    date: data.date || new Date(),
    currency: data.currency || 'IDR',
    subCategory: data.subCategory,
    targetAccountId: data.targetAccountId,
    displayDate: data.displayDate,
    note: data.note || data.item || '',
    status: normalizedStatus,
  };
  return transactionService.createTransaction(mappedData);
};

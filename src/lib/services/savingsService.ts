import { collection, getDocs, query, orderBy, notifyCollectionChanged } from '@/lib/cf-firestore';
import { db } from '../cf-client';
import { cloudflareApi } from '../cloudflare-api';

export interface Saving {
  id?: string;
  userId: string;
  description: string;
  amount: number;
  amountIDR?: number;
  currency: string;
  category: string;
  subCategory?: string;
  fromAccount: string;
  toGoal: string;
  transactionType?: 'Setoran' | 'Penarikan';
  date: Date;
  displayDate?: string;
  createdAt: Date;
}

const COLLECTION_NAME = 'savings';

export const savingsService = {
  async createSaving(data: Omit<Saving, 'id' | 'createdAt' | 'userId'> & { userId?: string }) {
    const { amountIDR } = data;
    const result = await cloudflareApi<{ id: string }>('/api/member/savings', {
      method: 'POST',
      json: {
        description: data.description,
        amount: data.amount,
        ...(typeof amountIDR === 'number' && Number.isFinite(amountIDR) ? { amount_idr: amountIDR } : {}),
        currency: data.currency,
        category: data.category,
        sub_category: data.subCategory ?? null,
        from_account: data.fromAccount,
        to_goal: data.toGoal,
        transaction_type: data.transactionType ?? 'Setoran',
        date: data.date.toISOString(),
        display_date: data.displayDate,
        apply_balance: true,
      },
    });
    notifyCollectionChanged('savings');
    notifyCollectionChanged('accounts');
    return result.id;
  },

  async getUserSavings(_userId: string) {
    void _userId;
    const q = query(collection(db, COLLECTION_NAME), orderBy('date', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((doc) => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        date: data.date?.toDate?.() ?? new Date(),
        createdAt: data.createdAt?.toDate?.() ?? new Date(),
      } as Saving;
    });
  },

  async deleteSaving(saving: Saving) {
    if (!saving.id) return;
    await cloudflareApi(`/api/member/savings/${saving.id}?reverse=1`, { method: 'DELETE' });
    notifyCollectionChanged('savings');
    notifyCollectionChanged('accounts');
  },
};

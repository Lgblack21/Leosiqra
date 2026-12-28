import { cloudflareApi } from '../cloudflare-api';
import { notifyCollectionChanged } from '../cf-firestore';
import { attachmentService } from './attachmentService';
import { accountService } from './accountService';
import { batalkanAntrean, kirimCatatan, kirimSusulan } from '../offline/antrean';

export const quickTxService = {
  async create(input: {
    type: 'pengeluaran' | 'pemasukan';
    amount: number;
    accountId: string;
    category: string;
    subCategory?: string;
    note?: string;
    date?: string;
    attachmentId?: string;
    tags?: string[];
  }) {
    const { id, jawaban } = await kirimCatatan<{ ok: boolean; id: string; matchedAccount?: string; currency?: string }>(
      {
        jenis: 'cepat',
        path: '/api/member/quick-transaction',
        json: {
          type: input.type,
          amount: input.amount,
          account_id: input.accountId,
          category: input.category.trim(),
          sub_category: input.subCategory?.trim() ?? '',
          note: input.note?.trim() ?? '',
          ...(input.date ? { date: input.date } : {}),
        },
      },
    );
    const rekening = accountService.cachedUserAccounts()?.find((a) => a.id === input.accountId);
    const res = {
      ok: true,
      id,
      matchedAccount: jawaban?.matchedAccount ?? rekening?.name ?? 'Rekening',
      currency: jawaban?.currency ?? rekening?.currency ?? 'IDR',
    };
    await attachmentService.link(input.attachmentId, res.id);
    if (input.tags?.length) {
      await kirimSusulan(res.id, `/api/member/transactions/${res.id}`, 'PUT', { tags: input.tags }).catch((e) =>
        console.warn('Tag gagal disimpan:', e),
      );
    }
    notifyCollectionChanged('transactions');
    notifyCollectionChanged('accounts');
    return res;
  },

  async undo(id: string) {
    if (!(await batalkanAntrean(id))) {
      await cloudflareApi(`/api/member/transactions/${id}?reverse=1`, { method: 'DELETE' });
    }
    notifyCollectionChanged('transactions');
    notifyCollectionChanged('accounts');
  },
};

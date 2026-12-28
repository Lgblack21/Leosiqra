import { kirimCatatan } from '../offline/antrean';
import { notifyCollectionChanged } from '../cf-firestore';

export const EXTERNAL_WALLET_ID = 'Wallet';

export const transferService = {
  async createTransfer(input: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    note?: string;
    date?: string;
    kind?: 'transfer' | 'topup';
  }) {
    const { id } = await kirimCatatan({
      jenis: 'transfer',
      path: '/api/member/transfer',
      json: {
        from_account_id: input.fromAccountId,
        to_account_id: input.toAccountId,
        amount: input.amount,
        note: input.note ?? '',
        ...(input.date ? { date: input.date } : {}),
        ...(input.kind ? { kind: input.kind } : {}),
      },
    });
    notifyCollectionChanged('transactions');
    notifyCollectionChanged('accounts');
    return { id };
  },
};

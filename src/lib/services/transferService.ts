import { kirimCatatan } from '../offline/antrean';
import { notifyCollectionChanged } from '../cf-firestore';

// Transfer / top up lewat endpoint server (POST /api/member/transfer): dua sisi
// transaksi + saldo kedua rekening disimpan dalam satu batch atomik, konversi
// kurs dikerjakan server. toAccountId "Wallet" = e-wallet luar yang tidak dilacak.
export const EXTERNAL_WALLET_ID = 'Wallet';

export const transferService = {
  async createTransfer(input: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    note?: string;
    date?: string; // YYYY-MM-DD, default hari ini (WIB) di server
    kind?: 'transfer' | 'topup';
  }) {
    // Tanpa internet (PWA/APK) transfer disimpan di HP dan terkirim sendiri saat online.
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

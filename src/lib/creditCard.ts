import type { Account } from '@/lib/services/accountService';
import type { Transaction } from '@/lib/services/transactionService';
import { computeCardCycle, type CardCycle, type CardFlow } from '@/lib/creditCycle';
import { toLocalDateString } from '@/lib/utils';

export const isCreditAccountType = (type: string | undefined) => type === 'Credit Card' || type === 'kartu';

export const CARD_NETWORK_OPTIONS = [
  { key: 'visa', label: 'Visa' },
  { key: 'mastercard', label: 'Mastercard' },
  { key: 'jcb', label: 'JCB' },
  { key: 'amex', label: 'Amex' },
  { key: 'gpn', label: 'GPN' },
] as const;

export interface CreditUsage {
  limit: number;
  used: number;
  remaining: number;
}

export const computeCreditUsage = (account: Account, transactions?: Transaction[]): CreditUsage => {
  void transactions;
  const limit = account.creditLimit || 0;
  const used = Math.max(0, -(Number(account.balance) || 0));
  return { limit, used, remaining: limit - used };
};

export const creditBalanceFromUsed = (used: number) => -Math.max(0, used || 0);

export const cardFlowsFromTransactions = (accountId: string, transactions: Transaction[]): CardFlow[] =>
  transactions
    .filter((t) => t.accountId === accountId && t.type !== 'debt')
    .map((t) => {
      const amount = Number(t.amount) || 0;
      const date = t.date instanceof Date ? toLocalDateString(t.date) : String(t.date).slice(0, 10);
      const isIncoming =
        t.type === 'pemasukan' ||
        ((t.type === 'transfer' || t.type === 'topup') && Boolean(t.subCategory?.includes('Masuk')));
      return { date, delta: isIncoming ? -amount : amount };
    });

export const getCardCycle = (
  account: Account,
  transactions: Transaction[],
  today: string = toLocalDateString(),
): CardCycle | null =>
  account.id
    ? computeCardCycle(
        computeCreditUsage(account).used,
        cardFlowsFromTransactions(account.id, transactions),
        account,
        today,
      )
    : null;

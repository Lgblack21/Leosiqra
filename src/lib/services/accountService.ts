import { cloudflareApi } from '../cloudflare-api';
import { notifyCollectionChanged } from '../cf-firestore';
import { peekLast, rememberLast } from '../lastData';

export interface Account {
  id?: string;
  userId: string;
  name: string;
  type: 'Bank Account' | 'E-Wallet' | 'Cash' | 'Investment Account' | 'Credit Card' | string;
  currency: string;
  balance: number;
  initialBalance: number;
  baseValue?: number;
  creditLimit?: number;
  logoUrl?: string;
  logoLabel?: string;
  cardColor?: string;
  statementDay?: number;
  dueDay?: number;
  minPaymentPercent?: number;
  minPaymentAmount?: number;
  cardLast4?: string;
  cardNetwork?: string;
  reminderDays?: number;
  purpose?: 'belanja' | 'nabung';
  sortOrder?: number;
  createdAt: Date;
}

export interface AccountPayloadFields {
  cardColor?: string;
  cardLast4?: string;
  cardNetwork?: string;
  reminderDays?: number;
  purpose?: 'belanja' | 'nabung';
  creditLimit: number;
  statementDay?: number;
  dueDay?: number;
  minPaymentPercent?: number;
  minPaymentAmount?: number;
}

export const parseAccountPayload = (payloadJson: unknown): AccountPayloadFields => {
  if (typeof payloadJson !== 'string' || !payloadJson) return { creditLimit: 0 };
  try {
    const p = JSON.parse(payloadJson) as Record<string, unknown>;
    const num = (v: unknown) =>
      v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? undefined : Number(v);
    return {
      cardColor: typeof p.cardColor === 'string' ? p.cardColor : undefined,
      cardLast4: typeof p.cardLast4 === 'string' ? p.cardLast4 : undefined,
      cardNetwork: typeof p.cardNetwork === 'string' ? p.cardNetwork : undefined,
      reminderDays: num(p.reminderDays),
      purpose: p.purpose === 'belanja' || p.purpose === 'nabung' ? p.purpose : undefined,
      creditLimit: Number(p.creditLimit) || 0,
      statementDay: num(p.statementDay),
      dueDay: num(p.dueDay),
      minPaymentPercent: num(p.minPaymentPercent),
      minPaymentAmount: num(p.minPaymentAmount),
    };
  } catch {
    return { creditLimit: 0 };
  }
};

const cycleFieldsForApi = (data: Partial<Account>) => ({
  ...('cardLast4' in data ? { card_last4: data.cardLast4 || null } : {}),
  ...('cardNetwork' in data ? { card_network: data.cardNetwork || null } : {}),
  ...('reminderDays' in data ? { reminder_days: data.reminderDays ?? null } : {}),
  ...('purpose' in data ? { purpose: data.purpose || null } : {}),
  ...('statementDay' in data ? { statement_day: data.statementDay ?? null } : {}),
  ...('dueDay' in data ? { due_day: data.dueDay ?? null } : {}),
  ...('minPaymentPercent' in data ? { min_payment_percent: data.minPaymentPercent ?? null } : {}),
  ...('minPaymentAmount' in data ? { min_payment_amount: data.minPaymentAmount ?? null } : {}),
});

export const accountService = {
  async createAccount(data: Omit<Account, 'id' | 'createdAt'>) {
    const result = await cloudflareApi<{ id: string }>('/api/member/accounts', {
      method: 'POST',
      json: {
        name: data.name,
        type: data.type,
        currency: data.currency,
        balance: Number(data.balance) || 0,
        initial_balance: Number(data.initialBalance) || 0,
        base_value: Number(data.baseValue) || 0,
        credit_limit: Number(data.creditLimit) || 0,
        logo_url: data.logoUrl || null,
        logo_label: data.logoLabel || null,
        ...(data.cardColor ? { card_color: data.cardColor } : {}),
        ...cycleFieldsForApi(data),
      },
    });
    notifyCollectionChanged('accounts');
    return result.id;
  },

  async getUserAccounts(_userId: string) {
    void _userId;
    const result = await cloudflareApi<{ items: Record<string, unknown>[] }>('/api/member/accounts');
    const items = result.items.map((data) => {
      const extra = parseAccountPayload(data.payload_json);
      return {
        ...data,
        id: String(data.id ?? ''),
        userId: String(data.user_id ?? ''),
        initialBalance: Number(data.initial_balance) || 0,
        baseValue: Number(data.base_value) || 0,
        ...extra,
        logoUrl: (data.logo_url as string | undefined) ?? undefined,
        logoLabel: (data.logo_label as string | undefined) ?? undefined,
        sortOrder: Number(data.sort_order) || 0,
        createdAt: data.created_at ? new Date(String(data.created_at)) : new Date(),
      } as Account;
    });
    return rememberLast('accounts', items);
  },

  cachedUserAccounts() {
    return peekLast<Account[]>('accounts');
  },

  async updateAccount(id: string, data: Partial<Omit<Account, 'id' | 'createdAt'>>) {
    await cloudflareApi(`/api/member/accounts/${id}`, {
      method: 'PUT',
      json: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.type ? { type: data.type } : {}),
        ...(data.currency ? { currency: data.currency } : {}),
        ...(typeof data.balance === 'number' ? { balance: data.balance } : {}),
        ...(typeof data.initialBalance === 'number' ? { initial_balance: data.initialBalance } : {}),
        ...(typeof data.baseValue === 'number' ? { base_value: data.baseValue } : {}),
        ...(typeof data.creditLimit === 'number' ? { credit_limit: data.creditLimit } : {}),
        ...(data.logoUrl !== undefined ? { logo_url: data.logoUrl } : {}),
        ...(data.logoLabel !== undefined ? { logo_label: data.logoLabel } : {}),
        ...(data.cardColor !== undefined ? { card_color: data.cardColor } : {}),
        ...cycleFieldsForApi(data),
      },
    });
    notifyCollectionChanged('accounts');
  },

  async payCreditCard(cardId: string, data: { fromAccountId: string; amount: number; date: string; ref: string }) {
    const result = await cloudflareApi<{ ok: boolean; duplicate?: boolean }>(`/api/member/accounts/${cardId}/pay`, {
      method: 'POST',
      json: { from_account_id: data.fromAccountId, amount: data.amount, date: data.date, ref: data.ref },
    });
    notifyCollectionChanged('accounts');
    notifyCollectionChanged('transactions');
    return result;
  },

  async scanCard(imageBase64: string) {
    return cloudflareApi<{ ok: boolean; bank: string | null; network: string | null; last4: string | null }>(
      '/api/member/cards/scan',
      {
        method: 'POST',
        json: { imageBase64 },
      },
    );
  },

  async deleteAccount(id: string) {
    await cloudflareApi(`/api/member/accounts/${id}`, { method: 'DELETE' });
    notifyCollectionChanged('accounts');
  },

  async updateAccountBalance(id: string, amountChange: number) {
    await cloudflareApi(`/api/member/accounts/${id}/balance`, {
      method: 'POST',
      json: {
        delta: amountChange,
      },
    });
    notifyCollectionChanged('accounts');
  },

  async adjustToActual(id: string, input: { actual: number; expected: number; note?: string; requestId: string; daily?: boolean }) {
    const r = await cloudflareApi<{ ok: boolean; delta?: number; duplicate?: boolean; days?: number; from?: string; to?: string }>(`/api/member/accounts/${id}/adjust`, {
      method: 'POST',
      json: { actual: input.actual, expected: input.expected, note: input.note ?? '', request_id: input.requestId, ...(input.daily ? { daily: true } : {}) },
    });
    notifyCollectionChanged('accounts');
    notifyCollectionChanged('transactions');
    return r;
  },

  async reorderAccounts(ids: string[]) {
    await cloudflareApi('/api/member/accounts/reorder', {
      method: 'PUT',
      json: { ids },
    });
    notifyCollectionChanged('accounts');
  },
};

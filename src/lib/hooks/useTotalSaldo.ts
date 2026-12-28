import { useEffect, useState } from 'react';
import type { Account } from '@/lib/services/accountService';
import { exchangeRateService, type ExchangeRates } from '@/lib/services/exchangeRateService';

export function useTotalSaldo(accounts: Account[]) {
  const [rates, setRates] = useState<ExchangeRates>({});
  useEffect(() => {
    exchangeRateService
      .getLatestRates()
      .then(setRates)
      .catch(() => {});
  }, []);
  return accounts.reduce(
    (sum, acc) => sum + exchangeRateService.convert(acc.balance, acc.currency || 'IDR', 'IDR', rates),
    0,
  );
}

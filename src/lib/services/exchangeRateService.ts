const BASE_URL = 'https://open.er-api.com/v6/latest';

export interface ExchangeRates {
  [currencyCode: string]: number;
}

interface CacheData {
  rates: ExchangeRates;
  timestamp: number;
}

let ratesCache: CacheData | null = null;
const CACHE_DURATION = 15 * 60 * 1000;

export const exchangeRateService = {
  getLatestRates: async (base = 'USD'): Promise<ExchangeRates> => {
    if (ratesCache && Date.now() - ratesCache.timestamp < CACHE_DURATION) {
      return ratesCache.rates;
    }

    try {
      const response = await fetch(`${BASE_URL}/${base}`);
      if (!response.ok) throw new Error('Failed to fetch exchange rates');

      const data = await response.json();
      const rates = data.rates;

      ratesCache = {
        rates,
        timestamp: Date.now(),
      };

      return rates;
    } catch (error) {
      console.error('Error fetching rates:', error);
      return ratesCache?.rates || {};
    }
  },

  convert: (amount: number, from: string, to: string, rates: ExchangeRates): number => {
    if (from === to) return amount;
    if (!rates[from] || !rates[to]) return amount;

    const amountInUSD = amount / rates[from];
    const convertedAmount = amountInUSD * rates[to];

    return convertedAmount;
  },

  convertToIDR: async (amount: number, from: string): Promise<number> => {
    if (from === 'IDR') return amount;

    const rates = await exchangeRateService.getLatestRates();
    return exchangeRateService.convert(amount, from, 'IDR', rates);
  },
};

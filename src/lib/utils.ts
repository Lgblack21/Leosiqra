import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { WORLD_CURRENCIES } from '@/lib/data/worldCurrencies';

const isPx = (v: string) => /^\d+(\.\d+)?$/.test(v);
const twMerge = extendTailwindMerge({
  extend: {
    theme: { text: ['label', 'caption'], radius: ['card', 'control'] },
    classGroups: { 'font-size': [{ fs: [isPx] }, { fsh: [isPx] }] },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatCurrency = (val: number, currency: string = 'IDR') => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: 0,
  }).format(val);
};

export const formatIDR = (num: number): string => {
  if (!Number.isFinite(num)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
};

export const formatShortIDR = (n: number): string => {
  if (!Number.isFinite(n)) return 'Rp 0';
  if (Math.abs(n) >= 1e6) return `Rp${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`;
  if (Math.abs(n) >= 1e3) return `Rp${Math.round(n / 1e3)} rb`;
  return formatIDR(n);
};

export const formatMoney = (amount: number, currency: string = 'IDR'): string => {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: currency || 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `${currency || ''} ${safe.toLocaleString('id-ID')}`.trim();
  }
};

export const getCurrencySymbol = (code: string): string => {
  return WORLD_CURRENCIES.find((c) => c.code === code)?.symbol || code || 'Rp';
};

export const isIncomingTransaction = (trx: { type?: string; subCategory?: string }): boolean => {
  if (trx.type === 'pemasukan') return true;
  if (trx.type === 'transfer' && trx.subCategory?.includes('Masuk')) return true;
  return false;
};

export const isInvestmentFlow = (trx: { type?: string; category?: string; relatedType?: string }): boolean => {
  if (trx.relatedType === 'investasi') return true;
  return (
    trx.type === 'pengeluaran' &&
    (!!trx.category?.toLowerCase().includes('investasi') || trx.category === 'Saham' || trx.category === 'Deposito')
  );
};

export const toLocalDateString = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

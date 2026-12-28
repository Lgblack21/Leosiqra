import type { Teks } from '@/lib/bahasa/teks';

export const JENIS_REKENING: Record<string, Teks> = {
  Cash: 'Tunai',
  'Bank Account': 'Rekening bank',
  'E-Wallet': 'E-wallet',
  'Credit Card': 'Kartu Kredit',
  'Investment Account': 'Rekening investasi',
};

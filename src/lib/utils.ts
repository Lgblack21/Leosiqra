import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { WORLD_CURRENCIES } from '@/lib/data/worldCurrencies';

// Daftarkan token font-size custom dari globals.css (@theme) — tanpa ini
// tailwind-merge menganggap `text-label` sebagai warna teks dan membuangnya
// kalau ada `text-slate-500` dll di class yang sama.
// fs-N / fsh-N = ukuran teks N px yang mengikuti setelan Ukuran teks (globals.css) — didaftarkan sebagai
// font-size supaya `cn('fs-13', 'text-sm')` menyisakan yang terakhir, sama seperti text-[13px] dulu.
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

// Format Rupiah tanpa desimal; aman untuk NaN/Infinity (tampil "Rp 0"
// alih-alih "RpNaN"). Pakai ini untuk semua nominal yang sudah dalam IDR.
export const formatIDR = (num: number): string => {
  if (!Number.isFinite(num)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
};

// Nominal ringkas untuk label sempit (grafik, daftar kategori): "Rp1,07 jt",
// "Rp439 rb", di bawah seribu penuh. Satu format untuk web & app HP.
export const formatShortIDR = (n: number): string => {
  if (!Number.isFinite(n)) return 'Rp 0';
  if (Math.abs(n) >= 1e6) return `Rp${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`;
  if (Math.abs(n) >= 1e3) return `Rp${Math.round(n / 1e3)} rb`;
  return formatIDR(n);
};

// Format nominal dalam mata uang aslinya (maks 2 desimal). Kode mata uang
// yang tidak dikenali Intl dilempar RangeError — fallback ke "KODE 1.234".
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

// Transfer internal antar rekening sendiri (TopUpModal) menyimpan KEDUA sisi
// dengan type yang sama persis ("transfer") — sisi "Keluar" (dari rekening
// sumber) dan sisi "Masuk" (ke rekening tujuan) cuma dibedakan lewat
// subCategory ("Transfer Masuk" / "Top Up Masuk"). Banyak halaman list
// transaksi cuma mengecek `type === 'pemasukan'` untuk warna/tanda +/-, jadi
// sisi "Masuk" ikut ketampil merah/minus seolah pengeluaran — pakai helper
// ini di semua tempat itu, bukan pengecekan type mentah.
export const isIncomingTransaction = (trx: { type?: string; subCategory?: string }): boolean => {
  if (trx.type === 'pemasukan') return true;
  if (trx.type === 'transfer' && trx.subCategory?.includes('Masuk')) return true;
  return false;
};

// Beli/jual investasi = pindah dana ke/dari aset, BUKAN belanja/penghasilan
// riil. Sama dengan isInvestmentPurchaseRow di Worker (cloudflare/src/index.ts):
// transaksi tertaut investasi (relatedType "investasi"), atau pengeluaran
// berkategori Investasi/Saham/Deposito (catatan lama tanpa tautan).
export const isInvestmentFlow = (trx: { type?: string; category?: string; relatedType?: string }): boolean => {
  if (trx.relatedType === 'investasi') return true;
  return (
    trx.type === 'pengeluaran' &&
    (!!trx.category?.toLowerCase().includes('investasi') || trx.category === 'Saham' || trx.category === 'Deposito')
  );
};

// "YYYY-MM-DD" dari tanggal LOKAL device (bukan UTC). `date.toISOString()`
// selalu mengonversi ke UTC dulu — jadi antara tengah malam s.d. jam offset
// timezone user (mis. 00:00-06:59 WIB/UTC+7), `.toISOString().split('T')[0]`
// diam-diam menunjukkan tanggal KEMARIN. Pakai ini untuk default tanggal apa
// pun di form (transaksi, hutang, investasi, dll) supaya selalu tanggal hari
// ini yang benar sesuai jam device user.
export const toLocalDateString = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

import { apiUrl, cloudflareApi } from '../cloudflare-api';
import { notifyCollectionChanged } from '../cf-firestore';
import { entryFromRow, type BookEntry } from './shopBookService';

// Usahaku › pelanggan, invoice bernomor, foto nota (Worker handleShopSales, migrasi 0054; foto nota tanpa migrasi).

export type Pelanggan = {
  /** null = belum ada kontak tersimpan, baru dikenal dari riwayat penjualan. */
  id: string | null;
  name: string;
  wa: string | null;
  address: string | null;
  note: string | null;
  nota: number;
  belanja: number;
  bon: number;
  pesanan: number;
  last: string | null;
};
export type RiwayatPelanggan = BookEntry & { paid: number; retur: number };
export type Invoice = {
  /** null = belum diberi nomor. */
  number: string | null;
  created_at: string | null;
  note: string | null;
  date: string;
  order: boolean;
  batal: boolean;
  party: string | null;
  wa: string | null;
  address: string | null;
  due: string | null;
  items: { name: string; price: number; qty: number }[];
  amount: number;
  retur: number;
  total: number;
  dibayar: number;
  sisa: number;
};
export type InvoiceRingkas = {
  entry_id: string;
  number: string;
  party: string | null;
  amount: number;
  created_at: string;
  batal: boolean;
  sisa: number;
};

const root = (shopId: string) => `/api/member/shops/${shopId}`;
const bukuBerubah = () => notifyCollectionChanged('shop_book');

export const shopSalesService = {
  async pelanggan(shopId: string) {
    return cloudflareApi<{ ready: boolean; items: Pelanggan[] }>(`${root(shopId)}/pelanggan`);
  },
  async riwayat(shopId: string, nama: string): Promise<RiwayatPelanggan[]> {
    const r = await cloudflareApi<{ entries: Record<string, unknown>[] }>(`${root(shopId)}/pelanggan/riwayat?nama=${encodeURIComponent(nama)}`);
    return r.entries.map((e) => ({ ...entryFromRow(e), paid: Number(e.paid) || 0, retur: Number(e.retur) || 0 }));
  },
  /** dari = nama lama (kosong = pelanggan baru). gabung = izin menyatukan dengan pelanggan yang namanya sudah ada. */
  async simpanPelanggan(
    shopId: string,
    input: { dari?: string; name: string; wa: string; address: string; note: string; gabung?: boolean },
  ) {
    const r = await cloudflareApi<{ name: string }>(`${root(shopId)}/pelanggan`, { method: 'PUT', json: input });
    bukuBerubah();
    return r.name;
  },
  async hapusKontak(shopId: string, id: string) {
    await cloudflareApi(`${root(shopId)}/pelanggan/${id}`, { method: 'DELETE' });
  },
  async daftarInvoice(shopId: string) {
    return (await cloudflareApi<{ items: InvoiceRingkas[] }>(`${root(shopId)}/invoice`)).items;
  },
  async invoice(shopId: string, entryId: string) {
    return cloudflareApi<Invoice>(`${root(shopId)}/invoice/${entryId}`);
  },
  /** Beri nomor (sekali per penjualan) atau ubah catatannya. */
  async buatInvoice(shopId: string, entryId: string, note: string) {
    return cloudflareApi<Invoice>(`${root(shopId)}/invoice/${entryId}`, { method: 'POST', json: { note } });
  },
  notaUrl: (shopId: string, entryId: string, versi: string) => apiUrl(`${root(shopId)}/nota/${entryId}?v=${encodeURIComponent(versi)}`),
  async simpanNota(shopId: string, entryId: string, imageBase64: string) {
    await cloudflareApi(`${root(shopId)}/nota/${entryId}`, { method: 'PUT', json: { imageBase64 } });
    bukuBerubah();
  },
  async hapusNota(shopId: string, entryId: string) {
    await cloudflareApi(`${root(shopId)}/nota/${entryId}`, { method: 'DELETE' });
    bukuBerubah();
  },
};

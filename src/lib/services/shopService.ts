import { cloudflareApi } from '../cloudflare-api';
import { notifyCollectionChanged } from '../cf-firestore';
import type { SaleBookInput } from './shopBookService';

// Usahaku (Ladangku › Usaha) — /api/member/shops (Worker, migrasi 0027).
// Penjualan = transaksi pemasukan (related_type 'shop', related_id = id usaha).

// group = kategori, mis. "Free Fire"; resellerPrice = harga khusus reseller (opsional).
// image = foto produk (https, mis. hasil unggah Cloudinary) untuk kartu kasir — opsional.
// sku & barcode = kode untuk dicari/dipindai di kasir (opsional).
// base + variant = varian ("Kaos Polos" + "L"): tiap varian tetap satu produk sendiri (stok, modal, laporan
// terpisah), kasir hanya mengelompokkannya jadi satu kartu.
export type ShopProduct = {
  name: string;
  price: number;
  unit: string;
  group?: string;
  resellerPrice?: number;
  image?: string;
  sku?: string;
  barcode?: string;
  base?: string;
  variant?: string;
};
export const PRODUCTS_MAX = 500; // = SHOP_PRODUCTS_MAX di Worker
export type ShopPlan = {
  modal: number | null;
  waktu: string;
  perBulan: [number, number] | null;
  alasan: string[];
  langkah: string[];
  pembeli: string;
  cariDi: string;
};
export type ShopIdea = {
  name: string;
  emoji: string;
  tagline: string;
  description: string;
  products: ShopProduct[];
  plan: ShopPlan;
};
/** Tampilan kasir — pilihan terbatas (lihat sanitizeKasirStyle di Worker). */
export type KasirStyle = {
  theme: string;
  layout: 'grid' | 'list' | 'compact';
  columns: 2 | 3 | 4;
  card: 'soft' | 'outline' | 'solid';
  showUnit: boolean;
  greeting: string;
  receiptFooter: string;
  categoryOrder: string[];
  header: 'besar' | 'ringkas';
  strukSide: 'kanan' | 'kiri';
  size: 'normal' | 'besar';
  showStats: boolean;
  showSearch: boolean;
  showRecent: boolean;
  mode: 'bawaan' | 'bebas';
  customHtml: string;
  browse: 'katalog' | 'gulir';
  buyer: 'opsional' | 'wajib';
  logoUrl: string;
  categoryImages: Record<string, string>;
};
export const KASIR_DEFAULT: KasirStyle = {
  theme: 'ungu',
  layout: 'grid',
  columns: 3,
  card: 'soft',
  showUnit: true,
  greeting: '',
  receiptFooter: '',
  categoryOrder: [],
  header: 'besar',
  strukSide: 'kanan',
  size: 'normal',
  showStats: true,
  showSearch: true,
  showRecent: true,
  mode: 'bawaan',
  customHtml: '',
  browse: 'katalog',
  buyer: 'opsional',
  logoUrl: '',
  categoryImages: {},
};
export type Shop = {
  id: string;
  name: string;
  tagline?: string;
  description?: string;
  emoji?: string;
  products: ShopProduct[];
  plan?: ShopPlan;
  contactWa?: string; // 62…
  paymentNote?: string;
  area?: string;
  linkUrl?: string;
  promotedAt?: string;
  style: KasirStyle;
  /** false = kolom style_json belum ada di server (migrasi 0029 belum jalan). */
  styleReady: boolean;
  /** Sambungan website (webhook): aktif? rekening tujuan, penjualan terakhir masuk. */
  hookOn: boolean;
  hookAccountId?: string;
  hookLastAt?: string;
  /** false = kolom hook_* belum ada di server (migrasi 0030 belum jalan). */
  hookReady: boolean;
  /** Daftar harga terakhir diperbarui otomatis dari website (webhook /products). */
  catalogSyncedAt?: string;
  /** Jumlah bahan stok hampir habis (Usahaku › Stok). */
  lowStock: number;
  /** Jenis toko (kuliner, online, topup, …) — null = belum dipilih (fitur lama semua tampil). */
  kind?: string;
  /** Jalur jualan yang dipakai toko ini. */
  channels: ShopChannels;
  /** false = tabel buku usaha belum ada di server (migrasi 0045 belum jalan). */
  bookReady: boolean;
  /** true = usaha ini sudah punya kas usaha → penjualan & biaya masuk buku usaha, bukan rekening pribadi. */
  bookOn: boolean;
  /** Ringkasan buku usaha (bulan ini): total saldo kas, omzet hari ini & bulan ini, biaya + potongan. */
  book: { kas: number; day: number; month: number; cost: number };
  createdAt: string;
  updatedAt: string;
};
export type ShopInput = Partial<{
  name: string;
  tagline: string;
  description: string;
  emoji: string;
  products: ShopProduct[];
  plan: ShopPlan | null;
  contactWa: string;
  paymentNote: string;
  area: string;
  linkUrl: string;
  promoted: boolean;
  style: KasirStyle;
  kind: string | null;
  channels: ShopChannels;
}>;

type Row = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
const parse = <T>(v: unknown, fallback: T): T => {
  try {
    return typeof v === 'string' ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
export type ShopChannels = { langsung: string[]; marketplace: string[] };
export const shopFromRow = (r: Row): Shop => ({
  id: String(r.id),
  name: String(r.name ?? ''),
  tagline: str(r.tagline),
  description: str(r.description),
  emoji: str(r.emoji),
  products: parse<ShopProduct[]>(r.products_json, []),
  plan: parse<ShopPlan | undefined>(r.plan_json, undefined),
  contactWa: str(r.contact_wa),
  paymentNote: str(r.payment_note),
  area: str(r.area),
  linkUrl: str(r.link_url),
  promotedAt: str(r.promoted_at),
  style: { ...KASIR_DEFAULT, ...parse<Partial<KasirStyle>>(r.style_json, {}) },
  styleReady: 'style_json' in r,
  hookOn: Number(r.hook_on) === 1,
  hookAccountId: str(r.hook_account_id),
  hookLastAt: str(r.hook_last_at),
  hookReady: 'hook_on' in r,
  catalogSyncedAt: str(r.catalog_synced_at),
  lowStock: Number(r.low_stock) || 0,
  kind: str(r.kind),
  channels: { langsung: [], marketplace: [], ...parse<Partial<ShopChannels>>(r.channels_json, {}) },
  bookReady: r.book_ready === true,
  bookOn: r.book_on === true,
  book: {
    kas: Number(r.book_kas) || 0,
    day: Number(r.book_day) || 0,
    month: Number(r.book_month) || 0,
    cost: Number(r.book_cost) || 0,
  },
  createdAt: String(r.created_at ?? ''),
  updatedAt: String(r.updated_at ?? ''),
});
const toBody = (i: ShopInput) => ({
  ...(i.name !== undefined ? { name: i.name } : {}),
  ...(i.tagline !== undefined ? { tagline: i.tagline } : {}),
  ...(i.description !== undefined ? { description: i.description } : {}),
  ...(i.emoji !== undefined ? { emoji: i.emoji } : {}),
  ...(i.products !== undefined ? { products: i.products } : {}),
  ...(i.plan !== undefined ? { plan: i.plan } : {}),
  ...(i.contactWa !== undefined ? { contact_wa: i.contactWa } : {}),
  ...(i.paymentNote !== undefined ? { payment_note: i.paymentNote } : {}),
  ...(i.area !== undefined ? { area: i.area } : {}),
  ...(i.linkUrl !== undefined ? { link_url: i.linkUrl } : {}),
  ...(i.promoted ? { promoted: true } : {}),
  ...(i.style !== undefined ? { style: i.style } : {}),
  ...(i.kind !== undefined ? { kind: i.kind } : {}),
  ...(i.channels !== undefined ? { channels: i.channels } : {}),
});

/** Jenis pengeluaran usaha (sama dengan SHOP_EXPENSE_KINDS di Worker → sub kategori "Biaya Usaha"). */
export const SHOP_EXPENSE_KINDS = [
  'Bahan & Stok',
  'Kemasan',
  'Operasional',
  'Ongkir',
  'Iklan & Promosi',
  'Gaji',
  'Sewa',
  'Listrik & Air',
  'Lainnya',
] as const;
export type ShopExpenseInput = {
  requestId: string;
  amount: number;
  item: string;
  kind: string;
  stock?: { materialId: string; qty: number } | null;
  /** Belum dibayar (utang ke supplier, PRO, buku usaha): tanpa kas. */
  tempo?: { party: string; due?: string } | null;
};

export const shopService = {
  async list(): Promise<Shop[]> {
    const res = await cloudflareApi<{ items: Row[] }>('/api/member/shops');
    return (res.items ?? []).map(shopFromRow);
  },
  async create(i: ShopInput): Promise<string> {
    const res = await cloudflareApi<{ id: string }>('/api/member/shops', { method: 'POST', json: toBody(i) });
    notifyCollectionChanged('shops');
    return res.id;
  },
  async update(id: string, i: ShopInput) {
    await cloudflareApi(`/api/member/shops/${id}`, { method: 'PUT', json: toBody(i) });
    notifyCollectionChanged('shops');
  },
  async remove(id: string) {
    await cloudflareApi(`/api/member/shops/${id}`, { method: 'DELETE' });
    notifyCollectionChanged('shops');
  },
  /** Buat/ganti kunci sambungan website — kunci hanya dikembalikan SEKALI ini. */
  async createHook(id: string, accountId: string): Promise<{ key: string; url: string }> {
    const r = await cloudflareApi<{ key: string; url: string }>(`/api/member/shops/${id}/hook`, {
      method: 'POST',
      json: { account_id: accountId },
    });
    notifyCollectionChanged('shops');
    return r;
  },
  async removeHook(id: string) {
    await cloudflareApi(`/api/member/shops/${id}/hook`, { method: 'DELETE' });
    notifyCollectionChanged('shops');
  },
  /** accountId = rekening pribadi (usaha tanpa kas usaha) ATAU id kas usaha (usaha dengan buku usaha). */
  async expense(id: string, input: ShopExpenseInput & { accountId: string; date?: string; book?: boolean }) {
    const r = await cloudflareApi<{ id: string }>(`/api/member/shops/${id}/expense`, {
      method: 'POST',
      json: {
        request_id: input.requestId,
        amount: input.amount,
        item: input.item,
        kind: input.kind,
        ...(input.book ? { shop_account_id: input.accountId } : { account_id: input.accountId }),
        date: input.date,
        ...(input.stock ? { stock: { material_id: input.stock.materialId, qty: input.stock.qty } } : {}),
        ...(input.tempo ? { tempo: input.tempo } : {}),
      },
    });
    notifyCollectionChanged('shop_stock');
    notifyCollectionChanged('transactions');
    notifyCollectionChanged('accounts');
    notifyCollectionChanged('shop_book');
    return r;
  },
  /** Harga modal per produk (key "kategori|nama"): manual (diisi pemilik) + perkiraan dari resep. */
  async costs(id: string) {
    return cloudflareApi<{ ready: boolean; manual: Record<string, number>; recipe: Record<string, number> }>(
      `/api/member/shops/${id}/costs`,
    );
  },
  /** Simpan harga modal manual (PRO). cost null = hapus (kembali ke resep/tanpa modal). */
  async saveCosts(id: string, costs: { key: string; cost: number | null }[]) {
    await cloudflareApi(`/api/member/shops/${id}/costs`, { method: 'PUT', json: { costs } });
  },
  async sale(
    id: string,
    input: {
      requestId: string;
      amount: number;
      qty: number;
      product?: string;
      buyer?: string;
      items?: { name: string; price: number; qty: number; key?: string }[];
      accountId: string;
      date?: string;
      /** Buku usaha: jalur jualan, cara bayar, biaya marketplace, kas usaha tujuan. */
      book?: SaleBookInput;
      /** Modal pesanan ini (PRO, buku usaha) — mis. harga beli top up/dropship ke supplier. */
      modal?: number | null;
    },
  ) {
    const b = input.book;
    const r = await cloudflareApi<{ id: string }>(`/api/member/shops/${id}/sale`, {
      method: 'POST',
      json: {
        request_id: input.requestId,
        amount: input.amount,
        qty: input.qty,
        product: input.product,
        buyer: input.buyer,
        items: input.items,
        date: input.date,
        ...(b
          ? {
              channel: b.channel,
              channel_type: b.channelType,
              pay_method: b.payMethod,
              fees: b.fees,
              reseller: b.reseller,
              settled: b.settled,
              shop_account_id: b.accountId,
              ...(b.bon ? { bon: b.bon } : {}),
              ...(input.modal !== undefined && input.modal !== null ? { modal: input.modal } : {}),
            }
          : { account_id: input.accountId }),
      },
    });
    notifyCollectionChanged('transactions');
    notifyCollectionChanged('accounts');
    notifyCollectionChanged('shop_book');
    return r;
  },
};

/** Nomor tampilan: 62812… → 0812-…-… */
export const prettyWa = (wa?: string) => {
  if (!wa) return '';
  const local = wa.startsWith('62') ? `0${wa.slice(2)}` : wa;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3');
};
/** Kelompokkan produk per kategori (urutan muncul pertama dipertahankan); `i` = indeks asli. */
export const groupProducts = (list: ShopProduct[]) => {
  const m = new Map<string, { p: ShopProduct; i: number }[]>();
  list.forEach((p, i) => {
    const g = p.group?.trim() || '';
    m.set(g, [...(m.get(g) ?? []), { p, i }]);
  });
  return [...m].map(([group, items]) => ({ group, items }));
};
const productLines = (
  list: ShopProduct[],
  fmt: (n: number) => string,
  bullet: string,
  heading: (g: string) => string,
) =>
  groupProducts(list).flatMap(({ group, items }, k, all) => [
    ...(all.length > 1 || group ? [...(k ? [''] : []), heading(group || 'Lainnya')] : []),
    ...items.map(({ p }) => `${bullet} ${p.name} — ${fmt(p.price)}${p.unit ? ` ${p.unit}` : ''}`),
  ]);
export const catalogText = (s: Shop, fmt: (n: number) => string) => {
  const lines = [
    `${s.emoji ? `${s.emoji} ` : ''}*${s.name}*`,
    s.tagline,
    '',
    ...productLines(s.products, fmt, '•', (g) => `*${g}*`),
  ];
  if (s.paymentNote) lines.push('', `Bayar: ${s.paymentNote}`);
  if (s.area) lines.push(`Area: ${s.area}`);
  if (s.contactWa)
    lines.push('', `Pesan: https://wa.me/${s.contactWa}?text=${encodeURIComponent(`Halo ${s.name}, mau pesan`)}`);
  if (s.linkUrl) lines.push(`Toko: ${s.linkUrl}`);
  return lines
    .filter((l) => l !== undefined)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
};

export const PABRIK_AI_URL = 'https://app.vantis.sh';
/** Brief untuk dibuatkan website oleh AI builder (Pabrik.AI) — tanpa data keuangan. */
export const websiteBrief = (s: Shop, fmt: (n: number) => string) => {
  const order = s.contactWa
    ? `https://wa.me/${s.contactWa}?text=${encodeURIComponent(`Halo ${s.name}, mau pesan`)}`
    : '';
  return [
    `# Buatkan website toko: ${s.name}`,
    s.tagline && `Tagline: ${s.tagline}`,
    s.description && `Tentang: ${s.description}`,
    '',
    '## Produk & harga',
    ...(s.products.length ? productLines(s.products, fmt, '-', (g) => `### ${g}`) : ['- (isi produk di sini)']),
    ...(s.products.some((p) => p.group)
      ? [
          '',
          'Kelompokkan produk per kategori di atas (mis. per jenis/merek) — pembeli pilih kategori dulu, lalu produknya.',
        ]
      : []),
    '',
    '## Cara pesan & bayar',
    order ? `- Semua tombol "Pesan" membuka WhatsApp: ${order}` : '- Tombol "Pesan" membuka WhatsApp penjual',
    s.paymentNote && `- Cara bayar: ${s.paymentNote}`,
    s.area && `- Area layanan: ${s.area}`,
    '',
    '## Ketentuan',
    '- Satu halaman, mobile-first (kebanyakan pembeli buka dari HP), bahasa Indonesia, cepat dimuat.',
    '- Tampilkan daftar produk dengan harga dalam Rupiah sebagai teks biasa (bukan gambar).',
    '- Tanpa login, tanpa keranjang/payment gateway — pemesanan cukup lewat WhatsApp.',
    '- Setelah jadi, berikan tautan PUBLIK yang bisa dibuka pembeli (bukan tautan editor).',
  ]
    .filter((l) => typeof l === 'string')
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

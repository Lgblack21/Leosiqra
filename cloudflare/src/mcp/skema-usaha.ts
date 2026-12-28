import { KASIR_THEMES, KASIR_LAYOUTS, KASIR_CARDS } from "../usaha/tampilan-kasir";

export const MCP_SHOP_INFO_SCHEMA = {
  name: { type: "string", maxLength: 40 },
  tagline: { type: "string", maxLength: 80 },
  description: { type: "string", maxLength: 300 },
  emoji: { type: "string", maxLength: 8 },
  contact_wa: { type: "string", description: "Nomor WhatsApp penjual, mis. 0812-3456-7890" },
  payment_note: { type: "string", maxLength: 120, description: "Cara bayar (JANGAN berisi PIN/password/OTP)" },
  area: { type: "string", maxLength: 60 },
  link_url: { type: "string", description: "Tautan publik https toko (bukan tautan editor)" },
  plan: {
    type: "object",
    description: "Rencana usaha (opsional)",
    properties: {
      modal: { type: "number", description: "Modal awal Rupiah" }, waktu: { type: "string", maxLength: 40 },
      perBulan: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2, description: "Perkiraan pendapatan per bulan [min, max] Rupiah" },
      alasan: { type: "array", items: { type: "string" }, maxItems: 5 }, langkah: { type: "array", items: { type: "string" }, maxItems: 5 },
      pembeli: { type: "string" }, cariDi: { type: "string" },
    },
  },
};

export const MCP_PRODUCT_ITEM = { type: "object", properties: { name: { type: "string", maxLength: 80 }, price: { type: "number", exclusiveMinimum: 0 }, unit: { type: "string", maxLength: 24 }, group: { type: "string", maxLength: 40 } }, required: ["name", "price"], additionalProperties: false };

export const KASIR_TEMPLATE_DOC =
  "Desain kasir BEBAS satu file HTML (CSS & JS inline). Berjalan di iframe sandbox: TIDAK ada akses jaringan (fetch/XHR diblokir), " +
  "cookie, atau halaman induk; gambar hanya https:/data:; Google Fonts boleh. Data & aksi lewat objek global window.Leosiqra: " +
  "Leosiqra.onData(cb) → cb({ shop:{name,emoji,tagline,greeting,logoUrl,categoryImages}, products:[{i,name,price,unit,group}], cart:{[i]:qty}, count, total, theme }) " +
  "dipanggil saat awal & setiap struk berubah; Leosiqra.add(i) / Leosiqra.remove(i) menambah/mengurangi produk ke-i di struk; " +
  "Leosiqra.checkout() membuka struk (nama/ID pembeli & pembayaran diisi di struk Leosiqra, BUKAN di desain); Leosiqra.rupiah(n) format harga. " +
  "Tinggi iframe menyesuaikan isi otomatis. Jangan meminta PIN/password/OTP di desain.";

export const KASIR_STYLE_SCHEMA = {
  theme: { type: "string", enum: [...KASIR_THEMES], description: "Warna header & aksen kasir" },
  layout: { type: "string", enum: [...KASIR_LAYOUTS], description: "grid = kartu, list = baris, compact = kartu kecil padat" },
  columns: { type: "integer", enum: [2, 3, 4], description: "Kolom kartu di layar lebar (HP selalu 2)" },
  card: { type: "string", enum: [...KASIR_CARDS], description: "Gaya kartu produk" },
  showUnit: { type: "boolean", description: "Tampilkan satuan di kartu" },
  greeting: { type: "string", maxLength: 80, description: "Teks kecil di header kasir" },
  receiptFooter: { type: "string", maxLength: 120, description: "Penutup struk WA (mis. ucapan terima kasih)" },
  categoryOrder: { type: "array", items: { type: "string" }, maxItems: 40, description: "Urutan kategori (nama persis dari get_shop)" },
  header: { type: "string", enum: ["besar", "ringkas"], description: "Header kasir besar (dengan statistik) atau ringkas" },
  strukSide: { type: "string", enum: ["kanan", "kiri"], description: "Posisi panel struk di layar lebar" },
  size: { type: "string", enum: ["normal", "besar"], description: "besar = tombol & teks lebih besar (tablet kasir)" },
  showStats: { type: "boolean", description: "Tampilkan omzet hari ini/bulan ini di header" },
  showSearch: { type: "boolean", description: "Tampilkan kolom cari" },
  showRecent: { type: "boolean", description: "Tampilkan daftar penjualan hari ini" },
  buyer: { type: "string", enum: ["opsional", "wajib"], description: "Kolom pembeli di struk: wajib = harus diisi (mis. ID game / no. HP pelanggan), opsional = boleh kosong" },
  browse: { type: "string", enum: ["katalog", "gulir"], description: "katalog = grid kotak kategori → ketuk masuk daftar harga (+ Kembali ke katalog); gulir = semua produk dalam satu halaman" },
  mode: { type: "string", enum: ["bawaan", "bebas"], description: "bawaan = katalog Leosiqra; bebas = desain HTML dari set_kasir_template" },
  logoUrl: { type: "string", maxLength: 8000, description: "Logo toko: tautan https ATAU data:image (svg/png/webp, ≤8.000 karakter). \"\" = hapus" },
  categoryImages: {
    type: "object",
    additionalProperties: { type: "string", maxLength: 8000 },
    description: "Gambar per kategori {\"<nama group persis>\": \"https://… atau data:image/svg+xml;base64,…\"} — DIGABUNG dengan yang ada; nilai \"\" = hapus kategori itu. Pakai ikon orisinal kalau tidak berhak atas logo resmi.",
  },
};

// Ilustrasi latar kartu sapaan yang SUDAH ada di public/hero/ (webp, ±2400×900).
// Daftar eksplisit (bukan coba-muat) supaya tidak ada request 404 tiap buka Ringkasan.
// Tambah nama file di sini setiap kali menaruh gambar baru:
//   bulan/<slug MONTHS>.webp  → tema bulan, mis. 'bulan/01-danau-toba'
//   hari/<HolidayKey>.webp     → tema tanggal merah, mis. 'hari/natal'
export const HERO_IMAGES = new Set<string>([]);

export const heroImage = (name: string) => (HERO_IMAGES.has(name) ? `/hero/${name}.webp` : null);

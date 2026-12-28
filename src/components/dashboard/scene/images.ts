// Ilustrasi latar kartu sapaan yang SUDAH ada di public/hero/ (webp, 2400×900).
// Daftar eksplisit (bukan coba-muat) supaya tidak ada request 404 tiap buka Ringkasan.
// Tambah nama file di sini setiap kali menaruh gambar baru:
//   bulan/<slug MONTHS>.webp  → tema bulan, mis. 'bulan/01-danau-toba'
//   hari/<HolidayKey>.webp     → tema tanggal merah, mis. 'hari/natal'
// Gambar dilukis lewat skrip canvas: scripts/hero-paint (node scripts/hero-paint/render.js natal ...).
export const HERO_IMAGES = new Set<string>([
  'bulan/01-danau-toba',
  'bulan/04-wae-rebo',
  'bulan/12-bromo',
  'hari/natal',
  'hari/tahunbaru',
]);
// Ilustrasi yang memang suasana malam → tidak digelapkan lagi saat malam.
const NIGHT_ART = new Set<string>(['hari/tahunbaru']);

export type HeroImage = { src: string; nightArt: boolean };
export const heroImage = (name: string): HeroImage | null =>
  HERO_IMAGES.has(name) ? { src: `/hero/${name}.webp`, nightArt: NIGHT_ART.has(name) } : null;

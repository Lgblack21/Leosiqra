import { cn } from '@/lib/utils';

const RASIO = 720 / 194;

// Logo tulisan "Leosiqra" (gambar resmi, bukan font) untuk di sebelah lambang L. Biru tua di latar terang,
// otomatis putih di mode gelap (.dark / .web-dark); `putih` untuk latar yang selalu gelap/berwarna.
// `tinggi` = tinggi gambar dalam px, termasuk daun & ekor q (tinggi huruf L ± 63%-nya).
// `kilau` = pantulan cahaya lewat berkala. Gaya di globals.css › .logo-tulisan
// (tanpa `display` di sana: CSS di luar layer mengalahkan utility `hidden`).
export function LogoTulisan({
  tinggi = 24,
  putih = false,
  kilau = false,
  className,
}: {
  tinggi?: number;
  putih?: boolean;
  kilau?: boolean;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label="Leosiqra"
      className={cn('logo-tulisan inline-block', putih && 'logo-tulisan-putih', kilau && 'logo-tulisan-kilau', className)}
      style={{ height: tinggi, width: Math.round(tinggi * RASIO) }}
    />
  );
}

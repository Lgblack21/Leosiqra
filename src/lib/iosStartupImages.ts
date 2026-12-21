// Gambar pembuka PWA iPhone (apple-touch-startup-image). Tanpa ini iOS menampilkan layar
// putih kosong selama aplikasi dimuat dari jaringan, lalu baru muncul splash — terasa glitch.
// Gambarnya = tampilan BrandSplash statis (latar biru muda + logo), dibuat dari HTML /app
// dengan Playwright per ukuran layar (public/splash/<lebar>x<tinggi>.png, piksel asli).
// iOS hanya memakai gambar yang ukuran media query-nya cocok persis dan menyimpannya saat
// ikon ditambahkan ke Layar Utama — pengguna lama perlu menambahkan ulang ikonnya.
const SIZES: [cssW: number, cssH: number, ratio: number][] = [
  [440, 956, 3], // iPhone 16/17 Pro Max
  [430, 932, 3], // iPhone 14 Pro Max, 15 Plus/Pro Max, 16 Plus
  [428, 926, 3], // iPhone 12/13 Pro Max, 14 Plus
  [420, 912, 3], // iPhone Air
  [414, 896, 3], // iPhone XS Max, 11 Pro Max
  [414, 896, 2], // iPhone XR, 11
  [402, 874, 3], // iPhone 16 Pro, 17, 17 Pro
  [393, 852, 3], // iPhone 14 Pro, 15, 15 Pro, 16
  [390, 844, 3], // iPhone 12, 13, 14, 16e
  [375, 812, 3], // iPhone X, XS, 11 Pro, 12/13 mini
  [414, 736, 3], // iPhone 6–8 Plus
  [375, 667, 2], // iPhone 6–8, SE 2/3
];

export const IOS_STARTUP_IMAGES = SIZES.map(([w, h, r]) => ({
  url: `/splash/${w * r}x${h * r}.png`,
  media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
}));

// Aplikasi dari Play Store / App Store vs APK GitHub / web.
//
// Build toko menambahkan penanda ke user agent WebView (capacitor.config.ts →
// appendUserAgent, diisi workflow release-play.yml / release-ios.yml):
//   "LeosiqraStore/play"     → Google Play
//   "LeosiqraStore/appstore" → App Store (iOS selalu dianggap App Store)
//
// Dipakai untuk mematuhi aturan toko:
// - Play melarang aplikasi memperbarui dirinya di luar Play → cek update APK
//   dari GitHub Releases dimatikan.
// - Apple & Google mewajibkan billing toko untuk barang digital → tombol /
//   tautan beli LSQ disembunyikan di build toko. LSQ yang sudah dimiliki
//   (dibeli lewat web) tetap bisa dipakai.
export type StoreBuild = 'play' | 'appstore' | null;

type CapWindow = Window & { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } };

export function storeBuild(): StoreBuild {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return null;
  const cap = (window as CapWindow).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  if (/LeosiqraStore\/play/.test(navigator.userAgent)) return 'play';
  if (cap.getPlatform?.() === 'ios' || /LeosiqraStore\/appstore/.test(navigator.userAgent)) return 'appstore';
  return null;
}

// true = jangan tampilkan pembelian barang digital (top up LSQ, paket PRO berbayar).
export function hideDigitalPurchases(): boolean {
  return storeBuild() !== null;
}

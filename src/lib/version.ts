// Versi Leosiqra yang ditampilkan ke user. Ada DUA jalur nomor (lihat CHANGELOG.md):
// - Versi Web  ("version" di package.json): situs + PWA, naik tiap rilis web.
// - Versi Aplikasi ("appVersion"): APK Android + iOS, naik hanya kalau bagian native berubah.
// Keduanya dibaca dari package.json lewat next.config.ts — jangan ditulis manual di sini.
// Label sesuai cara user membuka (Web / PWA / Android / iOS): useVersiPlatform().
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || '0.0.0';
export const APP_BUILD = process.env.NEXT_PUBLIC_APP_BUILD || '';
// Versi Aplikasi (native) terbaru yang dirilis — yang terpasang di HP bisa lebih lama.
export const NATIVE_VERSION = process.env.NEXT_PUBLIC_NATIVE_VERSION || '1.0.0';

// Nomor build Android (versionCode) jalur Aplikasi = 100.000.000 + versi×10 (+ulang).
// APK lama memakai versi web ×10 (mis. 4.10.0 → 40.100.000), jadi semua APK jalur
// baru (mulai 110.000.000) tetap lebih besar dan bisa menimpanya.
export const NATIVE_CODE_BASE = 100_000_000;

export type Platform = 'web' | 'pwa' | 'android' | 'ios';
export const PLATFORM_NAMA: Record<Platform, string> = { web: 'Web', pwa: 'PWA', android: 'Android', ios: 'iOS' };

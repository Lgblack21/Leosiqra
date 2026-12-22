import { isStandaloneDisplay } from '@/lib/pushNotifications';
import { isNativeApp } from '@/lib/pwaInstall';

// Tujuan setelah masuk/daftar. Cuma terima tree /app, /input-cepat, atau
// /izinkan-ai (layar izin OAuth MCP) — mencegah open redirect kalau `next`
// diisi sembarangan (mis. URL eksternal).
export const sanitizeNext = (value: string | null): string | null =>
  value && /^\/(app|input-cepat|olahragaku|izinkan-ai)(\/|\?|$)/.test(value) ? value : null;

// Tanpa ?next=: PWA terpasang & aplikasi native (Capacitor) tetap ke UI
// mobile /app, bukan dashboard web.
export const resolveNext = (raw: string | null): string | null =>
  sanitizeNext(raw) ?? (isStandaloneDisplay() || isNativeApp() ? '/app' : null);

// Bawa `next` saat pindah antara halaman masuk ↔ daftar.
export const withNext = (path: string, next: string | null) =>
  next ? `${path}?next=${encodeURIComponent(next)}` : path;

// Dibuka sebagai aplikasi (PWA terpasang atau APK/iOS) → pakai layar masuk
// aplikasi (/masuk), bukan halaman login/perkenalan website.
export const isAppMode = () => isStandaloneDisplay() || isNativeApp();

/** Masuk dari Input Cepat → minta sesi khusus input (server hanya mengizinkan mencatat). */
export const loginScope = (next: string | null | undefined): 'input' | undefined =>
  next && /^\/input-cepat(\/|\?|$)/.test(next) ? 'input' : undefined;

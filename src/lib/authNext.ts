import { isStandaloneDisplay } from '@/lib/pushNotifications';
import { isNativeApp } from '@/lib/pwaInstall';

export const NEXT_PRIVASI = '/dashboard?pengaturan=privasi';

export const sanitizeNext = (value: string | null): string | null =>
  value &&
  (/^\/(app|input-cepat|olahragaku|izinkan-ai)(\/|\?|$)/.test(value) || value === NEXT_PRIVASI)
    ? value
    : null;

export const resolveNext = (raw: string | null): string | null =>
  sanitizeNext(raw) ?? (isStandaloneDisplay() || isNativeApp() ? '/app' : null);

export const withNext = (path: string, next: string | null) =>
  next ? `${path}?next=${encodeURIComponent(next)}` : path;

export const isAppMode = () => isStandaloneDisplay() || isNativeApp();

export const loginScope = (next: string | null | undefined): 'input' | undefined =>
  next && /^\/input-cepat(\/|\?|$)/.test(next) ? 'input' : undefined;

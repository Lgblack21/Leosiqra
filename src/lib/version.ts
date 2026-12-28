export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || '0.0.0';
export const APP_BUILD = process.env.NEXT_PUBLIC_APP_BUILD || '';
export const NATIVE_VERSION = process.env.NEXT_PUBLIC_NATIVE_VERSION || '1.0.0';

export const NATIVE_CODE_BASE = 100_000_000;

export type Platform = 'web' | 'pwa' | 'android' | 'ios';
export const PLATFORM_NAMA: Record<Platform, string> = { web: 'Web', pwa: 'PWA', android: 'Android', ios: 'iOS' };

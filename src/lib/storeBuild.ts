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

export function hideDigitalPurchases(): boolean {
  return storeBuild() !== null;
}

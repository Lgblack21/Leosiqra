type BilahSistemPlugin = { setColor(o: { color: string }): Promise<void> };
type CapWindow = Window & { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } };

let plugin: Promise<{ bilah: BilahSistemPlugin }> | null = null;

export function setNativeBarColor(color: string) {
  if (typeof window === 'undefined') return;
  const cap = (window as CapWindow).Capacitor;
  if (!cap?.isNativePlatform?.() || cap.getPlatform?.() !== 'android') return;
  if (!/^#[0-9a-f]{6}$/i.test(color)) return;
  plugin ??= import('@capacitor/core').then(({ registerPlugin }) => ({ bilah: registerPlugin<BilahSistemPlugin>('BilahSistem') }));
  plugin.then(({ bilah }) => bilah.setColor({ color })).catch(() => undefined);
}

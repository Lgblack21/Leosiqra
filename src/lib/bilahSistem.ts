// Warna area bilah status di APK Android (plugin lokal BilahSistem, lihat
// android/.../BilahSistemPlugin.java). Di web/PWA warnanya lewat <meta theme-color>
// (lib/themeColor). APK lama tanpa plugin ini: panggilan gagal diam-diam.
// @capacitor/core dimuat lazy — file ini ikut diimpor modul server (lib/themeColor).
type BilahSistemPlugin = { setColor(o: { color: string }): Promise<void> };
type CapWindow = Window & { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } };

let plugin: Promise<BilahSistemPlugin> | null = null;

export function setNativeBarColor(color: string) {
  if (typeof window === 'undefined') return;
  const cap = (window as CapWindow).Capacitor;
  if (!cap?.isNativePlatform?.() || cap.getPlatform?.() !== 'android') return;
  if (!/^#[0-9a-f]{6}$/i.test(color)) return;
  plugin ??= import('@capacitor/core').then(({ registerPlugin }) => registerPlugin<BilahSistemPlugin>('BilahSistem'));
  plugin.then((p) => p.setColor({ color })).catch(() => undefined);
}

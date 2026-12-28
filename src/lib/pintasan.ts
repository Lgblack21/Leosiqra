import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { bukaCatat } from '@/lib/txPrefill';

const SUDAH = 'leosiqra_pintasan_awal';
const TUJUAN: Record<string, (push: (href: string) => void) => void> = {
  catat: (push) => bukaCatat(push),
  scan: (push) => push('/app/assistant/scan'),
  suara: (push) => push('/app/assistant/voice'),
};

export function bukaPintasan(alamat: string | undefined, push: (href: string) => void): boolean {
  const nama = /^leosiqra:\/\/buka\/([a-z]+)$/.exec(alamat ?? '')?.[1];
  const buka = nama && Object.hasOwn(TUJUAN, nama) ? TUJUAN[nama] : undefined;
  if (!buka) return false;
  buka(push);
  return true;
}

export function dengarPintasan(push: (href: string) => void): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;
  if (Capacitor.getPlatform() === 'android' && !sessionStorage.getItem(SUDAH)) {
    sessionStorage.setItem(SUDAH, '1');
    void App.getLaunchUrl().then((r) => bukaPintasan(r?.url, push));
  }
  const pendengar = App.addListener('appUrlOpen', ({ url }) => void bukaPintasan(url, push));
  return () => void pendengar.then((p) => p.remove());
}

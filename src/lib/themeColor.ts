import type { Viewport } from 'next';
import { setNativeBarColor } from '@/lib/bilahSistem';

export type BarColors = { light: string; dark: string };

export const WEB_BAR: BarColors = { light: '#f6f7fb', dark: '#0b1020' };
export const APP_BAR: BarColors = { light: '#f8fafc', dark: '#020617' };

export const themeColorFor = (c: BarColors): Viewport['themeColor'] => [
  { media: '(prefers-color-scheme: light)', color: c.light },
  { media: '(prefers-color-scheme: dark)', color: c.dark },
];

export function applyBarColor(color: string): () => void {
  setNativeBarColor(color);
  const metas = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
  const saved = metas.map((m) => [m, m.content] as const);
  if (metas.length === 0) {
    const m = document.createElement('meta');
    m.name = 'theme-color';
    m.content = color;
    document.head.appendChild(m);
    return () => m.remove();
  }
  metas.forEach((m) => (m.content = color));
  return () => {
    saved.forEach(([m, c]) => (m.content = c));
    if (saved[0]) setNativeBarColor(saved[0][1]);
  };
}

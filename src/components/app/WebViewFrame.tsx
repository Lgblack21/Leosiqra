'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { FeedbackProvider } from '@/components/ui/Feedback';
import { useTheme } from '@/context/ThemeContext';

// true hanya di browser (sesudah hidrasi) — HTML statis dibuat tanpa tahu mode/DOM.
const noop = () => () => undefined;
export const useMounted = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

/**
 * Bingkai untuk tampilan Pengaturan web (Kategori dkk.) di app HP: tampilan itu
 * belum punya varian dark:, jadi mode gelap memakai scope .web-dark (sama seperti
 * Input Cepat), dan membawa FeedbackProvider sendiri karena layout /app tidak.
 */
export function WebViewFrame({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = useMounted();
  return (
    <FeedbackProvider>
      <div className={mounted && resolvedTheme === 'dark' ? 'web-dark' : undefined}>{children}</div>
    </FeedbackProvider>
  );
}

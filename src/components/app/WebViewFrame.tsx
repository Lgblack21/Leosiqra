'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { FeedbackProvider } from '@/components/ui/Feedback';
import { useTheme } from '@/context/ThemeContext';

const noop = () => () => undefined;
export const useMounted = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

export function WebViewFrame({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = useMounted();
  return (
    <FeedbackProvider>
      <div className={mounted && resolvedTheme === 'dark' ? 'web-dark' : undefined}>{children}</div>
    </FeedbackProvider>
  );
}

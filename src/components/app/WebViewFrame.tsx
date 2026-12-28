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

export function GelapWeb({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = useMounted();
  return <div className={mounted && resolvedTheme === 'dark' ? 'web-dark' : undefined}>{children}</div>;
}

export function WebViewFrame({ children }: { children: ReactNode }) {
  return (
    <FeedbackProvider>
      <GelapWeb>{children}</GelapWeb>
    </FeedbackProvider>
  );
}

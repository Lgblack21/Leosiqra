'use client';

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'leosiqra-balance-hidden';
const listeners = new Set<() => void>();

const getSnapshot = () => typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY) === '1';
const getServerSnapshot = () => false;

const subscribe = (callback: () => void) => {
  listeners.add(callback);
  return () => listeners.delete(callback);
};

const notify = () => {
  listeners.forEach((listener) => listener());
};

export function useBalanceVisibility() {
  const hidden = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = () => {
    const next = !hidden;
    window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    notify();
  };

  return [hidden, toggle] as const;
}

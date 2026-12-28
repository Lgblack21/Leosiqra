'use client';

import { useSyncExternalStore } from 'react';
import { isNativeApp } from '@/lib/pwaInstall';
import { hideDigitalPurchases } from '@/lib/storeBuild';

const diam = () => () => undefined;

export const useDiToko = () => useSyncExternalStore(diam, hideDigitalPurchases, () => false);

export const useAplikasiAsli = () => useSyncExternalStore(diam, isNativeApp, () => false);

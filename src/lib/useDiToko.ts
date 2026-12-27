'use client';

import { useSyncExternalStore } from 'react';
import { isNativeApp } from '@/lib/pwaInstall';
import { hideDigitalPurchases } from '@/lib/storeBuild';

const diam = () => () => undefined;

/** true = aplikasi dari Play Store / App Store: jangan tampilkan pembelian, unduhan APK, atau menu pemasaran. */
export const useDiToko = () => useSyncExternalStore(diam, hideDigitalPurchases, () => false);

/** true = aplikasi Android/iOS (toko maupun APK): ajakan memasang aplikasi tidak ada gunanya. */
export const useAplikasiAsli = () => useSyncExternalStore(diam, isNativeApp, () => false);

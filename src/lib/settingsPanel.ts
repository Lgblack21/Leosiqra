import type { View } from '@/components/settings/SettingsPanel';

export const OPEN_SETTINGS_EVENT = 'leosiqra:open-settings';

export const openSettings = (view: View = 'menu') => {
  window.dispatchEvent(new CustomEvent<View>(OPEN_SETTINGS_EVENT, { detail: view }));
};

export const SETTINGS_VIEWS_FROM_URL = [
  'menu',
  'profil',
  'paket',
  'bantuan',
  'umum',
  'privasi',
  'legal',
  'kategori',
  'mata-uang',
  'kontak',
  'notifikasi',
  'ai',
  'lainnya',
  'catat',
  'data',
  'reset',
  'referral',
  'koin',
  'fitur',
  'target',
  'rutin',
  'periode',
  'tag',
  'cara-catat',
  'keyboard',
  'shortcut',
  'notif-reader',
  'impor',
  'emoney',
  'csv',
  'kirim-email',
  'pengingat',
  'tema',
  'izin',
  'ingatan',
] as const;

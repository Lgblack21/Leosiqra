import type { SkyPeriod } from '../SkyScene';
import type { HolidayTheme } from './theme';

// Warna pemandangan per waktu. Hex (bukan kelas slate/indigo) supaya tidak ikut dibalik mode gelap.
export type ScenePalette = {
  hills: string;
  city: string;
  far: string;
  road: string;
  lamp: string;
  scrim: string;
  forestBack: string;
  forestFront: string;
  window: string;
  windowOn: number;
  // Lapis gunung jauh → dekat, puncak yang kena cahaya (rim light ala anime).
  mtnFar: string;
  mtnNear: string;
  rim: string;
  water: string;
  waterDeep: string;
  shimmer: string;
  sand: string;
  field: string;
  fieldLight: string;
  roof: string;
  wall: string;
  cloudTop: string;
  cloudShade: string;
};

export const PALETTE: Record<SkyPeriod, ScenePalette> = {
  morning: {
    hills: '#c7d2fe',
    city: '#7c83e6',
    far: '#a5b4fc',
    road: '#4c4f9e',
    lamp: '#fef3c7',
    scrim: 'rgba(30,27,95,0.5)',
    forestBack: '#3d8f6d',
    forestFront: '#256b4e',
    window: '#e0e7ff',
    windowOn: 0.12,
    mtnFar: '#9fb0ee',
    mtnNear: '#6f86d8',
    rim: '#ffe3f1',
    water: '#6fa2f2',
    waterDeep: '#3d63c9',
    shimmer: '#ffffff',
    sand: '#f3d3b0',
    field: '#4fae74',
    fieldLight: '#8fd98f',
    roof: '#c2553a',
    wall: '#f1e4d8',
    cloudTop: '#ffffff',
    cloudShade: '#f3c9e6',
  },
  day: {
    hills: '#ddd6fe',
    city: '#8b6be8',
    far: '#c4b5fd',
    road: '#5b45b0',
    lamp: '#fef9c3',
    scrim: 'rgba(46,16,101,0.48)',
    forestBack: '#368a66',
    forestFront: '#1f6447',
    window: '#ede9fe',
    windowOn: 0.1,
    mtnFar: '#a9b4f2',
    mtnNear: '#7385dc',
    rim: '#ffffff',
    water: '#5a8ef0',
    waterDeep: '#3552c4',
    shimmer: '#ffffff',
    sand: '#f5dcb5',
    field: '#46a86c',
    fieldLight: '#86d48a',
    roof: '#c4492f',
    wall: '#f5ecf8',
    cloudTop: '#ffffff',
    cloudShade: '#cdd3fb',
  },
  evening: {
    hills: '#fda4af',
    city: '#6d2a8a',
    far: '#a8558f',
    road: '#3b1747',
    lamp: '#fde68a',
    scrim: 'rgba(40,10,50,0.45)',
    forestBack: '#4a1f55',
    forestFront: '#2c1238',
    window: '#fde68a',
    windowOn: 0.45,
    mtnFar: '#b45a8c',
    mtnNear: '#7a2d78',
    rim: '#ffc48a',
    water: '#d0607f',
    waterDeep: '#5a2270',
    shimmer: '#ffd9a0',
    sand: '#c77a7a',
    field: '#6a2a66',
    fieldLight: '#a2477a',
    roof: '#4a1840',
    wall: '#7c3a78',
    cloudTop: '#ffd6a8',
    cloudShade: '#c85a8c',
  },
  night: {
    hills: '#2e2a78',
    city: '#1b1946',
    far: '#2b2873',
    road: '#0b0a26',
    lamp: '#fde68a',
    scrim: 'rgba(6,5,24,0.55)',
    forestBack: '#0d1532',
    forestFront: '#070c20',
    window: '#fde68a',
    windowOn: 0.8,
    mtnFar: '#242468',
    mtnNear: '#151545',
    rim: '#a8b4ff',
    water: '#1a2160',
    waterDeep: '#0a0f35',
    shimmer: '#fef3c7',
    sand: '#2a2a5c',
    field: '#0f1a3a',
    fieldLight: '#18295a',
    roof: '#0b1030',
    wall: '#1a1d4a',
    cloudTop: '#5560a8',
    cloudShade: '#1f2460',
  },
};

// Hari raya dengan langit berwarna kuat: pemandangan ikut diwarnai supaya tidak bentrok
// (kota ungu di langit merah Imlek, gunung biru di langit hijau Lebaran). Malam tetap gelap.
const TINT: Partial<Record<HolidayTheme, Partial<ScenePalette>>> = {
  imlek: {
    hills: '#ffb38a',
    city: '#8f1d2c',
    far: '#d4555a',
    road: '#5a1020',
    mtnFar: '#e07a6a',
    mtnNear: '#a8303d',
    rim: '#ffe1a8',
    forestBack: '#7a2633',
    forestFront: '#4c1020',
    roof: '#7f1d1d',
    wall: '#ffe4c4',
    cloudShade: '#ffc2a8',
  },
  lebaran: {
    hills: '#bff0d4',
    city: '#0f6b55',
    far: '#5fbf98',
    road: '#0b4a3b',
    mtnFar: '#7cc9a4',
    mtnNear: '#2b8a6c',
    rim: '#fff7d6',
    cloudShade: '#d9f3c9',
  },
  ramadan: {
    hills: '#a8dce8',
    city: '#1d5470',
    far: '#5b9fbe',
    road: '#123a52',
    mtnFar: '#6fb0c8',
    mtnNear: '#2a6f8e',
    rim: '#ffe9b0',
    cloudShade: '#f6dfb4',
  },
};

export const scenePalette = (period: SkyPeriod, theme: HolidayTheme | null): ScenePalette =>
  theme && period !== 'night' && TINT[theme] ? { ...PALETTE[period], ...TINT[theme] } : PALETTE[period];

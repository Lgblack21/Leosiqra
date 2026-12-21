// Tanpa React — aman diimpor root layout (server component).
import { MEMBER_SEGMENT_PATTERN } from './memberRoutes';
export const TEMA_KEY = 'leosiqra-tema';
export const TEMA_IDS = [
  'bawaan',
  'imut',
  'ninja',
  'samudra',
  'batik',
  'angkasa',
  'singa',
  'kucing',
  'anjing',
  'astronot',
] as const;
export type TemaId = (typeof TEMA_IDS)[number];
/**
 * Isi skrip <head>: pasang tema tersimpan sebelum halaman digambar — hanya di
 * halaman member (/dashboard, /jejak-uang, … dan /app). Halaman publik & PWA Olahragaku tidak ikut;
 * pindah halaman di sisi klien diurus <TemaApplier/>.
 */
export const TEMA_BOOT = `try{var p=location.pathname;if(/^\\/(${MEMBER_SEGMENT_PATTERN}|app)(\\/|$)/.test(p)){var m=localStorage.getItem('${TEMA_KEY}');if(${JSON.stringify(
  TEMA_IDS.filter((t) => t !== 'bawaan'),
)}.indexOf(m)>=0)document.documentElement.setAttribute('data-tema',m)}}catch(e){}`;

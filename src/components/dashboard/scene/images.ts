export const HERO_IMAGES = new Set<string>([
  'bulan/01-danau-toba',
  'bulan/04-wae-rebo',
  'bulan/12-bromo',
  'hari/natal',
  'hari/tahunbaru',
  'hari/isra',
]);
const NIGHT_ART = new Set<string>(['hari/tahunbaru', 'hari/isra']);

export type HeroImage = { src: string; nightArt: boolean };
export const heroImage = (name: string): HeroImage | null =>
  HERO_IMAGES.has(name) ? { src: `/hero/${name}.webp`, nightArt: NIGHT_ART.has(name) } : null;

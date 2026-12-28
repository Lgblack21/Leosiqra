export const VERSI_KETENTUAN = '2026-12-28';
export const VERSI_IZIN = { ai: 1, kesehatan: 1 } as const;
export type JenisIzin = keyof typeof VERSI_IZIN;
export const JENIS_IZIN = Object.keys(VERSI_IZIN) as JenisIzin[];
export const KODE_BUTUH_IZIN = 'butuh_izin';

export type CatatanIzin = { v: number; setuju: boolean; pada: string };
export type StatusIzin = Record<JenisIzin, { setuju: boolean; pada: string | null }>;

const RUTE_AI = [
  /^\/api\/member\/ai\/(chat|transcribe|parse-transaction)$/,
  /^\/api\/member\/cards\/scan$/,
  /^\/api\/member\/imports\/read$/,
  /^\/api\/member\/items\/(scan|appraise)$/,
  /^\/api\/member\/stories\/[^/]+\/ai$/,
  /^\/api\/member\/meals\/analyze$/,
  /^\/api\/member\/fit\/(menu|programs|coach\/eval|coach\/ask)$/,
];
const RUTE_KESEHATAN = /^\/api\/member\/(health\/|meals(\/|$)|fit(\/|$))/;

export const izinUntukRute = (method: string, pathname: string): JenisIzin[] => {
  if (method !== 'POST' && method !== 'PUT' && method !== 'PATCH') return [];
  const perlu: JenisIzin[] = [];
  if (RUTE_KESEHATAN.test(pathname)) perlu.push('kesehatan');
  if (method === 'POST' && RUTE_AI.some((r) => r.test(pathname))) perlu.push('ai');
  return perlu;
};

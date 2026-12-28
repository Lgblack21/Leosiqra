// Gaya tombol website publik. Dipakai di dalam `.situs` (globals.css).
const dasar =
  'group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 py-3 text-center fs-15 font-bold transition-all duration-200 active:translate-y-0';

export const tombolBiru = `${dasar} bg-brand-blue text-white shadow-[0_10px_24px_-12px_rgba(8,101,233,0.7)] hover:-translate-y-0.5 hover:bg-indigo-700`;
export const tombolGaris = `${dasar} border border-slate-200 bg-white text-brand-navy hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-brand-soft`;
export const tombolPutih = `${dasar} bg-white text-brand-navy hover:-translate-y-0.5 hover:bg-brand-soft`;
export const tombolGarisGelap = `${dasar} border border-white/30 text-white hover:-translate-y-0.5 hover:bg-white/10`;
export const kartu =
  'rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(7,27,89,0.04),0_16px_40px_-28px_rgba(7,27,89,0.25)]';

import { FadeImg } from '@/components/ui/FadeImg';
import { heroImage } from '@/components/dashboard/scene/images';
import type { KunciArtikel } from '@/lib/bahasa/artikelLibur';
import { parseYmd, ymd } from '@/lib/hariLibur';
import { cn } from '@/lib/utils';

export const jarakHari = (a: Date, b: Date) =>
  Math.round((parseYmd(ymd(b)).getTime() - parseYmd(ymd(a)).getTime()) / 86400_000);

const GAYA: Record<KunciArtikel, { bg: string; hias: [string, string, string] }> = {
  tahunbaru: { bg: 'from-[#1e1b4b] via-[#5b21b6] to-[#f59e0b]', hias: ['🎆', '🎉', '✨'] },
  isra: { bg: 'from-[#0f172a] via-[#1e3a8a] to-[#0891b2]', hias: ['🌙', '🕌', '⭐'] },
  imlek: { bg: 'from-[#7f1d1d] via-[#dc2626] to-[#f59e0b]', hias: ['🏮', '🧧', '🐉'] },
  nyepi: { bg: 'from-[#020617] via-[#1e293b] to-[#475569]', hias: ['🕯️', '🌑', '🌿'] },
  idulfitri: { bg: 'from-[#064e3b] via-[#059669] to-[#fbbf24]', hias: ['🕌', '🌙', '✨'] },
  wafat: { bg: 'from-[#1e1b4b] via-[#4c1d95] to-[#78716c]', hias: ['✝️', '🕊️', '🌿'] },
  paskah: { bg: 'from-[#0d9488] via-[#34d399] to-[#fde047]', hias: ['🐣', '🥚', '🌷'] },
  buruh: { bg: 'from-[#1e3a8a] via-[#ea580c] to-[#facc15]', hias: ['👷', '⚙️', '🛠️'] },
  kenaikan: { bg: 'from-[#0369a1] via-[#38bdf8] to-[#fde68a]', hias: ['☁️', '🕊️', '✨'] },
  iduladha: { bg: 'from-[#14532d] via-[#15803d] to-[#a3e635]', hias: ['🐐', '🕌', '🌙'] },
  waisak: { bg: 'from-[#312e81] via-[#a21caf] to-[#fb923c]', hias: ['🪷', '🌕', '🏮'] },
  pancasila: { bg: 'from-[#7f1d1d] via-[#b91c1c] to-[#ca8a04]', hias: ['🦅', '⭐', '🇮🇩'] },
  hijri: { bg: 'from-[#042f2e] via-[#0f766e] to-[#ca8a04]', hias: ['🌙', '🕌', '🔥'] },
  merdeka: { bg: 'from-[#991b1b] via-[#ef4444] to-[#fca5a5]', hias: ['🇮🇩', '🎉', '🎈'] },
  maulid: { bg: 'from-[#134e4a] via-[#0d9488] to-[#84cc16]', hias: ['🕌', '🌙', '⭐'] },
  natal: { bg: 'from-[#14532d] via-[#166534] to-[#dc2626]', hias: ['🎄', '❄️', '✨'] },
};
const UMUM = { bg: 'from-rose-500 via-orange-400 to-amber-300', hias: ['🎉', '📅', '✨'] };

export function SampulLibur({ kunci, besar }: { kunci: KunciArtikel | null; besar?: boolean }) {
  const img = kunci && heroImage(`hari/${kunci}`);
  if (img)
    return (
      <FadeImg
        src={img.src}
        alt=""
        decoding="async"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover object-[70%_60%]"
      />
    );
  const { bg, hias } = kunci ? GAYA[kunci] : UMUM;
  return (
    <span aria-hidden className={cn('absolute inset-0 block overflow-hidden bg-gradient-to-br', bg)}>
      <span className="absolute -right-10 -top-14 h-56 w-56 rounded-full bg-white/10" />
      <span className="absolute -right-2 -top-6 h-36 w-36 rounded-full bg-white/10" />
      <span
        className={cn(
          'absolute leading-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.35)]',
          besar ? 'right-16 top-10 text-[76px]' : 'right-6 top-3 text-[60px]',
        )}
      >
        {hias[0]}
      </span>
      <span
        className={cn('absolute leading-none', besar ? 'right-40 top-9 text-[36px]' : 'right-24 top-3 text-[28px]')}
      >
        {hias[1]}
      </span>
      <span
        className={cn(
          'absolute leading-none opacity-90',
          besar ? 'right-[156px] top-[88px] text-[24px]' : 'right-[92px] top-12 text-[18px]',
        )}
      >
        {hias[2]}
      </span>
    </span>
  );
}

// Gelombang biru halus (senada gelombang di lambang Leosiqra) untuk dasar panel navy.
// Pola 1440 px digambar dua kali di lebar 200%, lalu digeser 50% → berulang tanpa sambungan.
const LAPIS = [
  { d: 'M0 150C240 90 480 90 720 150S1200 210 1440 150 1920 90 2160 150 2640 210 2880 150V320H0Z', isi: '#0865e9', o: 0.35 },
  { d: 'M0 190C240 250 480 250 720 190S1200 130 1440 190 1920 250 2160 190 2640 130 2880 190V320H0Z', isi: '#0b4fc4', o: 0.55 },
  { d: 'M0 240C240 205 480 205 720 240S1200 275 1440 240 1920 205 2160 240 2640 275 2880 240V320H0Z', isi: '#48a5ff', o: 0.28 },
];

export function Gelombang({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden ${className}`}>
      {LAPIS.map((l) => (
        <svg
          key={l.d}
          viewBox="0 0 2880 320"
          preserveAspectRatio="none"
          className="gelombang-lapis absolute bottom-0 left-0 h-full w-[200%] max-w-none"
        >
          <path d={l.d} fill={l.isi} opacity={l.o} />
        </svg>
      ))}
    </div>
  );
}

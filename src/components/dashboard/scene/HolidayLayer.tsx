'use client';

// Hiasan hari raya di kartu sapaan (theme.ts): Natal, Tahun Baru, Imlek, Ramadan, Lebaran.
// HolidaySky = lapis langit (salju, kembang api, lampion, ketupat); HolidayGround/HolidayFront
// masuk ke NearLayer (bingkai 0 190 1200 210, GROUND 322) di antara lapis pemandangan.
// Semua animasi mati saat prefers-reduced-motion (.sky-* di globals.css).
import type { ScenePalette } from './palette';
import type { HolidayTheme } from './theme';
import { GROUND } from './Landscapes';

const SNOW = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 37 + ((i * i * 7) % 23)) % 100,
  s: 2 + (i % 4),
  dur: 7 + (i % 6) * 1.6,
  delay: -((i * 1.37) % 12),
}));

// Untai lampu Natal / lampion: titik-titik sepanjang lengkung kabel di tepi atas kartu.
const garland = (n: number, sag: number) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    return { x: t * 100, y: 4 + Math.sin(Math.PI * ((t * 3) % 1)) * sag };
  });

export function HolidaySky({ theme, night, painted = false }: { theme: HolidayTheme; night: boolean; painted?: boolean }) {
  if (theme === 'natal') {
    const bulbs = garland(27, 9);
    const colors = ['#f87171', '#fde047', '#4ade80', '#60a5fa', '#f472b6'];
    return (
      <>
        <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-6 w-full md:h-8">
          {[0, 1, 2].map((k) => (
            <path key={k} d={`M${k * 33.3} 4 Q${k * 33.3 + 16.7} 16 ${k * 33.3 + 33.3} 4`} stroke="#14532d" strokeWidth="0.6" fill="none" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {bulbs.map((b, i) => (
          <span
            key={i}
            className="sky-bulb absolute h-2 w-1.5 rounded-full md:h-2.5 md:w-2"
            style={{
              left: `${b.x}%`,
              top: `${(b.y / 20) * 2}rem`,
              background: colors[i % colors.length],
              boxShadow: `0 0 10px 2px ${colors[i % colors.length]}`,
              animationDelay: `${(i % 5) * 0.4}s`,
            }}
          />
        ))}
        {SNOW.map((f, i) => (
          <span
            key={`s${i}`}
            className="sky-snow absolute top-0 rounded-full bg-white"
            style={{
              left: `${f.x}%`,
              width: f.s,
              height: f.s,
              opacity: 0.85,
              animationDuration: `${f.dur}s`,
              animationDelay: `${f.delay}s`,
            }}
          />
        ))}
      </>
    );
  }

  if (theme === 'tahunbaru') {
    const bursts = [
      { l: 62, t: 22, c: '#fde047', d: 0, s: 1 },
      { l: 80, t: 12, c: '#f472b6', d: -1.1, s: 1.2 },
      { l: 92, t: 30, c: '#60a5fa', d: -2.3, s: 0.85 },
      { l: 48, t: 10, c: '#4ade80', d: -3.1, s: 0.75 },
      { l: 72, t: 38, c: '#fb923c', d: -0.6, s: 0.7 },
    ];
    return (
      <>
        {/* Ilustrasi Tahun Baru sudah melukis kembang api sendiri → cukup konfeti. */}
        {!painted && bursts.map((b, i) => (
          <svg
            key={i}
            viewBox="-50 -50 100 100"
            className="sky-firework absolute h-28 w-28 -translate-x-1/2 -translate-y-1/2 md:h-36 md:w-36"
            style={{ left: `${b.l}%`, top: `${b.t}%`, animationDelay: `${b.d}s`, scale: b.s }}
          >
            {Array.from({ length: 14 }, (_, k) => (
              <g key={k} transform={`rotate(${(k * 360) / 14})`}>
                <line x1="0" y1="-12" x2="0" y2="-40" stroke={b.c} strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="0" cy="-45" r="2.2" fill="#fff" />
              </g>
            ))}
            <circle r="6" fill={b.c} opacity="0.7" />
          </svg>
        ))}
        {Array.from({ length: 22 }, (_, i) => (
          <span
            key={`c${i}`}
            className="sky-snow absolute top-0 h-2 w-1 rounded-[1px]"
            style={{
              left: `${(i * 41 + 7) % 100}%`,
              background: ['#fde047', '#f472b6', '#60a5fa', '#4ade80', '#ffffff'][i % 5],
              animationDuration: `${6 + (i % 5)}s`,
              animationDelay: `${-((i * 1.7) % 9)}s`,
            }}
          />
        ))}
      </>
    );
  }

  if (theme === 'imlek') {
    // Untai lampion kecil di tepi atas + tiga lampion besar berayun di kanan.
    const small = garland(12, 7);
    return (
      <>
        <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-6 w-full md:h-8">
          {[0, 1, 2].map((k) => (
            <path key={k} d={`M${k * 33.3} 3 Q${k * 33.3 + 16.7} 14 ${k * 33.3 + 33.3} 3`} stroke="#fbbf24" strokeWidth="0.6" fill="none" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {small.map((b, i) => (
          <span key={i} className="absolute -translate-x-1/2" style={{ left: `${b.x}%`, top: `${(b.y / 20) * 1.8}rem` }}>
            <Lantern size={16} />
          </span>
        ))}
        {[
          { r: '4%', h: 70, s: 54, d: 0 },
          { r: '13%', h: 36, s: 42, d: -1.2 },
          { r: '22%', h: 58, s: 34, d: -2 },
        ].map((l, i) => (
          <div key={`L${i}`} className="sky-swing absolute top-0 hidden origin-top md:block" style={{ right: l.r, animationDelay: `${l.d}s` }}>
            <div className="mx-auto w-px bg-[#fbbf24]" style={{ height: l.h }} />
            <Lantern size={l.s} glow={night} />
          </div>
        ))}
        {Array.from({ length: 14 }, (_, i) => (
          <span
            key={`g${i}`}
            className="sky-twinkle absolute rounded-full bg-[#fde68a]"
            style={{
              left: `${(i * 47 + 11) % 100}%`,
              top: `${12 + ((i * 29) % 50)}%`,
              width: 3,
              height: 3,
              boxShadow: '0 0 8px 2px #fbbf24',
              animationDelay: `${(i % 6) * 0.5}s`,
            }}
          />
        ))}
      </>
    );
  }

  if (theme === 'ramadan') {
    return (
      <>
        {[
          { r: '5%', h: 56, s: 46, d: 0 },
          { r: '14%', h: 28, s: 36, d: -1.4 },
          { r: '23%', h: 46, s: 30, d: -0.7 },
        ].map((l, i) => (
          <div key={i} className="sky-swing absolute top-0 origin-top" style={{ right: l.r, animationDelay: `${l.d}s` }}>
            <div className="mx-auto w-px bg-[#fcd34d]/80" style={{ height: l.h }} />
            <Fanous size={l.s} />
          </div>
        ))}
        {/* Bintang emas bertebaran (juga siang hari, biar terasa suasananya) */}
        {Array.from({ length: 12 }, (_, i) => (
          <span
            key={`st${i}`}
            className="sky-twinkle absolute text-[#fde68a]"
            style={{ left: `${(i * 53 + 17) % 96}%`, top: `${8 + ((i * 31) % 44)}%`, fontSize: 8 + (i % 3) * 3, animationDelay: `${(i % 5) * 0.6}s` }}
          >
            ✦
          </span>
        ))}
      </>
    );
  }

  // Lebaran: ketupat berayun + kilau emas.
  return (
    <>
      {[
        { r: '4%', h: 48, s: 44, d: 0 },
        { r: '12%', h: 22, s: 34, d: -1.1 },
        { r: '20%', h: 40, s: 28, d: -2.2 },
      ].map((l, i) => (
        <div key={i} className="sky-swing absolute top-0 origin-top" style={{ right: l.r, animationDelay: `${l.d}s` }}>
          <div className="mx-auto w-px bg-[#fde68a]/80" style={{ height: l.h }} />
          <Ketupat size={l.s} />
        </div>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <span
          key={`st${i}`}
          className="sky-twinkle absolute text-[#fef3c7]"
          style={{ left: `${(i * 53 + 17) % 96}%`, top: `${8 + ((i * 31) % 44)}%`, fontSize: 8 + (i % 3) * 3, animationDelay: `${(i % 5) * 0.6}s` }}
        >
          ✦
        </span>
      ))}
    </>
  );
}

export function Lantern({ size, glow = false }: { size: number; glow?: boolean }) {
  return (
    <svg width={size} height={size * 1.35} viewBox="-6 -6 52 66" overflow="visible">
      {/* Cahaya lampion (tanpa CSS filter — blur bikin kedip hitam di Chrome Android) */}
      <ellipse cx="20" cy="22" rx="26" ry="24" fill="#f87171" opacity={glow ? 0.28 : 0.12} />
      <rect x="13" y="0" width="14" height="5" rx="1.5" fill="#f59e0b" />
      <ellipse cx="20" cy="22" rx="18" ry="16" fill="#dc2626" />
      <ellipse cx="20" cy="22" rx="10" ry="16" fill="none" stroke="#fca5a5" strokeWidth="1.4" opacity="0.6" />
      <ellipse cx="14" cy="16" rx="4" ry="6" fill="#ffffff" opacity="0.18" />
      <rect x="13" y="37" width="14" height="4" rx="1.5" fill="#f59e0b" />
      <path d="M17 41 V52 M20 41 V54 M23 41 V52" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function Fanous({ size }: { size: number }) {
  return (
    <svg width={size} height={size * 1.6} viewBox="0 0 40 64" overflow="visible">
      <ellipse cx="20" cy="32" rx="24" ry="24" fill="#fbbf24" opacity="0.2" />
      <path d="M20 0 L26 8 H14 Z" fill="#d4a017" />
      <path d="M10 10 H30 L34 18 H6 Z" fill="#b8860b" />
      <path d="M8 18 H32 L28 46 H12 Z" fill="#fde68a" />
      <path d="M8 18 H32 L28 46 H12 Z M20 18 V46 M14 18 L16 46 M26 18 L24 46" stroke="#92400e" strokeWidth="1.2" fill="none" />
      <ellipse cx="20" cy="32" rx="5" ry="8" fill="#fff7d6" opacity="0.9" />
      <path d="M12 46 H28 L24 54 H16 Z" fill="#b8860b" />
      <circle cx="20" cy="58" r="3" fill="#d4a017" />
    </svg>
  );
}

function Ketupat({ size }: { size: number }) {
  return (
    <svg width={size} height={size * 1.5} viewBox="0 0 40 60">
      <path d="M20 4 L38 24 L20 44 L2 24 Z" fill="#65a30d" />
      <path d="M20 4 L38 24 L20 44 L2 24 Z" fill="url(#ketupatWeave)" />
      <defs>
        <pattern id="ketupatWeave" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="4" height="8" fill="#a3e635" />
          <rect x="4" width="4" height="8" fill="#4d7c0f" />
        </pattern>
      </defs>
      <path d="M20 4 L38 24 L20 44 L2 24 Z" fill="none" stroke="#365314" strokeWidth="1.5" />
      <path d="M20 44 Q16 52 12 58 M20 44 Q24 52 28 58" stroke="#84cc16" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

// Siluet masjid (Ramadan & Lebaran) — kubah bawang + dua menara, jendela menyala sore/malam.
function Mosque({ x, s, pal, lit }: { x: number; s: number; pal: ScenePalette; lit: boolean }) {
  const b = GROUND + 34;
  return (
    <g transform={`translate(${x} ${b}) scale(${s})`}>
      <g fill={pal.city}>
        <rect x="-60" y="-50" width="120" height="50" />
        <path d="M-40 -50 Q-40 -96 0 -112 Q40 -96 40 -50 Z" />
        <rect x="-1.5" y="-128" width="3" height="18" />
        {[-82, 82].map((mx) => (
          <g key={mx}>
            <rect x={mx - 7} y="-120" width="14" height="120" />
            <path d={`M${mx - 9} -120 Q${mx} -142 ${mx + 9} -120 Z`} />
            <rect x={mx - 10} y="-92" width="20" height="4" />
          </g>
        ))}
      </g>
      <path d="M0 -138 a6 6 0 1 0 4 10 a7 7 0 1 1 -4 -10 Z" fill="#fde68a" />
      <path d="M-34 -58 Q-34 -92 0 -104" stroke={pal.rim} strokeWidth="3" fill="none" opacity="0.35" />
      <g fill={lit ? pal.lamp : pal.rim} opacity={lit ? 0.95 : 0.25}>
        {[-40, -16, 8, 32].map((wx) => (
          <path key={wx} d={`M${wx} -10 V-30 Q${wx + 4} -38 ${wx + 8} -30 V-10 Z`} />
        ))}
      </g>
    </g>
  );
}

function ChristmasTree({ x, pal }: { x: number; pal: ScenePalette }) {
  const b = GROUND + 36;
  const lights = ['#f87171', '#fde047', '#60a5fa', '#f472b6'];
  return (
    <g transform={`translate(${x} ${b})`}>
      <rect x="-4" y="-12" width="8" height="12" fill="#78350f" />
      <path d="M0 -96 L30 -50 H18 L40 -12 H-40 L-18 -50 H-30 Z" fill="#166534" />
      <path d="M0 -96 L30 -50 H18 L40 -12 H-40 L-18 -50 H-30 Z" fill={pal.rim} opacity="0.12" />
      <path d="M-14 -66 Q4 -58 18 -70 M-26 -34 Q2 -22 30 -36" stroke="#fde68a" strokeWidth="2" fill="none" />
      {[
        [-8, -70],
        [10, -60],
        [-18, -42],
        [4, -40],
        [22, -30],
        [-28, -22],
        [-4, -24],
      ].map(([lx, ly], i) => (
        <circle key={i} className="sky-bulb" cx={lx} cy={ly} r="3.2" fill={lights[i % 4]} style={{ animationDelay: `${(i % 4) * 0.35}s` }} />
      ))}
      <path d="M0 -112 l4 9 l10 1 l-7 7 l2 10 l-9 -5 l-9 5 l2 -10 l-7 -7 l10 -1 Z" fill="#fde047" className="sky-pulse" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
    </g>
  );
}

export function HolidayGround({ theme, pal, dusk }: { theme: HolidayTheme; pal: ScenePalette; dusk: boolean }) {
  if (theme === 'natal') return <ChristmasTree x={760} pal={pal} />;
  if (theme === 'ramadan' || theme === 'lebaran') return <Mosque x={560} s={0.82} pal={pal} lit={dusk} />;
  return null;
}

// Salju menumpuk di tanah depan (Natal).
export function HolidayFront({ theme }: { theme: HolidayTheme }) {
  if (theme !== 'natal') return null;
  return (
    <path
      d="M0 390 C 140 378, 300 394, 460 384 S 780 380, 940 390 S 1120 380, 1200 384 V400 H0 Z"
      fill="#f8fafc"
      opacity="0.92"
    />
  );
}

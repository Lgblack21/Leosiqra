'use client';

// Tanpa filter blur: blur di bawah overlay bikin kedipan hitam di Chrome Android.
// Animasi mati saat prefers-reduced-motion (lihat .sky-* di globals.css).
export type SkyPeriod = 'morning' | 'day' | 'evening' | 'night';

export const skyPeriod = (hour: number): SkyPeriod =>
  hour < 4 || hour >= 19 ? 'night' : hour < 11 ? 'morning' : hour < 15 ? 'day' : 'evening';

const PALETTE: Record<
  SkyPeriod,
  { hills: string; city: string; far: string; road: string; lamp: string; scrim: string; forestBack: string; forestFront: string; window: string; windowOn: number }
> = {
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
  },
};

// Gedung: [x, lebar, tinggi]. Tetap (bukan acak) supaya tidak berubah tiap render.
const BUILDINGS: [number, number, number][] = [
  [10, 46, 96],
  [60, 38, 140],
  [102, 56, 112],
  [162, 34, 178],
  [200, 60, 124],
  [264, 44, 92],
  [312, 52, 158],
  [368, 40, 206],
  [412, 64, 134],
  [480, 36, 104],
  [520, 58, 172],
  [582, 42, 120],
  [628, 60, 150],
  [692, 38, 98],
  [734, 54, 188],
  [792, 46, 128],
  [842, 62, 110],
  [908, 40, 164],
  [952, 56, 136],
  [1012, 36, 94],
  [1052, 58, 146],
  [1114, 44, 118],
  [1160, 40, 90],
];
const GROUND = 322;
// Tinggi gedung diskalakan ke bidang kota yang lebih pendek (atap tidak terpotong, siluet naik-turun).
const CITY = BUILDINGS.map(([x, w, h]) => [x, w, Math.round(h * 0.5) + 8] as [number, number, number]);
// Lapis kota jauh (lebih kecil & pucat), digeser pelan → kesan kedalaman.
const FAR: [number, number, number][] = Array.from({ length: 30 }, (_, i) => [i * 40 + ((i * 13) % 9), 26 + ((i * 7) % 4) * 6, 40 + ((i * 29) % 7) * 14]);
// Mobil di jalan: [jalur, durasi detik, jeda, arah balik?]
const CARS: [number, number, number, boolean][] = [
  [0, 16, 0, false],
  [0, 22, -9, false],
  [1, 19, -4, true],
  [1, 27, -15, true],
];

// Pohon: [x, skala, jenis] — 0 cemara, 1 rindang.
const TREES_BACK: [number, number, 0 | 1][] = Array.from({ length: 34 }, (_, i) => [
  i * 36 + ((i * 17) % 13),
  0.8 + ((i * 7) % 5) * 0.1,
  (i % 3 === 0 ? 1 : 0) as 0 | 1,
]);
const TREES_FRONT: [number, number, 0 | 1][] = Array.from({ length: 22 }, (_, i) => [
  i * 56 + ((i * 23) % 19) - 10,
  1 + ((i * 5) % 4) * 0.15,
  (i % 2 === 0 ? 0 : 1) as 0 | 1,
]);

const STARS = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 37 + ((i * i * 13) % 29)) % 100,
  y: (i * 23 + ((i * 7) % 17)) % 58,
  r: i % 5 === 0 ? 1.6 : 1,
  d: (i % 7) * 0.6,
}));

const Tree = ({ x, s, kind, base, color }: { x: number; s: number; kind: 0 | 1; base: number; color: string }) =>
  kind === 0 ? (
    <path
      d={`M${x} ${base - 46 * s} L${x + 15 * s} ${base} L${x - 15 * s} ${base} Z M${x} ${base - 66 * s} L${x + 11 * s} ${base - 30 * s} L${x - 11 * s} ${base - 30 * s} Z`}
      fill={color}
    />
  ) : (
    <g fill={color}>
      <rect x={x - 2.5 * s} y={base - 16 * s} width={5 * s} height={16 * s} />
      <circle cx={x} cy={base - 30 * s} r={17 * s} />
      <circle cx={x - 11 * s} cy={base - 20 * s} r={11 * s} />
      <circle cx={x + 11 * s} cy={base - 21 * s} r={12 * s} />
    </g>
  );

export function SkyScene({ now }: { now: Date | null }) {
  const h = now ? now.getHours() + now.getMinutes() / 60 : 12;
  const period = skyPeriod(Math.floor(h));
  const pal = PALETTE[period];
  const night = period === 'night';

  // Matahari 05.00–19.00, bulan 19.00–05.00. HP: busur kecil di pojok kanan atas supaya tidak di belakang angka.
  const sunP = Math.min(1, Math.max(0, (h - 5) / 14));
  const moonP = Math.min(1, Math.max(0, ((h - 19 + 24) % 24) / 10));
  const p = night ? moonP : sunP;
  const arc = Math.sin(Math.PI * p);
  const pos = {
    '--l': `${36 + p * 44}%`,
    '--t': `${52 - arc * 40}%`,
    '--lm': `${66 + p * 24}%`,
    '--tm': `${78 - arc * 40}px`,
  } as React.CSSProperties;
  const sunColor = period === 'evening' ? ['#fff7ed', '#fdba74', '#fb7185'] : ['#fffbeb', '#fde68a', '#fbbf24'];

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {night && (
        <>
          {STARS.map((st, i) => (
            <span
              key={i}
              className="sky-twinkle absolute rounded-full bg-white"
              style={{
                left: `${st.x}%`,
                top: `${st.y}%`,
                width: st.r * 2,
                height: st.r * 2,
                animationDelay: `${st.d}s`,
              }}
            />
          ))}
          <span className="sky-shoot absolute left-[18%] top-[8%] h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent to-white" />
        </>
      )}

      <div
        className="absolute left-[var(--lm)] top-[var(--tm)] -translate-x-1/2 -translate-y-1/2 scale-75 md:left-[var(--l)] md:top-[var(--t)] md:scale-100"
        style={pos}
      >
        {night ? (
          <div className="sky-float relative h-16 w-16 md:h-20 md:w-20">
            <div className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(254,243,199,0.28),transparent_68%)]" />
            <svg viewBox="0 0 80 80" className="relative h-full w-full">
              <defs>
                <mask id="moonCut">
                  <rect width="80" height="80" fill="white" />
                  <circle cx="54" cy="30" r="27" fill="black" />
                </mask>
              </defs>
              <circle cx="40" cy="40" r="30" fill="#fef3c7" mask="url(#moonCut)" />
              <circle cx="27" cy="48" r="3.5" fill="#fde68a" mask="url(#moonCut)" />
              <circle cx="22" cy="34" r="2.2" fill="#fde68a" mask="url(#moonCut)" />
            </svg>
          </div>
        ) : (
          <div className="relative h-16 w-16 md:h-20 md:w-20">
            <div
              className="absolute -inset-10 rounded-full"
              style={{ background: `radial-gradient(circle, ${sunColor[1]}66, transparent 66%)` }}
            />
            <svg
              viewBox="-60 -60 120 120"
              className="sky-spin absolute -inset-5 h-[calc(100%+2.5rem)] w-[calc(100%+2.5rem)]"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <rect
                  key={i}
                  x="-2"
                  y="-58"
                  width="4"
                  height="14"
                  rx="2"
                  fill={sunColor[1]}
                  opacity="0.75"
                  transform={`rotate(${i * 30})`}
                />
              ))}
            </svg>
            <div
              className="sky-pulse absolute inset-0 rounded-full"
              style={{
                background: `radial-gradient(circle at 38% 35%, ${sunColor[0]}, ${sunColor[1]} 55%, ${sunColor[2]})`,
              }}
            />
          </div>
        )}
      </div>

      {!night && (
        <>
          {[
            { t: 34, s: 1, d: 0, dur: 70 },
            { t: 92, s: 0.7, d: -28, dur: 90 },
            { t: 10, s: 0.55, d: -55, dur: 110 },
          ].map((c, i) => (
            <div
              key={i}
              className="sky-cloud absolute left-0"
              style={{ top: c.t, animationDuration: `${c.dur}s`, animationDelay: `${c.d}s` }}
            >
              <svg width={150 * c.s} height={50 * c.s} viewBox="0 0 150 50">
                <g fill="white" opacity={period === 'evening' ? 0.3 : 0.42}>
                  <ellipse cx="45" cy="34" rx="40" ry="14" />
                  <ellipse cx="78" cy="24" rx="30" ry="20" />
                  <ellipse cx="108" cy="34" rx="36" ry="13" />
                </g>
              </svg>
            </div>
          ))}
          {period === 'morning' && (
            <div className="sky-birds absolute left-0 top-[18%]">
              <svg
                width="90"
                height="30"
                viewBox="0 0 90 30"
                fill="none"
                stroke="#312e81"
                strokeOpacity="0.55"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path className="sky-flap" d="M4 12 q6 -7 12 0 q6 -7 12 0" />
                <path className="sky-flap" style={{ animationDelay: '0.25s' }} d="M40 20 q5 -6 10 0 q5 -6 10 0" />
                <path className="sky-flap" style={{ animationDelay: '0.5s' }} d="M66 8 q4 -5 8 0 q4 -5 8 0" />
              </svg>
            </div>
          )}
        </>
      )}

      {/* Pesawat berkedip melintas (sore & malam). */}
      {(night || period === 'evening') && (
        <div className="sky-plane absolute left-0 top-[14%]">
          <svg width="34" height="12" viewBox="0 0 34 12">
            <rect x="4" y="5" width="22" height="2.4" rx="1.2" fill="white" opacity="0.55" />
            <circle className="sky-blink" cx="4" cy="6" r="2" fill="#f87171" />
            <circle className="sky-blink" style={{ animationDelay: '1.2s' }} cx="27" cy="6" r="1.6" fill="#ffffff" />
          </svg>
        </div>
      )}

      {/* Kota jauh: dua salinan berdampingan, digeser setengah lebar → putaran mulus. */}
      <div className="absolute inset-x-0 bottom-[20%] h-[22%] overflow-hidden md:bottom-[24%] md:h-[24%]" style={{ opacity: night ? 0.9 : 0.55 }}>
        <div className="sky-drift flex h-full w-[200%]">
          {[0, 1].map((k) => (
            <svg key={k} viewBox="0 0 1200 200" preserveAspectRatio="none" className="h-full w-1/2">
              <g fill={pal.far}>
                {FAR.map(([x, w, hgt], i) => (
                  <rect key={i} x={x} y={200 - hgt} width={w} height={hgt} rx="2" />
                ))}
              </g>
              {night &&
                FAR.map(([x, w, hgt], i) =>
                  i % 3 === 0 ? <rect key={`w${i}`} x={x + w / 2 - 2} y={200 - hgt + 10} width="4" height="5" fill={pal.window} opacity="0.5" /> : null,
                )}
            </svg>
          ))}
        </div>
      </div>

      <svg
        viewBox="0 190 1200 210"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-[44%] w-full md:h-[50%]"
      >
        <path
          d={`M0 ${GROUND - 30} C 180 ${GROUND - 120}, 330 ${GROUND - 40}, 520 ${GROUND - 100} S 860 ${GROUND - 30}, 1020 ${GROUND - 110} S 1160 ${GROUND - 60}, 1200 ${GROUND - 80} V400 H0 Z`}
          fill={pal.hills}
          opacity={night ? 0.55 : 0.35}
        />
        <g fill={pal.city} opacity={night ? 1 : 0.8}>
          {CITY.map(([x, w, hgt], i) => (
            <g key={i}>
              <rect x={x} y={GROUND - hgt} width={w} height={hgt + 4} rx="2" />
              {i % 4 === 1 && <rect x={x + w / 2 - 1.5} y={GROUND - hgt - 16} width="3" height="16" />}
              {i % 4 === 1 && night && (
                <circle className="sky-blink" cx={x + w / 2} cy={GROUND - hgt - 17} r="3" fill="#f87171" />
              )}
            </g>
          ))}
        </g>
        <g fill={pal.window}>
          {CITY.flatMap(([x, w, hgt], i) =>
            Array.from({ length: Math.floor((hgt - 6) / 18) }, (_, r) =>
              Array.from({ length: Math.floor(w / 16) }, (_, c) => {
                const on = ((i * 7 + r * 3 + c * 5) % 10) / 10 < pal.windowOn;
                return on ? (
                  <rect
                    key={`${i}-${r}-${c}`}
                    x={x + 6 + c * 16}
                    y={GROUND - hgt + 8 + r * 18}
                    width="7"
                    height="8"
                    rx="1"
                    className={(i + r + c) % 9 === 0 ? 'sky-window' : undefined}
                  />
                ) : null;
              }),
            ),
          )}
        </g>
        {/* Jalan kota + lampu jalan + mobil lewat. */}
        <rect x="0" y={GROUND + 2} width="1200" height="18" fill={pal.road} />
        <g fill={pal.lamp} opacity={night || period === 'evening' ? 0.9 : 0.35}>
          {Array.from({ length: 13 }, (_, i) => (
            <rect key={i} x={i * 96 + 30} y={GROUND + 10} width="26" height="1.6" rx="0.8" />
          ))}
        </g>
        {CARS.map(([lane, dur, delay, rev], i) => (
          <g key={i} className={rev ? 'sky-car-rev' : 'sky-car'} style={{ animationDuration: `${dur}s`, animationDelay: `${delay}s` }}>
            <rect x="0" y={GROUND + (lane ? 12 : 5)} width="16" height="4.5" rx="2" fill={night ? '#111827' : '#334155'} opacity="0.9" />
            <circle cx={rev ? 0 : 16} cy={GROUND + (lane ? 14.2 : 7.2)} r="1.7" fill={night || period === 'evening' ? '#fef08a' : '#ffffff'} />
            <circle cx={rev ? 16 : 0} cy={GROUND + (lane ? 14.2 : 7.2)} r="1.4" fill="#f87171" />
            {(night || period === 'evening') && (
              <path d={rev ? `M0 ${GROUND + (lane ? 14.2 : 7.2)} l-26 -3 v6 Z` : `M16 ${GROUND + (lane ? 14.2 : 7.2)} l26 -3 v6 Z`} fill="#fef08a" opacity="0.22" />
            )}
          </g>
        ))}
        <path
          d={`M0 ${GROUND + 34} C 200 ${GROUND + 24}, 420 ${GROUND + 42}, 640 ${GROUND + 30} S 1000 ${GROUND + 40}, 1200 ${GROUND + 28} V400 H0 Z`}
          fill={pal.forestBack}
        />
        {TREES_BACK.map(([x, s, k], i) => (
          <Tree key={i} x={x} s={s * 0.55} kind={k} base={GROUND + 44} color={pal.forestBack} />
        ))}
        <path
          d={`M0 ${GROUND + 64} C 260 ${GROUND + 50}, 520 ${GROUND + 74}, 760 ${GROUND + 58} S 1080 ${GROUND + 70}, 1200 ${GROUND + 54} V400 H0 Z`}
          fill={pal.forestFront}
        />
        {TREES_FRONT.map(([x, s, k], i) => (
          <Tree key={i} x={x} s={s * 0.62} kind={k} base={GROUND + 76} color={pal.forestFront} />
        ))}
      </svg>

      {/* Bayangan lembut di sisi teks: angka & sapaan selalu terbaca di atas jendela gedung. */}
      <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${pal.scrim} 0%, ${pal.scrim.replace(/[\d.]+\)$/, '0.12)')} 48%, transparent 72%)` }} />
    </div>
  );
}

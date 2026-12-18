'use client';

// Lima lokasi latar kartu sapaan (ganti tiap hari, lihat theme.ts).
// - FarLayer: lapis jauh (gunung, kota jauh), bingkai 1200×200, dasar = cakrawala.
// - NearLayer: lapis dekat, bingkai "0 190 1200 210" (GROUND = 322). Di HP yang
//   kelihatan cuma tengah (±x 230–970) dan di desktop bagian atas terpotong
//   sampai ±y 226 — taruh yang penting di tengah, yang tinggi di FarLayer.
// `ground` = hiasan hari raya di antara lapis belakang & depan (masjid, pohon Natal),
// `front` = di atas segalanya (salju di tanah).
import type { ReactNode } from 'react';
import type { SkyPeriod } from '../SkyScene';
import type { ScenePalette } from './palette';
import type { Place } from './theme';

export const GROUND = 322;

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
// Tinggi gedung diskalakan ke bidang kota yang lebih pendek (atap tidak terpotong, siluet naik-turun).
const CITY = BUILDINGS.map(([x, w, h]) => [x, w, Math.round(h * 0.5) + 8] as [number, number, number]);
// Lapis kota jauh (lebih kecil & pucat), digeser pelan → kesan kedalaman.
export const FAR: [number, number, number][] = Array.from({ length: 30 }, (_, i) => [
  i * 40 + ((i * 13) % 9),
  26 + ((i * 7) % 4) * 6,
  40 + ((i * 29) % 7) * 14,
]);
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

export const Tree = ({ x, s, kind, base, color }: { x: number; s: number; kind: 0 | 1; base: number; color: string }) =>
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

// Pohon kelapa: batang melengkung + 6 pelepah.
const Palm = ({ x, base, h, lean, color }: { x: number; base: number; h: number; lean: number; color: string }) => {
  const tx = x + lean;
  const ty = base - h;
  return (
    <g fill={color} stroke={color}>
      <path d={`M${x - 3} ${base} Q${x + lean * 0.2} ${base - h * 0.6} ${tx} ${ty} L${tx + 3} ${ty + 2} Q${x + lean * 0.25 + 4} ${base - h * 0.6} ${x + 4} ${base} Z`} strokeWidth="0" />
      {[-150, -120, -70, -35, -10, 20].map((a, i) => {
        const r = (a * Math.PI) / 180;
        const ex = tx + Math.cos(r) * 34;
        const ey = ty + Math.sin(r) * 34 + 14;
        const mx = tx + Math.cos(r) * 18;
        const my = ty + Math.sin(r) * 18 - 8;
        return <path key={i} d={`M${tx} ${ty} Q${mx} ${my} ${ex} ${ey}`} strokeWidth="5" strokeLinecap="round" fill="none" />;
      })}
    </g>
  );
};

// Rumah kecil berjendela (lampu menyala sore/malam).
const House = ({ x, base, w, h, pal, lit }: { x: number; base: number; w: number; h: number; pal: ScenePalette; lit: boolean }) => (
  <g>
    <rect x={x} y={base - h} width={w} height={h} fill={pal.wall} />
    <path d={`M${x - 6} ${base - h + 2} L${x + w / 2} ${base - h - w * 0.42} L${x + w + 6} ${base - h + 2} Z`} fill={pal.roof} />
    <rect x={x + w * 0.2} y={base - h * 0.62} width={w * 0.24} height={h * 0.3} rx="1" fill={lit ? pal.lamp : pal.roof} opacity={lit ? 0.95 : 0.35} />
    <rect x={x + w * 0.58} y={base - h * 0.62} width={w * 0.24} height={h * 0.3} rx="1" fill={lit ? pal.lamp : pal.roof} opacity={lit ? 0.75 : 0.35} />
  </g>
);

const Fireflies = ({ count, y0, y1 }: { count: number; y0: number; y1: number }) => (
  <g fill="#fef08a">
    {Array.from({ length: count }, (_, i) => (
      <circle
        key={i}
        className="sky-firefly"
        cx={(i * 211 + 37) % 1200}
        cy={y0 + ((i * 53) % Math.max(1, y1 - y0))}
        r={i % 3 === 0 ? 2.2 : 1.5}
        style={{ animationDelay: `${(i % 7) * -0.9}s`, animationDuration: `${4 + (i % 4)}s` }}
      />
    ))}
  </g>
);

// ── Lapis jauh ─────────────────────────────────────────────────────────────
export function FarLayer({ place, pal, night }: { place: Place; pal: ScenePalette; night: boolean }) {
  if (place === 'kota' || place === 'kereta') {
    // Kota jauh: dua salinan berdampingan, digeser setengah lebar → putaran mulus.
    return (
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
    );
  }
  if (place === 'pantai') return null;

  // Gunung: sawah = gunung api berasap; danau = deretan pegunungan.
  const volcano = place === 'sawah';
  return (
    <svg
      viewBox="0 0 1200 200"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 bottom-[26%] h-[50%] w-full md:bottom-[30%] md:h-[52%]"
    >
      <path
        d="M0 200 L0 150 L120 112 L230 140 L330 96 L430 132 L560 104 L700 138 L820 92 L940 128 L1060 100 L1200 136 L1200 200 Z"
        fill={pal.mtnFar}
        opacity={night ? 0.9 : 0.75}
      />
      {volcano ? (
        <g>
          <path d="M420 200 L568 92 Q600 82 632 92 L800 200 Z" fill={pal.mtnNear} />
          {/* Sisi yang kena cahaya + kawah */}
          <path d="M568 92 Q600 82 632 92 L682 134 Q636 122 614 142 Q600 114 568 92 Z" fill={pal.rim} opacity={night ? 0.18 : 0.35} />
          <path d="M574 94 Q600 100 626 94" stroke={pal.waterDeep} strokeWidth="3" fill="none" opacity="0.5" />
          {[0, 1, 2].map((i) => (
            <circle
              key={i}
              className="sky-smoke"
              cx={600 + i * 6}
              cy={78}
              r={10 + i * 3}
              fill={night ? '#6b7280' : '#ffffff'}
              opacity="0"
              style={{ animationDelay: `${i * -2.3}s` }}
            />
          ))}
        </g>
      ) : (
        <g>
          <path
            d="M0 200 L0 132 L90 96 L170 128 L260 70 L360 124 L470 82 L560 128 L660 60 L780 118 L880 78 L990 124 L1090 86 L1200 116 L1200 200 Z"
            fill={pal.mtnNear}
          />
          <g fill={pal.rim} opacity={night ? 0.2 : 0.4}>
            <path d="M260 70 L300 92 L282 96 L262 84 L244 90 Z" />
            <path d="M660 60 L708 88 L686 92 L662 76 L640 84 Z" />
            <path d="M880 78 L920 98 L900 100 L882 90 L866 94 Z" />
          </g>
        </g>
      )}
    </svg>
  );
}

// ── Lapis dekat ────────────────────────────────────────────────────────────
export function NearLayer({
  place,
  pal,
  period,
  ground,
  front,
}: {
  place: Place;
  pal: ScenePalette;
  period: SkyPeriod;
  ground?: ReactNode;
  front?: ReactNode;
}) {
  const night = period === 'night';
  const dusk = night || period === 'evening';
  return (
    <svg viewBox="0 190 1200 210" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-[44%] w-full md:h-[50%]">
      <defs>
        <linearGradient id="sceneWater" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.shimmer} stopOpacity={night ? 0.25 : 0.55} />
          <stop offset="0.12" stopColor={pal.water} />
          <stop offset="1" stopColor={pal.waterDeep} />
        </linearGradient>
      </defs>
      {place === 'kota' && <Kota pal={pal} night={night} dusk={dusk} ground={ground} />}
      {place === 'pantai' && <Pantai pal={pal} night={night} dusk={dusk} ground={ground} />}
      {place === 'sawah' && <Sawah pal={pal} night={night} dusk={dusk} ground={ground} />}
      {place === 'danau' && <Danau pal={pal} night={night} dusk={dusk} ground={ground} />}
      {place === 'kereta' && <Kereta pal={pal} night={night} dusk={dusk} ground={ground} />}
      {front}
    </svg>
  );
}

type P = { pal: ScenePalette; night: boolean; dusk: boolean; ground?: ReactNode };

function Forest({ pal }: { pal: ScenePalette }) {
  return (
    <>
      <path
        d={`M0 ${GROUND + 34} C 200 ${GROUND + 24}, 420 ${GROUND + 42}, 640 ${GROUND + 30} S 1000 ${GROUND + 40}, 1200 ${GROUND + 28} V400 H0 Z`}
        fill={pal.forestBack}
      />
      {TREES_BACK.map(([x, s, k], i) => (
        <Tree key={i} x={x} s={s * 0.55} kind={k} base={GROUND + 44} color={pal.forestBack} />
      ))}
    </>
  );
}
function ForestFront({ pal }: { pal: ScenePalette }) {
  return (
    <>
      <path
        d={`M0 ${GROUND + 64} C 260 ${GROUND + 50}, 520 ${GROUND + 74}, 760 ${GROUND + 58} S 1080 ${GROUND + 70}, 1200 ${GROUND + 54} V400 H0 Z`}
        fill={pal.forestFront}
      />
      {TREES_FRONT.map(([x, s, k], i) => (
        <Tree key={i} x={x} s={s * 0.62} kind={k} base={GROUND + 76} color={pal.forestFront} />
      ))}
    </>
  );
}

function Kota({ pal, night, dusk, ground }: P) {
  return (
    <g>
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
            {i % 4 === 1 && night && <circle className="sky-blink" cx={x + w / 2} cy={GROUND - hgt - 17} r="3" fill="#f87171" />}
          </g>
        ))}
      </g>
      {/* Tepi atap yang kena cahaya (rim light). */}
      <g fill={pal.rim} opacity={night ? 0.12 : 0.28}>
        {CITY.map(([x, w, hgt], i) => (
          <rect key={i} x={x + w - 5} y={GROUND - hgt} width="5" height={hgt} rx="2" />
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
      <g fill={pal.lamp} opacity={dusk ? 0.9 : 0.35}>
        {Array.from({ length: 13 }, (_, i) => (
          <rect key={i} x={i * 96 + 30} y={GROUND + 10} width="26" height="1.6" rx="0.8" />
        ))}
      </g>
      {CARS.map(([lane, dur, delay, rev], i) => (
        <g key={i} className={rev ? 'sky-car-rev' : 'sky-car'} style={{ animationDuration: `${dur}s`, animationDelay: `${delay}s` }}>
          <rect x="0" y={GROUND + (lane ? 12 : 5)} width="16" height="4.5" rx="2" fill={night ? '#111827' : '#334155'} opacity="0.9" />
          <circle cx={rev ? 0 : 16} cy={GROUND + (lane ? 14.2 : 7.2)} r="1.7" fill={dusk ? '#fef08a' : '#ffffff'} />
          <circle cx={rev ? 16 : 0} cy={GROUND + (lane ? 14.2 : 7.2)} r="1.4" fill="#f87171" />
          {dusk && (
            <path
              d={rev ? `M0 ${GROUND + (lane ? 14.2 : 7.2)} l-26 -3 v6 Z` : `M16 ${GROUND + (lane ? 14.2 : 7.2)} l26 -3 v6 Z`}
              fill="#fef08a"
              opacity="0.22"
            />
          )}
        </g>
      ))}
      <Forest pal={pal} />
      {ground}
      <ForestFront pal={pal} />
    </g>
  );
}

function Pantai({ pal, night, dusk, ground }: P) {
  const HZ = 290; // cakrawala laut
  return (
    <g>
      {/* Pulau-pulau jauh di cakrawala */}
      <path d={`M160 ${HZ} Q220 ${HZ - 26} 290 ${HZ - 10} Q330 ${HZ - 22} 380 ${HZ} Z`} fill={pal.mtnFar} />
      <path d={`M760 ${HZ} Q820 ${HZ - 18} 880 ${HZ - 6} Q930 ${HZ - 30} 990 ${HZ} Z`} fill={pal.mtnFar} opacity="0.85" />
      <rect x="0" y={HZ} width="1200" height={400 - HZ} fill="url(#sceneWater)" />
      {/* Kilau ombak */}
      <g fill={pal.shimmer}>
        {Array.from({ length: 26 }, (_, i) => (
          <rect
            key={i}
            className="sky-glint"
            x={(i * 173 + 40) % 1160}
            y={HZ + 6 + ((i * 29) % 58)}
            width={18 + (i % 4) * 10}
            height="1.8"
            rx="0.9"
            style={{ animationDelay: `${(i % 9) * -0.7}s` }}
          />
        ))}
      </g>
      {/* Perahu layar */}
      <g className="sky-boat">
        <path d={`M0 ${HZ + 14} h44 l-7 8 h-30 Z`} fill={night ? '#0b1030' : '#3b2a6b'} />
        <path d={`M22 ${HZ + 13} V${HZ - 30} L46 ${HZ + 8} Z`} fill={night ? '#c7d2fe' : '#ffffff'} opacity={night ? 0.6 : 0.95} />
        <path d={`M20 ${HZ + 11} L4 ${HZ + 10} L20 ${HZ - 18} Z`} fill={pal.roof} opacity="0.9" />
      </g>
      {/* Tanjung kecil + mercusuar (tengah, celah antara kolom teks & gelembung Leo) */}
      <path d={`M500 ${HZ + 8} Q540 ${HZ - 14} 600 ${HZ - 18} Q660 ${HZ - 16} 700 ${HZ + 8} Z`} fill={pal.forestBack} />
      <g transform={`translate(600 ${HZ - 14}) scale(0.62)`}>
        <path d="M-15 0 L-9 -66 H9 L15 0 Z" fill={pal.wall} />
        <path d="M-12 -28 H12 L13 -18 H-13 Z M-10 -52 H10 L11 -42 H-11 Z" fill={pal.roof} />
        <rect x="-11" y="-80" width="22" height="14" rx="2" fill={dusk ? pal.lamp : '#e0f2fe'} />
        <path d="M-15 -80 L0 -94 L15 -80 Z" fill={pal.roof} />
        {dusk && <path className="sky-beam" d="M0 -73 L-420 -120 L-420 -30 Z" fill={pal.lamp} opacity="0.18" />}
      </g>
      {/* Pantai pasir + buih */}
      <path d={`M0 352 C 220 336, 460 360, 700 346 S 1060 350, 1200 340 V400 H0 Z`} fill={pal.sand} />
      <path className="sky-foam" d={`M0 352 C 220 336, 460 360, 700 346 S 1060 350, 1200 340`} stroke="#ffffff" strokeOpacity={night ? 0.3 : 0.75} strokeWidth="3" fill="none" />
      {ground}
      {/* Kelapa depan */}
      <Palm x={70} base={400} h={120} lean={22} color={pal.forestFront} />
      <Palm x={150} base={400} h={92} lean={-14} color={pal.forestFront} />
      <Palm x={1120} base={400} h={110} lean={-26} color={pal.forestFront} />
      <path d={`M0 380 Q 120 366 260 384 V400 H0 Z M1000 386 Q1110 362 1200 372 V400 H1000 Z`} fill={pal.forestFront} />
      {night && <Fireflies count={8} y0={300} y1={340} />}
    </g>
  );
}

function Sawah({ pal, night, dusk, ground }: P) {
  // Terasering: pita berlapis bergelombang dengan tepi terang.
  const bands = [
    { y: 286, c: pal.fieldLight, a: 10 },
    { y: 304, c: pal.field, a: 14 },
    { y: 324, c: pal.fieldLight, a: 12 },
    { y: 346, c: pal.field, a: 16 },
    { y: 370, c: pal.forestBack, a: 12 },
  ];
  return (
    <g>
      {bands.map((b, i) => {
        const d = `M0 ${b.y} C 200 ${b.y - b.a}, 400 ${b.y + b.a}, 600 ${b.y - b.a / 2} S 1000 ${b.y + b.a}, 1200 ${b.y - b.a / 2}`;
        return (
          <g key={i}>
            <path d={`${d} V400 H0 Z`} fill={b.c} />
            <path d={d} stroke={night ? pal.rim : '#ffffff'} strokeOpacity={night ? 0.15 : 0.45} strokeWidth="2" fill="none" />
          </g>
        );
      })}
      {/* Air sawah memantulkan langit */}
      {!night &&
        [
          [180, 318, 120],
          [700, 338, 160],
          [980, 312, 110],
        ].map(([x, y, w], i) => <ellipse key={i} cx={x} cy={y} rx={w / 2} ry="4" fill="#ffffff" opacity="0.28" />)}
      {/* Saung + kelapa */}
      <g>
        <rect x="604" y="296" width="3" height="24" fill={pal.roof} />
        <rect x="642" y="296" width="3" height="24" fill={pal.roof} />
        <rect x="600" y="308" width="48" height="4" fill={pal.roof} />
        <path d="M592 300 L624 278 L656 300 Z" fill={pal.roof} />
        {dusk && <circle cx="624" cy="304" r="3" fill={pal.lamp} className="sky-window" />}
      </g>
      <Palm x={420} base={330} h={70} lean={10} color={pal.forestBack} />
      <Palm x={850} base={320} h={78} lean={-12} color={pal.forestBack} />
      {ground}
      <Palm x={90} base={400} h={112} lean={20} color={pal.forestFront} />
      <Palm x={1110} base={400} h={100} lean={-18} color={pal.forestFront} />
      <path d={`M0 390 Q 300 376 600 392 T 1200 384 V400 H0 Z`} fill={pal.forestFront} />
      {(night || dusk) && <Fireflies count={night ? 16 : 6} y0={300} y1={380} />}
    </g>
  );
}

function Danau({ pal, night, dusk, ground }: P) {
  const SHORE = 300;
  return (
    <g>
      {/* Tepi seberang + pepohonan */}
      <path d={`M0 ${SHORE} Q 300 ${SHORE - 12} 600 ${SHORE - 4} T 1200 ${SHORE - 8} V${SHORE + 6} H0 Z`} fill={pal.forestBack} />
      {TREES_BACK.map(([x, s], i) => (
        <Tree key={i} x={x} s={s * 0.5} kind={0} base={SHORE + 2} color={pal.forestBack} />
      ))}
      {/* Danau + pantulan */}
      <rect x="0" y={SHORE + 4} width="1200" height={400 - SHORE} fill="url(#sceneWater)" />
      <g opacity="0.35">
        {TREES_BACK.map(([x, s], i) => (
          <path
            key={i}
            d={`M${x} ${SHORE + 4 + 40 * s * 0.5} L${x + 7} ${SHORE + 4} L${x - 7} ${SHORE + 4} Z`}
            fill={pal.forestBack}
          />
        ))}
      </g>
      <g fill={pal.shimmer}>
        {Array.from({ length: 18 }, (_, i) => (
          <rect
            key={i}
            className="sky-glint"
            x={(i * 191 + 60) % 1160}
            y={SHORE + 14 + ((i * 31) % 44)}
            width={14 + (i % 3) * 12}
            height="1.6"
            rx="0.8"
            style={{ animationDelay: `${(i % 7) * -0.8}s` }}
          />
        ))}
      </g>
      {/* Pondok + dermaga kayu */}
      <House x={740} base={SHORE + 2} w={40} h={22} pal={pal} lit={dusk} />
      {dusk && <rect x="748" y={SHORE + 8} width="6" height="22" fill={pal.lamp} opacity="0.25" />}
      <g fill={pal.roof}>
        <rect x="430" y="348" width="140" height="5" />
        {[436, 470, 504, 538, 564].map((x) => (
          <rect key={x} x={x} y="350" width="3" height="18" />
        ))}
      </g>
      {ground}
      {/* Tepi depan berumput + cemara */}
      <path d={`M0 368 Q 200 352 380 372 T 760 376 T 1200 360 V400 H0 Z`} fill={pal.forestFront} />
      {[30, 90, 140, 1060, 1110, 1170].map((x, i) => (
        <Tree key={x} x={x} s={0.9 + (i % 3) * 0.2} kind={0} base={400} color={pal.forestFront} />
      ))}
      {night && <Fireflies count={10} y0={330} y1={380} />}
    </g>
  );
}

function Kereta({ pal, night, dusk, ground }: P) {
  const RAIL = 300;
  return (
    <g>
      <path d={`M0 ${GROUND - 40} C 240 ${GROUND - 100}, 520 ${GROUND - 50}, 760 ${GROUND - 90} S 1100 ${GROUND - 50}, 1200 ${GROUND - 70} V400 H0 Z`} fill={pal.hills} opacity={night ? 0.5 : 0.35} />
      {/* Jembatan lengkung */}
      <g fill={pal.city}>
        <rect x="0" y={RAIL} width="1200" height="8" />
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M${i * 96} ${RAIL + 8} h96 v40 h-10 a38 30 0 0 0 -76 0 h-10 Z`} />
        ))}
      </g>
      {/* Kereta lewat (5 gerbong) */}
      <g className="sky-train">
        {Array.from({ length: 5 }, (_, c) => (
          <g key={c} transform={`translate(${c * 62} 0)`}>
            <rect x="0" y={RAIL - 22} width="58" height="22" rx={c === 0 ? 8 : 3} fill={night ? '#e2e8f0' : '#f8fafc'} opacity={night ? 0.85 : 1} />
            <rect x="0" y={RAIL - 8} width="58" height="3" fill={pal.roof} />
            {Array.from({ length: 4 }, (_, w) => (
              <rect key={w} x={6 + w * 13} y={RAIL - 18} width="9" height="7" rx="1" fill={dusk ? pal.lamp : '#7dd3fc'} opacity={dusk ? 1 : 0.8} />
            ))}
          </g>
        ))}
      </g>
      {/* Rumah-rumah */}
      {[
        [40, 52, 34],
        [110, 44, 28],
        [176, 60, 38],
        [300, 48, 30],
        [372, 56, 36],
        [700, 50, 32],
        [770, 62, 40],
        [858, 46, 30],
        [940, 58, 36],
        [1030, 50, 30],
        [1100, 60, 38],
      ].map(([x, w, h], i) => (
        <House key={i} x={x} base={GROUND + 40} w={w} h={h} pal={pal} lit={dusk && i % 2 === 0} />
      ))}
      {ground}
      <path d={`M0 ${GROUND + 38} H1200 V400 H0 Z`} fill={pal.forestBack} />
      {/* Tiang & kabel listrik — khas anime */}
      <g stroke={pal.forestFront} fill="none">
        {[120, 520, 920].map((x) => (
          <g key={x}>
            <path d={`M${x} 400 V230`} strokeWidth="6" />
            <path d={`M${x - 26} 244 H${x + 26} M${x - 20} 258 H${x + 20}`} strokeWidth="3.5" />
          </g>
        ))}
        {[244, 258].map((y) => (
          <g key={y} strokeWidth="1.4" opacity="0.85">
            <path d={`M-280 ${y + 6} Q -80 ${y + 30} ${120 - 22} ${y}`} />
            <path d={`M${120 + 22} ${y} Q 320 ${y + 34} ${520 - 22} ${y}`} />
            <path d={`M${520 + 22} ${y} Q 720 ${y + 34} ${920 - 22} ${y}`} />
            <path d={`M${920 + 22} ${y} Q 1120 ${y + 34} 1320 ${y + 6}`} />
          </g>
        ))}
      </g>
      <path d={`M0 384 Q 300 372 600 388 T 1200 380 V400 H0 Z`} fill={pal.forestFront} />
    </g>
  );
}

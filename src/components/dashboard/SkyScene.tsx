'use client';

import { scenePalette, type ScenePalette } from './scene/palette';
import { FarLayer, NearLayer } from './scene/Landscapes';
import { HolidayFront, HolidayGround, HolidaySky } from './scene/HolidayLayer';
import type { HolidayTheme, Place } from './scene/theme';
import type { HeroImage } from './scene/images';

// Tanpa filter blur: blur di bawah overlay bikin kedipan hitam di Chrome Android.
// Animasi mati saat prefers-reduced-motion (lihat .sky-* di globals.css).
export type SkyPeriod = 'morning' | 'day' | 'evening' | 'night';

export const skyPeriod = (hour: number): SkyPeriod =>
  hour < 4 || hour >= 19 ? 'night' : hour < 11 ? 'morning' : hour < 15 ? 'day' : 'evening';

const STARS = Array.from({ length: 48 }, (_, i) => ({
  x: (i * 37 + ((i * i * 13) % 29)) % 100,
  y: (i * 23 + ((i * 7) % 17)) % 62,
  r: i % 6 === 0 ? 1.7 : i % 3 === 0 ? 1.2 : 0.8,
  d: (i % 7) * 0.6,
}));

// Kelopak / daun kecil melayang (pagi–siang), kunang-kunang debu emas (sore).
const PETALS = Array.from({ length: 12 }, (_, i) => ({
  y: 6 + ((i * 37) % 60),
  dur: 14 + (i % 5) * 3,
  delay: -((i * 2.9) % 18),
  s: 5 + (i % 3) * 2,
}));

// Awan cumulus ala anime: tumpukan lingkaran, dasar rata, gradasi terang di atas → bayangan di bawah.
function Cumulus({ w, pal, id, opacity }: { w: number; pal: ScenePalette; id: string; opacity: number }) {
  return (
    <svg width={w} height={w * 0.46} viewBox="0 0 200 92" style={{ opacity }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.25" stopColor={pal.cloudTop} />
          <stop offset="1" stopColor={pal.cloudShade} />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <rect x="0" y="0" width="200" height="82" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`} fill={`url(#${id})`}>
        <circle cx="52" cy="62" r="26" />
        <circle cx="86" cy="44" r="34" />
        <circle cx="124" cy="50" r="28" />
        <circle cx="152" cy="64" r="20" />
        <circle cx="30" cy="72" r="16" />
        <rect x="24" y="64" width="150" height="20" />
      </g>
      <path d="M58 38 Q70 14 96 14" stroke={pal.cloudTop} strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.7" />
    </svg>
  );
}

export function SkyScene({
  now,
  place = 'kota',
  theme = null,
  image = null,
}: {
  now: Date | null;
  place?: Place;
  theme?: HolidayTheme | null;
  // Ilustrasi tema (public/hero/…) — menggantikan langit, awan & pemandangan SVG.
  image?: HeroImage | null;
}) {
  const h = now ? now.getHours() + now.getMinutes() / 60 : 12;
  const period = skyPeriod(Math.floor(h));
  const pal = scenePalette(period, theme);
  const night = period === 'night';
  const dusk = night || period === 'evening';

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
      {image && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, tanpa next/image loader */}
          <img src={image.src} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[70%_100%]" />
          {/* Ilustrasinya siang: sore diberi rona jingga, malam digelapkan (bintang & bulan di atasnya). */}
          {!image.nightArt && period === 'evening' && <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(76,29,149,0.45),rgba(251,146,60,0.25))]" />}
          {!image.nightArt && night && <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(3,6,24,0.82),rgba(20,26,74,0.6))]" />}
          {!image.nightArt && period === 'morning' && <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,214,236,0.12),transparent)]" />}
        </>
      )}
      {night && (
        <>
          {/* Selendang bima sakti tipis */}
          <div className="absolute -left-[10%] top-[-20%] h-[70%] w-[120%] -rotate-12 bg-[radial-gradient(ellipse_at_center,rgba(199,184,255,0.16),transparent_62%)]" />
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
                boxShadow: st.r > 1.5 ? '0 0 6px 1px rgba(255,255,255,0.7)' : undefined,
              }}
            />
          ))}
          <span className="sky-shoot absolute left-[18%] top-[8%] h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent to-white" />
        </>
      )}

      {(!image || (night && !image.nightArt)) && (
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
              {(theme === 'ramadan' || theme === 'lebaran') && (
                <path d="M62 30 l2.4 5.6 6 .6 -4.6 4 1.4 6 -5.2 -3.2 -5.2 3.2 1.4 -6 -4.6 -4 6 -.6 Z" fill="#fde68a" />
              )}
            </svg>
          </div>
        ) : (
          <div className="relative h-16 w-16 md:h-20 md:w-20">
            {/* Berkas cahaya (god rays) ala anime */}
            <div
              className="sky-rays absolute -inset-[220%] rounded-full"
              style={{
                background: `repeating-conic-gradient(from 0deg, ${sunColor[0]}${period === 'day' ? '1f' : '2e'} 0deg 5deg, transparent 5deg 17deg)`,
                WebkitMaskImage: 'radial-gradient(circle, black 8%, transparent 62%)',
                maskImage: 'radial-gradient(circle, black 8%, transparent 62%)',
              }}
            />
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

      )}
      {/* Awan cumulus: siang terang, sore jingga, malam tipis kena cahaya bulan. */}
      {!image && [
        { t: 26, w: 230, d: 0, dur: 95 },
        { t: 86, w: 150, d: -40, dur: 120 },
        { t: 4, w: 120, d: -75, dur: 140 },
      ].map((c, i) => (
        <div key={i} className="sky-cloud absolute left-0" style={{ top: c.t, animationDuration: `${c.dur}s`, animationDelay: `${c.d}s` }}>
          <Cumulus w={c.w} pal={pal} id={`cu${i}`} opacity={night ? 0.32 : period === 'evening' ? 0.78 : 0.9} />
        </div>
      ))}

      {period === 'morning' && (
        <div className="sky-birds absolute left-0 top-[18%]">
          <svg width="90" height="30" viewBox="0 0 90 30" fill="none" stroke="#312e81" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round">
            <path className="sky-flap" d="M4 12 q6 -7 12 0 q6 -7 12 0" />
            <path className="sky-flap" style={{ animationDelay: '0.25s' }} d="M40 20 q5 -6 10 0 q5 -6 10 0" />
            <path className="sky-flap" style={{ animationDelay: '0.5s' }} d="M66 8 q4 -5 8 0 q4 -5 8 0" />
          </svg>
        </div>
      )}

      {/* Pesawat berkedip melintas (sore & malam). */}
      {dusk && (
        <div className="sky-plane absolute left-0 top-[14%]">
          <svg width="34" height="12" viewBox="0 0 34 12">
            <rect x="4" y="5" width="22" height="2.4" rx="1.2" fill="white" opacity="0.55" />
            <circle className="sky-blink" cx="4" cy="6" r="2" fill="#f87171" />
            <circle className="sky-blink" style={{ animationDelay: '1.2s' }} cx="27" cy="6" r="1.6" fill="#ffffff" />
          </svg>
        </div>
      )}

      {!image && (
        <>
          <FarLayer place={place} pal={pal} night={night} />
          <NearLayer
            place={place}
            pal={pal}
            period={period}
            ground={theme ? <HolidayGround theme={theme} pal={pal} dusk={dusk} /> : null}
            front={theme ? <HolidayFront theme={theme} /> : null}
          />
        </>
      )}

      {/* Kelopak melayang (pagi/siang) / debu cahaya (sore) — tidak saat salju & konfeti. */}
      {!night && theme !== 'natal' && theme !== 'tahunbaru' &&
        PETALS.map((pt, i) => (
          <span
            key={`p${i}`}
            className="sky-petal absolute left-0 rounded-[60%_0]"
            style={{
              top: `${pt.y}%`,
              width: pt.s,
              height: pt.s * 0.7,
              background: theme === 'imlek' ? '#fecaca' : period === 'evening' ? '#fde68a' : '#fbcfe8',
              opacity: 0.85,
              animationDuration: `${pt.dur}s`,
              animationDelay: `${pt.delay}s`,
            }}
          />
        ))}

      {theme && <HolidaySky theme={theme} night={night} painted={!!image?.src.includes('/hari/')} />}

      {/* Bayangan lembut di sisi teks: angka & sapaan selalu terbaca di atas jendela gedung. */}
      <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${pal.scrim} 0%, ${pal.scrim.replace(/[\d.]+\)$/, '0.12)')} 48%, transparent 72%)` }} />
    </div>
  );
}

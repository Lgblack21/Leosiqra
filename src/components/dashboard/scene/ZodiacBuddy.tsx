'use client';

// Teman Leo saat Imlek: hewan shio tahun itu (lib/season.ts → zodiacFor), gaya chibi.
// Satu badan dasar (duduk, mata berkilau ala anime, syal merah + angpao), ciri tiap hewan di atasnya.
import { ZODIAC_LABEL, type Zodiac } from '@/lib/season';

type Look = { body: string; belly: string; dark: string };
const LOOK: Record<Zodiac, Look> = {
  tikus: { body: '#b8bccc', belly: '#eceef5', dark: '#6b7085' },
  kerbau: { body: '#7c6a5e', belly: '#d9c7b4', dark: '#3f342d' },
  macan: { body: '#f59e3b', belly: '#fff3dc', dark: '#3b2414' },
  kelinci: { body: '#f8f8fb', belly: '#ffffff', dark: '#c9c9d6' },
  naga: { body: '#ef4444', belly: '#fde68a', dark: '#991b1b' },
  ular: { body: '#34c27a', belly: '#d9f99d', dark: '#166534' },
  kuda: { body: '#b8733d', belly: '#f1d3b0', dark: '#5a3418' },
  kambing: { body: '#f3ead8', belly: '#ffffff', dark: '#9c8a6a' },
  monyet: { body: '#a0643a', belly: '#f6d3a8', dark: '#5b3417' },
  ayam: { body: '#fff8ec', belly: '#ffffff', dark: '#e2c9a0' },
  anjing: { body: '#e0a965', belly: '#fff1dc', dark: '#8a5a2b' },
  babi: { body: '#fbb6c8', belly: '#ffd9e3', dark: '#e07a98' },
};

function Ears({ z, c }: { z: Zodiac; c: Look }) {
  switch (z) {
    case 'tikus':
      return (
        <g>
          <circle cx="26" cy="22" r="13" fill={c.body} />
          <circle cx="74" cy="22" r="13" fill={c.body} />
          <circle cx="26" cy="22" r="7.5" fill="#f9a8c0" />
          <circle cx="74" cy="22" r="7.5" fill="#f9a8c0" />
        </g>
      );
    case 'kerbau':
      return (
        <g>
          <path d="M28 30 Q8 26 10 8 Q18 20 32 22 Z" fill="#f5e6c8" stroke="#a08a63" strokeWidth="1.5" />
          <path d="M72 30 Q92 26 90 8 Q82 20 68 22 Z" fill="#f5e6c8" stroke="#a08a63" strokeWidth="1.5" />
          <ellipse cx="20" cy="38" rx="9" ry="5" fill={c.body} transform="rotate(-20 20 38)" />
          <ellipse cx="80" cy="38" rx="9" ry="5" fill={c.body} transform="rotate(20 80 38)" />
        </g>
      );
    case 'macan':
    case 'monyet':
      return (
        <g>
          <circle cx={z === 'monyet' ? 18 : 28} cy={z === 'monyet' ? 44 : 22} r="10" fill={c.body} />
          <circle cx={z === 'monyet' ? 82 : 72} cy={z === 'monyet' ? 44 : 22} r="10" fill={c.body} />
          <circle cx={z === 'monyet' ? 18 : 28} cy={z === 'monyet' ? 44 : 22} r="5" fill={c.belly} />
          <circle cx={z === 'monyet' ? 82 : 72} cy={z === 'monyet' ? 44 : 22} r="5" fill={c.belly} />
        </g>
      );
    case 'kelinci':
      return (
        <g>
          <ellipse cx="36" cy="6" rx="8" ry="22" fill={c.body} stroke={c.dark} strokeWidth="1" transform="rotate(-10 36 6)" />
          <ellipse cx="64" cy="6" rx="8" ry="22" fill={c.body} stroke={c.dark} strokeWidth="1" transform="rotate(12 64 6)" />
          <ellipse cx="36" cy="8" rx="4" ry="15" fill="#f9a8c0" transform="rotate(-10 36 8)" />
          <ellipse cx="64" cy="8" rx="4" ry="15" fill="#f9a8c0" transform="rotate(12 64 8)" />
        </g>
      );
    case 'naga':
      return (
        <g>
          <path d="M34 24 L26 2 L32 10 L30 -2 L40 18 Z" fill="#fbbf24" />
          <path d="M66 24 L74 2 L68 10 L70 -2 L60 18 Z" fill="#fbbf24" />
          <path d="M22 56 Q2 60 -2 74 M78 56 Q98 60 102 74" stroke="#fbbf24" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'kuda':
      return (
        <g>
          <path d="M30 26 L28 6 L42 20 Z" fill={c.body} />
          <path d="M70 26 L72 6 L58 20 Z" fill={c.body} />
          <path d="M38 18 Q50 0 62 18 Q56 10 50 16 Q44 10 38 18 Z" fill={c.dark} />
        </g>
      );
    case 'kambing':
      return (
        <g>
          <path d="M34 24 Q22 6 34 4 Q26 12 40 20 Z" fill="#a8956f" />
          <path d="M66 24 Q78 6 66 4 Q74 12 60 20 Z" fill="#a8956f" />
          <ellipse cx="18" cy="40" rx="10" ry="5" fill={c.body} stroke={c.dark} strokeWidth="1" transform="rotate(-25 18 40)" />
          <ellipse cx="82" cy="40" rx="10" ry="5" fill={c.body} stroke={c.dark} strokeWidth="1" transform="rotate(25 82 40)" />
        </g>
      );
    case 'ayam':
      return <path d="M38 22 Q36 6 46 12 Q48 0 56 10 Q64 4 62 22 Z" fill="#ef4444" />;
    case 'anjing':
      return (
        <g>
          <ellipse cx="20" cy="40" rx="9" ry="17" fill={c.dark} transform="rotate(18 20 40)" />
          <ellipse cx="80" cy="40" rx="9" ry="17" fill={c.dark} transform="rotate(-18 80 40)" />
        </g>
      );
    case 'babi':
      return (
        <g>
          <path d="M24 28 L22 10 L40 20 Z" fill={c.dark} />
          <path d="M76 28 L78 10 L60 20 Z" fill={c.dark} />
        </g>
      );
    default:
      return null;
  }
}

function Snout({ z, c }: { z: Zodiac; c: Look }) {
  if (z === 'babi')
    return (
      <g>
        <ellipse cx="50" cy="56" rx="10" ry="7" fill={c.dark} />
        <ellipse cx="46" cy="56" rx="2" ry="3" fill="#9d3a5a" />
        <ellipse cx="54" cy="56" rx="2" ry="3" fill="#9d3a5a" />
      </g>
    );
  if (z === 'ayam')
    return (
      <g>
        <path d="M44 52 L56 52 L50 62 Z" fill="#f59e0b" />
        <ellipse cx="50" cy="66" rx="4" ry="5" fill="#ef4444" />
      </g>
    );
  if (z === 'kerbau' || z === 'kuda')
    return (
      <g>
        <ellipse cx="50" cy="58" rx="15" ry="10" fill={c.belly} />
        <circle cx="44" cy="58" r="2.2" fill={c.dark} />
        <circle cx="56" cy="58" r="2.2" fill={c.dark} />
        {z === 'kerbau' && <path d="M45 64 Q50 70 55 64" stroke="#fbbf24" strokeWidth="2" fill="none" />}
      </g>
    );
  if (z === 'monyet')
    return (
      <g>
        <path d="M50 34 Q34 30 32 48 Q32 66 50 66 Q68 66 68 48 Q66 30 50 34 Z" fill={c.belly} />
        <path d="M45 58 Q50 62 55 58" stroke={c.dark} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    );
  if (z === 'naga')
    return (
      <g>
        <ellipse cx="50" cy="58" rx="13" ry="8" fill={c.belly} />
        <circle cx="45" cy="56" r="1.6" fill={c.dark} />
        <circle cx="55" cy="56" r="1.6" fill={c.dark} />
      </g>
    );
  return (
    <g>
      <ellipse cx="50" cy="57" rx="9" ry="6" fill={c.belly} />
      <path d="M47 53 Q50 51 53 53 Q51 56 50 56 Q49 56 47 53 Z" fill={z === 'macan' || z === 'anjing' ? '#3b2414' : '#f472b6'} />
      <path d="M46 59 Q50 62 54 59" stroke={c.dark} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {z === 'anjing' && <ellipse cx="50" cy="63" rx="3" ry="3.5" fill="#f87171" />}
      {(z === 'tikus' || z === 'kelinci' || z === 'macan') && (
        <path d="M38 56 H28 M38 59 L29 62 M62 56 H72 M62 59 L71 62" stroke={c.dark} strokeWidth="1" opacity="0.6" />
      )}
    </g>
  );
}

export function ZodiacBuddy({ zodiac, className }: { zodiac: Zodiac; className?: string }) {
  const c = LOOK[zodiac];
  const snake = zodiac === 'ular';
  return (
    <svg viewBox="-6 -8 112 118" className={className} role="img" aria-label={`Shio ${ZODIAC_LABEL[zodiac]} tahun ini`}>
      <ellipse cx="50" cy="104" rx="30" ry="4" fill="#000" opacity="0.18" />
      {snake ? (
        // Ular melingkar tiga susun.
        <g>
          <ellipse cx="50" cy="94" rx="34" ry="10" fill={c.dark} />
          <ellipse cx="50" cy="90" rx="34" ry="10" fill={c.body} />
          <ellipse cx="50" cy="80" rx="26" ry="9" fill={c.dark} />
          <ellipse cx="50" cy="76" rx="26" ry="9" fill={c.body} />
          <path d="M28 88 Q50 96 72 88" stroke={c.belly} strokeWidth="3" fill="none" />
        </g>
      ) : (
        <g>
          {/* Ekor */}
          {zodiac === 'tikus' && <path d="M74 92 Q100 92 96 70" stroke="#f9a8c0" strokeWidth="3" fill="none" strokeLinecap="round" />}
          {zodiac === 'monyet' && <path d="M74 90 Q104 88 94 62 Q90 56 86 62" stroke={c.body} strokeWidth="5" fill="none" strokeLinecap="round" />}
          {zodiac === 'macan' && <path d="M74 92 Q100 94 96 72" stroke={c.body} strokeWidth="6" fill="none" strokeLinecap="round" />}
          {zodiac === 'naga' && <path d="M72 92 Q104 96 98 70 L106 74 L100 64" stroke={c.body} strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          {zodiac === 'ayam' && <path d="M70 80 Q96 64 90 86 Q100 80 92 96 Z" fill="#f97316" />}
          <ellipse cx="50" cy="82" rx="28" ry="22" fill={c.body} />
          <ellipse cx="50" cy="86" rx="17" ry="15" fill={c.belly} />
          {zodiac === 'macan' && (
            <path d="M24 78 l8 2 M24 86 l7 1 M76 78 l-8 2 M76 86 l-7 1" stroke={c.dark} strokeWidth="2.5" strokeLinecap="round" />
          )}
          <ellipse cx="36" cy="102" rx="9" ry="5" fill={c.body} />
          <ellipse cx="64" cy="102" rx="9" ry="5" fill={c.body} />
        </g>
      )}
      {/* Syal merah + angpao */}
      <path d="M28 66 Q50 76 72 66 L72 72 Q50 82 28 72 Z" fill="#dc2626" />
      <rect x="58" y="78" width="13" height="17" rx="2" fill="#dc2626" stroke="#fbbf24" strokeWidth="1.2" transform="rotate(12 64 86)" />
      <circle cx="64" cy="85" r="2.6" fill="#fbbf24" transform="rotate(12 64 86)" />
      {/* Kepala */}
      <Ears z={zodiac} c={c} />
      <circle cx="50" cy="44" r="27" fill={c.body} />
      {zodiac === 'macan' && <path d="M50 18 v9 M42 20 l2 7 M58 20 l-2 7" stroke={c.dark} strokeWidth="2.5" strokeLinecap="round" />}
      {zodiac === 'naga' && <path d="M36 22 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6" fill={c.belly} />}
      {zodiac === 'kambing' && <path d="M46 70 Q50 82 54 70 Z" fill="#e7dcc2" />}
      <Snout z={zodiac} c={c} />
      {/* Mata anime: besar, dua kilau */}
      {[39, 61].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="44" rx="5" ry="6.4" fill="#1f1530" />
          <ellipse cx={x} cy="47" rx="3.4" ry="2.6" fill="#7c3aed" opacity="0.55" />
          <circle cx={x - 1.6} cy="41.4" r="2" fill="#fff" />
          <circle cx={x + 1.8} cy="47.2" r="0.9" fill="#fff" />
        </g>
      ))}
      <ellipse cx="31" cy="53" rx="5" ry="3" fill="#fb7185" opacity="0.45" />
      <ellipse cx="69" cy="53" rx="5" ry="3" fill="#fb7185" opacity="0.45" />
    </svg>
  );
}

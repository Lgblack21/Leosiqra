'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { Season } from '@/lib/season';
import { useTeks } from '@/lib/bahasa/teks';

// Leo — maskot singa Leosiqra. Digambar langsung sebagai SVG (tanpa aset
// gambar) supaya ringan, tajam di semua ukuran, dan ekspresinya bisa
// dianimasikan dari state halaman:
// Kaki depan "berpegangan" di tepi atas kartu form (cy≈182).
//   idle  : bernapas, berkedip, surai bergoyang, telinga sesekali berkedut
//   watch : matanya mengikuti ketikan (lookX 0..1, kiri → kanan)
//   hide  : kedua kaki depan menutup mata (saat mengetik password)
//   peek  : satu kaki turun, mengintip (password ditampilkan)
//   happy : melompat kecil, mata ^^, mulut terbuka, ada kilau
//   sad   : kepala miring, mata sayu, alis turun
// Plus perilaku sendiri (tanpa diatur halaman), hanya saat mood "idle":
//   - melambai sekali waktu halaman dibuka
//   - mata mengikuti kursor / sentuhan
//   - didiamkan 15 dtk → mengantuk, 22 dtk → tertidur (zzz); bangun saat ada aktivitas
//   - di-tap / diklik → kaget lalu ketawa (pasang `interactive`)
export type LeoMood = 'idle' | 'watch' | 'hide' | 'peek' | 'happy' | 'sad';
// Aktivitas santai (hanya saat mood "idle", tidak sedang di-tap):
//   eat   : pegang paha ayam, mengunyah, remah jatuh
//   play  : bola memantul di atas kepala, mata mengikuti, kaki menepuk
//   coins : lempar koin berputar, tumpukan koin di samping
//   sleep : tidur (zzz + gelembung napas)
//   look    : celingak-celinguk, kepala miring pelan
//   stretch : menggeliat, kedua kaki diangkat tinggi, mulut menguap
//   yawn    : menguap sambil menutup mulut dengan kaki
//   hop     : lompat-lompat kecil kegirangan
//   think   : melamun, gelembung pikiran berisi emoji (lihat `thought`)
//   cheer   : bersorak, kedua kaki melambai (kembang api Tahun Baru)
//   snow    : menangkap kepingan salju yang jatuh ke hidung (Natal)
//   angpao  : memamerkan angpao merah (Imlek)
export type LeoActivity =
  | 'eat'
  | 'play'
  | 'coins'
  | 'sleep'
  | 'look'
  | 'stretch'
  | 'yawn'
  | 'hop'
  | 'think'
  | 'cheer'
  | 'snow'
  | 'angpao';

const C = {
  maneBack: '#E8590C',
  mane: '#F59E0B',
  maneLight: '#FBBF24',
  face: '#FCE3B8',
  muzzle: '#FFF6E6',
  ear: '#F8D29A',
  earIn: '#F9A8A4',
  ink: '#3B1D0A',
  nose: '#6B2A12',
  paw: '#F8CF8E',
  pawLine: '#D9973F',
  blush: '#FB7185',
};

const spring = { type: 'spring' as const, stiffness: 260, damping: 20 };

export function LeoMascot({
  mood = 'idle',
  lookX = 0.5,
  size = 160,
  className,
  interactive = false,
  season = null,
  activity = null,
  ledge = false,
  headphones = false,
  music = false,
  stayAwake = false,
  breathing = null,
  breathAmt = 0,
  thought = '💭',
}: {
  mood?: LeoMood;
  lookX?: number;
  size?: number;
  className?: string;
  interactive?: boolean;
  // Aksesoris musiman (lib/season.ts) — null = tanpa aksesoris.
  season?: Season | null;
  activity?: LeoActivity | null;
  // Ambang kaca tempat Leo duduk (kartu sapaan Ringkasan) — kaki tidak mengambang.
  ledge?: boolean;
  // Headphone (Fokus bareng Leo); music = not musik melayang keluar.
  headphones?: boolean;
  music?: boolean;
  // true = tidak mengantuk/tertidur sendiri walau lama tidak disentuh (Fokus, Tenang).
  stayAwake?: boolean;
  // Latihan napas (Tenang): langkah sekarang + isi paru 0..1 → dada & surai mengembang,
  // pipi menggembung saat tahan, mulut "o" + embusan saat hembus.
  breathing?: 'tarik' | 'tahan' | 'hembus' | null;
  breathAmt?: number;
  // Isi gelembung pikiran saat activity "think".
  thought?: string;
}) {
  const { tr } = useTeks();
  const reduce = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [waving, setWaving] = useState(!reduce);
  const [boop, setBoop] = useState(false);
  const [sleep, setSleep] = useState<0 | 1 | 2>(0); // 0 bangun, 1 ngantuk, 2 tidur
  const idle = mood === 'idle' && !boop;

  // Lambaian pembuka.
  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => setWaving(false), 1700);
    return () => clearTimeout(t);
  }, [reduce]);

  // Mata mengikuti kursor + timer kantuk. Aktivitas apa pun membangunkan Leo.
  useEffect(() => {
    let drowsy: ReturnType<typeof setTimeout>;
    let asleep: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(drowsy);
      clearTimeout(asleep);
      setSleep(0);
      if (reduce || stayAwake) return;
      drowsy = setTimeout(() => setSleep(1), 15000);
      asleep = setTimeout(() => setSleep(2), 22000);
    };
    const onMove = (e: PointerEvent) => {
      arm();
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
      const dy = (e.clientY - (r.top + r.height * 0.45)) / (window.innerHeight / 2);
      setGaze({ x: Math.max(-1, Math.min(1, dx * 1.6)), y: Math.max(-1, Math.min(1, dy * 1.6)) });
    };
    arm();
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    window.addEventListener('keydown', arm);
    window.addEventListener('scroll', arm, { passive: true });
    return () => {
      clearTimeout(drowsy);
      clearTimeout(asleep);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      window.removeEventListener('keydown', arm);
      window.removeEventListener('scroll', arm);
    };
  }, [reduce, stayAwake]);

  const boopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (boopTimer.current) clearTimeout(boopTimer.current);
    },
    [],
  );
  const onBoop = () => {
    if (boop) return;
    setBoop(true);
    boopTimer.current = setTimeout(() => setBoop(false), 1300);
  };

  const br = breathing;
  const amt = Math.max(0, Math.min(1, breathAmt));
  const act = idle && !br ? activity : null;
  const sleeping = idle && !br && (act === 'sleep' || (!act && sleep === 2 && !stayAwake));
  const drowsy = idle && !br && !act && sleep === 1 && !stayAwake;
  const eating = act === 'eat';
  const playing = act === 'play';
  const coins = act === 'coins';
  const looking = act === 'look';
  const stretching = act === 'stretch';
  const yawning = act === 'yawn';
  const hopping = act === 'hop';
  const thinking = act === 'think';
  const cheering = act === 'cheer';
  const snowing = act === 'snow';
  const angpao = act === 'angpao';
  const loop = (duration: number) =>
    reduce ? { duration: 0 } : { duration, repeat: Infinity, ease: 'easeInOut' as const };
  // Satu pantulan bola (detik) — kepala, mata, kaki & bola memakai irama yang sama.
  const BOUNCE = 1.1;
  const bounceT = { duration: BOUNCE, repeat: Infinity, times: [0, 0.12, 0.5, 0.88, 1] };
  const watching = mood === 'watch';
  // Pupil: ikut ketikan saat "watch", ikut kursor saat idle.
  const px = watching ? (Math.min(1, Math.max(0, lookX)) - 0.5) * 7 : idle ? gaze.x * 4.5 : 0;
  const py = watching ? 2.5 : idle ? gaze.y * 3 : 0;
  const happy = mood === 'happy' || boop;
  const sad = mood === 'sad';

  // Posisi kaki: istirahat di bawah dagu, naik menutup mata, atau mengintip.
  const pawLBase =
    mood === 'hide' || mood === 'peek'
      ? { x: 12, y: -76 }
      : playing && !reduce
        ? { x: 2, y: [0, -5, 0, -5, 0] }
        : { x: 0, y: 0 };
  const pawRBase = eating
    ? { x: -6, y: -22, rotate: reduce ? 0 : [0, -8, 0] }
    : playing
      ? { x: -2, y: reduce ? 0 : [0, -5, 0, -5, 0], rotate: 0 }
      : coins
        ? { x: 12, y: reduce ? -30 : [-30, -40, -30], rotate: 0 }
        : mood === 'hide'
          ? { x: -12, y: -76 }
          : mood === 'peek'
            ? { x: -6, y: -38 }
            : waving && mood === 'idle'
              ? { x: 22, y: -62, rotate: [0, -22, 16, -22, 16, -8, 0] }
              : { x: 0, y: 0, rotate: 0 };

  // Aktivitas "otak" Leo menimpa posisi kaki biasa.
  const pawL = stretching
    ? { x: -26, y: reduce ? -138 : [0, -138, -138, 0], rotate: 0 }
    : cheering
      ? { x: -36, y: -128, rotate: reduce ? 0 : [0, -18, 14, -18, 14, 0] }
      : thinking
        ? { x: 26, y: -36, rotate: 0 }
        : pawLBase;
  const pawR = stretching
    ? { x: 26, y: reduce ? -138 : [0, -138, -138, 0], rotate: 0 }
    : cheering
      ? { x: 36, y: -128, rotate: reduce ? 0 : [0, 18, -14, 18, -14, 0] }
      : yawning
        ? { x: -34, y: -42, rotate: 0 }
        : snowing
          ? { x: 30, y: -96, rotate: -20 }
          : angpao
            ? { x: -20, y: -12, rotate: 0 }
            : pawRBase;

  const body = boop
    ? {
        y: [0, 6, -14, 0],
        scaleY: [1, 0.86, 1.06, 1],
        scaleX: [1, 1.1, 0.96, 1],
        rotate: 0,
        transition: { duration: 0.7, ease: 'easeOut' as const },
      }
    : happy
      ? { y: [0, -16, 0, -6, 0], rotate: 0, transition: { duration: 0.9, ease: 'easeOut' as const } }
      : sleeping
        ? { y: 5, rotate: 6, transition: { duration: 1.6, ease: 'easeInOut' as const } }
        : sad
          ? { y: 4, rotate: -7, transition: spring }
          : playing && !reduce
            ? { y: [3, 0, 0, 0, 3], rotate: 0, transition: bounceT }
            : hopping && !reduce
              ? { y: [0, -16, 0, -10, 0], rotate: [0, -4, 0, 4, 0], transition: { duration: 1.2, repeat: Infinity, repeatDelay: 0.5 } }
              : stretching && !reduce
                ? { y: [0, -8, -8, 0], scaleY: [1, 1.07, 1.07, 1], rotate: 0, transition: { duration: 2.6, ease: 'easeInOut' as const } }
                : looking && !reduce
                  ? { y: 0, rotate: [0, -5, -5, 4, 4, 0], transition: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' as const } }
                  : cheering && !reduce
                    ? { y: [0, -6, 0], rotate: 0, transition: { duration: 0.6, repeat: Infinity } }
                    : thinking
                      ? { y: 0, rotate: 5, transition: spring }
                      : { y: 0, rotate: 0, transition: spring };

  return (
    <motion.svg
      ref={ref}
      viewBox="0 0 220 230"
      width={size}
      height={(size * 230) / 220}
      className={className}
      role="img"
      aria-label={tr(eating ? 'Leo si singa sedang makan' : playing ? 'Leo si singa sedang main bola' : coins ? 'Leo si singa sedang main koin' : happy ? 'Leo si singa sedang senang' : sad ? 'Leo si singa sedang sedih' : sleeping ? 'Leo si singa sedang tidur' : mood === 'hide' ? 'Leo si singa sedang menutup mata' : mood === 'peek' ? 'Leo si singa sedang mengintip' : 'Leo si singa sedang memperhatikan')}
      style={{
        overflow: 'visible',
        cursor: interactive ? 'pointer' : undefined,
        pointerEvents: interactive ? 'auto' : undefined,
      }}
      onClick={interactive ? onBoop : undefined}
    >
      {ledge && (
        <g aria-hidden>
          <rect x="26" y="190" width="168" height="22" rx="11" fill="#FFFFFF" opacity="0.14" />
          <rect x="34" y="190" width="152" height="4" rx="2" fill="#FFFFFF" opacity="0.32" />
        </g>
      )}
      <motion.g animate={body} style={{ originX: '50%', originY: '90%' }}>
        <g
          className={reduce || br ? undefined : 'leo-breathe'}
          style={
            br
              ? {
                  transform: `translateY(${-4 * amt}px) scale(${1 + 0.06 * amt})`,
                  transformBox: 'fill-box',
                  transformOrigin: '50% 92%',
                }
              : undefined
          }
        >
          {/* Surai */}
          <g
            className={reduce || br ? undefined : 'leo-mane'}
            style={
              br
                ? { transform: `scale(${1 + 0.05 * amt})`, transformBox: 'fill-box', transformOrigin: '50% 50%' }
                : undefined
            }
          >
            <circle cx="110" cy="108" r="74" fill={C.maneBack} />
            {Array.from({ length: 14 }, (_, i) => {
              const a = (i / 14) * Math.PI * 2;
              return (
                <circle
                  key={i}
                  cx={110 + Math.cos(a) * 62}
                  cy={108 + Math.sin(a) * 62}
                  r="25"
                  fill={i % 2 ? C.mane : C.maneLight}
                />
              );
            })}
          </g>

          {/* Telinga */}
          <g className={reduce ? undefined : 'leo-ear-l'}>
            <circle cx="68" cy="62" r="15" fill={C.ear} />
            <circle cx="68" cy="63" r="7.5" fill={C.earIn} />
          </g>
          <g className={reduce ? undefined : 'leo-ear-r'}>
            <circle cx="152" cy="62" r="15" fill={C.ear} />
            <circle cx="152" cy="63" r="7.5" fill={C.earIn} />
          </g>

          {/* Wajah */}
          <circle cx="110" cy="114" r="52" fill={C.face} />
          <ellipse cx="110" cy="152" rx="34" ry="12" fill="#F6D29F" opacity="0.45" />

          {season && !headphones && <SeasonAccessory season={season} />}

          {headphones && (
            <g aria-hidden>
              <path
                d="M44 104 Q42 24 110 22 Q178 24 176 104"
                stroke="#4338CA"
                strokeWidth="10"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M52 92 Q52 34 110 32 Q168 34 168 92"
                stroke="#818CF8"
                strokeWidth="2.5"
                fill="none"
                strokeLinecap="round"
                opacity="0.8"
              />
              {[30, 164].map((x) => (
                <g key={x}>
                  <rect x={x} y="82" width="26" height="42" rx="12" fill="#4F46E5" />
                  <rect x={x + 5} y="88" width="16" height="30" rx="8" fill="#6366F1" />
                  <circle cx={x + 13} cy="103" r="3.2" fill="#C7D2FE" />
                </g>
              ))}
            </g>
          )}

          {/* Pipi menggembung saat menahan napas */}
          {br && (
            <g>
              <motion.circle
                cx="82"
                cy="132"
                r="15"
                fill={C.face}
                initial={{ scale: 0 }}
                animate={{ scale: br === 'tahan' ? 1 : 0 }}
                transition={{ duration: 0.4 }}
                style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
              />
              <motion.circle
                cx="138"
                cy="132"
                r="15"
                fill={C.face}
                initial={{ scale: 0 }}
                animate={{ scale: br === 'tahan' ? 1 : 0 }}
                transition={{ duration: 0.4 }}
                style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
              />
            </g>
          )}
          {/* Pipi merona */}
          <motion.ellipse
            cx="76"
            cy="128"
            rx="9"
            ry="5.5"
            fill={C.blush}
            animate={{ opacity: happy || br === 'tahan' ? 0.55 : 0.28, scale: br === 'tahan' ? 1.35 : 1 }}
            style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
          />
          <motion.ellipse
            cx="144"
            cy="128"
            rx="9"
            ry="5.5"
            fill={C.blush}
            animate={{ opacity: happy || br === 'tahan' ? 0.55 : 0.28, scale: br === 'tahan' ? 1.35 : 1 }}
            style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
          />

          {/* Alis (muncul saat sedih) */}
          <motion.g animate={{ opacity: sad ? 1 : 0 }}>
            <path d="M78 95 L96 88" stroke={C.ink} strokeWidth="3" strokeLinecap="round" />
            <path d="M142 95 L124 88" stroke={C.ink} strokeWidth="3" strokeLinecap="round" />
          </motion.g>

          {/* Mata (^^ juga saat makan — keenakan) */}
          {br ? (
            <g stroke={C.ink} strokeWidth="3.5" strokeLinecap="round" fill="none">
              <path d="M80 105 Q88 111 96 105" />
              <path d="M124 105 Q132 111 140 105" />
            </g>
          ) : happy || eating || hopping || cheering || angpao ? (
            <g stroke={C.ink} strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M80 106 Q88 96 96 106" />
              <path d="M124 106 Q132 96 140 106" />
            </g>
          ) : sleeping || stretching || yawning ? (
            <g stroke={C.ink} strokeWidth="3.5" strokeLinecap="round" fill="none">
              <path d="M80 104 Q88 111 96 104" />
              <path d="M124 104 Q132 111 140 104" />
            </g>
          ) : drowsy ? (
            <g>
              {[88, 132].map((cx) => (
                <g key={cx}>
                  <ellipse cx={cx} cy="106" rx="7.5" ry="5" fill={C.ink} />
                  <path d={`M${cx - 9} 103 H${cx + 9}`} stroke={C.face} strokeWidth="5" />
                  <path
                    d={`M${cx - 8} 104.5 Q${cx} 102 ${cx + 8} 104.5`}
                    stroke={C.ink}
                    strokeWidth="2.4"
                    fill="none"
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </g>
          ) : (
            <g className={reduce || mood === 'hide' ? undefined : 'leo-blink'}>
              {[88, 132].map((cx) => (
                <motion.g
                  key={cx}
                  animate={
                    looking && !reduce
                      ? { x: [0, -4.5, -4.5, 4.5, 4.5, 0], y: [0, -1, -1, 1, 1, 0] }
                      : snowing
                        ? { x: reduce ? -1 : [0, 0, -1.5], y: reduce ? 2 : [-4, -4, 2.5] }
                        : thinking
                          ? { x: 3.5, y: -3.5 }
                          : playing || coins
                      ? { x: playing ? 0 : 4.5, y: reduce ? -3 : playing ? [-2, -3, -6, -3, -2] : [-2, -5, -2] }
                      : { x: px, y: py + (sad ? 3 : 0) }
                  }
                  transition={
                    looking && !reduce
                      ? { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
                      : snowing && !reduce
                        ? { duration: 2.4, repeat: Infinity, times: [0, 0.6, 0.75] }
                        : playing
                      ? reduce
                        ? { duration: 0 }
                        : bounceT
                      : coins
                        ? loop(1.8)
                        : { type: 'spring', stiffness: 300, damping: 24 }
                  }
                >
                  <ellipse cx={cx} cy="104" rx="7.5" ry={sad ? 7 : 9.5} fill={C.ink} />
                  {/* Iris hangat + kilau ganda ala mata anime */}
                  <ellipse cx={cx} cy={sad ? 107 : 108} rx="5.2" ry={sad ? 3.4 : 4.6} fill="#9a4a12" opacity="0.6" />
                  <circle cx={cx - 2.4} cy="100" r="3.1" fill="#fff" />
                  <circle cx={cx + 2.6} cy="108" r="1.4" fill="#fff" />
                  <circle cx={cx + 3.2} cy="99.5" r="0.9" fill="#fff" opacity="0.8" />
                </motion.g>
              ))}
            </g>
          )}

          {/* Moncong, hidung, mulut */}
          <ellipse cx="101" cy="132" rx="12" ry="9.5" fill={C.muzzle} />
          <ellipse cx="119" cy="132" rx="12" ry="9.5" fill={C.muzzle} />
          {[95, 99, 121, 125].map((x, i) => (
            <circle key={i} cx={x} cy={i % 2 ? 134 : 131} r="1.2" fill="#D9A066" />
          ))}
          <path d="M102 120 Q110 115 118 120 Q115 127 110 128 Q105 127 102 120 Z" fill={C.nose} />
          {br === 'hembus' ? (
            <motion.ellipse
              cx="110"
              cy="142"
              rx="4.5"
              ry="6"
              fill={C.nose}
              initial={{ scale: 0.4 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.4 }}
              style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
            />
          ) : br === 'tahan' ? (
            <path d="M105 140 Q110 142 115 140" stroke={C.nose} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          ) : br === 'tarik' ? (
            <path
              d="M110 128 V134 M102 137 Q106 140 110 136 Q114 140 118 137"
              stroke={C.nose}
              strokeWidth="2.4"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : stretching || yawning ? (
            <motion.ellipse
              cx="110"
              cy="142"
              rx="7"
              ry="9"
              fill={C.nose}
              initial={{ scaleY: 0.3 }}
              animate={reduce ? { scaleY: 1 } : { scaleY: [0.3, 1, 1, 0.3] }}
              transition={{ duration: 2.6, ease: 'easeInOut' }}
              style={{ transformBox: 'fill-box', transformOrigin: '50% 30%' }}
            />
          ) : cheering || hopping ? (
            <g>
              <path d="M98 136 Q110 156 122 136 Z" fill={C.nose} />
              <ellipse cx="110" cy="147" rx="6" ry="3.5" fill="#FB7185" />
            </g>
          ) : snowing || thinking ? (
            <ellipse cx="110" cy="140" rx="3.2" ry="3.8" fill={C.nose} />
          ) : eating ? (
            <motion.ellipse
              cx="104"
              cy="140"
              rx="6"
              ry="5"
              fill={C.nose}
              initial={{ scaleY: 0.6 }}
              animate={reduce ? { scaleY: 0.6 } : { scaleY: [0.3, 1, 0.3] }}
              transition={loop(0.45)}
              style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
            />
          ) : coins ? (
            <ellipse cx="110" cy="140" rx="4" ry="5" fill={C.nose} />
          ) : happy || playing ? (
            <g>
              <path d="M98 136 Q110 154 122 136 Z" fill={C.nose} />
              <ellipse cx="110" cy="146" rx="6" ry="3.5" fill="#FB7185" />
            </g>
          ) : sleeping ? (
            <ellipse cx="110" cy="139" rx="3.5" ry="3" fill={C.nose} />
          ) : drowsy ? (
            <motion.ellipse
              cx="110"
              cy="140"
              rx="5"
              ry="7"
              fill={C.nose}
              initial={{ scaleY: 0.3 }}
              animate={{ scaleY: [0.3, 1, 1, 0.3] }}
              transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1.5 }}
              style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
            />
          ) : sad ? (
            <path d="M100 142 Q110 135 120 142" stroke={C.nose} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          ) : (
            <path
              d="M110 128 V134 M100 136 Q105 141 110 135 Q115 141 120 136"
              stroke={C.nose}
              strokeWidth="2.6"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>

        {/* Properti aktivitas (di bawah kaki supaya terlihat dipegang) */}
        {eating && (
          <motion.g
            animate={reduce ? undefined : { rotate: [0, -10, 0], y: [0, -3, 0] }}
            transition={loop(0.9)}
            style={{ transformBox: 'fill-box', transformOrigin: '80% 90%' }}
          >
            <path d="M142 162 L128 146" stroke="#FFF7ED" strokeWidth="7" strokeLinecap="round" />
            <circle cx="143" cy="166" r="4.5" fill="#FFF7ED" />
            <circle cx="147" cy="161" r="4.5" fill="#FFF7ED" />
            <ellipse cx="124" cy="138" rx="15" ry="11" fill="#B45309" transform="rotate(-40 124 138)" />
            <ellipse cx="120" cy="134" rx="6" ry="3.5" fill="#F59E0B" opacity="0.75" transform="rotate(-40 120 134)" />
            <circle cx="112" cy="146" r="5" fill={C.face} />
          </motion.g>
        )}
        {eating &&
          !reduce &&
          [0, 1, 2].map((i) => (
            <motion.circle
              key={`crumb${i}`}
              cx={100 + i * 5}
              cy={146}
              r={1.8}
              fill="#B45309"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0], y: [0, 22, 34], x: [0, (i - 1) * 6, (i - 1) * 9] }}
              transition={{ duration: 1.3, delay: i * 0.4, repeat: Infinity, ease: 'easeIn' }}
            />
          ))}
        {/* Bola memantul di atas kepala: naik melambat, turun makin cepat, gepeng saat kena kepala. */}
        {playing && (
          <motion.g
            animate={reduce ? { y: -18 } : { y: [0, 0, -36, 0, 0] }}
            transition={reduce ? { duration: 0 } : { ...bounceT, ease: ['linear', 'easeOut', 'easeIn', 'linear'] }}
          >
            <motion.g
              animate={reduce ? undefined : { scaleY: [0.8, 1, 1, 1, 0.8], scaleX: [1.16, 1, 1, 1, 1.16] }}
              transition={reduce ? undefined : bounceT}
              style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
            >
              <motion.g
                animate={reduce ? undefined : { rotate: [0, 360] }}
                transition={reduce ? undefined : { duration: BOUNCE * 2, repeat: Infinity, ease: 'linear' }}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              >
                <circle cx="110" cy="8" r="13" fill="#F43F5E" />
                <path d="M97 8 H123" stroke="#FFF" strokeWidth="2.6" />
                <path d="M110 -5 Q118 8 110 21" stroke="#FFF" strokeWidth="2.6" fill="none" />
                <circle cx="105" cy="3" r="2.8" fill="#FFF" opacity="0.6" />
              </motion.g>
            </motion.g>
          </motion.g>
        )}
        {playing && !reduce && (
          <motion.ellipse
            cx="110"
            cy="22"
            rx="12"
            ry="2.5"
            fill="#000"
            animate={{ opacity: [0.18, 0.18, 0.05, 0.18, 0.18], scaleX: [1, 1, 0.58, 1, 1] }}
            transition={bounceT}
            style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
          />
        )}
        {/* Gelembung pikiran: emoji yang sedang dipikirkan Leo. */}
        {thinking && (
          <motion.g
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1, y: reduce ? 0 : [0, -3, 0] }}
            transition={{ opacity: { duration: 0.3 }, scale: { duration: 0.3 }, y: loop(2.4) }}
            style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
          >
            <circle cx="166" cy="56" r="4" fill="#FFFFFF" opacity="0.95" />
            <circle cx="176" cy="40" r="6" fill="#FFFFFF" opacity="0.95" />
            <ellipse cx="198" cy="10" rx="32" ry="26" fill="#FFFFFF" opacity="0.97" />
            <text x="198" y="21" textAnchor="middle" fontSize="30">
              {thought}
            </text>
          </motion.g>
        )}
        {/* Kepingan salju jatuh pelan ke hidung Leo. */}
        {snowing && (
          <motion.g
            initial={{ y: -150, opacity: 0 }}
            animate={reduce ? { y: -8, opacity: 1 } : { y: [-150, -8, -8, -4], x: [0, 8, 0, 0], opacity: [0, 1, 1, 0] }}
            transition={reduce ? { duration: 0 } : { duration: 2.4, repeat: Infinity, times: [0, 0.6, 0.85, 1], ease: 'easeInOut' }}
          >
            <g stroke="#E0F2FE" strokeWidth="2.2" strokeLinecap="round">
              <path d="M110 112 v-16 M103 108 l14 -8 M103 100 l14 8" />
            </g>
            <circle cx="110" cy="104" r="2.2" fill="#FFFFFF" />
          </motion.g>
        )}
        {/* Angpao merah di kaki kanan. */}
        {angpao && (
          <motion.g
            animate={reduce ? undefined : { rotate: [0, -6, 6, 0] }}
            transition={loop(1.6)}
            style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
          >
            <rect x="100" y="140" width="38" height="50" rx="4" fill="#DC2626" stroke="#F59E0B" strokeWidth="2" />
            <path d="M100 148 L119 163 L138 148" stroke="#F59E0B" strokeWidth="2" fill="none" />
            <circle cx="119" cy="170" r="7" fill="#F59E0B" />
            <text x="119" y="174" textAnchor="middle" fontSize="10" fontWeight="900" fill="#B91C1C" fontFamily="system-ui, sans-serif">
              福
            </text>
          </motion.g>
        )}
        {/* Sorakan: kilau kecil bergantian di atas kaki. */}
        {cheering && !reduce && (
          <g>
            {[
              [40, 40, 0],
              [182, 36, 0.3],
              [110, -6, 0.6],
            ].map(([x, y, d], i) => (
              <motion.path
                key={`ch${i}`}
                d={`M${x} ${y - 8} L${x + 2.5} ${y - 2.5} L${x + 8} ${y} L${x + 2.5} ${y + 2.5} L${x} ${y + 8} L${x - 2.5} ${y + 2.5} L${x - 8} ${y} L${x - 2.5} ${y - 2.5} Z`}
                fill={['#FDE047', '#F472B6', '#60A5FA'][i]}
                animate={{ scale: [0, 1.2, 0], opacity: [0, 1, 0] }}
                transition={{ duration: 1.2, delay: d, repeat: Infinity }}
                style={{ originX: `${x}px`, originY: `${y}px` }}
              />
            ))}
          </g>
        )}
        {coins && (
          <g>
            {[0, 1, 2].map((i) => (
              <g key={`stack${i}`}>
                <ellipse cx="38" cy={186 - i * 6} rx="12" ry="4.5" fill="#D97706" />
                <ellipse cx="38" cy={183 - i * 6} rx="12" ry="4.5" fill="#FBBF24" stroke="#D97706" strokeWidth="1" />
              </g>
            ))}
            {/* Koin dilempar dari kaki kanan, melambung di samping wajah (tidak menutupi muka). */}
            <motion.g
              animate={reduce ? { y: -40 } : { y: [-28, -84, -28] }}
              transition={reduce ? { duration: 0 } : { duration: 1.8, repeat: Infinity, ease: ['easeOut', 'easeIn'] }}
            >
              <motion.g
                animate={reduce ? undefined : { scaleX: [1, 0.15, 1, 0.15, 1] }}
                transition={loop(0.9)}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              >
                <circle cx="172" cy="150" r="11" fill="#FBBF24" stroke="#D97706" strokeWidth="2" />
                <text
                  x="172"
                  y="154.5"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="900"
                  fill="#B45309"
                  fontFamily="system-ui, sans-serif"
                >
                  Rp
                </text>
              </motion.g>
            </motion.g>
          </g>
        )}
        {/* Embusan napas */}
        {br === 'hembus' && !reduce && (
          <g fill="#E0E7FF">
            {[0, 1, 2].map((i) => (
              <motion.circle
                key={`air${i}`}
                cx={116}
                cy={144}
                r={4}
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                animate={{
                  opacity: [0, 0.9, 0],
                  x: [0, 22 + i * 6, 44 + i * 8],
                  y: [0, 6 - i * 6, 10 - i * 10],
                  scale: [0.5, 1.1, 1.6],
                }}
                style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
                transition={{ duration: 1.6, delay: i * 0.35, repeat: Infinity, ease: 'easeOut' }}
              />
            ))}
          </g>
        )}
        {sleeping && !reduce && (
          <motion.circle
            cx="121"
            cy="125"
            r="8"
            fill="#BAE6FD"
            stroke="#7DD3FC"
            strokeWidth="1"
            opacity={0.85}
            initial={{ scale: 0.2 }}
            animate={{ scale: [0.2, 1, 0.2] }}
            transition={loop(3.2)}
            style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }}
          />
        )}

        {/* Kaki depan — di atas wajah supaya bisa menutup mata */}
        {[
          { cx: 76, pos: pawL },
          { cx: 144, pos: pawR },
        ].map(({ cx, pos }) => (
          <motion.g
            key={cx}
            animate={pos}
            transition={
              reduce
                ? { duration: 0 }
                : eating && cx === 144
                  ? { ...spring, rotate: loop(0.9) }
                  : playing
                    ? { x: spring, y: bounceT }
                    : coins && cx === 144
                      ? { x: spring, y: loop(1.8) }
                      : cheering
                        ? { ...spring, rotate: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } }
                        : stretching
                          ? { x: spring, y: { duration: 2.6, ease: 'easeInOut' } }
                          : 'rotate' in pos && Array.isArray(pos.rotate)
                        ? { ...spring, rotate: { duration: 1.4, ease: 'easeInOut' } }
                        : spring
            }
            style={{ transformBox: 'fill-box', transformOrigin: '50% 80%' }}
          >
            <ellipse cx={cx} cy="182" rx="22" ry="17" fill={C.paw} stroke="#E4A95A" strokeWidth="1.5" />
            <path
              d={`M${cx - 8} 174 v8 M${cx} 172 v10 M${cx + 8} 174 v8`}
              stroke={C.pawLine}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </motion.g>
        ))}

        {/* Not musik dari headphone */}
        {headphones && music && !reduce && (
          <g fill="#A5B4FC" fontFamily="system-ui, sans-serif" fontWeight="900">
            {[0, 1, 2].map((i) => (
              <motion.text
                key={`note${i}`}
                x={186}
                y={86}
                fontSize={16 + (i % 2) * 5}
                initial={{ opacity: 0, x: 186, y: 86 }}
                animate={{
                  opacity: [0, 1, 0],
                  x: [186, 198 + i * 4, 206 + i * 6],
                  y: [86, 62 - i * 4, 34 - i * 8],
                  rotate: [0, 12, -8],
                }}
                transition={{ duration: 2.8, delay: i * 0.95, repeat: Infinity, ease: 'easeOut' }}
              >
                {i % 2 ? '♫' : '♪'}
              </motion.text>
            ))}
          </g>
        )}

        {/* Zzz saat tidur */}
        {sleeping && !reduce && (
          <g fill="#6366F1" fontFamily="system-ui, sans-serif" fontWeight="800">
            {[0, 1, 2].map((i) => (
              <motion.text
                key={i}
                x={160}
                y={70}
                fontSize={14 + i * 4}
                initial={{ opacity: 0, x: 160, y: 70 }}
                animate={{ opacity: [0, 1, 0], x: [160, 172 + i * 6, 184 + i * 8], y: [70, 50 - i * 6, 26 - i * 10] }}
                transition={{ duration: 2.6, delay: i * 0.8, repeat: Infinity }}
              >
                z
              </motion.text>
            ))}
          </g>
        )}

        {/* Kilau saat senang */}
        {happy && !reduce && (
          <g>
            {[
              [36, 40, 0],
              [186, 46, 0.12],
              [196, 120, 0.24],
              [26, 118, 0.18],
            ].map(([x, y, d], i) => (
              <motion.path
                key={i}
                d={`M${x} ${y - 9} L${x + 3} ${y - 3} L${x + 9} ${y} L${x + 3} ${y + 3} L${x} ${y + 9} L${x - 3} ${y + 3} L${x - 9} ${y} L${x - 3} ${y - 3} Z`}
                fill="#FDE047"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0] }}
                transition={{ duration: 1.1, delay: d }}
                style={{ originX: `${x}px`, originY: `${y}px` }}
              />
            ))}
          </g>
        )}
      </motion.g>
    </motion.svg>
  );
}

// Digambar di atas wajah (di dalam grup "bernapas", jadi ikut bergerak).
// Satu aksesoris per hari raya Indonesia (lib/season.ts).
function SeasonAccessory({ season }: { season: Season }) {
  // Peci: Ramadan & Idul Fitri, Idul Adha, hari besar Islam.
  if (season === 'lebaran' || season === 'iduladha' || season === 'islami') {
    return (
      <g>
        <path d="M74 50 Q74 20 110 18 Q146 20 146 50 Z" fill="#1F2937" />
        <path d="M76 42 Q110 36 144 42" stroke="#D4A017" strokeWidth="2.5" fill="none" />
        <path d="M110 18 Q120 20 126 26" stroke="#374151" strokeWidth="2" fill="none" />
      </g>
    );
  }
  if (season === 'natal') {
    return (
      <g>
        <path d="M70 48 Q94 -6 150 2 Q164 14 154 48 Z" fill="#DC2626" />
        <path d="M150 2 Q166 6 166 22" stroke="#DC2626" strokeWidth="10" strokeLinecap="round" fill="none" />
        <rect x="64" y="38" width="96" height="18" rx="9" fill="#FFFFFF" />
        <circle cx="167" cy="26" r="10" fill="#FFFFFF" />
      </g>
    );
  }
  if (season === 'imlek') {
    // Topi bundar merah dengan pita & kancing emas.
    return (
      <g>
        <path d="M72 52 Q72 16 110 14 Q148 16 148 52 Z" fill="#DC2626" />
        <path d="M74 46 Q110 40 146 46 L146 53 Q110 47 74 53 Z" fill="#F59E0B" />
        <path d="M92 18 Q110 30 128 18" stroke="#B91C1C" strokeWidth="2" fill="none" />
        <circle cx="110" cy="13" r="6.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
        <path d="M112 18 Q122 34 116 46" stroke="#DC2626" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (season === 'nyepi') {
    // Udeng Bali: ikat kepala putih dengan simpul tegak di depan.
    return (
      <g>
        <path d="M62 72 Q110 50 158 72 L158 82 Q110 60 62 82 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
        <path d="M98 64 L110 30 L122 64 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
        <path d="M66 76 Q110 56 154 76" stroke="#D4A017" strokeWidth="1.5" fill="none" />
      </g>
    );
  }
  if (season === 'waisak') {
    // Bunga teratai di atas kepala.
    return (
      <g>
        {[-26, -13, 0, 13, 26].map((dx, k) => (
          <ellipse
            key={k}
            cx={110 + dx}
            cy={44 - (k === 2 ? 8 : k % 2 ? 4 : 0)}
            rx="8"
            ry="16"
            fill={k === 2 ? '#F9A8D4' : '#FBCFE8'}
            stroke="#EC4899"
            strokeWidth="1"
            transform={`rotate(${dx * 1.4} ${110 + dx} 52)`}
          />
        ))}
        <ellipse cx="110" cy="56" rx="30" ry="6" fill="#86EFAC" stroke="#22C55E" strokeWidth="1" />
      </g>
    );
  }
  if (season === 'paskah') {
    // Bando telinga kelinci.
    return (
      <g>
        <ellipse
          cx="88"
          cy="18"
          rx="11"
          ry="32"
          fill="#FFFFFF"
          stroke="#E5E7EB"
          strokeWidth="1.5"
          transform="rotate(-14 88 18)"
        />
        <ellipse cx="88" cy="20" rx="5.5" ry="22" fill="#FBCFE8" transform="rotate(-14 88 20)" />
        <ellipse
          cx="132"
          cy="18"
          rx="11"
          ry="32"
          fill="#FFFFFF"
          stroke="#E5E7EB"
          strokeWidth="1.5"
          transform="rotate(14 132 18)"
        />
        <ellipse cx="132" cy="20" rx="5.5" ry="22" fill="#FBCFE8" transform="rotate(14 132 20)" />
        <path d="M70 56 Q110 34 150 56" stroke="#F472B6" strokeWidth="6" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (season === 'kenaikan') {
    // Lingkar cahaya.
    return (
      <g>
        <ellipse cx="110" cy="22" rx="32" ry="8" fill="none" stroke="#FDE68A" strokeWidth="6" opacity="0.9" />
        <ellipse cx="110" cy="22" rx="32" ry="8" fill="none" stroke="#F59E0B" strokeWidth="1.5" />
      </g>
    );
  }
  if (season === 'tahunbaru') {
    // Topi pesta kerucut bergaris + pompom.
    return (
      <g>
        <path d="M88 58 L116 -4 L136 54 Z" fill="#8B5CF6" />
        <path
          d="M95 42 L128 30 M101 28 L124 19 M107 14 L120 9"
          stroke="#FDE047"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="116" cy="-6" r="7" fill="#F472B6" />
        <path d="M86 58 Q112 50 138 54" stroke="#6D28D9" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (season === 'buruh') {
    // Helm proyek kuning.
    return (
      <g>
        <path d="M70 56 Q72 12 110 10 Q148 12 150 56 Z" fill="#FACC15" />
        <path d="M104 12 h12 v40 h-12 Z" fill="#EAB308" />
        <rect x="60" y="50" width="100" height="10" rx="5" fill="#EAB308" />
        <path d="M80 30 Q90 20 100 18" stroke="#FEF9C3" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  // merdeka & pancasila: ikat kepala merah-putih (+ bendera kecil saat Agustus)
  return (
    <g>
      <path d="M58 80 Q110 60 162 80 L162 88 Q110 68 58 88 Z" fill="#DC2626" />
      <path d="M58 88 Q110 68 162 88 L162 95 Q110 75 58 95 Z" fill="#FFFFFF" />
      <path d="M160 84 L178 76 L176 90 Z" fill="#DC2626" />
      <path d="M160 88 L176 98 L170 104 Z" fill="#FFFFFF" />
      {season === 'merdeka' && (
        <>
          <line x1="62" y1="88" x2="46" y2="34" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
          <rect x="46" y="34" width="24" height="8" fill="#DC2626" />
          <rect x="46" y="42" width="24" height="8" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="0.5" />
        </>
      )}
    </g>
  );
}

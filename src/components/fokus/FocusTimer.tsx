'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Minus, Music2, Pause, Play, Plus, Settings2, Square, Volume1, Volume2, VolumeX } from 'lucide-react';
import { FocusScene, SLOT, slotOf } from './FocusScene';
import { focusAudio, FOCUS_TRACKS, type FocusTrack } from '@/lib/focus/audio';
import {
  DEFAULT_SETTINGS,
  FOCUS_KINDS,
  RUN_STORAGE_KEY,
  clampInt,
  elapsedSec,
  fmtClock,
  loadRun,
  loadSettings,
  recordSession,
  remainingMs,
  saveRun,
  saveSettings,
  uuid,
  wibDate,
  type FocusKind,
  type FocusRun,
  type FocusSettings,
} from '@/lib/focus/store';
import { namaKegiatan } from '@/lib/focus/teks';
import { lightTap } from '@/lib/haptics';
import { cn } from '@/lib/utils';
import type { LeoActivity, LeoMood } from '@/components/mascot/LeoMascot';
import { useTeks } from '@/lib/bahasa/teks';

const DURATIONS = [15, 25, 50, 90];
const iso = (ms: number) => new Date(ms).toISOString();

const useAudio = () => {
  const track = useSyncExternalStore(
    (fn) => focusAudio.subscribe(fn),
    () => focusAudio.track,
    () => null,
  );
  const volume = useSyncExternalStore(
    (fn) => focusAudio.subscribe(fn),
    () => focusAudio.volume,
    () => DEFAULT_SETTINGS.volume,
  );
  return { track, volume };
};

async function notify(title: string, body: string) {
  try {
    navigator.vibrate?.([180, 90, 180]);
  } catch {
    /* tidak didukung */
  }
  lightTap();
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || !document.hidden) return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body, icon: '/images/ikon/leosiqra-192.png', tag: 'leosiqra-focus' });
    else new Notification(title, { body, icon: '/images/ikon/leosiqra-192.png', tag: 'leosiqra-focus' });
  } catch {
    /* notifikasi tidak tersedia */
  }
}

export function FocusTimer({
  settingsOpen,
  onOpenSettings,
  onCloseSettings,
}: {
  settingsOpen: boolean;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
}) {
  const teks = useTeks();
  const { b, tr, trBebas } = teks;
  const reduce = useReducedMotion();
  // Dipanggil hanya di browser (FocusApp merender ini setelah hydrate) → aman baca localStorage.
  const [settings, setSettingsState] = useState<FocusSettings>(() => loadSettings());
  const [run, setRunState] = useState<FocusRun | null>(() => loadRun());
  const [now, setNow] = useState(() => Date.now());
  const [label, setLabel] = useState(() => loadRun()?.label ?? '');
  const [cycle, setCycle] = useState(() => loadRun()?.cycle ?? 0);
  const [done, setDone] = useState<{ phase: 'focus' | 'break'; min: number } | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);
  const [customOpen, setCustomOpen] = useState(() => !DURATIONS.includes(loadSettings().minutes));
  const audio = useAudio();

  const runRef = useRef(run);
  const settingsRef = useRef(settings);
  const chimeRef = useRef<{ id: string; cancel: () => void } | null>(null);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setRun = useCallback((r: FocusRun | null) => {
    runRef.current = r;
    saveRun(r);
    setRunState(r);
  }, []);
  const setSettings = (patch: Partial<FocusSettings>) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    saveSettings(next);
    setSettingsState(next);
  };

  const cancelChime = () => {
    chimeRef.current?.cancel();
    chimeRef.current = null;
  };
  const scheduleChime = (r: FocusRun) => {
    cancelChime();
    const left = remainingMs(r) / 1000;
    const cancel = focusAudio.chime(left);
    if (cancel) chimeRef.current = { id: r.sessionId, cancel };
  };

  const celebrate = (phase: 'focus' | 'break', min: number) => {
    setDone({ phase, min });
    if (doneTimer.current) clearTimeout(doneTimer.current);
    doneTimer.current = setTimeout(() => setDone(null), 6000);
  };

  const startPhase = useCallback(
    (
      phase: 'focus' | 'break',
      opts: { long?: boolean; cycle: number; kind: FocusKind; label: string; minutes: number },
    ) => {
      const t = Date.now();
      const r: FocusRun = {
        phase,
        long: Boolean(opts.long),
        sessionId: uuid(),
        kind: opts.kind,
        label: opts.label,
        minutes: opts.minutes,
        startedAt: t,
        endsAt: t + opts.minutes * 60_000,
        pausedAt: null,
        pausedMs: 0,
        cycle: opts.cycle,
      };
      setRun(r);
      setCycle(opts.cycle);
      return r;
    },
    [setRun],
  );

  // Fase habis (dipanggil dari tick; juga saat kembali ke tab setelah lama di belakang).
  const finishPhase = useCallback(
    (r: FocusRun) => {
      // Tab lain sudah menangani fase ini → ikuti keadaan tersimpan.
      const stored = loadRun();
      if (stored?.sessionId !== r.sessionId) {
        runRef.current = stored;
        setRunState(stored);
        return;
      }
      const s = settingsRef.current;
      const chimed = chimeRef.current?.id === r.sessionId;
      chimeRef.current = null;
      if (!chimed) focusAudio.chime();
      if (r.phase === 'focus') {
        recordSession({
          id: r.sessionId,
          kind: r.kind,
          label: r.label || null,
          planned_min: r.minutes,
          focus_sec: elapsedSec(r, r.endsAt),
          completed: 1,
          started_at: iso(r.startedAt),
          ended_at: iso(r.endsAt),
          date: wibDate(r.startedAt),
        });
        const nextCycle = r.cycle + 1;
        const long = nextCycle % s.longEvery === 0;
        void notify(
          tr('Sesi fokus selesai 🎉'),
          tr('{a} menit fokus. Waktunya istirahat {b} menit.', {
            a: r.minutes,
            b: long ? s.longBreakMin : s.breakMin,
          }),
        );
        celebrate('focus', r.minutes);
        if (!s.musicInBreak) focusAudio.stop();
        if (s.autoBreak) {
          const br = startPhase('break', {
            long,
            cycle: nextCycle,
            kind: r.kind,
            label: r.label,
            minutes: long ? s.longBreakMin : s.breakMin,
          });
          scheduleChime(br);
        } else {
          setRun(null);
          setCycle(nextCycle);
        }
      } else {
        void notify(tr('Istirahat selesai'), tr('Siap lanjut fokus bareng Leo?'));
        celebrate('break', r.minutes);
        if (s.autoNext) {
          const fr = startPhase('focus', {
            cycle: r.long ? 0 : r.cycle,
            kind: r.kind,
            label: r.label,
            minutes: s.minutes,
          });
          if (s.track) focusAudio.play(s.track, s.volume);
          scheduleChime(fr);
        } else {
          setRun(null);
          setCycle(r.long ? 0 : r.cycle);
        }
      }
      // scheduleChime/celebrate memakai ref & setter stabil.
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setRun, startPhase, tr],
  );

  // Detak: hanya saat berjalan. Sisa waktu dihitung dari endsAt → tetap tepat walau interval diperlambat.
  const ticking = Boolean(run && !run.pausedAt);
  useEffect(() => {
    if (!ticking) return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      const r = runRef.current;
      if (r && !r.pausedAt && r.endsAt <= t) finishPhase(r);
    };
    tick();
    const iv = setInterval(tick, 250);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [ticking, finishPhase]);

  // Tab lain memulai/menjeda/menghentikan → ikut.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== RUN_STORAGE_KEY) return;
      const r = loadRun();
      runRef.current = r;
      setRunState(r);
      if (r) setCycle(r.cycle);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!run) return;
    const prev = document.title;
    document.title = `${run.pausedAt ? '⏸ ' : ''}${fmtClock(remainingMs(run, now))} · ${run.phase === 'focus' ? tr('Fokus') : tr('Istirahat')} — Leosiqra`;
    return () => {
      document.title = prev;
    };
  }, [run, now, tr]);

  useEffect(() => {
    if (!ticking || !settings.keepAwake) return;
    type WakeLock = { release: () => Promise<void> };
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLock> } };
    if (!nav.wakeLock) return;
    let lock: WakeLock | null = null;
    let alive = true;
    const acquire = () => {
      if (document.visibilityState !== 'visible') return;
      nav.wakeLock
        ?.request('screen')
        .then((l) => {
          if (alive) lock = l;
          else void l.release();
        })
        .catch(() => undefined);
    };
    acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release().catch(() => undefined);
    };
  }, [ticking, settings.keepAwake]);

  useEffect(
    () => () => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
      cancelChime();
    },
    [],
  );

  // Aksi: semua dari sentuhan pengguna → boleh memutar suara (kebijakan autoplay).
  const start = () => {
    lightTap();
    const s = settingsRef.current;
    if (s.notify && typeof Notification !== 'undefined' && Notification.permission === 'default')
      void Notification.requestPermission().catch(() => undefined);
    if (s.track) focusAudio.play(s.track, s.volume);
    setDone(null);
    const r = startPhase('focus', { cycle, kind: s.kind, label: label.trim().slice(0, 80), minutes: s.minutes });
    scheduleChime(r);
  };
  const pause = () => {
    const r = runRef.current;
    if (!r || r.pausedAt) return;
    lightTap();
    cancelChime();
    setRun({ ...r, pausedAt: Date.now() });
  };
  const resume = () => {
    const r = runRef.current;
    if (!r || !r.pausedAt) return;
    lightTap();
    const gap = Date.now() - r.pausedAt;
    const next = { ...r, pausedAt: null, endsAt: r.endsAt + gap, pausedMs: r.pausedMs + gap };
    setRun(next);
    const s = settingsRef.current;
    if (next.phase === 'focus' && s.track && !focusAudio.playing) focusAudio.play(s.track, s.volume);
    scheduleChime(next);
  };
  const extend = (min: number) => {
    const r = runRef.current;
    if (!r) return;
    lightTap();
    const next = { ...r, endsAt: r.endsAt + min * 60_000, minutes: r.minutes + min };
    setRun(next);
    if (!next.pausedAt) scheduleChime(next);
  };
  const stop = () => {
    const r = runRef.current;
    if (!r) return;
    lightTap();
    cancelChime();
    setConfirmStop(false);
    // Fokus ≥ 1 menit tetap tercatat (tidak selesai) supaya usahanya terlihat di Rekap.
    if (r.phase === 'focus') {
      const sec = elapsedSec(r);
      if (sec >= 60)
        recordSession({
          id: r.sessionId,
          kind: r.kind,
          label: r.label || null,
          planned_min: r.minutes,
          focus_sec: sec,
          completed: 0,
          started_at: iso(r.startedAt),
          ended_at: iso(Math.min(Date.now(), r.endsAt)),
          date: wibDate(r.startedAt),
        });
    }
    focusAudio.stop();
    setRun(null);
    if (r.phase === 'break') setCycle(r.long ? 0 : r.cycle);
  };
  const skipBreak = () => {
    const r = runRef.current;
    if (!r || r.phase !== 'break') return;
    cancelChime();
    const s = settingsRef.current;
    if (s.track) focusAudio.play(s.track, s.volume);
    const fr = startPhase('focus', { cycle: r.long ? 0 : r.cycle, kind: r.kind, label: r.label, minutes: s.minutes });
    scheduleChime(fr);
  };
  const pickTrack = (t: FocusTrack | null) => {
    lightTap();
    setSettings({ track: t });
    const r = runRef.current;
    const live = r && !r.pausedAt && (r.phase === 'focus' || settingsRef.current.musicInBreak);
    if (t && (live || focusAudio.playing)) focusAudio.play(t, settingsRef.current.volume);
    else if (!t) focusAudio.stop();
  };
  const preview = () => {
    const t = settingsRef.current.track;
    if (!t) return;
    if (focusAudio.playing) focusAudio.stop();
    else focusAudio.play(t, settingsRef.current.volume);
  };
  const setVolume = (v: number) => {
    focusAudio.setVolume(v);
    setSettings({ volume: v });
  };

  const remaining = run ? remainingMs(run, now) : settings.minutes * 60_000;
  const total = run ? run.minutes * 60_000 : settings.minutes * 60_000;
  const progress = run ? 1 - remaining / total : 0;
  const focusing = run?.phase === 'focus' && !run.pausedAt;
  const kind = run?.kind ?? settings.kind;
  const t = new Date(now);
  const lookX = focusing
    ? 0.5 + Math.sin(now / (kind === 'baca' ? 1400 : 2200)) * (kind === 'baca' ? 0.45 : 0.25)
    : 0.5;
  const mood: LeoMood = done ? 'happy' : focusing ? 'watch' : 'idle';
  const activity: LeoActivity | null = run?.phase === 'break' && !run.pausedAt ? (run.long ? 'play' : 'eat') : null;
  const kindLabel = namaKegiatan(kind, teks);
  const status = done
    ? done.phase === 'focus'
      ? tr('Mantap! {n} menit fokus 🎉', { n: done.min })
      : tr('Istirahat selesai — lanjut?')
    : !run
      ? cycle
        ? tr('{n} sesi selesai · siap lanjut', { n: cycle })
        : tr('Leo siap nemenin kamu fokus')
      : run.pausedAt
        ? tr('Dijeda dulu…')
        : run.phase === 'break'
          ? run.long
            ? tr('Istirahat panjang — Leo main bola ⚽')
            : tr('Istirahat — Leo ngemil 🍗')
          : run.label
            ? tr('Fokus: {a}', { a: run.label })
            : b !== 'id' && kind === 'lainnya'
              ? tr('Fokus bareng Leo')
              : tr('Fokus {a} bareng Leo', { a: b === 'id' ? kindLabel.toLowerCase() : kindLabel });
  const longEvery = settings.longEvery;
  const dotsDone = run?.phase === 'break' ? run.cycle % longEvery || (run.long ? longEvery : 0) : cycle % longEvery;
  const musicOff = !audio.track;
  const needMusicTap = Boolean(run && focusing && settings.track && musicOff);

  const chipBase =
    'relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-1.5 fs-10 font-bold leading-tight transition-colors md:py-2 md:fs-12';
  const musicChips = (
    <div className="grid grid-cols-5 gap-1.5">
      {[{ id: null, label: 'Hening', emoji: '🤫' }, ...FOCUS_TRACKS].map((lagu) => {
        const on = settings.track === lagu.id;
        const playing = lagu.id !== null && audio.track === lagu.id;
        return (
          <button
            key={lagu.id ?? 'off'}
            type="button"
            onClick={() => pickTrack(lagu.id as FocusTrack | null)}
            aria-pressed={on}
            aria-label={tr('Musik {a}', { a: trBebas(lagu.label) })}
            className={cn(
              chipBase,
              on
                ? 'bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-200'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300',
            )}
          >
            <span className="fs-15 leading-none md:fs-18" aria-hidden>
              {lagu.emoji}
            </span>
            <span className="truncate">{trBebas(lagu.label)}</span>
            {playing && (
              <span className="absolute right-1.5 top-1.5 flex gap-[2px]" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="focus-eq w-[2px] rounded-full bg-indigo-500"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
  const volumeRow = (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => setVolume(settings.volume > 0 ? 0 : 0.55)}
        className="text-slate-400 hover:text-slate-600"
        aria-label={settings.volume > 0 ? tr('Bisukan') : tr('Bunyikan')}
      >
        {settings.volume === 0 ? (
          <VolumeX size={18} />
        ) : settings.volume < 0.5 ? (
          <Volume1 size={18} />
        ) : (
          <Volume2 size={18} />
        )}
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={settings.volume}
        onChange={(e) => setVolume(Number(e.target.value))}
        aria-label={tr('Volume musik')}
        className="h-1.5 flex-1 cursor-pointer accent-indigo-600"
      />
      {!run && settings.track && (
        <button
          type="button"
          onClick={preview}
          className="rounded-full bg-slate-100 px-3 py-1.5 fs-12 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        >
          {audio.track ? tr('Stop') : tr('Coba')}
        </button>
      )}
    </div>
  );

  const trackInfo = FOCUS_TRACKS.find((x) => x.id === settings.track);
  const slot = slotOf(t.getHours());
  const slotInfo = SLOT[slot];
  const phaseLabel = run
    ? run.pausedAt
      ? tr('Dijeda')
      : run.phase === 'focus'
        ? kindLabel
        : run.long
          ? tr('Istirahat panjang')
          : tr('Istirahat')
    : tr('Siap fokus');
  // Kaca gelap di atas ilustrasi (warna arbitrer/putih-transparan → tidak ikut dibalik mode gelap web).
  const glass = 'bg-[rgba(8,10,28,0.42)] text-white ring-1 ring-white/15 backdrop-blur-md';
  // "Lanjut" di layar lain berarti langkah berikutnya; di sini meneruskan sesi.
  const lanjut = b === 'id' ? 'Lanjut' : tr('Lanjutkan sesi');
  const soft = 'bg-white/10 text-white/85 ring-1 ring-white/10 hover:bg-white/15';

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 md:gap-4">
      <section className="relative min-h-[220px] flex-1 overflow-hidden rounded-[32px] ring-1 ring-white/15 [container-type:size] shadow-[0_30px_80px_-30px_rgba(2,6,23,0.85)]">
        <div className="absolute inset-0">
          <FocusScene
            slot={slot}
            mood={mood}
            activity={activity}
            lookX={lookX}
            music={Boolean(audio.track)}
            focusing={focusing}
          />
        </div>

        <span
          className={cn(
            'absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 fs-12 font-bold md:left-4 md:top-4',
            glass,
          )}
        >
          <span aria-hidden>{slotInfo.emoji}</span>
          <span className="hidden sm:inline">{trBebas(slotInfo.label)}</span>
          <span className="tabular-nums text-white/70 sm:ml-0.5">
            {String(t.getHours()).padStart(2, '0')}
            {b === 'id' ? '.' : ':'}
            {String(t.getMinutes()).padStart(2, '0')}
          </span>
        </span>
        <button
          type="button"
          onClick={onOpenSettings}
          className={cn(
            'absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 fs-12 font-bold transition-colors hover:bg-[rgba(8,10,28,0.6)] md:right-4 md:top-4',
            glass,
          )}
          aria-label={tr('Musik & pengaturan')}
        >
          <span aria-hidden>{trackInfo?.emoji ?? '🤫'}</span> {trBebas(trackInfo?.label ?? 'Hening')}
          {audio.track && (
            <span className="ml-0.5 flex h-3 items-end gap-[2px]" aria-hidden>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="focus-eq w-[2px] rounded-full bg-[#fcd34d]"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </span>
          )}
        </button>

        {/* Timer di langit, di atas Monas. Ukuran ikut tinggi adegan (cqh) → selalu muat. */}
        <div
          className="pointer-events-none absolute inset-x-0 flex flex-col items-center text-center text-white"
          style={{ top: 'max(13cqh, 52px)' }}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 fs-10 font-bold uppercase tracking-[0.2em] text-white/90 ring-1 ring-white/20 backdrop-blur-md md:fs-11">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                focusing
                  ? 'bg-[#6ee7b7] shadow-[0_0_8px_#6ee7b7]'
                  : run?.phase === 'break'
                    ? 'bg-[#fcd34d]'
                    : 'bg-white/60',
              )}
            />
            {phaseLabel}
          </span>
          <span
            className="mt-[1.2cqh] font-black leading-none tabular-nums tracking-tight"
            style={{
              fontSize: 'clamp(40px, 19cqh, 108px)',
              textShadow: `0 2px 24px rgba(2,6,23,0.55), 0 0 60px ${slotInfo.glow}66`,
            }}
          >
            {fmtClock(remaining)}
          </span>
          <div
            className="mt-[2cqh] h-1.5 overflow-hidden rounded-full bg-white/20 ring-1 ring-white/10 backdrop-blur"
            style={{ width: 'min(58cqw, 340px)' }}
            role="progressbar"
            aria-label={tr('Progres sesi')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#fde68a,#fda4af,#c4b5fd)] transition-[width] duration-1000 ease-linear"
              style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }}
            />
          </div>
          <div className="mt-[1.6cqh] flex gap-1.5" aria-label={tr('{a} dari {b} sesi', { a: dotsDone, b: longEvery })}>
            {Array.from({ length: longEvery }, (_, i) => (
              <span
                key={i}
                className={cn(
                  'h-1.5 w-1.5 rounded-full transition-all',
                  i < dotsDone
                    ? 'w-5 bg-[#fcd34d]'
                    : i === dotsDone && run?.phase === 'focus'
                      ? 'w-5 bg-white/70'
                      : 'bg-white/35',
                )}
              />
            ))}
          </div>
        </div>

        <div className="absolute bottom-3 left-3 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2 md:bottom-4 md:left-4">
          {/* Tanpa AnimatePresence "wait": ganti teks cepat (fase habis + rayakan) bisa membuatnya macet. */}
          <motion.span
            key={status}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className={cn(
              'inline-flex min-w-0 max-w-full items-center gap-2 rounded-full px-3 py-1.5 fs-12 font-semibold md:fs-13',
              glass,
            )}
          >
            <span
              className={cn(
                'h-2 w-2 shrink-0 rounded-full',
                focusing ? 'bg-[#34d399]' : run?.phase === 'break' ? 'bg-[#fcd34d]' : 'bg-white/50',
              )}
            />
            <span className="truncate">{status}</span>
          </motion.span>
          {needMusicTap && (
            <button
              type="button"
              onClick={() => settings.track && focusAudio.play(settings.track, settings.volume)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[linear-gradient(90deg,#fcd34d,#fda4af)] px-3 py-1.5 fs-12 font-bold text-[#1a1033] shadow-md"
            >
              <Music2 size={13} /> {tr('Putar musik')}
            </button>
          )}
        </div>
      </section>

      <div className="shrink-0 rounded-[28px] bg-[rgba(10,12,32,0.72)] p-3 text-white shadow-[0_20px_50px_-20px_rgba(2,6,23,0.8)] ring-1 ring-white/12 backdrop-blur-xl md:p-4">
        {run ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="hidden min-w-0 flex-1 md:block">
                <p className="truncate fs-15 font-bold text-white">{run.label || kindLabel}</p>
                <p className="fs-12 text-white/55">
                  {run.phase === 'focus'
                    ? tr('Istirahat {n} mnt setelah ini', {
                        n: (run.cycle + 1) % longEvery === 0 ? settings.longBreakMin : settings.breakMin,
                      })
                    : tr('Lalu fokus {n} mnt', { n: settings.minutes })}
                </p>
              </div>
              {run.pausedAt ? (
                <button
                  type="button"
                  onClick={resume}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 py-3.5 fs-15 font-bold text-white shadow-lg shadow-indigo-500/30 active:scale-[0.98] md:w-56 md:flex-none"
                >
                  <Play size={17} fill="currentColor" /> {lanjut}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pause}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white py-3.5 fs-15 font-bold text-[#0b1020] active:scale-[0.98] md:w-56 md:flex-none [.web-dark_&]:bg-[#f8fafc]"
                >
                  <Pause size={17} fill="currentColor" /> {tr('Jeda')}
                </button>
              )}
              <button
                type="button"
                onClick={() => extend(5)}
                className={cn('h-[52px] rounded-2xl px-4 fs-14 font-bold active:scale-[0.98]', soft)}
                aria-label={tr('Tambah 5 menit')}
              >
                +5
              </button>
              {run.phase === 'break' ? (
                <button
                  type="button"
                  onClick={skipBreak}
                  className={cn('h-[52px] rounded-2xl px-4 fs-13 font-bold active:scale-[0.98]', soft)}
                >
                  {tr('Lewati')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmStop(true)}
                  className={cn('flex h-[52px] items-center rounded-2xl px-4 active:scale-[0.98]', soft)}
                  aria-label={tr('Hentikan')}
                >
                  <Square size={16} />
                </button>
              )}
            </div>
            <AnimatePresence>
              {confirmStop && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-center gap-2 rounded-2xl bg-[rgba(244,63,94,0.16)] p-2.5 ring-1 ring-[rgba(251,113,133,0.3)]">
                    <p className="min-w-0 flex-1 fs-12 text-[#fecdd3]">
                      {elapsedSec(run, now) >= 60
                        ? tr('Berhenti? {n} menit tetap tercatat di Rekap.', {
                            n: Math.floor(elapsedSec(run, now) / 60),
                          })
                        : tr('Berhenti? Kurang dari 1 menit — tidak dicatat.')}
                    </p>
                    <button
                      type="button"
                      onClick={() => setConfirmStop(false)}
                      className="rounded-full bg-white/15 px-3 py-1.5 fs-12 font-bold text-white"
                    >
                      {lanjut}
                    </button>
                    <button
                      type="button"
                      onClick={stop}
                      className="rounded-full bg-[#e11d48] px-3 py-1.5 fs-12 font-bold text-white"
                    >
                      {tr('Berhenti')}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-3">
            <div className="space-y-2.5">
              <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
                {FOCUS_KINDS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => {
                      lightTap();
                      setSettings({ kind: k.id });
                    }}
                    aria-pressed={settings.kind === k.id}
                    className={cn(
                      'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 fs-12 font-bold transition-colors md:fs-13',
                      settings.kind === k.id ? 'bg-white text-[#0b1020] [.web-dark_&]:bg-[#f8fafc]' : soft,
                    )}
                  >
                    <span aria-hidden>{k.emoji}</span>
                    {namaKegiatan(k.id, teks)}
                  </button>
                ))}
              </div>
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                maxLength={80}
                placeholder={tr('Lagi ngerjain apa? (boleh kosong)')}
                aria-label={tr('Lagi ngerjain apa')}
                className="w-full rounded-2xl bg-white/8 px-4 py-2.5 fs-14 text-white outline-none ring-1 ring-white/12 placeholder:text-white/40 focus:bg-white/12 focus:ring-white/30"
              />
            </div>
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5">
                {DURATIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      lightTap();
                      setCustomOpen(false);
                      setSettings({ minutes: m });
                    }}
                    className={cn(
                      'min-w-0 flex-1 rounded-full py-2 fs-13 font-bold tabular-nums transition-colors',
                      settings.minutes === m && !customOpen
                        ? 'bg-[linear-gradient(90deg,#fde68a,#fecdd3)] text-[#1a1033]'
                        : soft,
                    )}
                  >
                    {m}
                  </button>
                ))}
                {customOpen ? (
                  <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-[linear-gradient(90deg,#fde68a,#fecdd3)] p-1 text-[#1a1033]">
                    <button
                      type="button"
                      onClick={() => setSettings({ minutes: clampInt(settings.minutes - 5, 5, 180, 25) })}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-black/10"
                      aria-label={tr('Kurangi 5 menit')}
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-8 text-center fs-13 font-bold tabular-nums">{settings.minutes}</span>
                    <button
                      type="button"
                      onClick={() => setSettings({ minutes: clampInt(settings.minutes + 5, 5, 180, 25) })}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-black/10"
                      aria-label={tr('Tambah 5 menit')}
                    >
                      <Plus size={13} />
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCustomOpen(true)}
                    className={cn('min-w-0 flex-1 rounded-full py-2 fs-13 font-bold', soft)}
                  >
                    {b === 'id' ? 'Atur' : tr('Atur sendiri')}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={start}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 py-3.5 fs-16 font-bold text-white shadow-lg shadow-violet-500/30 transition-transform active:scale-[0.98]"
              >
                <Play size={18} fill="currentColor" /> {tr('Mulai fokus {n} menit', { n: settings.minutes })}
              </button>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {settingsOpen && (
          <motion.div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px] md:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCloseSettings}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={tr('Musik & pengaturan')}
              initial={reduce ? false : { y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduce ? undefined : { y: 40, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white p-5 pb-[calc(env(safe-area-inset-bottom)+20px)] shadow-2xl dark:bg-slate-900 md:rounded-[28px] md:pb-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <p className="flex items-center gap-2 fs-16 font-bold text-slate-900 dark:text-white">
                  <Settings2 size={17} className="text-slate-400" /> {tr('Musik & pengaturan')}
                </p>
                <button
                  type="button"
                  onClick={onCloseSettings}
                  className="rounded-full bg-slate-100 px-3 py-1.5 fs-12 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                  {tr('Selesai')}
                </button>
              </div>
              <div className="space-y-3">
                <div className="space-y-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 fs-13 font-bold text-slate-800 dark:text-slate-100">
                      <Music2 size={15} className="text-indigo-500" /> {tr('Musik fokus')}
                    </p>
                    <span className="fs-11 font-semibold text-slate-400">{tr('dibuat langsung · bebas royalti')}</span>
                  </div>
                  {musicChips}
                  {volumeRow}
                  <p className="fs-11 text-slate-400">
                    {settings.track ? tr('Musik otomatis menyala saat fokus dimulai.') : tr('Tanpa musik.')}
                  </p>
                </div>
                <Stepper
                  label={tr('Istirahat pendek')}
                  value={settings.breakMin}
                  unit={tr('mnt')}
                  min={1}
                  max={30}
                  step={1}
                  onChange={(v) => setSettings({ breakMin: v })}
                />
                <Stepper
                  label={tr('Istirahat panjang')}
                  value={settings.longBreakMin}
                  unit={tr('mnt')}
                  min={5}
                  max={60}
                  step={5}
                  onChange={(v) => setSettings({ longBreakMin: v })}
                />
                <Stepper
                  label={tr('Istirahat panjang tiap')}
                  value={settings.longEvery}
                  unit={tr('sesi')}
                  min={2}
                  max={8}
                  step={1}
                  onChange={(v) => setSettings({ longEvery: v })}
                />
                <Toggle
                  label={tr('Mulai istirahat otomatis')}
                  on={settings.autoBreak}
                  onChange={(v) => setSettings({ autoBreak: v })}
                />
                <Toggle
                  label={tr('Lanjut fokus otomatis setelah istirahat')}
                  on={settings.autoNext}
                  onChange={(v) => setSettings({ autoNext: v })}
                />
                <Toggle
                  label={tr('Musik tetap menyala saat istirahat')}
                  on={settings.musicInBreak}
                  onChange={(v) => setSettings({ musicInBreak: v })}
                />
                <Toggle
                  label={tr('Layar tetap menyala')}
                  on={settings.keepAwake}
                  onChange={(v) => setSettings({ keepAwake: v })}
                />
                <Toggle
                  label={tr('Notifikasi saat sesi selesai')}
                  on={settings.notify}
                  onChange={(v) => setSettings({ notify: v })}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stepper({
  label,
  value,
  unit,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  const { tr } = useTeks();
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="fs-13 text-slate-600 dark:text-slate-300">{label}</span>
      <span className="flex items-center gap-1 rounded-full bg-slate-50 p-1 dark:bg-slate-800">
        <button
          type="button"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - step))}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm disabled:opacity-40 dark:bg-slate-700 dark:text-slate-200"
          aria-label={tr('Kurangi {a}', { a: label })}
        >
          <Minus size={13} />
        </button>
        <span className="min-w-14 whitespace-nowrap px-1 text-center fs-13 font-bold tabular-nums text-slate-800 dark:text-slate-100">
          {value} {unit}
        </span>
        <button
          type="button"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm disabled:opacity-40 dark:bg-slate-700 dark:text-slate-200"
          aria-label={tr('Tambah {a}', { a: label })}
        >
          <Plus size={13} />
        </button>
      </span>
    </div>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between gap-3 text-left"
    >
      <span className="fs-13 text-slate-600 dark:text-slate-300">{label}</span>
      <span
        className={cn(
          'relative h-6 w-10 shrink-0 rounded-full transition-colors',
          on ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left]',
            on ? 'left-[18px]' : 'left-0.5',
          )}
        />
      </span>
    </button>
  );
}

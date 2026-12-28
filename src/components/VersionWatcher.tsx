'use client';

import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { APP_BUILD, APP_VERSION } from '@/lib/version';

const CHECK_INTERVAL_MS = 10 * 60 * 1000;
const RELOAD_KEY = 'leosiqra_version_reload';

type Remote = { version?: unknown; build?: unknown };

const isNewer = (remote: Remote) => {
  if (typeof remote.version !== 'string' || !remote.version) return false;
  if (remote.version !== APP_VERSION) return true;
  const build = typeof remote.build === 'string' ? remote.build : '';
  return Boolean(build && APP_BUILD && build !== APP_BUILD);
};

const isTyping = () => {
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return (el.textContent ?? '').trim() !== '';
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const v = el.value.trim();
    return v !== '' && v !== '0';
  }
  return false;
};

export default function VersionWatcher() {
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;

    let checking = false;
    let lastCheck = 0;

    const tryReload = (target: string) => {
      try {
        const raw = sessionStorage.getItem(RELOAD_KEY);
        const prev = raw ? (JSON.parse(raw) as { target?: string; at?: number }) : null;
        if (prev?.target === target && Date.now() - (prev.at ?? 0) < 5 * 60 * 1000) return false;
        sessionStorage.setItem(RELOAD_KEY, JSON.stringify({ target, at: Date.now() }));
      } catch {
        return false;
      }
      window.location.reload();
      return true;
    };

    const check = async (allowAutoReload: boolean) => {
      if (checking || !navigator.onLine) return;
      if (Date.now() - lastCheck < 15_000) return;
      checking = true;
      lastCheck = Date.now();
      try {
        const res = await fetch(`/versi.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const remote = (await res.json()) as Remote;
        if (!isNewer(remote)) return;
        const target = `${String(remote.version)}#${typeof remote.build === 'string' ? remote.build : ''}`;
        if (allowAutoReload && !isTyping() && tryReload(target)) return;
        setUpdateReady(true);
      } catch {
      } finally {
        checking = false;
      }
    };

    const startup = window.setTimeout(() => check(true), 1500);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') check(false);
    }, CHECK_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') check(true);
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) check(true);
    };
    const onOnline = () => check(false);

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('online', onOnline);
    return () => {
      window.clearTimeout(startup);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!updateReady) return null;

  return (
    <div className="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+10px)] z-[9999] flex justify-center px-4 pointer-events-none">
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="web-keep pointer-events-auto flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-white shadow-xl shadow-slate-900/25 active:scale-95 transition-transform"
      >
        <RefreshCw size={15} />
        <span className="fs-12 font-bold">Versi baru Leosiqra siap</span>
        <span className="rounded-full bg-white/15 px-2.5 py-0.5 fs-11 font-black">Muat ulang</span>
      </button>
    </div>
  );
}

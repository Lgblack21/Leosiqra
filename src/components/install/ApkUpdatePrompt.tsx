'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Download, RefreshCw, X } from 'lucide-react';
import { checkApkUpdate, openApkDownload, type ApkUpdate } from '@/lib/apkUpdate';
import { storeBuild } from '@/lib/storeBuild';

// Update APK Android dari GitHub Releases:
// - ApkUpdatePrompt: kartu info di layar, paling banyak SEKALI sehari.
// - ApkUpdateCard: menu tetap di Pengaturan (web & /app), badge NEW selama belum update.
const SHOWN_KEY = 'leosiqra:apk-update-shown-day';
const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD waktu lokal

function useApkUpdate(delayMs: number) {
  const [update, setUpdate] = useState<ApkUpdate | null>(null);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      void checkApkUpdate().then((u) => alive && setUpdate(u));
    }, delayMs);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [delayMs]);
  return [update, setUpdate] as const;
}

export function ApkUpdatePrompt() {
  const [update, setUpdate] = useState<ApkUpdate | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      void checkApkUpdate().then((u) => {
        if (!alive || !u) return;
        try {
          if (localStorage.getItem(SHOWN_KEY) === today()) return; // sudah diinfokan hari ini
          localStorage.setItem(SHOWN_KEY, today());
        } catch {
          /* tanpa penyimpanan: tetap tampilkan sekali di sesi ini */
        }
        setUpdate(u);
        setOpen(true);
      });
    }, 4000); // biar tidak berebut dengan muat data awal
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);

  if (!update || !open) return null;

  return (
    <div
      role="dialog"
      aria-label="Update aplikasi tersedia"
      className="fixed inset-x-3 z-[70] mx-auto max-w-md rounded-2xl border border-indigo-100 bg-white p-4 shadow-2xl shadow-indigo-900/20"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 96px)' }}
    >
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Tutup"
        className="absolute right-2 top-2 rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
      >
        <X size={16} />
      </button>
      <div className="flex items-start gap-3 pr-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Download size={20} />
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
            Update aplikasi tersedia <NewBadge />
          </p>
          <p className="mt-0.5 text-[13px] leading-snug text-slate-500">
            Versi {update.latest} sudah ada (terpasang {update.installed}). Unduh, buka filenya, lalu pilih Update. Data
            kamu tetap aman. Bisa juga nanti dari Pengaturan.
          </p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-600"
        >
          Nanti
        </button>
        <button
          type="button"
          onClick={() => openApkDownload(update.url)}
          className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white"
        >
          Unduh update
        </button>
      </div>
    </div>
  );
}

function NewBadge() {
  return (
    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-black uppercase leading-none tracking-wide text-white">
      New
    </span>
  );
}

const noopSubscribe = () => () => {};

// Menu "Update aplikasi" di Pengaturan — hanya tampil di APK Android.
export function ApkUpdateCard({ className = '' }: { className?: string }) {
  const [update, setUpdate] = useApkUpdate(0);
  const [installed, setInstalled] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkedNow, setCheckedNow] = useState(false);
  // Server/prerender = false, klien = cek Capacitor (hindari beda hasil saat hidrasi).
  const native = useSyncExternalStore(
    noopSubscribe,
    // Versi Play Store diperbarui lewat Play → kartu update APK tidak ditampilkan.
    () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android' && storeBuild() !== 'play',
    () => false,
  );

  useEffect(() => {
    if (!native) return;
    CapacitorApp.getInfo()
      .then((i) => setInstalled(i.version))
      .catch(() => {});
  }, [native]);

  if (!native) return null;

  const recheck = async () => {
    setChecking(true);
    setUpdate(await checkApkUpdate(true));
    setChecking(false);
    setCheckedNow(true);
  };

  return (
    <button
      type="button"
      onClick={() => (update ? openApkDownload(update.url) : void recheck())}
      disabled={checking}
      className={`flex w-full items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 text-left disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${
          update ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15'
        }`}
      >
        {update ? <Download size={19} /> : <RefreshCw size={18} className={checking ? 'animate-spin' : ''} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[15px] font-semibold text-slate-900 dark:text-slate-100">
          Update aplikasi {update && <NewBadge />}
        </span>
        <span className="block text-[13px] text-slate-500 dark:text-slate-400">
          {update
            ? `Versi ${update.latest} tersedia · terpasang ${update.installed}. Ketuk untuk unduh.`
            : checking
              ? 'Mengecek…'
              : `Aplikasi ${installed ? `v${installed} ` : ''}sudah terbaru${checkedNow ? '' : ' · ketuk untuk cek'}`}
        </span>
      </span>
    </button>
  );
}

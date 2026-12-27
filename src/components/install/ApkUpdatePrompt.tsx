'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { BantuanBlokir } from '@/components/install/BantuanBlokir';
import { checkApkUpdate, openApkDownload, type ApkUpdate } from '@/lib/apkUpdate';

// Update APK Android dari GitHub Releases:
// - ApkUpdatePrompt: kartu info di layar, paling banyak SEKALI sehari.
// - ApkUpdateCard: link unduh di Pengaturan (web & /app), tampil selama belum update.
const SHOWN_KEY = 'leosiqra:apk-update-shown-day';
const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD waktu lokal

function useApkUpdate() {
  const [update, setUpdate] = useState<ApkUpdate | null>(null);
  useEffect(() => {
    let alive = true;
    const cek = () => {
      if (document.visibilityState !== 'visible') return;
      void checkApkUpdate().then((u) => alive && setUpdate(u));
    };
    cek();
    // Balik dari browser / pemasang APK → cek lagi supaya kartunya ikut keadaan terbaru.
    document.addEventListener('visibilitychange', cek);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', cek);
    };
  }, []);
  return update;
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
            {update.trial
              ? `Yang terpasang versi uji coba, jadi versi resmi ${update.latest} tidak bisa langsung menimpanya.`
              : update.lama
                ? `Aplikasi Android ${update.latest} sudah ada. Nomor versi aplikasi sekarang terpisah dari web, jadi mulai lagi dari 1.0.0, tapi ini lebih baru dari ${update.installed} yang terpasang. Unduh, buka filenya, lalu pilih Update. Data kamu tetap aman.`
                : `Versi ${update.latest} sudah ada (terpasang ${update.installed}). Unduh, buka filenya, lalu pilih Update. Data kamu tetap aman. Bisa juga nanti dari Pengaturan.`}
          </p>
        </div>
      </div>
      <InstallHelp trial={update.trial} onWhite />
      <BantuanBlokir onWhite className="mt-2 rounded-xl px-3 py-2" />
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

// Kenapa update bisa gagal ("Aplikasi tidak terpasang") dan cara mengatasinya.
// Nama aplikasi yang sama dengan aplikasi lain tidak masalah; yang ditolak Android
// hanya kunci tanda tangan beda (APK uji coba) atau diblokir Auto Blocker Samsung.
// onWhite: kartu pop-up selalu putih (tanpa mode gelap) → jangan pakai warna dark:.
function InstallHelp({ trial, onWhite = false }: { trial: boolean; onWhite?: boolean }) {
  const steps = trial
    ? [
        'Hapus dulu aplikasi Leosiqra ini (tahan ikonnya → Copot pemasangan). Data kamu tersimpan di server, aman.',
        'Buka file APK yang diunduh → Pasang, lalu masuk lagi dengan akun yang sama.',
      ]
    : [
        'Muncul "Aplikasi tidak terpasang"? Hapus dulu Leosiqra yang lama, lalu buka lagi file APK-nya. Data tersimpan di server, tinggal masuk lagi.',
        'HP Samsung: matikan sebentar Auto Blocker (Pengaturan → Keamanan dan privasi → Auto Blocker), pasang, lalu nyalakan lagi.',
      ];
  return (
    <details
      open={trial}
      className={`mt-2 rounded-xl bg-slate-50 px-3 py-2 text-[12px] leading-snug text-slate-600 ${onWhite ? '' : 'dark:bg-slate-800/60 dark:text-slate-300'}`}
    >
      <summary className={`cursor-pointer font-semibold text-slate-700 ${onWhite ? '' : 'dark:text-slate-200'}`}>
        {trial ? 'Cara pasang versi resmi' : 'Gagal terpasang?'}
      </summary>
      <ol className="mt-1.5 list-decimal space-y-1 pl-4">
        {steps.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
    </details>
  );
}

function NewBadge() {
  return (
    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-black uppercase leading-none tracking-wide text-white">
      New
    </span>
  );
}

// Link unduh APK di Pengaturan (web & /app) — hanya di APK Android, dan hanya selama yang
// terpasang belum versi terbaru. Setelah update terpasang, kartunya hilang sendiri.
export function ApkUpdateCard({ className = '' }: { className?: string }) {
  const update = useApkUpdate();
  if (!update) return null;

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => openApkDownload(update.url)}
        className="flex w-full items-center gap-3 rounded-2xl border border-indigo-200 bg-white p-4 text-left dark:border-indigo-500/40 dark:bg-slate-900"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-indigo-600 text-white">
          <Download size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[15px] font-semibold text-slate-900 dark:text-slate-100">
            Unduh update aplikasi <NewBadge />
          </span>
          <span className="block text-[13px] text-slate-500 dark:text-slate-400">
            {update.trial
              ? `Versi resmi ${update.latest} tersedia · yang terpasang versi uji coba.`
              : update.lama
                ? `Android ${update.latest} tersedia · terpasang versi lama (${update.installed}).`
                : `Android ${update.latest} tersedia · terpasang ${update.installed}.`}
          </span>
        </span>
      </button>
      <InstallHelp trial={update.trial} />
      <BantuanBlokir className="mt-2 rounded-xl px-3 py-2" />
    </div>
  );
}

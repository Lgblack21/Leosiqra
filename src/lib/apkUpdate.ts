import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { storeBuild } from '@/lib/storeBuild';

// Cek update APK Android dari GitHub Releases (repo publik). Release yang
// punya file leosiqra-X.Y.Z.apk = APK baru (dibuat workflow "Rilis APK
// Android"); release tanpa APK = cuma update web, yang sudah otomatis tampil
// karena APK memuat www.leosiqra.com langsung — tidak perlu pasang ulang.
const RELEASES_URL = 'https://api.github.com/repos/Lgblack21/Leosiqra/releases?per_page=30';
const APK_NAME = /^leosiqra-(\d+\.\d+\.\d+)\.apk$/;
const CACHE_KEY = 'leosiqra:apk-update-cache';
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000; // batas API GitHub tanpa login: 60/jam per IP

// trial = yang terpasang APK uji coba lama (dari Artifacts "Build APK Android",
// versinya selalu 1.0.0 dan kuncinya beda dengan APK rilis). APK rilis tidak
// bisa menimpanya — Android menolak ("Aplikasi tidak terpasang"); harus dihapus dulu.
export type ApkUpdate = { installed: string; latest: string; url: string; page: string; trial: boolean };

const TRIAL_VERSION = '1.0.0';

type Release = {
  draft?: boolean;
  prerelease?: boolean;
  html_url?: string;
  assets?: { name?: string; browser_download_url?: string }[];
};
type Latest = { version: string; url: string; page: string };

export function compareVersion(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  }
  return 0;
}

// APK terbaru = versi tertinggi di antara release (bukan draft/pre-release) yang punya file APK.
export function latestApk(releases: unknown): Latest | null {
  if (!Array.isArray(releases)) return null;
  let best: Latest | null = null;
  for (const r of releases as Release[]) {
    if (r.draft || r.prerelease) continue;
    for (const a of r.assets ?? []) {
      const m = APK_NAME.exec(a.name ?? '');
      if (!m || !a.browser_download_url?.startsWith('https://github.com/')) continue;
      if (!best || compareVersion(m[1], best.version) > 0) {
        best = { version: m[1], url: a.browser_download_url, page: r.html_url ?? a.browser_download_url };
      }
    }
  }
  return best;
}

async function fetchLatest(force: boolean): Promise<Latest | null> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw && !force) {
      const c = JSON.parse(raw) as { at: number; latest: Latest | null };
      if (Date.now() - c.at < CHECK_EVERY_MS) return c.latest;
    }
  } catch {
    /* cache rusak → ambil ulang */
  }
  const res = await fetch(RELEASES_URL, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) return null;
  const latest = latestApk(await res.json());
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), latest }));
  } catch {
    /* penuh/diblokir — tidak apa-apa */
  }
  return latest;
}

// Hanya di APK Android. null = sudah terbaru / tidak bisa dicek (offline, dll.).
export async function checkApkUpdate(force = false): Promise<ApkUpdate | null> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return null;
  // Versi Play Store diperbarui lewat Play (kebijakan Play melarang update sendiri).
  if (storeBuild() === 'play') return null;
  try {
    const [{ version: installed }, latest] = await Promise.all([CapacitorApp.getInfo(), fetchLatest(force)]);
    // APK uji coba baru bernama "X.Y.Z-uji.N" → tidak cocok pola → tidak ditawari update.
    if (!latest || !/^\d+\.\d+\.\d+$/.test(installed)) return null;
    if (compareVersion(latest.version, installed) <= 0) return null;
    return { installed, latest: latest.version, url: latest.url, page: latest.page, trial: installed === TRIAL_VERSION };
  } catch {
    return null;
  }
}

// Buka unduhan di Chrome: github.com bukan host aplikasi, jadi WebView Capacitor
// menyerahkannya ke browser sistem → APK terunduh → Android menawarkan "Update".
export function openApkDownload(url: string) {
  window.location.href = url;
}

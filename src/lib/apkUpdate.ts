import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { storeBuild } from '@/lib/storeBuild';
import { NATIVE_CODE_BASE, NATIVE_VERSION } from '@/lib/version';

const RELEASES_URL = 'https://api.github.com/repos/Lgblack21/Leosiqra/releases?per_page=100';
const APK_APP = /^leosiqra-android-(\d+\.\d+\.\d+)\.apk$/;
const APK_LAMA = /^leosiqra-(\d+\.\d+\.\d+)\.apk$/;
const CACHE_KEY = 'leosiqra:apk-update-cache:v2';
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
const RECHECK_STALE_MS = 5 * 60 * 1000;

export type ApkUpdate = { installed: string; latest: string; url: string; page: string; trial: boolean; lama: boolean };

const TRIAL_VERSION = '1.0.0';

type Release = {
  draft?: boolean;
  prerelease?: boolean;
  html_url?: string;
  assets?: { name?: string; browser_download_url?: string }[];
};
type Latest = { version: string; url: string; page: string; jalur: 'app' | 'lama' };

export function compareVersion(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  }
  return 0;
}

export function latestApk(releases: unknown): Latest | null {
  if (!Array.isArray(releases)) return null;
  let best: Latest | null = null;
  for (const r of releases as Release[]) {
    if (r.draft || r.prerelease) continue;
    for (const a of r.assets ?? []) {
      const app = APK_APP.exec(a.name ?? '');
      const m = app ?? APK_LAMA.exec(a.name ?? '');
      if (!m || !a.browser_download_url?.startsWith('https://github.com/')) continue;
      const cand: Latest = {
        version: m[1],
        url: a.browser_download_url,
        page: r.html_url ?? a.browser_download_url,
        jalur: app ? 'app' : 'lama',
      };
      const lebihBaru =
        !best ||
        (cand.jalur === 'app' && best.jalur === 'lama') ||
        (cand.jalur === best.jalur && compareVersion(cand.version, best.version) > 0);
      if (lebihBaru) best = cand;
    }
  }
  return best;
}

function latestFromWeb(): Latest {
  const repo = 'https://github.com/Lgblack21/Leosiqra/releases';
  return {
    version: NATIVE_VERSION,
    url: `${repo}/download/app-v${NATIVE_VERSION}/leosiqra-android-${NATIVE_VERSION}.apk`,
    page: `${repo}/tag/app-v${NATIVE_VERSION}`,
    jalur: 'app',
  };
}

async function fetchLatest(force: boolean): Promise<Latest | null> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw && !force) {
      const c = JSON.parse(raw) as { at: number; latest: Latest | null };
      const basi = c.latest?.jalur !== 'app' || compareVersion(c.latest.version, NATIVE_VERSION) < 0;
      if (Date.now() - c.at < (basi ? RECHECK_STALE_MS : CHECK_EVERY_MS)) return c.latest;
    }
  } catch {
  }
  let latest: Latest | null;
  try {
    const res = await fetch(RELEASES_URL, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) return latestFromWeb();
    latest = latestApk(await res.json());
  } catch {
    return latestFromWeb();
  }
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), latest }));
  } catch {
  }
  return latest;
}

export async function checkApkUpdate(force = false): Promise<ApkUpdate | null> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return null;
  if (storeBuild() === 'play') return null;
  try {
    const [info, latest] = await Promise.all([CapacitorApp.getInfo(), fetchLatest(force)]);
    const installed = info.version;
    if (!latest || !/^\d+\.\d+\.\d+$/.test(installed)) return null;
    const code = Number(info.build);
    const trial = installed === TRIAL_VERSION && code <= 1;
    const terpasangLama = trial || (Number.isFinite(code) && code < NATIVE_CODE_BASE);
    let ada: boolean;
    if (latest.jalur === 'app') ada = terpasangLama || compareVersion(latest.version, installed) > 0;
    else ada = terpasangLama && compareVersion(latest.version, installed) > 0;
    if (!ada) return null;
    return {
      installed,
      latest: latest.version,
      url: latest.url,
      page: latest.page,
      trial,
      lama: !trial && terpasangLama && latest.jalur === 'app',
    };
  } catch {
    return null;
  }
}

export function openApkDownload(url: string) {
  window.location.href = url;
}

export const APK_URL = latestFromWeb().url;

export async function unduhApkTerbaru(): Promise<void> {
  const batas = new Promise<null>((r) => setTimeout(() => r(null), 2500));
  const latest = await Promise.race([fetchLatest(false), batas]);
  openApkDownload(latest?.url ?? APK_URL);
}

import { bacaJawaban, bolehDisalin, lupakanAkun, modeAplikasi, simpanJawaban } from './offline/simpanan';
import { tempelkan } from './offline/tempelan';
import { PIN_ADMIN_EVENT, tiketPin } from './pinAdmin';
import { mintaIzin } from './mintaIzin';
import { KODE_BUTUH_IZIN, type JenisIzin } from './persetujuan';

export type CloudflareApiOptions = RequestInit & {
  json?: unknown;
  batasMs?: number;
  tanpaSalinan?: boolean;
};

export class GagalJaringan extends TypeError {
  constructor() {
    super('Tidak ada koneksi internet. Coba lagi setelah tersambung.');
    this.name = 'GagalJaringan';
  }
}

export const KUNCI_EVENT = 'leosiqra:kunci';
export const MASUK_EVENT = 'leosiqra:masuk';
export const kabarkanMasuk = () => window.dispatchEvent(new Event(MASUK_EVENT));

const defaultBaseUrl = process.env.NEXT_PUBLIC_CLOUDFLARE_API_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? '';

const GET_CACHE_TTL_MS = 20_000;
const getCache = new Map<string, { at: number; promise: Promise<unknown> }>();
export const clearApiCache = () => getCache.clear();
export const apiUrl = (path: string) => `${defaultBaseUrl}${path}`;

export async function cloudflareApi<T>(path: string, options: CloudflareApiOptions = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const cacheable =
    method === 'GET' && options.body === undefined && options.json === undefined && options.cache !== 'no-store';
  if (!cacheable) {
    clearApiCache();
    try {
      return await request<T>(path, options);
    } finally {
      clearApiCache();
    }
  }
  const hit = getCache.get(path);
  if (hit && Date.now() - hit.at < GET_CACHE_TTL_MS) {
    return structuredClone((await hit.promise) as T);
  }
  const promise = request<T>(path, options);
  getCache.set(path, { at: Date.now(), promise });
  promise.catch(() => {
    if (getCache.get(path)?.promise === promise) getCache.delete(path);
  });
  return structuredClone(await promise);
}

async function kirim<T>(path: string, options: CloudflareApiOptions): Promise<T> {
  for (let ke = 0; ; ke++) {
    try {
      return await kirimSekali<T>(path, options);
    } catch (e) {
      const { code, izin } = e as { code?: string; izin?: JenisIzin };
      if (code !== KODE_BUTUH_IZIN || !izin || ke >= 2 || !(await mintaIzin(izin))) throw e;
    }
  }
}

const SALINAN_SETELAH_MS = 8_000;
export const DATA_TELAT_TIBA = 'leosiqra:data-telat-tiba';

async function request<T>(path: string, options: CloudflareApiOptions): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  if (!modeAplikasi()) return kirim<T>(path, options);
  if (method !== 'GET') {
    const hasil = await kirim<T>(path, options);
    if (path.startsWith('/api/auth/')) await lupakanAkun();
    return hasil;
  }
  if (!bolehDisalin(path) || options.tanpaSalinan) return kirim<T>(path, options);

  const segar = kirim<T>(path, options).then(async (data) => {
    await simpanJawaban(path, data);
    return data;
  });
  const lama = async () => (await bacaJawaban(path)) as { data: T } | null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const menggantung = new Promise<{ data: T } | null>((resolve) => {
    timer = setTimeout(async () => {
      const salinan = await lama();
      resolve(salinan);
      if (salinan) void segar.then(() => window.dispatchEvent(new Event(DATA_TELAT_TIBA))).catch(() => undefined);
    }, SALINAN_SETELAH_MS);
  });
  try {
    const cepat = await Promise.race([segar.then((data) => ({ data })), menggantung]);
    return await tempelkan(path, cepat ? cepat.data : await segar);
  } catch (e) {
    const salinan = e instanceof GagalJaringan ? await lama() : null;
    if (!salinan) throw e;
    return await tempelkan(path, salinan.data);
  } finally {
    clearTimeout(timer);
    segar.catch(() => undefined);
  }
}

async function kirimSekali<T>(path: string, { batasMs, tanpaSalinan: _tanpa, ...options }: CloudflareApiOptions): Promise<T> {
  void _tanpa;
  const url = path.startsWith('http') ? path : `${defaultBaseUrl}${path}`;
  const headers = new Headers(options.headers);

  if (options.json !== undefined) {
    headers.set('content-type', 'application/json');
  }
  if (typeof window !== 'undefined' && /^\/input-cepat(\/|$)/.test(window.location.pathname)) {
    headers.set('x-leosiqra-halaman', 'input-cepat');
  }

  const pin = tiketPin(path);
  if (pin) headers.set('x-leosiqra-pin', pin);

  const batas = batasMs ? new AbortController() : null;
  const timer = batas ? setTimeout(() => batas.abort(), batasMs) : undefined;
  try {
    let response: Response;
    try {
      response = await fetch(url, {
        ...options,
        ...(batas ? { signal: batas.signal } : {}),
        headers,
        body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
        credentials: 'include',
      });
    } catch (e) {
      if (options.signal?.aborted) throw e;
      throw new GagalJaringan();
    }

    let data: unknown;
    let terbaca = true;
    try {
      data = await response.json();
    } catch {
      terbaca = false;
    }
    if (!response.ok) {
      if (!terbaca && response.status >= 500 && modeAplikasi()) throw new GagalJaringan();
      const { error: pesan, code, sisa, izin } =
        (data as { error?: string; code?: string; sisa?: number; izin?: JenisIzin } | undefined) ?? {};
      if (typeof window !== 'undefined' && (response.status === 423 || code === 'device_moved' || code === 'pin_blocked')) {
        window.dispatchEvent(new CustomEvent(KUNCI_EVENT, { detail: { code: code ?? 'app_locked', pesan } }));
      }
      if (code === 'pin_admin') window.dispatchEvent(new Event(PIN_ADMIN_EVENT));
      throw Object.assign(new Error(pesan || 'Request ke Cloudflare API gagal.'), {
        status: response.status,
        code,
        sisa,
        izin,
      });
    }
    if (!terbaca) throw new GagalJaringan();
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

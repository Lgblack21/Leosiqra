import { bacaJawaban, bolehDisalin, lupakanAkun, modeAplikasi, simpanJawaban } from './offline/simpanan';
import { tempelkan } from './offline/tempelan';
import { mintaIzin } from './mintaIzin';
import { KODE_BUTUH_IZIN, type JenisIzin } from './persetujuan';

export type CloudflareApiOptions = RequestInit & {
  json?: unknown;
  /** Berhenti menunggu setelah sekian ms dan anggap tidak ada internet. */
  batasMs?: number;
  /** Jangan pakai salinan di perangkat saat offline (mis. untuk mengecek koneksi). */
  tanpaSalinan?: boolean;
};

/**
 * Permintaan tidak sampai ke server (atau jawabannya hilang di jalan). Tetap TypeError seperti galat bawaan
 * fetch, supaya pemanggil lama yang membedakan galat jaringan tidak berubah.
 */
export class GagalJaringan extends TypeError {
  constructor() {
    super('Tidak ada koneksi internet. Coba lagi setelah tersambung.');
    this.name = 'GagalJaringan';
  }
}

/** Dipancarkan saat server menjawab 423 app_locked / 401 device_moved|pin_blocked (lihat KunciAplikasi). */
export const KUNCI_EVENT = 'leosiqra:kunci';

const defaultBaseUrl = process.env.NEXT_PUBLIC_CLOUDFLARE_API_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? '';

// Pindah halaman memanggil endpoint yang sama berkali-kali (mis. /api/auth/me),
// jadi GET yang sama (1) digabung kalau sedang berjalan, (2) dipakai ulang maks
// GET_CACHE_TTL_MS. Cache dibuang total pada SETIAP request non-GET, setiap
// sinyal perubahan data (notifyCollectionChanged, juga dari tab lain), dan
// saat aplikasi aktif lagi — jadi data tidak basi setelah ada perubahan.
const GET_CACHE_TTL_MS = 20_000;
const getCache = new Map<string, { at: number; promise: Promise<unknown> }>();
export const clearApiCache = () => getCache.clear();
/** URL lengkap endpoint Worker (untuk fetch biner, mis. audio). */
export const apiUrl = (path: string) => `${defaultBaseUrl}${path}`;

export async function cloudflareApi<T>(path: string, options: CloudflareApiOptions = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const cacheable =
    method === 'GET' && options.body === undefined && options.json === undefined && options.cache !== 'no-store';
  if (!cacheable) {
    // Dibuang sebelum & sesudah: GET yang berjalan bersamaan dengan perubahan
    // ini tidak boleh tersimpan sebagai jawaban "terbaru".
    clearApiCache();
    try {
      return await request<T>(path, options);
    } finally {
      clearApiCache();
    }
  }
  const hit = getCache.get(path);
  if (hit && Date.now() - hit.at < GET_CACHE_TTL_MS) {
    // Salinan per pemanggil: komponen yang mengurutkan/mengubah hasil tidak
    // saling mengganggu.
    return structuredClone((await hit.promise) as T);
  }
  const promise = request<T>(path, options);
  getCache.set(path, { at: Date.now(), promise });
  promise.catch(() => {
    if (getCache.get(path)?.promise === promise) getCache.delete(path);
  });
  return structuredClone(await promise);
}

// Fitur AI & kesehatan menunggu izin pengguna (persetujuan.ts): tampilkan lembar izinnya, lalu ulangi
// permintaan yang sama. Paling banyak dua izin untuk satu permintaan (foto makanan butuh keduanya).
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

// Aplikasi terpasang (PWA/APK): data yang berhasil dibaca disalin di perangkat; tanpa internet (atau sinyal
// yang menggantung) salinan itu yang dipakai. Catatan yang belum terkirim ditempelkan ke hasilnya.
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
      // Jawaban aslinya datang belakangan → layar yang terlanjur memakai salinan diberi tahu.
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
  // Sesi khusus input (masuk dari Input Cepat) hanya dikenali /api/auth/me kalau permintaannya
  // dari halaman Input Cepat; halaman lain melihatnya sebagai belum masuk. Bukan batas keamanan
  // (server tetap menolak semua API selain mencatat), hanya supaya halaman lain minta masuk ulang.
  if (typeof window !== 'undefined' && /^\/input-cepat(\/|$)/.test(window.location.pathname)) {
    headers.set('x-leosiqra-halaman', 'input-cepat');
  }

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
      // Dibatalkan pemanggil sendiri ≠ tidak ada internet.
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
      // 5xx tanpa JSON = gangguan sebelum sampai ke Worker, bukan jawaban aplikasi.
      if (!terbaca && response.status >= 500 && modeAplikasi()) throw new GagalJaringan();
      const { error: pesan, code, sisa, izin } =
        (data as { error?: string; code?: string; sisa?: number; izin?: JenisIzin } | undefined) ?? {};
      // Aplikasi: dikunci server (kunci aplikasi) atau akun dipakai di HP lain → layar kunci di KunciAplikasi.
      if (typeof window !== 'undefined' && (response.status === 423 || code === 'device_moved' || code === 'pin_blocked')) {
        window.dispatchEvent(new CustomEvent(KUNCI_EVENT, { detail: { code: code ?? 'app_locked', pesan } }));
      }
      throw Object.assign(new Error(pesan || 'Request ke Cloudflare API gagal.'), {
        status: response.status,
        code,
        sisa,
        izin,
      });
    }
    // Terputus di tengah jawaban, atau halaman login Wi-Fi umum yang menyamar jadi jawaban.
    if (!terbaca) throw new GagalJaringan();
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

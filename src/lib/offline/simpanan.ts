import { Capacitor } from '@capacitor/core';

// Penyimpanan mode offline di perangkat (IndexedDB), khusus aplikasi terpasang (PWA/APK):
// - "jawaban": salinan terakhir data yang dibaca aplikasi, supaya layar tetap terisi tanpa internet.
//   Dihapus saat keluar akun.
// - "antrean": catatan yang disimpan user tapi belum diterima server. TIDAK dihapus saat keluar akun
//   (dikunci ke uid, baru terkirim saat akun yang sama masuk lagi).

/** Dibuka sebagai aplikasi (PWA terpasang / APK). Tab browser biasa tidak memakai mode offline. */
export const modeAplikasi = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    Capacitor.isNativePlatform() ||
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches) ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
};

export type JenisCatatan = 'cepat' | 'transfer' | 'transaksi';
export type ItemAntrean = {
  /** Kunci antrean. Untuk catatan baru = id transaksi di server. */
  id: string;
  uid: string;
  urut: number;
  /** catatan = transaksi baru; susulan = pelengkapnya (tag, lokasi, foto); hapus = "Batalkan". */
  tipe: 'catatan' | 'susulan' | 'hapus';
  jenis?: JenisCatatan;
  txId: string;
  method: 'POST' | 'PUT' | 'DELETE';
  path: string;
  json?: Record<string, unknown>;
  dibuat: string;
  /** Pernah dicoba kirim: server mungkin sudah menerimanya walau jawabannya hilang. */
  pernahDikirim: boolean;
  coba: number;
  /** Alasan server menolak (perlu keputusan user). Item ini tidak dikirim ulang otomatis. */
  gagal?: string;
};
type Jawaban = { path: string; uid: string; data: unknown };

let dbPromise: Promise<IDBDatabase> | null = null;
const buka = () => {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('leosiqra-offline', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('jawaban', { keyPath: 'path' });
      req.result.createObjectStore('antrean', { keyPath: 'id' });
    };
    req.onsuccess = () => {
      const db = req.result;
      // iPhone kadang memutus koneksi IndexedDB saat aplikasi lama di latar belakang.
      db.onclose = () => (dbPromise = null);
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  }).catch((e) => {
    dbPromise = null;
    throw e;
  });
  return dbPromise;
};

async function jalankan<T>(
  store: 'jawaban' | 'antrean',
  mode: IDBTransactionMode,
  isi: (s: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const mulai = async () => (await buka()).transaction(store, mode, { durability: 'strict' });
  const tx = await mulai().catch(() => {
    dbPromise = null;
    return mulai();
  });
  return new Promise((resolve, reject) => {
    const req = isi(tx.objectStore(store));
    // Selesai hanya kalau transaksinya benar-benar tertulis, bukan sekadar permintaannya diterima.
    tx.oncomplete = () => resolve(req ? req.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

// ── Salinan data ────────────────────────────────────────────────
// Hanya data keuangan pribadi. Usahaku (termasuk pinjaman), admin, sesi, token, dan pembayaran sengaja
// tidak disalin: angka lama di sana bisa menyesatkan atau terlalu sensitif untuk ditaruh di HP.
const BOLEH_DISALIN =
  /^\/api\/(auth\/me|member\/(profile|accounts|transactions|categories|currencies|budgets|recurring|savings|savings-goals|investments|insights|insights\/weekly|gamification|kabar|preferences|places|subscriptions|notifications|reminders))(\?|$)/;
export const bolehDisalin = (path: string) => BOLEH_DISALIN.test(path);
export const ME = '/api/auth/me';
export const AKUN_SIAP = 'leosiqra:akun-siap';

let uidAktif: string | null | undefined;
const uidDari = (me: unknown) => {
  const id = (me as { user?: { id?: unknown } | null } | null)?.user?.id;
  return typeof id === 'string' && id ? id : null;
};
/** Akun yang sedang masuk menurut jawaban server terakhir (atau salinannya saat offline). */
export const uidSekarang = async (): Promise<string | null> => {
  if (uidAktif === undefined) {
    const me = await jalankan<Jawaban>('jawaban', 'readonly', (s) => s.get(ME)).catch(() => undefined);
    uidAktif ??= me?.uid ?? null;
  }
  return uidAktif;
};
/** Masuk/keluar akun: lupakan akun di memori dan hapus semua salinan data (antrean tetap). */
export const lupakanAkun = async () => {
  uidAktif = undefined;
  await jalankan('jawaban', 'readwrite', (s) => void s.clear()).catch(() => undefined);
};

export const simpanJawaban = async (path: string, data: unknown) => {
  if (path === ME) {
    const uid = uidDari(data);
    const lama = await uidSekarang();
    if (!uid || (lama && lama !== uid)) await lupakanAkun();
    uidAktif = uid;
    if (!uid) return;
    // Akun baru dikenali (baru masuk / ganti akun) → catatan miliknya yang tertinggal bisa langsung dikirim.
    if (lama !== uid) window.dispatchEvent(new Event(AKUN_SIAP));
  }
  const uid = await uidSekarang();
  if (!uid) return;
  await jalankan('jawaban', 'readwrite', (s) => void s.put({ path, uid, data } satisfies Jawaban)).catch(
    () => undefined,
  );
};
export const bacaJawaban = async (path: string): Promise<{ data: unknown } | null> => {
  const uid = await uidSekarang();
  if (!uid) return null;
  const hit = await jalankan<Jawaban>('jawaban', 'readonly', (s) => s.get(path)).catch(() => undefined);
  return hit && hit.uid === uid ? { data: hit.data } : null;
};

// ── Antrean ─────────────────────────────────────────────────────
let urutTerakhir = 0;
export const urutBaru = () => (urutTerakhir = Math.max(Date.now(), urutTerakhir + 1));
export const simpanAntrean = (item: ItemAntrean) => jalankan('antrean', 'readwrite', (s) => void s.put(item));
export const hapusAntrean = (ids: string[]) =>
  jalankan('antrean', 'readwrite', (s) => ids.forEach((id) => void s.delete(id)));
export const daftarAntrean = async (uid: string | null): Promise<ItemAntrean[]> => {
  if (!uid || typeof indexedDB === 'undefined') return [];
  const semua = (await jalankan<ItemAntrean[]>('antrean', 'readonly', (s) => s.getAll())) ?? [];
  return semua.filter((x) => x.uid === uid).sort((a, b) => a.urut - b.urut);
};

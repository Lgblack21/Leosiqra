import { ekspor, harian, mulai, tangani, type Panggilan, type Simpanan } from './inti';
import type { Bahasa } from './bahasa';

// Web Worker demo: menerima panggilan API dari halaman, menjawab dari Worker asli + SQLite di memori.
// Salinan data disimpan di IndexedDB per tab supaya muat ulang tidak menghapus isinya; dihapus saat keluar.
export type Pesan =
  | { id: number; jenis: 'mulai'; sesi: string; bahasa: Bahasa }
  | { id: number; jenis: 'panggil'; isi: Panggilan }
  | { id: number; jenis: 'hapus' };
export type Balasan =
  | { id: number; ok: true; status: number; tipe: string; nama: string | null; body: ArrayBuffer }
  | { id: number; ok: true }
  | { id: number; ok: false; galat: string }
  | { jenis: 'berubah' };

const luar = globalThis as unknown as { postMessage: (p: Balasan, t?: Transferable[]) => void; onmessage: ((e: MessageEvent<Pesan>) => void) | null };
const BASI_MS = 12 * 3600_000;
let sesi = '';
let siap: Promise<unknown> = Promise.reject(new Error('demo belum dimulai'));
siap.catch(() => undefined);

type Baris = { sesi: string; waktu: number; isi: Simpanan };
const laci = async <T,>(mode: IDBTransactionMode, kerja: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> => {
  const db = await new Promise<IDBDatabase>((ok, gagal) => {
    const r = indexedDB.open('leosiqra-demo', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('sesi', { keyPath: 'sesi' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => gagal(r.error);
  });
  try {
    return await new Promise<T>((ok, gagal) => {
      const r = kerja(db.transaction('sesi', mode).objectStore('sesi'));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => gagal(r.error);
    });
  } finally {
    db.close();
  }
};
// Penyimpanan penuh/diblokir (mode privat): demo tetap jalan, hanya tidak bertahan saat dimuat ulang.
const aman = <T,>(p: Promise<T>) => p.catch(() => undefined);

const buangBasi = async () => {
  const semua = (await laci<Baris[]>('readonly', (s) => s.getAll())) ?? [];
  for (const b of semua) if (b.sesi !== sesi && Date.now() - b.waktu > BASI_MS) await laci('readwrite', (s) => s.delete(b.sesi));
};

// Perubahan baru dijawab "berhasil" setelah salinannya tersimpan, supaya muat ulang tepat sesudahnya tidak
// memunculkan data lama. Beberapa perubahan yang berdekatan cukup satu salinan.
let menyimpan: Promise<unknown> = Promise.resolve();
let antre: Promise<unknown> | null = null;
const simpan = () => {
  antre ??= menyimpan.then(() => {
    antre = null;
    menyimpan = sesi ? aman(laci('readwrite', (s) => s.put({ sesi, waktu: Date.now(), isi: ekspor() } satisfies Baris))) : Promise.resolve();
    return menyimpan;
  });
  return antre;
};

// Penambah harian menggeser jam server demo, jadi tidak boleh berbarengan dengan panggilan lain.
let berjalan = 0;
let tahan: Promise<unknown> | null = null;
const cekHarian = () => {
  if (berjalan || tahan) return;
  tahan = harian()
    .then((n) => {
      if (!n) return;
      void simpan();
      luar.postMessage({ jenis: 'berubah' });
    })
    .finally(() => {
      tahan = null;
    });
};

async function layani(p: Pesan): Promise<[Balasan, Transferable[]?]> {
  if (p.jenis === 'mulai') {
    sesi = p.sesi;
    // Dipasang sebelum menunggu apa pun: panggilan API yang datang lebih dulu ikut mengantre di sini.
    siap = aman(laci<Baris | undefined>('readonly', (s) => s.get(sesi))).then((lama) =>
      mulai({ bahasa: p.bahasa, simpanan: lama?.isi, wasm: new URL('/demo/sql.wasm', location.origin).href }),
    );
    await siap;
    void simpan();
    setInterval(() => void siap.then(cekHarian), 30_000);
    void aman(buangBasi());
    return [{ id: p.id, ok: true }];
  }
  if (p.jenis === 'hapus') {
    const hapus = sesi;
    sesi = '';
    await menyimpan;
    await aman(laci('readwrite', (s) => s.delete(hapus)));
    return [{ id: p.id, ok: true }];
  }
  await siap;
  while (tahan) await tahan;
  berjalan++;
  try {
    const res = await tangani(p.isi);
    const body = await res.arrayBuffer();
    if (p.isi.method !== 'GET' && p.isi.method !== 'HEAD') await simpan();
    const nama = /filename="?([^";]+)/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? null;
    return [{ id: p.id, ok: true, status: res.status, tipe: res.headers.get('content-type') ?? '', nama, body }, [body]];
  } finally {
    berjalan--;
  }
}

luar.onmessage = ({ data }) => {
  layani(data).then(
    ([balasan, pindah]) => luar.postMessage(balasan, pindah ?? []),
    (e) => {
      console.error('Server demo:', e);
      luar.postMessage({ id: data.id, ok: false, galat: e instanceof Error ? e.message : String(e) });
    },
  );
};

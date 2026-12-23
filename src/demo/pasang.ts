import { KUNCI_DEMO, KUNCI_LOKAL, KUNCI_SESI, type KendaliDemo } from '../lib/demo/sesi';
import type { Balasan, Pesan } from './server/pekerja';
import type { Bahasa } from './server/bahasa';

// Dimuat paling awal di halaman aplikasi saat demo aktif. Semua panggilan /api dibelokkan ke server demo
// di Web Worker, dan penyimpanan browser dipisah supaya akun asli di perangkat ini tidak tersentuh.
document.currentScript?.remove();

const sesiAsli = window.sessionStorage;
const lokalAsli = window.localStorage;
const sesi = sesiAsli.getItem(KUNCI_DEMO) ?? '';
const fetchAsli = window.fetch.bind(window);

// Setelah keluar, halaman yang sedang ditutup tidak boleh menulis lagi.
let selesai = false;

// ── Penyimpanan terpisah ────────────────────────────────
class PenyimpananDemo {
  private isi: Map<string, string>;
  constructor(
    private kunci: string,
    awal: Record<string, string>,
  ) {
    const lama = sesiAsli.getItem(kunci);
    this.isi = new Map(Object.entries(lama ? (JSON.parse(lama) as Record<string, string>) : awal));
    this.tulis();
  }
  private tulis() {
    if (selesai) return;
    try {
      sesiAsli.setItem(this.kunci, JSON.stringify(Object.fromEntries(this.isi)));
    } catch {
      /* penuh: cukup di memori */
    }
  }
  get length() {
    return this.isi.size;
  }
  key(i: number) {
    return [...this.isi.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.isi.get(String(k)) ?? null;
  }
  setItem(k: string, v: string) {
    this.isi.set(String(k), String(v));
    this.tulis();
  }
  removeItem(k: string) {
    this.isi.delete(String(k));
    this.tulis();
  }
  clear() {
    this.isi.clear();
    this.tulis();
  }
}
const bacaBahasa = (dari: Pick<Storage, 'getItem'> = window.localStorage) =>
  (['en', 'zh'].find((b) => b === dari.getItem('leosiqra_bahasa')) ?? 'id') as Bahasa;
const bahasa = bacaBahasa(lokalAsli);
const awalLokal: Record<string, string> = {
  leosiqra_bahasa: bahasa,
  leosiqra_onboarding_tour: 'done',
  leosiqra_app_tour_done: '1',
  'leosiqra-dev-notice-v1': String(Date.now()),
  'leosiqra:install-ad-dismissed:leosiqra': new Date().toISOString(),
  'leosiqra:install-ad-dismissed:input-cepat': new Date().toISOString(),
};
Object.defineProperty(window, 'localStorage', { configurable: true, value: new PenyimpananDemo(KUNCI_LOKAL, awalLokal) });
Object.defineProperty(window, 'sessionStorage', { configurable: true, value: new PenyimpananDemo(KUNCI_SESI, { 'leosiqra:install-ad-shown': '1' }) });

// Cookie dipakai bersama akun asli (mis. pilihan bahasa), jadi demo hanya boleh membaca.
const cookieAsli = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
Object.defineProperty(document, 'cookie', { configurable: true, get: () => cookieAsli?.get?.call(document) ?? '', set: () => undefined });

// Antrean offline & sinyal antartab milik akun asli tidak boleh tercampur.
const KanalAsli = window.BroadcastChannel;
if (KanalAsli) window.BroadcastChannel = class extends KanalAsli {
  constructor(nama: string) {
    super(`${nama}-demo-${sesi}`);
  }
};
const bukaAsli = IDBFactory.prototype.open;
IDBFactory.prototype.open = function (nama: string, versi?: number) {
  return bukaAsli.call(this, nama.startsWith('leosiqra-') ? `${nama}-demo` : nama, ...((versi === undefined ? [] : [versi]) as [number]));
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register = () => Promise.reject(new Error('Tidak dipakai di demo.'));

// ── Server demo ─────────────────────────────────────────
const pekerja = new Worker('/demo/server.js');
const tunggu = new Map<number, { ok: (b: Balasan) => void; gagal: (e: Error) => void }>();
let nomor = 0;
type TanpaId<T> = T extends unknown ? Omit<T, 'id'> : never;
const minta = <T = Extract<Balasan, { ok: true }>>(p: TanpaId<Pesan>, pindah: Transferable[] = []) =>
  new Promise<T>((ok, gagal) => {
    const id = ++nomor;
    tunggu.set(id, { ok: ok as (b: Balasan) => void, gagal });
    pekerja.postMessage({ id, ...p }, pindah);
  });
const siarkan = window.BroadcastChannel ? new window.BroadcastChannel('leosiqra-data-sync') : null;
pekerja.onmessage = ({ data }: MessageEvent<Balasan>) => {
  if ('jenis' in data) {
    // Transaksi contoh baru masuk: segarkan yang sedang tampil.
    for (const collection of ['transactions', 'accounts']) siarkan?.postMessage({ collection });
    return;
  }
  const t = tunggu.get(data.id);
  tunggu.delete(data.id);
  if (data.ok) t?.ok(data);
  else t?.gagal(new TypeError(data.galat));
};
const gagalMuat = () => {
  for (const t of tunggu.values()) t.gagal(new TypeError('Server demo tidak bisa dimuat.'));
  tunggu.clear();
};
pekerja.onerror = gagalMuat;

const keluar = (tujuan = '/') => {
  selesai = true;
  sesiAsli.removeItem(KUNCI_DEMO);
  sesiAsli.removeItem(KUNCI_LOKAL);
  sesiAsli.removeItem(KUNCI_SESI);
  const pergi = () => window.location.assign(tujuan);
  // Jangan menunggu lama: data yang tertinggal tidak bisa dibuka lagi tanpa penanda dan dibuang pada demo berikutnya.
  void Promise.race([minta({ jenis: 'hapus' }), new Promise((r) => setTimeout(r, 600))]).then(pergi, pergi);
};
const siap = minta({ jenis: 'mulai', sesi, bahasa }).then(() => undefined);
siap.catch((e) => console.error('Demo gagal disiapkan:', e));
window.__demoLeosiqra = { siap, keluar } satisfies KendaliDemo;

// ── Jaringan ────────────────────────────────────────────
type Hasil = Extract<Balasan, { body: ArrayBuffer }>;
// Gambar peraga gerakan memang publik dan tidak terkait akun.
const milikDemo = (url: URL) => url.origin === location.origin && url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/fit/gerakan/');
const ambil = (url: URL, method = 'GET', tipe: string | null = null, body: ArrayBuffer | null = null) =>
  minta<Hasil>({ jenis: 'panggil', isi: { method, url: url.pathname + url.search, tipe, body, bahasa: bacaBahasa() } }, body ? [body] : []);

window.fetch = async (masuk: RequestInfo | URL, opsi?: RequestInit) => {
  const url = new URL(masuk instanceof Request ? masuk.url : String(masuk), location.href);
  if (url.hostname === 'api.cloudinary.com') return unggahDemo(opsi);
  if (!milikDemo(url)) return fetchAsli(masuk, opsi);
  const req = new Request(masuk instanceof Request ? masuk : url, { ...opsi, signal: null });
  if (url.pathname === '/api/auth/logout') {
    keluar('/contoh');
    return Response.json({ ok: true });
  }
  const isi = req.method === 'GET' || req.method === 'HEAD' ? null : await req.arrayBuffer();
  const h = await ambil(url, req.method, req.headers.get('content-type'), isi);
  // Nomor WhatsApp & email Leosiqra di halaman Hubungi Kami tetap yang asli (data publik, tanpa cookie).
  if (url.pathname === '/api/auth/me' && /\/bantuan\/?$/.test(location.pathname) && h.status === 200) {
    const asli = await fetchAsli('/api/auth/me', { credentials: 'omit' })
      .then((r) => r.json())
      .catch(() => null);
    return Response.json({ ...JSON.parse(new TextDecoder().decode(h.body)), contact: asli?.contact ?? null });
  }
  if (opsi?.signal?.aborted) throw new DOMException('Dibatalkan', 'AbortError');
  return new Response([204, 304].includes(h.status) ? null : h.body, { status: h.status, headers: { 'content-type': h.tipe } });
};
// Unggahan foto tidak ke mana-mana: dikembalikan sebagai gambar yang tersimpan di data demo.
const unggahDemo = async (opsi?: RequestInit) => {
  const berkas = opsi?.body instanceof FormData ? opsi.body.get('file') : null;
  if (!(berkas instanceof Blob)) return Response.json({ error: { message: 'File tidak terbaca.' } }, { status: 400 });
  const secure_url = await new Promise<string>((ok, gagal) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => gagal(r.error);
    r.readAsDataURL(berkas);
  });
  return Response.json({ secure_url });
};
navigator.sendBeacon = () => true;

// <img src="/api/…"> dan tautan unduhan tidak lewat fetch, jadi dibelokkan di sini.
const blobUrl = new Map<string, Promise<string>>();
const gambar = (url: URL) => {
  const k = url.pathname + url.search;
  if (!blobUrl.has(k)) {
    blobUrl.set(
      k,
      ambil(url).then((h) => {
        if (h.status !== 200) throw new Error(String(h.status));
        return URL.createObjectURL(new Blob([h.body], { type: h.tipe }));
      }),
    );
  }
  return blobUrl.get(k)!;
};
const srcAsli = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!;
const setAttrAsli = Element.prototype.setAttribute;
const pasangSrc = (el: HTMLImageElement, v: string) => {
  const url = new URL(v, location.href);
  if (!milikDemo(url)) return srcAsli.set!.call(el, v);
  gambar(url).then(
    (b) => srcAsli.set!.call(el, b),
    () => el.dispatchEvent(new Event('error')),
  );
};
Object.defineProperty(HTMLImageElement.prototype, 'src', { ...srcAsli, set(v: string) { pasangSrc(this as HTMLImageElement, String(v)); } });
HTMLImageElement.prototype.setAttribute = function (nama: string, v: string) {
  if (nama === 'src') pasangSrc(this, String(v));
  else setAttrAsli.call(this, nama, v);
};
document.addEventListener(
  'click',
  (e) => {
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="/api/"]');
    if (!a) return;
    e.preventDefault();
    void ambil(new URL(a.href)).then((h) => {
      if (h.status !== 200) return;
      const unduh = document.createElement('a');
      unduh.href = URL.createObjectURL(new Blob([h.body], { type: h.tipe }));
      unduh.download = h.nama ?? 'leosiqra-demo';
      unduh.click();
    });
  },
  true,
);

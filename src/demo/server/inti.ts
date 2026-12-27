import './jam';
import './jaringan';
import initSqlJs, { type Database, type SqlJsStatic, type SqlValue } from 'sql.js';
import worker from 'demo:worker';
import { buatR2, type BerkasDemo } from './berkas';
import { L, bahasaDemo, setelBahasa, type Bahasa } from './bahasa';
import { buatD1 } from './d1';
import { isiAwal, lengkapiHarian } from './isi';
import { setelJam } from './jam';

// Server demo: kode Worker asli + SQLite di memori. Tidak ada data yang keluar dari browser pengunjung.
export type Simpanan = { db: Uint8Array; berkas: Array<[string, BerkasDemo]> };
export type Panggilan = {
  method: string;
  url: string;
  tipe?: string | null;
  body?: ArrayBuffer | string | null;
  bahasa?: Bahasa;
};
export type Alat = {
  kirim: <T = Record<string, unknown>>(method: string, path: string, isi?: unknown) => Promise<T>;
  sql: (perintah: string, nilai?: SqlValue[]) => void;
  baca: (perintah: string, nilai?: SqlValue[]) => SqlValue[][];
  pada: (ms: number | null) => void;
};

const ASAL = 'https://www.leosiqra.com';
export const ID_PENGGUNA = 'demo';
const ID_SESI = 'demo-sesi';

let SQL: SqlJsStatic;
let db: Database;
let cookie = '';
let berkas = new Map<string, BerkasDemo>();

const simpanCache = new Map<string, Response>();
Object.defineProperty(globalThis, 'caches', {
  configurable: true,
  value: {
    default: {
      match: async (r: Request | string) => simpanCache.get(typeof r === 'string' ? r : r.url)?.clone(),
      put: async (r: Request | string, isi: Response) =>
        void simpanCache.set(typeof r === 'string' ? r : r.url, isi.clone()),
      delete: async (r: Request | string) => simpanCache.delete(typeof r === 'string' ? r : r.url),
    },
  },
});

const longgar = { limit: async () => ({ success: true }) };
const env = {
  APP_NAME: 'Leosiqra',
  APP_ENV: 'demo',
  APP_URL: ASAL,
  SESSION_COOKIE_NAME: 'leosiqra_session',
  // Bukan rahasia: hanya menandai sesi palsu di dalam browser pengunjung.
  SESSION_SECRET: 'demo',
  OPENROUTER_API_KEY: 'demo',
  LOGIN_RATE_LIMITER: longgar,
  AI_PARSE_RATE_LIMITER: longgar,
  ASSETS: { fetch: async () => new Response(null, { status: 404 }) },
  REALTIME_ROOM: { idFromName: (n: string) => n, get: () => ({ fetch: async () => new Response('ok') }) },
  DB: buatD1(() => db),
  get FILES_BUCKET() {
    return buatR2(berkas);
  },
};

// Yang benar-benar butuh server/akun asli ditolak dengan alasan jelas, bukan pura-pura berhasil.
const TIDAK_BISA: Array<[RegExp, () => string]> = [
  [
    /^\/api\/member\/ai\/transcribe$/,
    () =>
      L(
        'Input suara belum bisa dipakai di demo. Coba ketik saja ya.',
        'Voice input does not work in the demo. Try typing instead.',
        '演示中无法使用语音输入，请改用文字。',
      ),
  ],
  [
    /^\/api\/(auth\/(?!me$|persetujuan$)|member\/(account\/delete|password|2fa|kunci-web|feedback|payments|request-access|push-subscription|native-push-token|mcp\/|inbox\/email|sessions\/|email-report|feeds|coins\/(apply-code|withdraw|redeem-pro)|collectibles\/steam)|staff\/)/,
    () =>
      L(
        'Bagian ini butuh akun asli, jadi tidak jalan di demo.',
        'This part needs a real account, so it is off in the demo.',
        '此功能需要真实账户，演示中不可用。',
      ),
  ],
];

// Data berlisensi/berkunci yang hanya ada di server asli.
const PERLU_SERVER = /^\/api\/member\/teduh\/(alkitab|reciters|audio)/;

export async function tangani(p: Panggilan): Promise<Response> {
  const url = new URL(p.url, ASAL);
  const target = new URL(url.pathname + url.search, ASAL);
  if (p.method !== 'GET') {
    const larangan = TIDAK_BISA.find(([pola]) => pola.test(url.pathname));
    if (larangan) return Response.json({ error: larangan[1](), code: 'demo' }, { status: 403 });
  }
  if (PERLU_SERVER.test(url.pathname)) {
    return Response.json(
      {
        error: L(
          'Alkitab dan suara murattal hanya ada di akun asli.',
          'The Bible text and Quran audio are only in a real account.',
          '圣经文本和诵读音频仅在真实账户中提供。',
        ),
        code: 'unconfigured',
      },
      { status: 503 },
    );
  }
  if (p.bahasa) setelBahasa(p.bahasa);
  // Bahasa dikirim lewat cookie, sama seperti di server asli (lib/bahasaDepan.ts).
  const headers = new Headers({
    cookie: `${cookie}; leosiqra_bahasa=${bahasaDemo()}`,
    origin: ASAL,
    'user-agent': 'Leosiqra Demo',
  });
  if (p.tipe) headers.set('content-type', p.tipe);
  const req = new Request(target, {
    method: p.method,
    body: p.method === 'GET' || p.method === 'HEAD' ? undefined : (p.body ?? undefined),
  });
  // Browser melarang header cookie/origin diisi lewat konstruktor, jadi dipasang belakangan.
  Object.defineProperty(req, 'headers', { value: headers });
  return worker.fetch(req, env);
}

const alat: Alat = {
  async kirim(method, path, isi) {
    const res = await tangani({
      method,
      url: path,
      tipe: 'application/json',
      body: isi === undefined ? null : JSON.stringify(isi),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(data)}`);
    return data;
  },
  sql: (perintah, nilai) => void db.run(perintah, nilai),
  baca: (perintah, nilai) => db.exec(perintah, nilai)[0]?.values ?? [],
  pada: setelJam,
};

const tandaTangan = async () => {
  const enc = new TextEncoder();
  const kunci = await crypto.subtle.importKey(
    'raw',
    enc.encode(env.SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const hasil = await crypto.subtle.sign('HMAC', kunci, enc.encode(ID_SESI));
  return btoa(String.fromCharCode(...new Uint8Array(hasil)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
};

/** Siapkan demo: lanjutkan salinan sesi yang ada, atau isi data baru. */
export async function mulai({ bahasa, simpanan, wasm }: { bahasa: Bahasa; simpanan?: Simpanan | null; wasm?: string }) {
  setelBahasa(bahasa);
  SQL ??= await initSqlJs(wasm ? { locateFile: () => wasm } : undefined);
  cookie = `${env.SESSION_COOKIE_NAME}=${ID_SESI}.${await tandaTangan()}`;
  db = new SQL.Database(simpanan?.db);
  berkas = new Map(simpanan?.berkas);
  if (!simpanan) {
    for (const s of SKEMA_DEMO) db.run(s);
    // Isi awal dalam satu transaksi supaya cepat; batch() Worker memakai SAVEPOINT di dalamnya.
    db.run('BEGIN');
    try {
      await isiAwal(alat, ID_PENGGUNA, ID_SESI);
      db.run('COMMIT');
    } finally {
      setelJam(null);
    }
  }
  db.run('PRAGMA foreign_keys = ON');
  return harian();
}

/** Tambah transaksi contoh untuk hari-hari yang belum terisi (1–2 per hari). Mengembalikan jumlah baris baru. */
export async function harian() {
  try {
    return await lengkapiHarian(alat);
  } finally {
    setelJam(null);
  }
}

export const ekspor = (): Simpanan => {
  const data = db.export();
  // export() membuka ulang database, jadi pengaturannya dipasang lagi.
  db.run('PRAGMA foreign_keys = ON');
  return { db: data, berkas: [...berkas] };
};

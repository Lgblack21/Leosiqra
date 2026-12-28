// Rakit server demo (/contoh): Worker asli + SQLite di browser → public/demo/*.
// Dijalankan sebelum build/dev. Hasilnya tidak di-commit, selalu mengikuti kode Worker & migrasi terbaru.
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { rakitSkema } from './rakit-skema.mjs';

const AKAR = fileURLToPath(new URL('../', import.meta.url));
const TUJUAN = join(AKAR, 'public/demo');

const skema = await rakitSkema();
const umum = {
  bundle: true,
  minify: true,
  target: 'es2022',
  platform: 'browser',
  legalComments: 'none',
  logLevel: 'warning',
  tsconfig: join(AKAR, 'tsconfig.json'),
  define: { SKEMA_DEMO: JSON.stringify(skema), 'process.env.NODE_ENV': '"production"' },
  alias: {
    'demo:worker': join(AKAR, 'cloudflare/src/index.ts'),
    'cloudflare:workers': join(AKAR, 'src/demo/shim/cloudflare-workers.ts'),
    '@block65/webcrypto-web-push': join(AKAR, 'src/demo/shim/web-push.ts'),
    'node:buffer': join(AKAR, 'src/demo/shim/buffer.ts'),
  },
  external: ['fs', 'path', 'crypto', 'node:fs', 'node:path', 'node:crypto'],
};

if (process.argv[2] === '--uji') {
  // Versi Node dari server yang sama, untuk memeriksa isi demo tanpa browser.
  await build({
    ...umum,
    minify: false,
    platform: 'node',
    format: 'esm',
    external: ['sql.js'],
    entryPoints: [join(AKAR, 'src/demo/server/inti.ts')],
    outfile: process.argv[3],
  });
} else {
  rmSync(TUJUAN, { recursive: true, force: true });
  mkdirSync(TUJUAN, { recursive: true });
  await Promise.all([
    build({ ...umum, format: 'iife', entryPoints: [join(AKAR, 'src/demo/server/pekerja.ts')], outfile: join(TUJUAN, 'server.js') }),
    build({ ...umum, format: 'iife', entryPoints: [join(AKAR, 'src/demo/pasang.ts')], outfile: join(TUJUAN, 'pasang.js') }),
  ]);
  copyFileSync(join(AKAR, 'node_modules/sql.js/dist/sql-wasm-browser.wasm'), join(TUJUAN, 'sql.wasm'));
}

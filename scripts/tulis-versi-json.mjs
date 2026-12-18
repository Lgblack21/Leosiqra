// Tulis out/versi.json = versi + nomor build yang barusan di-build.
// Dibaca VersionWatcher (src/components/VersionWatcher.tsx) di aplikasi yang
// sedang terbuka: kalau isinya beda dari versi yang dibundel di JS-nya, berarti
// ada deploy baru → halaman dimuat ulang supaya PWA terpasang ikut versi terbaru.
// Dijalankan otomatis sesudah `next build` (postbuild).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const build = process.env.LEOSIQRA_BUILD ?? '';
const out = new URL('../out/', import.meta.url);
if (!existsSync(out)) {
  console.warn('tulis-versi-json: folder out/ tidak ada, dilewati');
} else {
  writeFileSync(new URL('versi.json', out), JSON.stringify({ version, build }) + '\n');
  console.log(`tulis-versi-json: out/versi.json = ${version}${build ? ` build ${build}` : ''}`);
}

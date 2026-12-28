/* eslint-disable */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
// Melukis ilustrasi hero (canvas 2400x900) → PNG di folder ini; ubah ke webp lalu taruh di public/hero/.
// Pakai: node scripts/hero-paint/render.js waerebo natal tahunbaru
const D = __dirname;
(async () => {
  const b = await chromium.launch();

  for (const name of process.argv.slice(2)) {
    const p = await b.newPage();
    const html = `<canvas id="c"></canvas><script>${fs.readFileSync(path.join(D,'lib.js'),'utf8')}\n${fs.readFileSync(path.join(D,name+'.js'),'utf8')}</script>`;
    p.on('pageerror', e => console.log('ERR', name, e.message));
    await p.setContent(html);
    await p.waitForTimeout(300);
    const data = await p.evaluate(() => document.getElementById('c').toDataURL('image/png'));
    fs.writeFileSync(path.join(D,name+'.png'), Buffer.from(data.split(',')[1], 'base64'));
    console.log('ok', name); await p.close();
  }
  await b.close();
})();

/* eslint-disable */
// Mesin lukis sederhana di canvas 2400x900, RNG berseed.
const W = 2400, H = 900;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const ctx = cv.getContext('2d');
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + rnd() * (b - a);
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };

function sky(stops) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function glow(x, y, r, c, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
// Awan cumulus: bola-bola bertumpuk; bayangan lavender di bawah-kanan, sisi terang atas-kiri, dasar datar lembut.
function cloud(cx, cy, w, h, light, shade, opts = {}) {
  const n = Math.round(w / 18);
  const balls = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const top = Math.sin(Math.PI * t) ** 0.7;
    const r = (h * 0.22 + h * 0.42 * top) * R(0.6, 1.0);
    balls.push([cx - w / 2 + t * w + R(-12, 12), cy - r * 0.5 - top * h * R(0.2, 0.55), r]);
    if (rnd() < 0.8) balls.push([cx - w / 2 + t * w + R(-30, 30), cy - top * h * R(0.5, 0.95), r * R(0.45, 0.75)]);
    for (let q = 0; q < 2; q++) { const ang = R(Math.PI * 1.05, Math.PI * 1.95); balls.push([cx - w / 2 + t * w + Math.cos(ang) * r * 0.9, cy - r * 0.5 - top * h * 0.4 + Math.sin(ang) * r * 0.9, r * R(0.22, 0.38)]); }
  }
  balls.sort((p, q) => q[1] - p[1]);
  ctx.save();
  // bayangan dasar
  ctx.filter = 'blur(2px)';
  for (const [x, y, r] of balls) { ctx.fillStyle = shade; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.filter = 'blur(1px)';
  for (const [x, y, r] of balls) {
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.05, x - r * 0.1, y - r * 0.15, r);
    g.addColorStop(0, light); g.addColorStop(0.6, light); g.addColorStop(1, rgba(light, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x - r * 0.1, y - r * 0.18, r * 0.9, 0, 7); ctx.fill();
  }
  // dasar rata: pita bayangan lembut
  ctx.filter = 'blur(8px)';
  ctx.fillStyle = rgba(opts.base || '#9fb0dd', 0.55);
  ctx.beginPath(); ctx.ellipse(cx, cy - h * 0.05, w * 0.48, h * 0.1, 0, 0, 7); ctx.fill();
  ctx.restore();
}
function wisps(y0, y1, n, c, a) {
  ctx.save(); ctx.filter = 'blur(6px)';
  for (let i = 0; i < n; i++) {
    const x = R(0, W), y = R(y0, y1), w = R(60, 220), h = R(6, 16);
    ctx.fillStyle = rgba(c, a * R(0.5, 1));
    ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}
// Sisi gunung kena cahaya kiri, gelap kanan (dipotong ke bentuk gunung).
function faceLight(pts, px, light, dark, yb = H) {
  ctx.save(); ctx.beginPath(); ctx.moveTo(pts[0][0], yb); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(pts[pts.length - 1][0], yb); ctx.closePath(); ctx.clip();
  const g = ctx.createLinearGradient(px - 500, 0, px + 500, 0);
  g.addColorStop(0, rgba(light, 0)); g.addColorStop(0.3, rgba(light, 0.28)); g.addColorStop(0.48, rgba(light, 0.1)); g.addColorStop(0.56, rgba(dark, 0.08)); g.addColorStop(0.75, rgba(dark, 0.28)); g.addColorStop(1, rgba(dark, 0.12));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, yb); ctx.restore();
}
// Garis punggung gunung: midpoint displacement.
function ridge(x0, x1, yL, yR, rough, depth, peaks = []) {
  let pts = [[x0, yL], [x1, yR]];
  let d = rough;
  for (let k = 0; k < depth; k++) {
    const np = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      np.push(pts[i], [(ax + bx) / 2, (ay + by) / 2 + R(-d, d)]);
    }
    np.push(pts[pts.length - 1]); pts = np; d *= 0.55;
  }
  return pts.map(([x, y]) => {
    let yy = y;
    for (const p of peaks) { const t = Math.max(0, 1 - Math.abs(x - p.x) / p.w); yy -= p.h * (t ** (p.pow || 1.4)); }
    return [x, yy];
  });
}
function fillRidge(pts, top, bottom, yb = H) {
  const minY = Math.min(...pts.map((p) => p[1]));
  const g = ctx.createLinearGradient(0, minY, 0, yb);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(pts[0][0], yb);
  pts.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(pts[pts.length - 1][0], yb); ctx.closePath(); ctx.fill();
}
const ridgeY = (pts, x) => { for (let i = 0; i < pts.length - 1; i++) if (x >= pts[i][0] && x <= pts[i + 1][0]) { const t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0] || 1); return pts[i][1] + t * (pts[i + 1][1] - pts[i][1]); } return pts[pts.length - 1][1]; };
// Tekstur hutan: gerombolan tajuk kecil, warna acak sedikit, tepi atas-kiri terang.
function forest(pts, depthPx, dark, mid, lightc, density, scale = 1, yb = H) {
  const items = [];
  for (let i = 0; i < density; i++) {
    const x = R(pts[0][0], pts[pts.length - 1][0]);
    const top = ridgeY(pts, x);
    const y = top + Math.pow(rnd(), 0.8) * depthPx + 3;
    if (y > yb) continue;
    items.push([x, y, R(3, 8) * scale * (0.6 + ((y - top) / depthPx) * 0.8), top]);
  }
  items.sort((p, q) => p[1] - q[1]);
  for (const [x, y, r] of items) {
    const k = rnd();
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.35, r * 1.1, r * 0.85, 0, 0, 7); ctx.fill();
    ctx.fillStyle = k < 0.15 ? lightc : mid;
    ctx.beginPath(); ctx.arc(x, y, r * 0.85, 0, 7); ctx.arc(x - r * 0.6, y + r * 0.2, r * 0.6, 0, 7); ctx.arc(x + r * 0.6, y + r * 0.15, r * 0.65, 0, 7); ctx.fill();
    ctx.fillStyle = rgba(lightc, 0.75); ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.35, 0, 7); ctx.fill();
  }
}
// Kabut atmosfer di atas lapis gunung (puncak pucat, kaki lebih pekat).
function haze(pts, c, a0, a1, yb = H) {
  const minY = Math.min(...pts.map((p) => p[1]));
  ctx.save(); ctx.beginPath(); ctx.moveTo(pts[0][0], yb); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(pts[pts.length - 1][0], yb); ctx.closePath(); ctx.clip();
  const g = ctx.createLinearGradient(0, minY, 0, yb); g.addColorStop(0, rgba(c, a0)); g.addColorStop(1, rgba(c, a1));
  ctx.fillStyle = g; ctx.fillRect(0, minY, W, yb - minY); ctx.restore();
}
// Alur lereng gunung api (punggung terang + parit gelap dari puncak).
function gullies(px, py, spread, len, n, darkc, lightc) {
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + R(-spread, spread), L = len * R(0.5, 1);
    const x0 = px + R(-30, 30), y0 = py + R(5, 25);
    const x1 = x0 + Math.cos(a) * L * 1.6, y1 = y0 + Math.sin(a) * L;
    ctx.strokeStyle = rgba(darkc, R(0.18, 0.35)); ctx.lineWidth = R(3, 9);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + R(-20, 20), (y0 + y1) / 2, x1, y1); ctx.stroke();
    ctx.strokeStyle = rgba(lightc, R(0.12, 0.28)); ctx.lineWidth = R(2, 5);
    ctx.beginPath(); ctx.moveTo(x0 - 6, y0); ctx.quadraticCurveTo((x0 + x1) / 2 - 12, (y0 + y1) / 2, x1 - 10, y1); ctx.stroke();
  }
}
function mist(y, h, c, a, blur = 30) {
  ctx.save(); ctx.filter = `blur(${blur}px)`;
  for (let i = 0; i < 14; i++) { ctx.fillStyle = rgba(c, a * R(0.6, 1)); ctx.beginPath(); ctx.ellipse(R(-100, W + 100), y + R(-h / 3, h / 3), R(200, 500), h * R(0.3, 0.6), 0, 0, 7); ctx.fill(); }
  ctx.restore();
}
// Daun besar (pisang/keladi) dengan gradasi & tulang daun.
function leaf(x, y, len, wid, ang, c1, c2, vein) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, -wid, 0, wid); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.3, -wid, len * 0.75, -wid * 0.8, len, 0);
  ctx.bezierCurveTo(len * 0.75, wid * 0.8, len * 0.3, wid, 0, 0); ctx.fill();
  ctx.strokeStyle = vein; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -wid * 0.08, len, 0); ctx.stroke();
  ctx.lineWidth = 1;
  for (let k = 1; k < 9; k++) { const t = k / 9; ctx.beginPath(); ctx.moveTo(len * t, -wid * 0.04); ctx.lineTo(len * t + wid * 0.35, -wid * 0.75 * Math.sin(Math.PI * Math.min(1, t + 0.1))); ctx.moveTo(len * t, 0); ctx.lineTo(len * t + wid * 0.35, wid * 0.75 * Math.sin(Math.PI * Math.min(1, t + 0.1))); ctx.stroke(); }
  ctx.restore();
}
// Pohon kelapa: batang beruas + pelepah melengkung terkulai (daun meruncing).
function palm(x, base, h, lean, trunk, frondDark, frondLight) {
  const tx = x + lean, ty = base - h;
  for (let k = 0; k < 30; k++) {
    const t = k / 30, t2 = (k + 1) / 30;
    const p = (u) => [(1 - u) ** 2 * x + 2 * (1 - u) * u * (x + lean * 0.1) + u * u * tx, (1 - u) ** 2 * base + 2 * (1 - u) * u * (base - h * 0.6) + u * u * ty];
    const [ax, ay] = p(t), [bx, by] = p(t2);
    ctx.strokeStyle = k % 2 ? trunk : mix(trunk, '#000000', 0.2); ctx.lineWidth = h * (0.05 - t * 0.02); ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  }
  const fronds = 13;
  for (let i = 0; i < fronds; i++) {
    const a = -Math.PI * 1.05 + (i / (fronds - 1)) * Math.PI * 1.1 + R(-0.12, 0.12);
    const L = h * R(0.34, 0.48);
    const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.35 + L * 0.55;
    const mx = tx + Math.cos(a) * L * 0.55, my = ty + Math.sin(a) * L * 0.55 - L * 0.18;
    const bez = (u) => [(1 - u) ** 2 * tx + 2 * (1 - u) * u * mx + u * u * ex, (1 - u) ** 2 * ty + 2 * (1 - u) * u * my + u * u * ey];
    ctx.strokeStyle = frondDark; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
    for (let k = 1; k < 26; k++) {
      const t = k / 26, [px, py] = bez(t), [qx, qy] = bez(Math.min(1, t + 0.04));
      const dx = qx - px, dy = qy - py, dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl;
      const fl = L * 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.1));
      for (const sgn of [1, -1]) {
        ctx.fillStyle = (k + (sgn > 0 ? 0 : 1)) % 3 ? frondDark : frondLight;
        const lx = px + nx * fl * sgn + dx * 1.2, ly = py + Math.abs(ny * fl) + fl * 0.6;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo((px + lx) / 2 + nx * 3 * sgn, (py + ly) / 2 - 3, lx, ly); ctx.quadraticCurveTo((px + lx) / 2, (py + ly) / 2 + 2, px + dx * 0.6, py + dy * 0.6); ctx.fill();
      }
    }
  }
}
// Cemara berlapis
function pine(x, base, h, dark, light, snow) {
  const layers = 6;
  for (let i = 0; i < layers; i++) {
    const t = i / layers, yTop = base - h + t * h * 0.8, wdt = h * (0.12 + t * 0.26);
    ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x + wdt, yTop + h * 0.26); ctx.lineTo(x - wdt, yTop + h * 0.26); ctx.fill();
    ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x - wdt * 0.15, yTop + h * 0.26); ctx.lineTo(x - wdt, yTop + h * 0.26); ctx.fill();
    if (snow) { ctx.fillStyle = snow; ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x + wdt * 0.35, yTop + h * 0.09); ctx.lineTo(x - wdt * 0.35, yTop + h * 0.09); ctx.fill(); }
  }
  ctx.fillStyle = '#4a3020'; ctx.fillRect(x - h * 0.02, base - h * 0.06, h * 0.04, h * 0.06);
}
function grassStrokes(y0, y1, n, cols) {
  ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = R(0, W), y = R(y0, y1), l = R(6, 18) * (0.6 + (y - y0) / (y1 - y0)); ctx.strokeStyle = cols[i % cols.length]; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R(-4, 4), y - l); ctx.stroke(); }
}
// Butiran halus biar terasa "dilukis"
function grain(a = 0.035) {
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 255 * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}

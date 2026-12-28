/* eslint-disable */
seed = 11;
sky([[0, '#1f56cf'], [0.35, '#4f8ff0'], [0.62, '#a9cdfb'], [0.75, '#dcebff'], [1, '#e9f3ff']]);
glow(1750, 60, 700, '#ffffff', 0.35);
// awan: gugus besar kanan, kecil di tengah, kiri tenang
cloud(2000, 470, 760, 300, '#ffffff', '#a7b1df');
cloud(1480, 430, 420, 170, '#ffffff', '#aeb8e3');
cloud(2290, 330, 300, 190, '#ffffff', '#a3aedd');
cloud(1150, 300, 280, 90, '#ffffff', '#cfd6f2');
cloud(860, 360, 200, 60, '#ffffff', '#d4dbf4');
wisps(120, 340, 22, '#ffffff', 0.5);
// gunung jauh
let far = ridge(0, W, 520, 500, 60, 8, [{ x: 1650, w: 520, h: 260, pow: 1.3 }, { x: 700, w: 400, h: 90 }]);
fillRidge(far, '#6f8fd0', '#a9c2ee');
faceLight(far, 1650, '#eef4ff', '#3a4f94');
haze(far, '#cfe0ff', 0.1, 0.55);
mist(560, 90, '#ffffff', 0.55, 25);
// gunung tengah berhutan
let mid = ridge(0, W, 600, 560, 70, 8, [{ x: 1150, w: 520, h: 210 }, { x: 2050, w: 520, h: 190 }, { x: 300, w: 380, h: 120 }]);
fillRidge(mid, '#3f7aa0', '#3c7f5c');
forest(mid, 260, '#2a5850', '#3b7660', '#7fb59a', 9000, 0.8);
haze(mid, '#bcd6f5', 0.35, 0.05);
mist(640, 70, '#eaf3ff', 0.55, 22);
// bukit dekat
let near = ridge(0, W, 690, 660, 40, 7, [{ x: 400, w: 600, h: 170 }, { x: 2200, w: 400, h: 120 }]);
fillRidge(near, '#3c8c4b', '#2c6b3b');
forest(near, 180, '#1f532f', '#327a40', '#8cc96a', 8000, 1.05);
// lapangan rumput desa
ctx.fillStyle = (() => { const g = ctx.createLinearGradient(0, 700, 0, 900); g.addColorStop(0, '#8fd06d'); g.addColorStop(1, '#4f9a45'); return g; })();
ctx.beginPath(); ctx.moveTo(600, 900); ctx.bezierCurveTo(800, 720, 1200, 690, 1500, 700); ctx.bezierCurveTo(1900, 700, 2200, 740, 2400, 760); ctx.lineTo(2400, 900); ctx.fill();
grassStrokes(720, 900, 2600, ['#6fb85a', '#a2db7a', '#4f9a45']);
// rumah kerucut mbaru niang
function niang(x, base, h) {
  const w = h * 0.72;
  ctx.fillStyle = 'rgba(30,60,30,0.35)'; ctx.beginPath(); ctx.ellipse(x + w * 0.15, base + 4, w * 0.62, 12, 0, 0, 7); ctx.fill();
  // badan bawah (tiang & dinding gelap)
  ctx.fillStyle = '#3b2616'; ctx.fillRect(x - w * 0.42, base - h * 0.16, w * 0.84, h * 0.16);
  // atap kerucut ijuk
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, '#d7b98a'); g.addColorStop(0.45, '#a88459'); g.addColorStop(1, '#5a4128');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x, base - h); ctx.quadraticCurveTo(x - w * 0.36, base - h * 0.45, x - w * 0.52, base - h * 0.12);
  ctx.quadraticCurveTo(x, base - h * 0.04, x + w * 0.52, base - h * 0.12); ctx.quadraticCurveTo(x + w * 0.36, base - h * 0.45, x, base - h); ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,20,0.45)'; ctx.lineWidth = 1.5;
  for (let k = 1; k < 16; k++) { const t = k / 16, yy = base - h + t * h * 0.86, ww = w * 0.52 * Math.pow(t, 0.75); ctx.beginPath(); ctx.moveTo(x - ww, yy + 3); ctx.quadraticCurveTo(x, yy + 9, x + ww, yy + 3); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,240,200,0.35)'; for (let k = 0; k < 10; k++) { const t = R(0.15, 0.9); ctx.beginPath(); ctx.moveTo(x - w * 0.45 * t, base - h + t * h * 0.8); ctx.lineTo(x - w * 0.45 * t + R(-4, 4), base - h + t * h * 0.8 + R(10, 30)); ctx.stroke(); }
  // pintu & jendela kecil
  ctx.fillStyle = '#1e140c'; ctx.fillRect(x - 9, base - h * 0.15, 18, h * 0.12);
  ctx.fillStyle = '#2a1c10'; ctx.fillRect(x - 6, base - h * 0.5, 12, 9);
  // tanduk di puncak
  ctx.strokeStyle = '#3b2616'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, base - h); ctx.lineTo(x, base - h - 14); ctx.moveTo(x - 8, base - h - 10); ctx.quadraticCurveTo(x, base - h - 4, x + 8, base - h - 10); ctx.stroke();
}
[[1080, 760, 190], [1330, 740, 210], [1600, 735, 230], [1870, 748, 205], [2110, 770, 180], [1220, 815, 150], [1950, 820, 140]].sort((a, b) => a[1] - b[1]).forEach(([x, b, h]) => niang(x, b, h));
// kelapa & pohon pinggir
palm(820, 760, 330, 30, '#5b4a3a', '#2f6b32', '#5aa04a');
palm(2330, 790, 300, -40, '#5b4a3a', '#2f6b32', '#5aa04a');
// daun besar depan kiri (bingkai)
const leaves = [[0, 900, 520, 120, -0.55], [-40, 820, 440, 100, -0.25], [80, 900, 420, 110, -0.95], [-60, 700, 360, 80, 0.05], [200, 900, 300, 80, -1.25]];
leaves.forEach(([x, y, l, w, a], i) => leaf(x, y, l, w, a, i % 2 ? '#3f8f3a' : '#57a843', '#1f5a26', 'rgba(220,255,200,0.35)'));
// bunga merah kecil
for (let i = 0; i < 26; i++) { const x = R(20, 420), y = R(720, 890); ctx.fillStyle = i % 3 ? '#e2364a' : '#ff6b6b'; for (let p = 0; p < 5; p++) { const a = p * 1.256; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 7, 4, a, 0, 7); ctx.fill(); } ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
mist(860, 50, '#ffffff', 0.12, 30);
grain(0.03);

/* eslint-disable */
seed = 23;
// pagi dingin di dataran tinggi: langit biru pucat, kabut, cemara, gereja kecil, pohon Natal
sky([[0, '#2c5cc4'], [0.4, '#6d9be8'], [0.7, '#c9dcf8'], [1, '#eef4ff']]);
glow(1500, 80, 650, '#fff6e0', 0.4);
cloud(1900, 380, 640, 240, '#ffffff', '#b3bde6');
cloud(1350, 320, 360, 120, '#ffffff', '#bcc5ea');
cloud(2300, 260, 280, 160, '#ffffff', '#b0bae4');
wisps(110, 300, 14, '#ffffff', 0.45);
let far = ridge(0, W, 480, 460, 50, 8, [{ x: 1500, w: 700, h: 200 }, { x: 2200, w: 400, h: 120 }]);
fillRidge(far, '#7e98d6', '#b3c7f0');
faceLight(far, 1500, '#f2f6ff', '#3c5096');
haze(far, '#dfe9ff', 0.05, 0.6);
mist(530, 80, '#ffffff', 0.6, 26);
let mid = ridge(0, W, 590, 560, 60, 8, [{ x: 900, w: 500, h: 140 }, { x: 1900, w: 600, h: 150 }]);
fillRidge(mid, '#3d6f8f', '#33664f');
// hutan cemara di lereng tengah
for (let i = 0; i < 700; i++) { const x = R(0, W), t = ridgeY(mid, x), y = t + Math.pow(rnd(), 0.9) * 220 + 10; const h = R(26, 46) * (0.7 + (y - t) / 300); pine(x, y, h, rnd() < 0.5 ? '#244e4a' : '#2b5a52', '#4a7f72', null); }
haze(mid, '#cfe0f5', 0.4, 0.08);
mist(640, 60, '#eef4ff', 0.6, 22);
// lapangan & jalan desa
ctx.fillStyle = (() => { const g = ctx.createLinearGradient(0, 660, 0, 900); g.addColorStop(0, '#79b86a'); g.addColorStop(1, '#3f7d45'); return g; })();
ctx.beginPath(); ctx.moveTo(0, 720); ctx.bezierCurveTo(500, 670, 1200, 690, 1700, 675); ctx.bezierCurveTo(2000, 668, 2250, 680, 2400, 690); ctx.lineTo(2400, 900); ctx.lineTo(0, 900); ctx.fill();
grassStrokes(690, 900, 2400, ['#5c9e55', '#8fca78', '#3f7d45']);
// embun/salju tipis di rumput
for (let i = 0; i < 900; i++) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(R(0, W), R(690, 900), R(2, 5), 2); }
// rumah-rumah dengan jendela hangat
function house(x, base, w, h, wall, roof) {
  ctx.fillStyle = 'rgba(20,40,30,0.3)'; ctx.beginPath(); ctx.ellipse(x + w / 2 + 10, base + 4, w * 0.6, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = wall; ctx.fillRect(x, base - h, w, h);
  ctx.fillStyle = mix(wall, '#000000', 0.18); ctx.fillRect(x + w * 0.7, base - h, w * 0.3, h);
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 10, base - h + 2); ctx.lineTo(x + w / 2, base - h - w * 0.45); ctx.lineTo(x + w + 10, base - h + 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(x - 10, base - h + 2); ctx.lineTo(x + w / 2, base - h - w * 0.45); ctx.lineTo(x + w / 2, base - h - w * 0.45 + 7); ctx.lineTo(x - 4, base - h + 4); ctx.fill();
  for (const wx of [0.18, 0.55]) { glow(x + w * wx + 7, base - h * 0.55, 30, '#ffcf6b', 0.35); ctx.fillStyle = '#ffd27a'; ctx.fillRect(x + w * wx, base - h * 0.68, 14, 16); ctx.strokeStyle = mix(wall, '#000000', 0.4); ctx.lineWidth = 2; ctx.strokeRect(x + w * wx, base - h * 0.68, 14, 16); }
}
house(820, 712, 110, 70, '#f1e6d6', '#a2402f');
house(990, 705, 90, 60, '#e8d8c4', '#7a3b2c');
house(2050, 712, 120, 74, '#f3e9dc', '#8d3a2a');
house(2230, 720, 96, 62, '#e7dccb', '#a2402f');
// gereja putih dengan menara lonceng
(function church(x, base) {
  ctx.fillStyle = 'rgba(20,40,30,0.3)'; ctx.beginPath(); ctx.ellipse(x + 120, base + 6, 220, 12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f7f3ec'; ctx.fillRect(x, base - 130, 230, 130);
  ctx.fillStyle = '#ddd5c8'; ctx.fillRect(x + 170, base - 130, 60, 130);
  ctx.fillStyle = '#b23a2e'; ctx.beginPath(); ctx.moveTo(x - 14, base - 128); ctx.lineTo(x + 115, base - 210); ctx.lineTo(x + 244, base - 128); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(x - 14, base - 128); ctx.lineTo(x + 115, base - 210); ctx.lineTo(x + 115, base - 200); ctx.lineTo(x - 4, base - 124); ctx.fill();
  // menara
  ctx.fillStyle = '#fbf8f2'; ctx.fillRect(x - 70, base - 250, 80, 250);
  ctx.fillStyle = '#e4ddd1'; ctx.fillRect(x - 12, base - 250, 22, 250);
  ctx.fillStyle = '#b23a2e'; ctx.beginPath(); ctx.moveTo(x - 82, base - 248); ctx.lineTo(x - 30, base - 360); ctx.lineTo(x + 22, base - 248); ctx.fill();
  ctx.fillStyle = '#5a4630'; ctx.fillRect(x - 32, base - 400, 5, 46); ctx.fillRect(x - 46, base - 388, 32, 5);
  ctx.fillStyle = '#3a3040'; ctx.beginPath(); ctx.moveTo(x - 46, base - 190); ctx.lineTo(x - 46, base - 222); ctx.quadraticCurveTo(x - 30, base - 240, x - 14, base - 222); ctx.lineTo(x - 14, base - 190); ctx.fill();
  ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.arc(x - 30, base - 210, 8, 0, 7); ctx.fill();
  // jendela kaca patri & pintu
  for (let k = 0; k < 4; k++) { const wx = x + 22 + k * 50; glow(wx + 10, base - 80, 34, '#ffcf6b', 0.3); const g = ctx.createLinearGradient(wx, base - 100, wx, base - 55); g.addColorStop(0, '#ffd56b'); g.addColorStop(1, '#ff8f5a'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(wx, base - 55); ctx.lineTo(wx, base - 92); ctx.quadraticCurveTo(wx + 10, base - 106, wx + 20, base - 92); ctx.lineTo(wx + 20, base - 55); ctx.fill(); }
  ctx.fillStyle = '#6b3a24'; ctx.beginPath(); ctx.moveTo(x - 50, base); ctx.lineTo(x - 50, base - 50); ctx.quadraticCurveTo(x - 30, base - 70, x - 10, base - 50); ctx.lineTo(x - 10, base); ctx.fill();
  // untai lampu di atap
  for (let k = 0; k <= 14; k++) { const t = k / 14, lx = x - 10 + t * 250, ly = base - 128 + Math.sin(Math.PI * t) * 14; const c = ['#ff5a5a', '#ffd84d', '#5ad17a', '#5aa8ff'][k % 4]; glow(lx, ly, 14, c, 0.6); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(lx, ly, 4, 0, 7); ctx.fill(); }
})(1340, 712);
// pohon Natal besar berhias
(function xtree(x, base, h) {
  ctx.fillStyle = 'rgba(20,40,30,0.35)'; ctx.beginPath(); ctx.ellipse(x + 20, base + 6, h * 0.32, 12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 10, base - 34, 20, 34);
  for (let i = 0; i < 5; i++) {
    const t = i / 5, yTop = base - h + t * h * 0.72, w = h * (0.12 + t * 0.2);
    const g = ctx.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, '#3f8a55'); g.addColorStop(0.5, '#1f6a3a'); g.addColorStop(1, '#0f4628');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, yTop); ctx.quadraticCurveTo(x + w * 0.5, yTop + h * 0.15, x + w, yTop + h * 0.26); ctx.quadraticCurveTo(x, yTop + h * 0.3, x - w, yTop + h * 0.26); ctx.quadraticCurveTo(x - w * 0.5, yTop + h * 0.15, x, yTop); ctx.fill();
  }
  // tali emas
  ctx.strokeStyle = '#f3c44d'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) { const y = base - h * (0.72 - i * 0.17), w = h * (0.1 + i * 0.07); ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + 26, x + w * 1.1, y - 6); ctx.stroke(); }
  // bola & lampu
  for (let i = 0; i < 46; i++) { const t = R(0.12, 0.95), y = base - h + t * h * 0.95 - 20, w = h * (0.04 + t * 0.3); const bx = x + R(-w, w) * 0.85; const c = ['#e63946', '#ffd166', '#4cc9f0', '#f72585', '#ffffff'][i % 5]; glow(bx, y, 16, c, 0.45); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(bx, y, i % 3 ? 4 : 7, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(bx - 1.5, y - 1.5, 1.6, 0, 7); ctx.fill(); }
  // bintang
  glow(x, base - h - 4, 70, '#fff3b0', 0.7);
  ctx.fillStyle = '#ffd84d'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 10 : 24, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * r, base - h - 4 + Math.sin(a) * r); } ctx.fill();
  // kado
  [[-70, '#e63946', '#ffd166'], [-30, '#4361ee', '#ffffff'], [40, '#2a9d8f', '#ffd166'], [80, '#f72585', '#ffffff']].forEach(([dx, c1, c2], k) => { const s = 34 + (k % 2) * 10; ctx.fillStyle = c1; ctx.fillRect(x + dx - s / 2, base - s, s, s); ctx.fillStyle = mix(c1, '#000000', 0.2); ctx.fillRect(x + dx + s * 0.2, base - s, s * 0.3, s); ctx.fillStyle = c2; ctx.fillRect(x + dx - 3, base - s, 6, s); ctx.fillRect(x + dx - s / 2, base - s * 0.6, s, 5); });
})(1800, 730, 330);
// cemara depan kiri-kanan + daun bingkai
[[60, 900, 360], [180, 905, 290], [2330, 905, 300]].forEach(([x, b, h]) => pine(x, b, h, '#173d33', '#2f6a55', 'rgba(255,255,255,0.75)'));
[[0, 900, 380, 90, -0.5], [-30, 850, 300, 70, -0.15], [260, 900, 260, 70, -1.1]].forEach(([x, y, l, w, a], i) => leaf(x, y, l, w, a, i % 2 ? '#3e8a4a' : '#4f9e55', '#1d5228', 'rgba(220,255,220,0.3)'));
// poinsettia (bunga Natal merah)
for (let i = 0; i < 14; i++) { const x = R(330, 640), y = R(780, 890); for (let p = 0; p < 6; p++) { const a = p * 1.047 + R(-0.1, 0.1); ctx.fillStyle = p % 2 ? '#d62839' : '#ef3b4f'; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 12, y + Math.sin(a) * 12, 14, 6, a, 0, 7); ctx.fill(); } ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }
mist(880, 50, '#ffffff', 0.15, 30);
grain(0.03);

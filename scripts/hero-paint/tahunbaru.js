/* eslint-disable */
seed = 41;
// senja menuju malam: kota pinggir sungai, kembang api
sky([[0, '#0d0b2e'], [0.35, '#2a1f6b'], [0.6, '#7a3a8f'], [0.78, '#e0707a'], [0.9, '#ffb36b'], [1, '#ffd08a']]);
glow(1500, 760, 900, '#ffb36b', 0.35);
// bintang
for (let i = 0; i < 260; i++) { const y = R(0, 420), a = (1 - y / 420) * R(0.3, 1); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(R(0, W), y, R(0.6, 2), 0, 7); ctx.fill(); }
// awan senja tipis
cloud(700, 520, 520, 90, '#f6a3b5', '#5b3a8a', { base: '#4a2f7a' });
cloud(2100, 470, 600, 120, '#ffb8a8', '#5b3a8a', { base: '#4a2f7a' });
// kembang api (komposit 'lighter' biar bercahaya)
function firework(x, y, r, c1, c2, rays = 60) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glow(x, y, r * 1.6, c1, 0.28);
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + R(-0.03, 0.03), L = r * R(0.75, 1);
    const x1 = x + Math.cos(a) * L, y1 = y + Math.sin(a) * L + L * 0.08;
    const g = ctx.createLinearGradient(x, y, x1, y1); g.addColorStop(0, rgba(c1, 0)); g.addColorStop(0.5, rgba(c1, 0.6)); g.addColorStop(1, rgba(c2, 1));
    ctx.strokeStyle = g; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.15, y + Math.sin(a) * r * 0.15); ctx.quadraticCurveTo(x + Math.cos(a) * L * 0.7, y + Math.sin(a) * L * 0.7, x1, y1); ctx.stroke();
    ctx.fillStyle = rgba(c2, 1); ctx.beginPath(); ctx.arc(x1, y1, 2.8, 0, 7); ctx.fill();
    for (let k = 1; k < 4; k++) { ctx.fillStyle = rgba(c2, 0.6 / k); ctx.beginPath(); ctx.arc(x1 + Math.cos(a) * 3, y1 + k * 9, 1.6, 0, 7); ctx.fill(); }
  }
  glow(x, y, r * 0.3, '#ffffff', 0.5);
  ctx.restore();
}
firework(1500, 210, 190, '#ff6bd6', '#ffe0f6');
firework(1980, 150, 150, '#ffd84d', '#fff6c2');
firework(1170, 120, 120, '#5ad1ff', '#dff7ff', 48);
firework(2270, 330, 110, '#7bff9a', '#e6ffe9', 44);
firework(1760, 380, 90, '#ff8a4d', '#ffe2c2', 40);
// jejak roket
ctx.strokeStyle = 'rgba(255,230,180,0.5)'; ctx.lineWidth = 2; [[1300, 680, 1320, 420], [2080, 660, 2060, 480]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo(a + 10, (b + d) / 2, c, d); ctx.stroke(); });
// siluet kota berlapis dengan jendela menyala
function skyline(y0, n, hmin, hmax, col, winA, seedOff, xmin = 0) {
  for (let i = 0; i < n; i++) {
    const x = xmin + (i / n) * (W - xmin) + R(-10, 10), w = R(40, 110), h = R(hmin, hmax);
    ctx.fillStyle = col; ctx.fillRect(x, y0 - h, w, h + 200);
    if (rnd() < 0.3) { ctx.fillRect(x + w / 2 - 2, y0 - h - R(20, 60), 4, 60); }
    if (rnd() < 0.15) { ctx.beginPath(); ctx.moveTo(x, y0 - h); ctx.lineTo(x + w / 2, y0 - h - w * 0.5); ctx.lineTo(x + w, y0 - h); ctx.fill(); }
    for (let r = y0 - h + 10; r < y0 - 8; r += 16) for (let c = x + 6; c < x + w - 8; c += 13) if (rnd() < winA) { ctx.fillStyle = rnd() < 0.8 ? '#ffd27a' : '#bfe3ff'; ctx.fillRect(c, r, 6, 8); }
    ctx.fillStyle = col;
  }
}
skyline(700, 40, 60, 200, '#3a2a66', 0.15, 1, 500);
skyline(735, 36, 80, 300, '#1c1640', 0.35, 2, 650);
// sungai + pantulan
const rg = ctx.createLinearGradient(0, 735, 0, 900); rg.addColorStop(0, '#3b2a6b'); rg.addColorStop(1, '#120e2e'); ctx.fillStyle = rg; ctx.fillRect(0, 735, W, 165);
for (let i = 0; i < 700; i++) { const x = R(600, W), y = R(740, 895); const c = rnd() < 0.6 ? '#ffd27a' : (rnd() < 0.5 ? '#ff6bd6' : '#5ad1ff'); ctx.fillStyle = rgba(c, R(0.15, 0.55)); ctx.fillRect(x, y, R(8, 40), 2); }
// pantulan kembang api
ctx.save(); ctx.globalAlpha = 0.25; ctx.filter = 'blur(6px)'; glow(1500, 820, 160, '#ff6bd6', 0.6); glow(1980, 840, 120, '#ffd84d', 0.6); ctx.restore();
// jembatan berlampu
ctx.fillStyle = '#120e2e'; ctx.fillRect(600, 726, 1800, 12);
for (let k = 0; k < 24; k++) { const x = 620 + k * 75; ctx.fillRect(x, 700, 4, 30); glow(x + 2, 700, 18, '#ffd27a', 0.6); ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x + 2, 700, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#120e2e'; }
// tepi kiri: tanah & pohon siluet (area teks tetap tenang)
ctx.fillStyle = '#0d0a24'; ctx.beginPath(); ctx.moveTo(0, 700); ctx.bezierCurveTo(300, 690, 520, 720, 700, 760); ctx.lineTo(700, 900); ctx.lineTo(0, 900); ctx.fill();
palm(160, 900, 360, 40, '#0b0920', '#0b0920', '#17123a');
palm(420, 900, 280, -30, '#0b0920', '#0b0920', '#17123a');
// untai lampu & bendera kecil di depan kiri
for (let k = 0; k <= 22; k++) { const t = k / 22, lx = t * 700, ly = 610 + Math.sin(Math.PI * t) * 60; const c = ['#ff5a5a', '#ffd84d', '#5ad17a', '#5aa8ff', '#ff6bd6'][k % 5]; glow(lx, ly, 16, c, 0.6); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(lx, ly, 4, 0, 7); ctx.fill(); }
grain(0.03);

import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { WUJUD } from "./wujud.mjs";

const W = 1080, H = 1920, N = 42000;
let benih = 7;
const R = () => { benih = (benih * 1664525 + 1013904223) >>> 0; return benih / 4294967296; };
Math.random = R;
const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lp = (a, b, k) => a + (b - a) * k;
const lp3 = (a, b, k) => a.map((x, i) => lp(x, b[i], k));
const ss = (a, b, x) => { const k = jepit((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const io = (k) => { k = jepit(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const out = (k) => 1 - Math.pow(1 - jepit(k), 4);
const goyang = () => { const a = R(), b = R(); return Math.sqrt(-2 * Math.log(a + 1e-6)) * Math.cos(6.283 * b); };

const NUANSA = {
  biru: { awal: [0x02040d, 0x10286e], logo: [0x020a2c, 0x2f5fd8], alat: [0x02071c, 0x2c4fa8], akhir: [0x020b33, 0x2a57cc], lantai: 0x04102f, dingin: [0.28, 0.56, 1.8], hangat: [1.6, 1.02, 0.42] },
  ungu: { awal: [0x05020f, 0x34176e], logo: [0x10062e, 0x6a3fd6], alat: [0x0a0420, 0x4c33a6], akhir: [0x12073a, 0x5b37c9], lantai: 0x0d0630, dingin: [0.72, 0.42, 1.8], hangat: [1.7, 0.72, 0.9] },
  toska: { awal: [0x010809, 0x0b4a56], logo: [0x021a26, 0x1c8aa8], alat: [0x021018, 0x1f6c88], akhir: [0x02202e, 0x1b7fa3], lantai: 0x03202a, dingin: [0.2, 1.05, 1.45], hangat: [1.6, 1.12, 0.4] },
};

const rn = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
rn.setPixelRatio(1);
rn.setSize(W, H);
rn.toneMapping = T.ACESFilmicToneMapping;
rn.toneMappingExposure = 1.1;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(38, W / H, 0.05, 200);
{
  const e = new T.Scene();
  e.background = new T.Color(0x02040c);
  for (const [w, h, x, y, z, c, i] of [[5, 1.2, 0, 6, 1, 0xffffff, 14], [1, 8, -6, 1, 2, 0x7aa2ff, 9], [1, 8, 6, 1, 1, 0xffffff, 8], [6, 2, 0, 2, 8, 0xbfd0ff, 2.2], [8, 0.6, 0, -5, -3, 0x3355ff, 5], [2, 2, 4, 5, -5, 0xffd9a0, 8]]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    e.add(m);
  }
  sc.environment = new T.PMREMGenerator(rn).fromScene(e, 0.02).texture;
}
const bg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { c1: { value: new T.Color() }, c2: { value: new T.Color() }, p: { value: new T.Vector2(0.5, 0.5) }, r: { value: 0.8 }, t: { value: 0 }, rays: { value: 0 } },
  vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
  fragmentShader: `varying vec2 v;uniform vec3 c1,c2;uniform vec2 p;uniform float r,t,rays;void main(){vec2 d=(v-p)*vec2(1.,1.78);float l=length(d);float a=atan(d.y,d.x);float g=exp(-l*l/(r*r)*2.5);float ry=.5+.5*sin(a*9.+t*.25+sin(a*5.-t*.17)*2.);g*=1.+rays*(ry*ry-.35);gl_FragColor=vec4(mix(c1,c2,clamp(g,0.,1.)),1.);\n#include <colorspace_fragment>\n}`,
}));
bg.frustumCulled = false;
bg.renderOrder = -10;
sc.add(bg);

const persegi = (w, h, r) => {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
};
const muka = (w, h, r) => {
  const g = new T.ShapeGeometry(persegi(w, h, r), 20), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
};

const BANGUN = {
  kotak: (b) => new T.BoxGeometry(...b.ukuran),
  tabung: (b) => new T.CylinderGeometry(b.jari, b.jari2 ?? b.jari, b.tinggi, 28),
  bola: (b) => new T.SphereGeometry(b.jari, 24, 16),
  cincin: (b) => new T.TorusGeometry(b.jari, b.tebal, 14, 48),
  kapsul: (b) => new T.CapsuleGeometry(b.jari, b.tinggi, 10, 20),
  permata: (b) => new T.OctahedronGeometry(b.jari),
  datar: (b) => { const g = new T.ExtrudeGeometry(new T.Shape(b.titik.map((p) => new T.Vector2(...p))), { depth: b.tebal, bevelEnabled: false }); g.translate(0, 0, -b.tebal / 2); return g; },
};
const susunWujud = (bagian) => {
  const g = mergeGeometries(bagian.map((b) => {
    let x = BANGUN[b.jenis](b);
    if (x.index) x = x.toNonIndexed();
    for (const k of Object.keys(x.attributes)) if (!["position", "normal", "uv"].includes(k)) x.deleteAttribute(k);
    const [a, c, d] = b.putar ?? [0, 0, 0];
    x.rotateX(a); x.rotateY(c); x.rotateZ(d);
    x.translate(...(b.posisi ?? [0, 0, 0]));
    return x;
  }));
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  g.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, -(min.z + max.z) / 2);
  const skala = Math.min(3.3 / Math.hypot(max.x - min.x, (max.z - min.z) * 0.5), 2.7 / (max.y - min.y));
  g.scale(skala, skala, skala);
  return g;
};
const sebar = (geo) => {
  const s = new MeshSurfaceSampler(new T.Mesh(geo)).build(), v = new T.Vector3(), o = new Float32Array(N * 3);
  const e = new T.EdgesGeometry(geo, 25).attributes.position, panjang = [];
  let total = 0;
  for (let i = 0; i < e.count; i += 2) panjang.push(total += Math.hypot(e.getX(i) - e.getX(i + 1), e.getY(i) - e.getY(i + 1), e.getZ(i) - e.getZ(i + 1)));
  for (let i = 0; i < N; i++) {
    if (total && (i & 1) === 0) {
      const q = R() * total;
      let a = 0, b = panjang.length - 1;
      while (a < b) { const m = (a + b) >> 1; if (panjang[m] < q) a = m + 1; else b = m; }
      const j = a * 2, k = R(), w = 0.012;
      v.set(lp(e.getX(j), e.getX(j + 1), k) + (R() - 0.5) * w, lp(e.getY(j), e.getY(j + 1), k) + (R() - 0.5) * w, lp(e.getZ(j), e.getZ(j + 1), k) + (R() - 0.5) * w);
    } else s.sample(v);
    o.set([v.x, v.y, v.z], i * 3);
  }
  return o;
};
const sebarTulisan = (baris) => {
  const c = document.createElement("canvas");
  c.width = c.height = 1000;
  const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
  let besar = Math.min(baris.length === 1 ? 300 : 205, 860 / baris.length);
  x.font = `700 ${besar}px PJ`;
  besar *= Math.min(1, 960 / Math.max(...baris.map((b) => x.measureText(b).width)));
  x.font = `700 ${besar}px PJ`;
  const jarak = besar * 1.2, awal = 500 - (jarak * (baris.length - 1)) / 2;
  baris.forEach((s, i) => x.fillText(s, 500, awal + i * jarak));
  const d = x.getImageData(0, 0, 1000, 1000).data, p = [];
  for (let y = 0; y < 1000; y += 2) for (let q = 0; q < 1000; q += 2) if (d[(y * 1000 + q) * 4 + 3] > 128) p.push(q, y);
  const o = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const j = ((R() * p.length) / 2) | 0, r = Math.round((p[j * 2 + 1] - awal) / jarak);
    o.set([(p[j * 2] - 500 + R() * 2) / 330, -(p[j * 2 + 1] - 500 + R() * 2) / 330, (R() - 0.5) * 0.07 + [0.35, -0.5, 0.1, -0.25][Math.abs(r) % 4]], i * 3);
  }
  return o;
};

const rnd = new Float32Array(N * 4), G = new Float32Array(N * 3);
for (let i = 0; i < N * 4; i++) rnd[i] = R();
for (let i = 0; i < N * 3; i++) G[i] = goyang();
const pg = new T.BufferGeometry(), P = new Float32Array(N * 3), C = new Float32Array(N * 3), S = new Float32Array(N);
pg.setAttribute("position", new T.BufferAttribute(P, 3));
pg.setAttribute("c", new T.BufferAttribute(C, 3));
pg.setAttribute("s", new T.BufferAttribute(S, 1));
const pm = new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { fo: { value: 5 }, ap: { value: 6 } },
  vertexShader: "attribute vec3 c;attribute float s;varying vec3 k;varying float a;uniform float fo,ap;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=-m.z;float z=s*2800./max(d,.2)*.012;float o=abs(d-fo)/max(d,.3)*ap;float q=clamp(z+o,1.3,70.);a=pow(z/(z+o),1.6)*smoothstep(.15,.9,d);if(z<1.3)a*=z/1.3;k=c;gl_PointSize=q;gl_Position=projectionMatrix*m;}",
  fragmentShader: "varying vec3 k;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;float f=smoothstep(1.,.55,r);gl_FragColor=vec4(k*f*a,1.);}",
});
const pts = new T.Points(pg, pm);
pts.frustumCulled = false;
pts.renderOrder = 5;
sc.add(pts);

const buatKoin = () => {
  const p = [[0, 0.045], [0.4, 0.045], [0.42, 0.07], [0.47, 0.075], [0.5, 0.055], [0.5, -0.055], [0.47, -0.075], [0.42, -0.07], [0.4, -0.045], [0, -0.045]].map((a) => new T.Vector2(...a));
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, 256, 256);
  x.filter = "blur(1.5px)"; x.fillStyle = "#fff"; x.font = "800 118px PJ"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("Rp", 128, 134);
  x.strokeStyle = "#fff"; x.lineWidth = 3; x.setLineDash([4, 7]); x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();
  const f = new T.CircleGeometry(0.4, 48);
  f.rotateX(-Math.PI / 2); f.translate(0, 0.0462, 0);
  const f2 = f.clone();
  f2.rotateX(Math.PI);
  const n = 46;
  const badan = new T.InstancedMesh(new T.LatheGeometry(p, 64), new T.MeshStandardMaterial({ color: 0xffb52e, metalness: 1, roughness: 0.2, side: 2 }), n);
  const cap = new T.InstancedMesh(mergeGeometries([f, f2]), new T.MeshStandardMaterial({ color: 0xffc04a, metalness: 1, roughness: 0.24, bumpMap: new T.CanvasTexture(c), bumpScale: 7 }), n);
  badan.frustumCulled = cap.frustumCulled = false;
  sc.add(badan, cap);
  return { badan, cap, s: Array.from({ length: n }, (_, i) => ({ u: i / n + R() * 0.012, a: R() * 6.28, r: 0.7 + R() * 1.5, rx: R() * 6, ry: R() * 6, vx: 0.6 + R(), vy: 0.4 + R() * 0.8, k: 0.45 + R() * 0.4 })) };
};
const kabut = new T.FogExp2(0x030716, 0.06);

const layar = () => new T.ShaderMaterial({
  uniforms: { a: { value: null }, b: { value: null }, m: { value: 0 }, on: { value: 1 }, sh: { value: -1 }, f: { value: 1 } },
  vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `varying vec2 v;uniform sampler2D a,b;uniform float m,on,sh,f;void main(){float w=smoothstep(m*1.3-.3,m*1.3,1.-v.y*.7-v.x*.3);vec3 c=mix(texture2D(b,v).rgb,texture2D(a,v).rgb,w);float g=smoothstep(.12,0.,abs(v.x*.6+v.y*.8-sh));c=c*on+vec3(.55,.65,1.)*g*.22*on;gl_FragColor=vec4(c*f,1.);\n#include <colorspace_fragment>\n}`,
});
const papanKetik = () => {
  const c = document.createElement("canvas");
  c.width = 1650; c.height = 1100;
  const x = c.getContext("2d");
  x.fillStyle = "#aab2c2"; x.fillRect(0, 0, 1650, 1100);
  x.fillStyle = "#10131c"; x.beginPath(); x.roundRect(150, 90, 1350, 520, 16); x.fill();
  for (let r = 0; r < 6; r++) {
    const h = r ? 82 : 50, y = r ? 150 + (r - 1) * 92 : 98, lebar = r === 5 ? [1, 1, 1, 1.3, 5, 1.3, 1, 1, 1] : Array(14).fill(1);
    const u = 1334 / lebar.reduce((a, b) => a + b);
    let kiri = 158;
    for (const l of lebar) { x.fillStyle = "#252a37"; x.beginPath(); x.roundRect(kiri + 3, y + 2, u * l - 6, h - 6, 8); x.fill(); kiri += u * l; }
  }
  x.fillStyle = "#9aa3b5"; x.beginPath(); x.roundRect(520, 660, 610, 390, 22); x.fill();
  x.strokeStyle = "#8790a3"; x.lineWidth = 3; x.stroke();
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const buatLaptop = (M) => {
  const g = new T.Group(), l = new T.Group();
  const badan = new T.Mesh(new RoundedBoxGeometry(3.3, 0.09, 2.2, 5, 0.045), M.alumunium);
  badan.position.y = 0.045;
  const kb = new T.Mesh(new T.PlaneGeometry(3.3, 2.2), M.ketik);
  kb.rotation.x = -Math.PI / 2; kb.position.y = 0.0915;
  l.position.set(0, 0.09, -1.08);
  const tutup = new T.Mesh(new RoundedBoxGeometry(3.3, 2.12, 0.06, 5, 0.03), M.alumunium);
  tutup.position.set(0, 1.06, -0.03);
  const bingkai = new T.Mesh(muka(3.24, 2.06, 0.05), M.hitam);
  bingkai.position.set(0, 1.06, 0.0015);
  const s = new T.Mesh(muka(3.12, 1.95, 0.03), M.web);
  s.position.set(0, 1.075, 0.004);
  l.add(tutup, bingkai, s);
  g.add(badan, kb, l);
  g.tutup = l;
  return g;
};
const buatHP = (M) => {
  const g = new T.Group(), e = new T.ExtrudeGeometry(persegi(0.94, 2.02, 0.15), { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 5, curveSegments: 20 });
  e.translate(0, 0, -0.045);
  const z = new T.Mesh(muka(0.955, 2.035, 0.155), M.hitam), s = new T.Mesh(muka(0.9, 2, 0.13), M.hp), kamera = new T.Mesh(new T.CircleGeometry(0.018, 24), M.lubang);
  z.position.z = 0.0262; s.position.z = 0.0285; kamera.position.set(0, 0.955, 0.03);
  g.add(new T.Mesh(e, M.titanium), z, s, kamera);
  return g;
};

const kanvas = document.createElement("canvas");
kanvas.width = W; kanvas.height = H;
const q = kanvas.getContext("2d");
document.body.appendChild(kanvas);
const kecil = () => { const c = document.createElement("canvas"); c.width = W / 8; c.height = H / 8; return [c, c.getContext("2d")]; };
const [kc, kx] = kecil(), [kd, ky] = kecil();
const butir = document.createElement("canvas");
butir.width = butir.height = 512;
{
  const x = butir.getContext("2d"), d = x.createImageData(512, 512);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = R() * 255; d.data[i + 3] = 16; }
  x.putImageData(d, 0, 0);
}
const gambar = (u) => new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => gagal(new Error(`gambar ${u} tidak ada`)); i.src = u; });

let F, X, koin, kata, wujud, kunciKamera;
const ukurTeks = (baris, besar) => { q.font = `600 ${besar}px PJ`; return Math.min(1, 970 / Math.max(...baris.map((b) => q.measureText(b).width))); };

window.build = async (film) => {
  F = film;
  F.nada = NUANSA[film.nuansa] ?? NUANSA.biru;
  for (const b of [600, 700, 800]) await document.fonts.load(`${b} 40px PJ`);
  await document.fonts.ready;
  const s = F.scenes;
  const pertama = (...jenis) => s.find((x) => jenis.includes(x.type))?.start ?? Infinity;
  Object.assign(F, { tLogo: pertama("logo"), tAlat: pertama("laptop", "hp", "berdua"), tLaptop: pertama("laptop", "berdua"), tHp: pertama("hp", "berdua"), tHpSaja: pertama("hp"), tBerdua: pertama("berdua"), tAkhir: pertama("penutup") });
  wujud = s.filter((x) => x.type === "wujud" || x.type === "kumpul").map((x) => ({
    mulai: x.start, kumpul: x.type === "kumpul", tulisan: Boolean(x.tulisan),
    terbang: (WUJUD[x.wujud]?.gerak ?? x.gerak) === "terbang",
    titik: x.type === "kumpul" ? null : x.tulisan ? sebarTulisan(x.tulisan) : sebar(susunWujud(x.bagian ?? WUJUD[x.wujud].bagian)),
  }));
  if (s[0].type === "koin") koin = buatKoin();
  const [k, l] = await Promise.all([gambar("bahan/kata.png"), new T.TextureLoader().loadAsync("bahan/logo.png")]);
  kata = k;
  l.colorSpace = T.SRGBColorSpace;
  l.anisotropy = 8;
  const M = {
    alumunium: new T.MeshStandardMaterial({ color: 0xaab2c4, metalness: 0.95, roughness: 0.3 }), ketik: new T.MeshStandardMaterial({ map: papanKetik(), metalness: 0.55, roughness: 0.42 }),
    hitam: new T.MeshStandardMaterial({ color: 0x05060a, metalness: 0.3, roughness: 0.12 }), titanium: new T.MeshStandardMaterial({ color: 0x8d97b3, metalness: 1, roughness: 0.24 }),
    lubang: new T.MeshBasicMaterial({ color: 0 }), web: layar(), hp: layar(),
  };
  X = { M, laptop: [buatLaptop(M), buatLaptop(M)], hp: [buatHP(M), buatHP(M)], nyata: new T.Group(), cermin: new T.Group(), logo: new T.Group() };
  X.nyata.add(X.laptop[0], X.hp[0]);
  X.cermin.add(X.laptop[1], X.hp[1]);
  X.cermin.scale.y = -1;
  X.lantai = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShaderMaterial({
    transparent: true, uniforms: { c: { value: new T.Color(F.nada.lantai) } },
    vertexShader: "varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 w;uniform vec3 c;void main(){float d=length(w.xy);gl_FragColor=vec4(c*(1.+.9*exp(-d*d*.09)),.85*(1.-smoothstep(3.5,13.,d)));}",
  }));
  X.lantai.rotation.x = -Math.PI / 2;
  X.lantai.renderOrder = 1;
  const badan = new T.ExtrudeGeometry(persegi(1.84, 1.84, 0.44), { depth: 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 8, curveSegments: 24 });
  badan.translate(0, 0, -0.12);
  const wajah = new T.Mesh(muka(1.92, 1.92, 0.4), new T.MeshPhysicalMaterial({ map: l, emissiveMap: l, emissive: 0xffffff, emissiveIntensity: 0.5, metalness: 0.1, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04 }));
  wajah.position.z = 0.1712;
  X.logo.add(new T.Mesh(badan, new T.MeshPhysicalMaterial({ color: 0x0b2aa8, metalness: 0.5, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 })), wajah);
  sc.add(X.nyata, X.cermin, X.lantai, X.logo);
  X.rekam = { web: [], hp: [] };
  for (const x of s) for (const j of ["web", "hp"]) if (x.rekam?.[j]) {
    const tekstur = new T.Texture();
    tekstur.colorSpace = T.SRGBColorSpace;
    tekstur.anisotropy = 8;
    X.rekam[j].push({ ...x.rekam[j], mulai: x.start, akhir: x.start + x.dur, tekstur });
  }
  kunciKamera = [];
  let nLaptop = 0, nHp = 0;
  for (const x of s) {
    const a = x.start, b = x.start + x.dur;
    if (x.type === "laptop" && !nLaptop++) kunciKamera.push([a, [-2.6, 1.1, 6.4, 0, 0.95, 0]], [b, [1.5, 1.7, 8.3, 0, 1.05, -0.4]]);
    else if (x.type === "laptop") kunciKamera.push(...(nLaptop % 2 ? [[a + 1.6, [-1.2, 1.5, 5.4, -0.25, 1.1, -1]], [b, [0.3, 1.3, 4.6, 0, 1.12, -1.1]]] : [[a + 1.6, [0.5, 1.5, 4.6, 0.35, 1.12, -1.1]], [b, [-0.4, 1.35, 4.2, -0.1, 1.08, -1.1]]]));
    else if (x.type === "hp") kunciKamera.push(...(nHp++ % 2 ? [[a + 1.2, [0.7, 1.85, 6.1, 0.05, 1.42, 0.4]], [b, [-0.5, 1.5, 5.9, 0.02, 1.46, 0.5]]] : [[a + 1.2, [-0.5, 1.45, 7.2, 0.05, 1.15, 0]], [b, [0.9, 1.35, 6.7, 0.05, 1.27, 0]]]));
    else if (x.type === "berdua") kunciKamera.push([a + 1.3, [0.5, 1.25, 9.6, 0, 1.05, 0]], [b + 0.2, [-0.5, 1.9, 10.6, 0, 1, 0]]);
  }
  if (kunciKamera[0][0] > F.tAlat) kunciKamera.unshift([F.tAlat, [-1.8, 1.2, 8.6, 0, 1.1, 0]]);
  for (const x of s) if (x.text?.length) x.skala = ukurTeks(x.text, 84);
  return true;
};

const jalur = (ks, t) => {
  let i = 0;
  while (i < ks.length - 2 && t > ks[i + 1][0]) i++;
  const [a, b] = [ks[i], ks[i + 1]];
  return lp3(a[1], b[1], ss(0, 1, jepit((t - a[0]) / (b[0] - a[0]))));
};

const muatLayar = async (t) => {
  for (const daftar of Object.values(X.rekam)) for (const r of daftar) {
    if (t < r.mulai - 0.2) continue;
    const berikut = daftar[daftar.indexOf(r) + 1];
    if (berikut && t > berikut.mulai + 1.2) continue;
    const n = Math.round(jepit(r.lewati + (t - r.mulai - r.tunda) * 30 * r.rate, r.lewati, r.count - 1)) + 1;
    if (n === r.n) continue;
    r.n = n;
    r.tekstur.image = await gambar(`/rekam/${r.dir}/${String(n).padStart(4, "0")}.jpg`);
    r.tekstur.needsUpdate = true;
  }
};

const arus = (i, t, o) => {
  const u = (rnd[i * 4 + 2] + t * (0.035 + 0.02 * rnd[i * 4 + 3])) % 1, z = -34 + u * 46, w = z * 0.22 + t * 0.35 + (i & 1) * Math.PI, rad = 1.15 + 0.35 * Math.sin(z * 0.13), sp = 0.13 + 0.3 * Math.pow(rnd[i * 4 + 3], 3);
  o[0] = Math.cos(w) * rad + G[i * 3] * sp + Math.sin(z * 0.5 + t) * 0.12;
  o[1] = Math.sin(w) * rad * 0.8 + G[i * 3 + 1] * sp;
  o[2] = z + G[i * 3 + 2] * 0.2;
};
const letak = (w, i, t, o) => {
  if (!w) return arus(i, t, o);
  const r = rnd[i * 4 + 2], r2 = rnd[i * 4 + 3];
  if (w.kumpul) {
    const pr = jepit((t - w.mulai) / (F.tLogo - 0.05 - w.mulai)), a = r * 6.283 + t * (1.2 + 2.2 * pr) + 3 * (1 - r2);
    const rd = 3.5 * Math.sqrt(rnd[i * 4]) * Math.pow(1 - pr, 1.35) * (0.75 + 0.25 * r) + 0.03 * Math.abs(G[i * 3 + 1]);
    o[0] = Math.cos(a) * rd; o[1] = Math.sin(a) * rd * 0.9 + 0.25; o[2] = G[i * 3] * 0.35 * (1 - pr);
    return;
  }
  const x = w.titik[i * 3], y = w.titik[i * 3 + 1], z = w.titik[i * 3 + 2], dt = t - w.mulai;
  const an = w.tulisan ? Math.sin(dt * 0.35 - 0.75) * 0.4 : w.terbang ? -0.65 + dt * 0.22 : -0.55 + dt * 0.32, c = Math.cos(an), s = Math.sin(an);
  const x1 = x * c + z * s, z1 = -x * s + z * c;
  if (w.tulisan) { o[0] = x1 * 0.92; o[1] = y * 0.92 + 0.62; o[2] = z1; return; }
  const miring = w.terbang ? 0.95 + 0.08 * Math.sin(t * 1.1) : 0.28, cc = Math.cos(miring), s2 = Math.sin(miring), y2 = y * cc - z1 * s2, z2 = y * s2 + z1 * cc;
  if (w.terbang) { const b = 0.38; o[0] = (x1 * Math.cos(b) - y2 * Math.sin(b)) * 0.72 + 0.12; o[1] = (x1 * Math.sin(b) + y2 * Math.cos(b)) * 0.72 + 0.55 + 0.08 * Math.sin(t * 1.4); o[2] = z2 * 0.72; return; }
  o[0] = x1 * 0.78; o[1] = y2 * 0.78 + 0.45; o[2] = z2 * 0.78;
};

const aturPartikel = (t) => {
  const { hangat, dingin } = F.nada, putih = [1.1, 1.2, 1.5];
  if (t < F.tLogo) {
    const ke = wujud.filter((w) => t >= w.mulai).length, w = wujud[ke - 1], lalu = wujud[ke - 2], cur = [0, 0, 0], tmp = [0, 0, 0];
    const benda = w && !w.kumpul && !w.tulisan, awal = ke === 1;
    for (let i = 0; i < N; i++) {
      const r = rnd[i * 4 + 2], r2 = rnd[i * 4 + 3], b = i & 1;
      let e = 1;
      letak(w, i, t, cur);
      if (w && (e = io((t - w.mulai - r * 0.45) / (awal ? 1.6 : 1.05))) < 1) {
        letak(lalu, i, t, tmp);
        const s = Math.sin(Math.PI * e), am = awal ? 1.1 : 0.7;
        for (let j = 0; j < 3; j++) cur[j] = lp(tmp[j], cur[j], e) + G[i * 3 + j] * s * am * 0.38;
        cur[0] += Math.sin(t * 2 + r * 12 + cur[1]) * s * am * 0.35;
        cur[1] += Math.cos(t * 1.7 + r2 * 12 + cur[0]) * s * am * 0.35;
      }
      P.set(cur, i * 3);
      let c = b ? dingin : hangat;
      if (benda) c = lp3(c, lp3(c, [2, 1.9, 1.9], 0.2), 0.6 * e);
      if (w?.kumpul) c = lp3(c, putih, jepit((t - w.mulai) / 3.4) * 0.45);
      let br = !w || w.tulisan ? 0.62 : w.kumpul ? 0.6 - 0.38 * jepit((t - F.tLogo + 2.4) / 1.6) : 0.78;
      if (r2 > 0.985) br *= 3;
      br *= ss(-0.7 + r * 0.8, r * 0.8, t) * (0.75 + 0.25 * Math.sin(t * 3 + r * 40));
      C[i * 3] = c[0] * br; C[i * 3 + 1] = c[1] * br; C[i * 3 + 2] = c[2] * br;
      S[i] = (r2 > 0.985 ? 1.8 : w?.kumpul ? 0.62 : w ? 0.74 : 0.62) * (w ? 1 : 1.25);
    }
  } else {
    const ledak = t < F.tAlat, akhir = t >= F.tAkhir, dt = t - F.tLogo, batas = ledak ? 16000 : 3200;
    for (let i = 0; i < N; i++) {
      const r = rnd[i * 4 + 2], r2 = rnd[i * 4 + 3];
      if (i >= batas) { S[i] = C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = 0; P[i * 3 + 2] = -900; continue; }
      let br, c;
      if (ledak) {
        const l = Math.hypot(G[i * 3], G[i * 3 + 1], G[i * 3 + 2]) + 0.01, sp = (1.2 + 7 * r2 * r2) * (1 - Math.exp(-dt * 1.7));
        for (let j = 0; j < 3; j++) P[i * 3 + j] = (G[i * 3 + j] / l) * sp;
        P[i * 3 + 1] += 0.25 - dt * dt * 0.06;
        br = 0.5 * Math.exp(-dt * 0.75) * (0.4 + 0.6 * Math.sin(t * 5 + r * 50) ** 2);
        c = i & 1 ? lp3(dingin, [0.92, 1.14, 2], 0.5) : hangat;
        S[i] = 0.6;
      } else {
        P[i * 3] = (r - 0.5) * 11 + Math.sin(t * 0.3 + r2 * 9) * 0.3;
        P[i * 3 + 1] = ((r2 * 7 + t * (0.12 + 0.2 * rnd[i * 4])) % 7) - (akhir ? 3.4 : 0);
        P[i * 3 + 2] = -6 + rnd[i * 4 + 1] * 9;
        br = 0.3 * (0.4 + 0.6 * Math.sin(t * 1.5 + r * 50) ** 2) * (akhir ? 1 : 0.7);
        c = i % 3 ? dingin : hangat;
        S[i] = 0.55;
      }
      for (let j = 0; j < 3; j++) C[i * 3 + j] = c[j] * br;
    }
  }
  for (const k of ["position", "c", "s"]) pg.attributes[k].needsUpdate = true;
};

const dm = new T.Object3D();
const aturKoin = (t, tk) => {
  if (!koin) return;
  const ada = t < tk + 1.2;
  koin.badan.visible = koin.cap.visible = ada;
  if (!ada) return;
  koin.s.forEach((s, i) => {
    const uu = (s.u + t * 0.05) % 1, z = -26 + uu * 36, w = z * 0.22 + t * 0.35 + (i & 1) * Math.PI, hilang = tk - 0.1 + rnd[i] * 0.5;
    const kx = Math.cos(w) * 1.15 + Math.cos(s.a) * s.r * 0.75, ky = Math.sin(w) * 0.95 + Math.sin(s.a) * s.r * 0.7;
    const jarak = Math.hypot(kx, ky) + 1e-3, sisih = Math.max(1, (2.1 * ss(-1, 5, z)) / jarak);
    dm.position.set(kx * sisih, ky * sisih, z);
    dm.rotation.set(s.rx + t * s.vx, s.ry + t * s.vy, 0);
    dm.scale.setScalar(s.k * ss(-1.4, 0.5, t) * (1 - ss(hilang, hilang + 0.8, t)) * ss(-26, -16, z) + 1e-4);
    dm.updateMatrix();
    koin.badan.setMatrixAt(i, dm.matrix);
    koin.cap.setMatrixAt(i, dm.matrix);
  });
  koin.badan.instanceMatrix.needsUpdate = koin.cap.instanceMatrix.needsUpdate = true;
  sc.fog = kabut;
};

const aturKamera = (t, tk) => {
  let c, l;
  const awal = (x) => [Math.sin(x * 0.3) * 0.5, 0.1 + Math.cos(x * 0.25) * 0.3, lp(9.5, 6.6, ss(0, Math.max(tk, 0.1), x))];
  if (t < tk) { c = awal(t); l = [0, 0.05, -4]; cam.up.set(Math.sin(t * 0.22) * 0.25, 1, 0); }
  else if (t < F.tLogo) {
    const k = ss(tk, tk + 1.6, t);
    c = lp3(awal(tk), [0, 0.15, lp(8.6, 8, ss(tk + 5, F.tLogo - 4, t))], k);
    c[2] -= ss(F.tLogo - 3.4, F.tLogo, t) * 2;
    l = [0, lp(0.05, 0.1, k), lp(-4, 0, k)];
    cam.up.set(Math.sin(tk * 0.22) * 0.25 * (1 - k), 1, 0);
  } else {
    cam.up.set(0, 1, 0);
    if (t < F.tAlat) { c = [0, 0.05, lp(7.2, 8.2, out((t - F.tLogo) / 3))]; l = [0, 0.05, 0]; }
    else if (t < F.tAkhir) { const z = jalur(kunciKamera, t); c = z.slice(0, 3); l = z.slice(3); }
    else { c = [0, 0, 7]; l = [0, 0, 0]; }
  }
  const lewat = t - F.tLogo;
  if (lewat > 0 && lewat < 0.7) { const a = 0.12 * Math.exp(-lewat * 7); c[0] += Math.sin(t * 90) * a; c[1] += Math.cos(t * 77) * a; }
  cam.position.set(...c);
  cam.lookAt(...l);
  cam.updateProjectionMatrix();
  pm.uniforms.fo.value = t < tk ? 6.5 : Math.hypot(c[0] - l[0], c[1] - l[1], c[2] - l[2]);
  pm.uniforms.ap.value = t < tk ? 20 : t < F.tLogo ? 20 + 20 * (1 - ss(tk, tk + 1.6, t)) : t < F.tAlat ? 14 : 26;
};

const isiLayar = (bahan, daftar, t) => {
  const i = Math.max(0, daftar.filter((r) => t >= r.mulai).length - 1), kini = daftar[i];
  if (!kini) return;
  const u = bahan.uniforms;
  u.b.value = kini.tekstur;
  u.a.value = (daftar[i - 1] ?? kini).tekstur;
  u.m.value = i ? ss(kini.mulai + 0.1, kini.mulai + 1, t) : 1;
  u.sh.value = lp(-0.3, 1.7, jepit((t - kini.mulai - 1.2) / 1.3));
};
const aturAlat = (t) => {
  const ada = t >= F.tAlat && t < F.tAkhir;
  X.nyata.visible = X.cermin.visible = X.lantai.visible = ada;
  if (!ada) return;
  const sg = F.tHpSaja === Infinity ? 0 : ss(F.tHpSaja, F.tHpSaja + 1.4, t), hr = F.tBerdua === Infinity ? 0 : ss(F.tBerdua, F.tBerdua + 1.4, t);
  const buka = io((t - F.tLaptop) / 1.7), masuk = out((t - F.tHp + 0.1) / 1.5), susul = F.tLaptop > F.tAlat ? (1 - buka) * -5 : 0;
  const adaHp = t > F.tHp - 0.1, adaLaptop = t >= F.tLaptop, ayun = 0.04 + 0.3 * Math.cos((2 * Math.PI * Math.max(0, t - F.tHp - 1.4)) / 9);
  for (const L of X.laptop) {
    L.visible = adaLaptop;
    L.tutup.rotation.x = lp(1.5, -0.24, buka);
    L.position.set(lp(lp(0, -0.35, sg), -0.12, hr) + susul, 0, lp(lp(0, -2.3, sg), -0.7, hr));
    L.rotation.y = lp(lp(0.06, 0.32, sg), 0.16, hr);
  }
  for (const B of X.hp) {
    B.visible = adaHp;
    B.position.set(lp(lp(1.9, 0.02, masuk), 0.95, hr), lp(lp(0.4, 1.2, masuk), 1.03, hr) + Math.sin(t * 1.3) * 0.035 * (1 - hr), lp(lp(3.6, 1.6, masuk), 1.35, hr));
    B.rotation.set(lp(-0.06, -0.05, hr), lp(lp(-2.4, ayun, masuk), -0.3, hr), lp(lp(0.5, 0, masuk), 0, hr));
  }
  isiLayar(X.M.web, X.rekam.web, t);
  isiLayar(X.M.hp, X.rekam.hp, t);
  X.M.web.uniforms.on.value = ss(F.tLaptop + 0.9, F.tLaptop + 1.5, t);
  X.M.web.uniforms.f.value = 0.96 - 0.55 * sg + 0.5 * hr * sg;
  X.M.hp.uniforms.f.value = 0.97;
};
const aturLogo = (t) => {
  X.logo.visible = t >= F.tLogo && t < F.tAlat + 0.15;
  if (!X.logo.visible) return;
  const e = out((t - F.tLogo) / 1.6), x = io((t - F.tAlat + 0.55) / 0.7);
  X.logo.position.set(0, 0.35 + x * 3.6, -x * 3);
  X.logo.scale.setScalar((0.35 + 0.65 * e) * (1 - 0.4 * x));
  X.logo.rotation.set(lp(-0.5, 0, e) + Math.sin(t * 0.9) * 0.05, lp(-2.6, -0.32, e) + (t - F.tLogo) * 0.13, lp(0.3, 0, e));
};

const muncul = (e, a, jarak, isi) => {
  if (e <= 0 || a <= 0) return;
  q.save();
  q.globalAlpha = Math.min(1, e * 1.2) * a;
  if (e < 0.97) q.filter = `blur(${((1 - e) * 12).toFixed(1)}px)`;
  isi((1 - e) * jarak);
  q.restore();
};
const tulisScene = (t) => {
  q.textBaseline = "alphabetic";
  for (const x of F.scenes) {
    if (!x.text?.length || x.type === "penutup" || t < x.start || t > x.start + x.dur + 0.3) continue;
    const atas = t >= F.tAlat, fs = 84 * x.skala, y0 = atas ? 330 : 1390 - (x.text.length - 1) * 40, tutup = x.start + x.dur - 0.35;
    x.text.forEach((ln, j) => {
      const w = ln.split(" ");
      q.font = `600 ${fs}px PJ`;
      const sp = q.measureText(" ").width, ws = w.map((k) => q.measureText(k).width);
      let kiri = W / 2 - (ws.reduce((a, b) => a + b, 0) + sp * (w.length - 1)) / 2;
      w.forEach((k, i) => {
        const xx = kiri;
        muncul(out((t - x.waktu[j] - i * 0.13) / 0.7), 1 - ss(tutup, tutup + 0.35, t), 34, (dy) => {
          q.shadowColor = "rgba(2,6,24,.75)"; q.shadowBlur = 26; q.fillStyle = "#fff"; q.textAlign = "left";
          q.fillText(k, xx, y0 + j * fs * 1.2 + dy);
        });
        kiri += ws[i] + sp;
      });
    });
  }
};
const tulisPenutup = (t) => {
  const x = F.scenes.at(-1), s = t - F.tAkhir, w = lp(640, 700, jepit(s / 9)), tinggi = (w * kata.height) / kata.width;
  muncul(out((s - 0.1) / 1), 1, 30, (dy) => q.drawImage(kata, W / 2 - w / 2, 790 - tinggi / 2 + dy, w, tinggi));
  q.textAlign = "center";
  const baris = (isi, y, besar, tebal, mulai, warna = "#fff") => muncul(out((t - mulai) / 0.9), 1, 30, (dy) => { q.fillStyle = warna; q.font = `${tebal} ${besar}px PJ`; q.fillText(isi, W / 2, y + dy); });
  const fs = 96 * x.skala;
  x.text.forEach((ln, j) => baris(ln, 1010 + j * fs * 1.2, fs, 600, x.waktu[j]));
  muncul(out((t - x.waktuAlamat) / 0.8), 1, 30, (dy) => {
    q.fillStyle = "#fff"; q.beginPath(); q.roundRect(W / 2 - 255, 1240 + dy, 510, 108, 54); q.fill();
    q.fillStyle = "#0b2aa8"; q.font = "700 52px PJ"; q.fillText("leosiqra.com", W / 2, 1312 + dy);
  });
  baris("Website dan aplikasi Android", 1425, 36, 500, x.waktuAlamat + 0.6, "rgba(255,255,255,.88)");
  baris("Aplikasi pencatat keuangan, bukan bank. Data di layar adalah contoh.", 1500, 25, 500, x.waktuAlamat + 0.9, "rgba(255,255,255,.6)");
};

window.render = async (t) => {
  await muatLayar(t);
  const u = bg.material.uniforms, awal = t < F.tLogo, alat = t >= F.tAlat && t < F.tAkhir, akhir = t >= F.tAkhir;
  const tk = wujud[0].mulai;
  const latar = (c, k, y, r, rays) => { u.c1.value.set(c[0]); u.c2.value.set(c[1]).multiplyScalar(k); u.p.value.set(0.5, y); u.r.value = r; u.rays.value = rays; };
  let bloom = 0.55;
  sc.fog = null;
  u.t.value = t;
  if (awal) latar(F.nada.awal, ss(-1.6, 1, t) * (0.5 + 0.12 * Math.sin(t * 0.6)) + ss(F.tLogo - 3, F.tLogo, t) * 0.8, 0.54, 0.75, 0);
  else if (alat) { latar(F.nada.alat, 0.6, 0.62, 0.8, 0.25); bloom = 0.13; }
  else if (akhir) { latar(F.nada.akhir, 0.75, 0.6, 1.05, 0.4); bloom = 0.4; }
  else latar(F.nada.logo, 0.8, 0.56, 0.95, 0.55);
  aturPartikel(t);
  aturKoin(t, tk);
  aturKamera(t, tk);
  aturLogo(t);
  aturAlat(t);
  rn.render(sc, cam);

  const cv = rn.domElement;
  q.globalCompositeOperation = "source-over"; q.globalAlpha = 1; q.filter = "none";
  q.drawImage(cv, 0, 0);
  kx.globalCompositeOperation = "source-over"; kx.drawImage(cv, 0, 0, W / 8, H / 8);
  kx.globalCompositeOperation = "multiply"; kx.drawImage(kc, 0, 0);
  ky.clearRect(0, 0, W, H);
  ky.globalCompositeOperation = "source-over"; ky.filter = "blur(4px)"; ky.drawImage(kc, 0, 0);
  ky.globalCompositeOperation = "lighter"; ky.filter = "blur(14px)"; ky.drawImage(kc, 0, 0);
  q.imageSmoothingQuality = "high"; q.globalCompositeOperation = "lighter"; q.globalAlpha = bloom; q.drawImage(kd, 0, 0, W, H);
  q.globalAlpha = 1; q.globalCompositeOperation = "source-over";
  if (alat || awal) {
    const g = q.createLinearGradient(0, alat ? 120 : 1150, 0, alat ? 560 : 1560);
    if (alat) { g.addColorStop(0, "rgba(2,6,24,.55)"); g.addColorStop(1, "rgba(2,6,24,0)"); } else { g.addColorStop(0, "rgba(1,3,10,0)"); g.addColorStop(0.6, "rgba(1,3,10,.55)"); g.addColorStop(1, "rgba(1,3,10,.75)"); }
    q.fillStyle = g;
    q.fillRect(0, alat ? 0 : 1150, W, alat ? 560 : H - 1150);
  }
  tulisScene(t);
  if (akhir) tulisPenutup(t);
  const kilat = Math.max(t >= F.tLogo ? Math.exp(-(t - F.tLogo) * 5) : ss(F.tLogo - 0.25, F.tLogo, t) * 0.95, akhir ? 0.75 * Math.exp(-(t - F.tAkhir) * 4) : ss(F.tAkhir - 0.25, F.tAkhir, t) * 0.75);
  if (kilat > 0.004) { q.globalCompositeOperation = "screen"; q.fillStyle = `rgba(205,222,255,${Math.min(1, kilat)})`; q.fillRect(0, 0, W, H); }
  const f = Math.floor(t * 30), gx = (f * 197) % 512, gy = (f * 311) % 512;
  q.globalCompositeOperation = "overlay";
  for (let y = -gy; y < H; y += 512) for (let x = -gx; x < W; x += 512) q.drawImage(butir, x, y);
  q.globalCompositeOperation = "source-over";
  const gelap = ss(F.total - 0.7, F.total, t);
  if (gelap > 0) { q.fillStyle = `rgba(0,0,0,${gelap})`; q.fillRect(0, 0, W, H); }
  return kanvas.toDataURL("image/jpeg", 0.95);
};

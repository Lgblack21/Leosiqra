export const KEPALA_GLSL = `precision highp float;
uniform vec2 ukuran; uniform float waktu; uniform float adegan; uniform float irama; uniform float terang;
uniform vec3 A; uniform vec3 B; uniform vec3 C; uniform vec3 D;
#define PI 3.14159265
float acak(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float derau(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(acak(i), acak(i + vec2(1,0)), f.x), mix(acak(i + vec2(0,1)), acak(i + vec2(1,1)), f.x), f.y); }
float awan(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * derau(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
mat2 putar(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
`;

export const EKOR_GLSL = `
void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * ukuran) / ukuran.x;
  vec3 c = clamp(latar(p, waktu), 0.0, 1.0);
  vec3 dasar = mix(B, A, smoothstep(-0.7, 0.7, p.y));
  float judul = smoothstep(0.22, 0.42, p.y);
  c = mix(c, dasar, 0.1 + 0.42 * judul);
  c *= 1.0 - (terang > 0.5 ? 0.05 : 0.28) * dot(p * 0.9, p * 0.9);
  c += (acak(gl_FragCoord.xy + fract(waktu) * 71.0) - 0.5) * 0.028;
  gl_FragColor = vec4(c, 1.0);
}`;

export const LATAR = {
  sutra: `float lipat(vec2 p, float t){ p *= putar(-0.5); p.y += adegan * 0.25;
  for (int i = 1; i < 5; i++) { float k = float(i); p.x += 0.34 / k * sin(k * 2.3 * p.y + t * 0.32 + k); p.y += 0.26 / k * cos(k * 1.9 * p.x - t * 0.24 + k * 2.0); }
  return sin(p.x * 5.0 + p.y * 2.6); }
  vec3 latar(vec2 p, float t){
  float e = 0.012, f = lipat(p, t);
  vec3 n = normalize(vec3(f - lipat(p + vec2(e, 0), t), f - lipat(p + vec2(0, e), t), 0.075));
  float sinar = max(dot(n, normalize(vec3(-0.5, 0.65, 0.6))), 0.0), kilap = pow(max(dot(n, normalize(vec3(-0.35, 0.5, 0.85))), 0.0), 16.0);
  vec3 c = mix(mix(A, B, terang > 0.5 ? 0.9 : 0.2), mix(B, C, terang > 0.5 ? 0.0 : 0.3), sinar);
  if (terang > 0.5) c = mix(mix(B, C, 0.42), A, smoothstep(0.0, 0.8, sinar));
  c = mix(c, mix(C, D, 0.25), kilap * (terang > 0.5 ? 0.12 : 0.42));
  return c; }`,

  pita: `vec3 latar(vec2 p, float t){
  vec3 c = mix(B, A, smoothstep(-0.9, 0.6, p.y)); p *= putar(0.42);
  for (int i = 0; i < 6; i++) { float k = float(i);
    float x = p.x * (1.5 + k * 0.16) + k * 1.3 + t * (0.16 + k * 0.02) + adegan * 0.7;
    float y = 0.62 - k * 0.26 + 0.17 * sin(x * 2.1) + 0.05 * sin(x * 4.7 + k);
    float l = 0.075 + 0.065 * sin(x * 1.6 + k * 2.0), d = (p.y - y) / max(abs(l), 0.004);
    float muka = step(0.0, l);
    c *= 1.0 - (terang > 0.5 ? 0.16 : 0.42) * smoothstep(1.7, 0.9, abs(d + 0.35));
    vec3 w = i == 1 || i == 4 ? mix(D, B, 0.12) : mix(C, B, 0.25 + 0.1 * k);
    vec3 v = mix(w * (muka > 0.5 ? 0.62 : 0.42), w, smoothstep(-1.0, 0.7, d));
    v += 0.22 * smoothstep(0.35, 0.0, abs(d - 0.55)) * (0.5 + 0.5 * sin(x * 3.0));
    float tepi = 0.0022 / max(abs(l), 0.004);
    c = mix(c, v, smoothstep(1.0 + tepi, 1.0 - tepi, abs(d))); }
  return c; }`,

  lorong: `vec3 latar(vec2 p, float t){
  p += 0.1 * vec2(sin(t * 0.5), cos(t * 0.4)); p *= putar(0.2 * sin(t * 0.25) + adegan * 0.5);
  vec2 a = abs(p) * vec2(1.35, 0.8); float r = pow(pow(a.x, 5.0) + pow(a.y, 5.0), 0.2) + 1e-3;
  float z = log(r) * 2.6 - t * 0.55 - adegan * 1.5, id = floor(z), g = fract(z);
  float dalam = smoothstep(0.015, 0.7, r);
  vec3 c = mix(mix(B, C, 0.4), mix(A, B, 0.35), dalam);
  vec3 bidang = mix(mix(A, B, 0.15 + 0.75 * acak(vec2(id, 7.0))), C, 0.14 * acak(vec2(id, 2.0)));
  c = mix(c, bidang * (0.72 + 0.4 * g), 0.85);
  vec3 w = mix(C, D, step(0.5, fract(id * 0.5)));
  float lampu = smoothstep(0.075, 0.02, abs(g - 0.9));
  c = mix(c, w, lampu * 0.92);
  c += (terang > 0.5 ? 0.0 : 1.0) * w * exp(-abs(g - 0.9) * 8.0) * (0.24 + 0.14 * irama);
  return mix(c, mix(C, D, 0.5), smoothstep(0.05, 0.0, r)); }`,

  samudra: `vec3 latar(vec2 p, float t){
  vec3 c = mix(B, A, smoothstep(-0.75, 0.45, p.y));
  c += C * 0.16 * exp(-abs(p.y - 0.12) * 7.0);
  for (int i = 0; i < 34; i++) {
    float z = 1.0 + float(i) * 0.16 - fract(t * 0.6) * 0.16, baris = float(i) + floor(t * 0.6);
    float x = p.x * z * 11.0 + adegan * 2.0, kol = floor(x);
    float h = 0.16 * sin(kol * 0.42 + t * 1.1) + 0.14 * cos(baris * 0.45 + kol * 0.2);
    float y = 0.2 - (0.85 - h) / z;
    vec2 d = vec2((fract(x) - 0.5) / (z * 11.0), p.y - y);
    float r = 0.021 / z;
    float v = smoothstep(r, r * 0.35, length(d)) * smoothstep(6.2, 1.6, z);
    c = mix(c, mix(C, D, smoothstep(-0.05, 0.28, h)), v * 0.9);
  } return c; }`,

  gunung: `vec3 latar(vec2 p, float t){
  vec3 c = mix(mix(B, C, 0.35), A, smoothstep(-0.25, 0.85, p.y));
  vec2 m = p - vec2(0.17 + 0.02 * sin(t * 0.2), 0.13 + 0.03 * sin(t * 0.3));
  c = mix(c, mix(D, C, 0.25), smoothstep(0.172, 0.166, length(m))); c += D * 0.16 * exp(-length(m) * 4.5);
  for (int i = 0; i < 6; i++) { float k = float(i);
    float x = p.x * (1.5 + k * 0.32) + k * 7.3 + (t * 0.045 + adegan * 0.3) * (0.35 + k * 0.4);
    float h = 0.12 - k * 0.165 + 0.34 * (awan(vec2(x, k * 3.1)) - 0.42);
    vec3 w = mix(mix(B, C, 0.42), A * (terang > 0.5 ? 0.92 : 0.55), k / 5.0);
    float dalam = clamp((h - p.y) * 2.4, 0.0, 1.0);
    w = mix(w, mix(w, C, 0.3), dalam * 0.55);
    c = mix(c, w, smoothstep(-0.0025, 0.0025, h - p.y)); }
  return c; }`,

  kota: `vec3 latar(vec2 p, float t){
  vec3 c = mix(mix(B, D, 0.18), A, smoothstep(-0.35, 0.8, p.y));
  c += D * 0.14 * exp(-length(p - vec2(-0.2, 0.33)) * 3.6);
  c = mix(c, mix(D, vec3(1), 0.45), smoothstep(0.107, 0.1, length(p - vec2(-0.2, 0.33))));
  for (int i = 0; i < 4; i++) { float k = float(i), s = 9.0 - k * 1.7;
    float x = p.x * s + (t * 0.1 + adegan * 0.6) * (0.4 + k * 0.5) + k * 31.0, id = floor(x), f = fract(x);
    float h = 0.1 - k * 0.2 + 0.34 * acak(vec2(id, k + 1.0));
    float badan = smoothstep(-0.0015, 0.0015, h - p.y);
    vec3 w = mix(mix(B, C, 0.3), A * (terang > 0.5 ? 0.9 : 0.5), (k + 0.6) / 3.6);
    vec2 j = vec2(f * 4.6, (h - p.y) * s * 5.2), jd = floor(j), jf = fract(j);
    float kaca = step(0.25, jf.x) * step(jf.x, 0.75) * step(0.25, jf.y) * step(jf.y, 0.72) * step(0.35, j.y);
    float nyala = step(0.68, acak(jd + id * 7.0 + k * 13.0 + floor(t * 0.35 + acak(jd + id) * 6.0) * 0.17));
    w = mix(w, mix(D, C, acak(jd.yx + id) * 0.6), kaca * nyala * (0.42 - 0.03 * k));
    c = mix(c, w, badan); c = mix(c, mix(B, C, 0.3), 0.12 * smoothstep(0.1, -0.5, p.y)); }
  return c; }`,

  kertas: `vec3 latar(vec2 p, float t){
  vec3 c = mix(C, D, 0.35); p *= putar(0.32);
  for (int i = 0; i < 7; i++) { float k = float(i);
    float y = 0.86 - k * 0.27 + 0.1 * sin(p.x * (3.4 + k * 0.35) + k * 1.9 + t * (0.32 + k * 0.05) + adegan * 1.4) + 0.04 * sin(p.x * 8.0 - t * 0.5 + k);
    float d = y - p.y;
    c *= 1.0 - (terang > 0.5 ? 0.2 : 0.45) * exp(-max(-d, 0.0) * 17.0) * step(d, 0.0);
    vec3 w = mix(mix(B, C, 0.42 - k * 0.06), A, k / 7.5);
    if (i == 2) w = mix(w, D, 0.6);
    w += 0.05 * smoothstep(0.02, 0.0, d);
    c = mix(c, w, smoothstep(-0.0016, 0.0016, d)); }
  return c; }`,

  kaca: `vec3 latar(vec2 p, float t){
  float s = 15.0, f = fract(p.x * s) - 0.5; vec2 q = p; q.x += f * 0.13; q.y += 0.02 * f;
  vec3 c = mix(B, A, smoothstep(-0.8, 0.8, q.y));
  for (int i = 0; i < 4; i++) { float k = float(i);
    vec2 o = vec2(0.42 * sin(t * (0.28 + k * 0.06) + k * 2.2 + adegan), 0.62 * cos(t * (0.22 + k * 0.05) + k * 1.6 + adegan * 0.6));
    vec3 w = i == 0 ? D : i == 1 ? C : i == 2 ? mix(B, C, 0.5) : mix(D, C, 0.5);
    c = mix(c, w, 0.72 * smoothstep(0.46, 0.0, length((q - o) * vec2(1.0, 0.72)))); }
  c += (terang > 0.5 ? 0.09 : 0.15) * smoothstep(0.36, 0.5, f); c -= 0.10 * smoothstep(-0.3, -0.5, f);
  return c; }`,

  cahaya: `vec3 latar(vec2 p, float t){
  vec3 c = mix(B, A, smoothstep(-0.9, 0.55, p.y));
  vec2 q = p - vec2(-0.55 + 0.06 * sin(t * 0.2), 1.0); float a = atan(q.x, -q.y), r = length(q);
  float s = derau(vec2(a * 9.0 + t * 0.12, 1.0)) * 0.6 + derau(vec2(a * 23.0 - t * 0.2 + adegan * 2.0, 4.0)) * 0.4;
  s = pow(smoothstep(0.28, 0.95, s), 1.4) * exp(-r * 0.62) * 1.6;
  c = mix(c, mix(C, D, 0.4), clamp(s * 0.75, 0.0, 0.8));
  for (int i = 0; i < 26; i++) { float k = float(i);
    vec2 o = vec2(fract(acak(vec2(k, 1.0)) + t * 0.012 * (1.0 + acak(vec2(k, 5.0)))) - 0.5, fract(acak(vec2(k, 2.0)) + t * 0.03) * 1.8 - 0.9) * 1.06;
    float b = 0.003 + 0.004 * acak(vec2(k, 3.0));
    c = mix(c, mix(D, vec3(1), 0.3), (0.2 + 0.25 * s) * smoothstep(b, b * 0.72, length(p - o)) * (0.6 + 0.4 * sin(t * 1.3 + k))); }
  return c; }`,

  balok: `vec3 latar(vec2 p, float t){
  p = p * 5.2 + vec2(t * 0.1, adegan * 0.9 + t * 0.07);
  vec2 s = vec2(1.7320508, 3.0), h = s * 0.5;
  vec2 a = mod(p, s) - h, b = mod(p - h, s) - h; vec2 g = dot(a, a) < dot(b, b) ? a : b; vec2 id = floor((p - g) / h + 0.5);
  float u = atan(g.x, g.y);
  float sisi = u > -PI / 3.0 && u <= PI / 3.0 ? 1.0 : (u > PI / 3.0 ? 0.35 : 0.62);
  float w = 0.5 + 0.5 * sin(id.x * 0.6 + id.y * 0.63 - t * 1.05);
  vec3 c = mix(mix(A, B, 0.3), mix(B, C, 0.55), w) * (terang > 0.5 ? 0.84 + 0.18 * sisi : 0.42 + 0.72 * sisi);
  float pilih = step(0.9, acak(id + 0.5));
  c = mix(c, D * (0.5 + 0.5 * sisi), pilih * (0.35 + 0.4 * w));
  float tepi = max(abs(g.x) / 0.866, abs(g.x) * 0.57735 + abs(g.y));
  return c + 0.05 * smoothstep(0.95, 1.0, tepi); }`,
};

export const glslLatar = (nama, isi) => `${KEPALA_GLSL}\n${isi || LATAR[nama]}\n${EKOR_GLSL}`;

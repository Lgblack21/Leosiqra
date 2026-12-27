// Gambar promo harian (1080x1350, feed IG) → channel Discord #gambar-promo
// (+ Telegram selama masih aktif). Dipakai Sesi 3 routine Tim Konten.
//
//   node gambar.mjs state/gambar.json            # bikin + kirim
//   node gambar.mjs state/gambar.json --no-send  # bikin saja → state/gambar-promo.png
//   PROMO_FOTO_FILE=foto.jpg node gambar.mjs …    # pakai foto sendiri, tanpa AI
//
// Spesifikasi (ditulis Sesi 2 di draft `gambar`):
//   { "kicker": "Catat uang tanpa ribet", "headline": "Catat jajan sambil", "highlight": "nunggu kopi.",
//     "sub": "Ketik “kopi susu 25rb”, tersimpan.", "fitur": ["scan", "voice", "ai"],
//     "foto": "young Indonesian woman at a café counter checking her phone, smiling",
//     "caption": "Caption untuk dikirim bersama gambar" }
//
// Foto orang dibuat AI (OpenRouter, key OPENAI_API_KEY sk-or-…) TANPA tulisan/logo;
// semua teks + logo asli dipasang di sini supaya tidak ada salah ketik / logo palsu.
// Foto gagal (saldo OpenRouter < $1, model menolak, dll.) → ilustrasi vektor
// (gambar-orang.svg). Klaim hanya dari content.mjs — chip fitur diambil dari FEATURES.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FEATURES, HANDLES } from "./content.mjs";
import { promoFetch } from "./api.mjs";
import { launchChromium } from "./browser.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const STATE = path.join(DIR, "state");
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);

const CHIP = {
  quick: ["⚡", "ketik “kopi 25rb”, beres"],
  scan: ["🧾", "AI baca total & kategori"],
  voice: ["🎙️", "“beli bensin 50 ribu”"],
  ai: ["🤖", "“aku boros di mana?”"],
  savings: ["🎯", "pantau progres target"],
  budget: ["📊", "batas belanja per kategori"],
  debt: ["🤝", "hutang & cicilan tercatat"],
  level: ["🎮", "naik Level 1–10 lewat challenge"],
  stats: ["📈", "grafik + rekap tahunan"],
  market: ["💹", "harga live saham & emas"],
  recurring: ["🔁", "tagihan bulanan tercatat otomatis"],
  tax: ["🧮", "bantu siapkan data SPT"],
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export const loadSpec = (file) => {
  const spec = JSON.parse(fs.readFileSync(file, "utf8"));
  const errors = [];
  if (!spec.headline || String(spec.headline).length > 40) errors.push("headline wajib, ≤ 40 huruf");
  if (spec.highlight && String(spec.highlight).length > 30) errors.push("highlight ≤ 30 huruf");
  if (spec.sub && String(spec.sub).length > 110) errors.push("sub ≤ 110 huruf");
  const ids = Array.isArray(spec.fitur) ? spec.fitur : [];
  const bad = ids.filter((id) => !FEATURES.some((f) => f.id === id));
  if (bad.length) errors.push(`fitur tidak ada di content.mjs: ${bad.join(", ")}`);
  if (ids.length < 1 || ids.length > 3) errors.push("fitur 1–3 id dari FEATURES");
  if (errors.length) throw new Error(`spesifikasi gambar tidak valid: ${errors.join("; ")}`);
  return spec;
};

// Foto orang tanpa tulisan. null kalau gagal (pemanggil jatuh ke ilustrasi).
async function aiPhoto(scene) {
  const key = process.env.OPENAI_API_KEY || "";
  if (!key.startsWith("sk-or-")) return { error: "OPENAI_API_KEY bukan key OpenRouter (sk-or-…)" };
  const model = process.env.PROMO_IMAGE_MODEL || "google/gemini-2.5-flash-image";
  const prompt =
    `Photorealistic commercial advertising photo, vertical 4:5. ${scene}. ` +
    "Indonesian people, natural skin tones, modern and bright setting, soft natural light, shallow depth of field, high detail. " +
    "Keep the subject in the upper 60% of the frame; the bottom 40% should be calm and low-detail (blurred table or background) so text can be placed there. " +
    "If a phone screen is visible it must be plain and blank. Absolutely no text, letters, numbers, logos, watermarks or brand marks anywhere.";
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], modalities: ["image", "text"], image_config: { aspect_ratio: "4:5" } }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: `OpenRouter ${res.status}: ${String(data?.error?.message ?? "").slice(0, 160)}` };
    const url = data?.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? "";
    const m = /^data:image\/(png|jpe?g|webp);base64,(.+)$/s.exec(url);
    if (!m) return { error: "model tidak mengembalikan gambar" };
    const file = path.join(STATE, `gambar-foto.${m[1] === "jpeg" ? "jpg" : m[1]}`);
    fs.writeFileSync(file, Buffer.from(m[2], "base64"));
    return { file, model, cost: data?.usage?.cost };
  } catch (err) {
    return { error: String(err?.message ?? err).slice(0, 160) };
  }
}

const logoData = () => `data:image/png;base64,${fs.readFileSync(path.join(DIR, "../public/images/Logo-new.png")).toString("base64")}`;

const chipsHtml = (ids) =>
  ids
    .map((id) => {
      const f = FEATURES.find((x) => x.id === id);
      const [emoji, small] = CHIP[id] ?? ["✨", ""];
      return `<div class="chip"><span>${emoji}</span><div>${esc(f.name)}<small>${esc(small)}</small></div></div>`;
    })
    .join("");

const BASE_CSS = `*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1350px;overflow:hidden;font-family:"Plus Jakarta Sans",sans-serif;color:#fff;position:relative;background:#0b1030}
.top{position:absolute;left:64px;top:60px;display:flex;align-items:center;gap:18px;z-index:5}
.top img{width:76px;height:76px;border-radius:20px;background:#fff;padding:5px}
.top b{font-family:"Bricolage Grotesque";font-size:38px;font-weight:800;text-shadow:0 2px 14px rgba(0,0,0,.35)}
.top span{display:block;font-size:20px;font-weight:600;opacity:.85;text-shadow:0 2px 10px rgba(0,0,0,.35)}
.kicker{font-size:23px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#a5b4fc}
h1{font-family:"Bricolage Grotesque";font-weight:800;line-height:.98;letter-spacing:-2.5px}
h1 em{font-style:normal;background:linear-gradient(90deg,#fbbf24,#f472b6);-webkit-background-clip:text;color:transparent}
.sub{font-size:27px;line-height:1.4;color:#dbe1ff;font-weight:500}
.sub b{color:#fff}
.chips{display:flex;flex-wrap:wrap;gap:14px}
.chip{background:rgba(255,255,255,.96);color:#0f172a;border-radius:20px;padding:13px 18px;font-weight:800;font-size:20px;display:flex;align-items:center;gap:10px;box-shadow:0 14px 36px rgba(0,0,0,.3)}
.chip span{font-size:27px}.chip small{display:block;font-size:14px;color:#64748b;font-weight:600}
.cta{display:flex;align-items:center;gap:22px}
.btn{background:linear-gradient(90deg,#fbbf24,#f472b6);color:#1e1b4b;font-family:"Bricolage Grotesque";font-weight:800;font-size:36px;padding:20px 34px;border-radius:999px;box-shadow:0 16px 40px rgba(244,114,182,.35);white-space:nowrap}
.cta p{font-size:21px;line-height:1.35;color:#e0e7ff;font-weight:600}
.foot{position:absolute;left:64px;bottom:40px;font-size:20px;font-weight:700;color:#e0e7ff}
.n{position:absolute;right:26px;bottom:14px;font-size:14px;opacity:.55}`;

const textBlock = (spec) => `
<div class="kicker">${esc(spec.kicker || "Catat uang tanpa ribet")}</div>
<h1 id="h1">${esc(spec.headline)}${spec.highlight ? ` <em>${esc(spec.highlight)}</em>` : ""}</h1>
${spec.sub ? `<div class="sub">${esc(spec.sub).replace(/“([^”]+)”/g, "<b>“$1”</b>")}</div>` : ""}`;

const ctaHtml = `<div class="cta"><div class="btn">Coba gratis 14 hari</div><p>Tanpa kartu kredit.<br>Android, iPhone &amp; web.</p></div>`;

function photoHtml(spec, photoFile, mark) {
  const photo = `data:image/${path.extname(photoFile).slice(1).replace("jpg", "jpeg")};base64,${fs.readFileSync(photoFile).toString("base64")}`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}
.ph{position:absolute;inset:0;background:url(${photo}) center top/cover no-repeat}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,16,48,.55) 0%,rgba(11,16,48,0) 18%,rgba(11,16,48,0) 38%,rgba(11,16,48,.86) 60%,rgba(11,16,48,.97) 100%)}
.box{position:absolute;left:64px;right:64px;bottom:96px;display:flex;flex-direction:column;gap:20px}
h1{font-size:84px}</style></head><body>
<div class="ph"></div><div class="shade"></div>
<div class="top"><img src="${logoData()}"><div><b>Leosiqra</b><span>Catat keuangan pribadi</span></div></div>
<div class="box">${textBlock(spec)}<div class="chips">${chipsHtml(spec.fitur)}</div>${ctaHtml}</div>
<div class="foot">${HANDLES.site} · ${HANDLES.instagram}</div><div class="n">${mark}</div>
</body></html>`;
}

function illustrationHtml(spec) {
  const svg = fs.readFileSync(path.join(DIR, "gambar-orang.svg"), "utf8");
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}
body{background:radial-gradient(700px 700px at 78% 62%,#7c3aed 0%,transparent 62%),radial-gradient(700px 600px at 0% 100%,#0ea5e9 0%,transparent 55%),linear-gradient(160deg,#0b1030 0%,#151c52 60%,#0b1030 100%)}
.sun{position:absolute;right:70px;top:560px;width:540px;height:540px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fbbf24,#f472b6 60%,#a855f7);opacity:.9}
svg.p{position:absolute;right:30px;bottom:0;width:600px;height:900px}
.box{position:absolute;left:64px;top:196px;width:640px;display:flex;flex-direction:column;gap:22px}
h1{font-size:92px}.sub{width:420px}
.chips{position:absolute;left:64px;top:800px;width:470px;flex-direction:column;align-items:flex-start}
.cta{position:absolute;left:64px;bottom:92px;flex-direction:column;align-items:flex-start;gap:12px}
.zona{position:absolute;left:600px;top:1000px;width:420px;height:350px}</style></head><body>
<div class="sun"></div>
<div class="top"><img src="${logoData()}"><div><b>Leosiqra</b><span>Catat keuangan pribadi</span></div></div>
<div class="box">${textBlock(spec)}</div>
${svg}<div class="zona"></div>
<div class="chips">${chipsHtml(spec.fitur)}</div>${ctaHtml}
<div class="foot">${HANDLES.site} · ${HANDLES.instagram}</div><div class="n">Ilustrasi</div>
</body></html>`;
}

// Render + QA tata letak: judul dikecilkan sampai muat, lalu tidak boleh ada elemen keluar bingkai / saling tumpuk.
async function render(html, out) {
  const browser = await launchChromium();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const qa = await page.evaluate(() => {
      const h1 = document.getElementById("h1");
      let size = parseFloat(getComputedStyle(h1).fontSize);
      const lineH = () => h1.getBoundingClientRect().height / (size * 0.98);
      while (lineH() > 3.2 && size > 56) { size -= 4; h1.style.fontSize = `${size}px`; }
      const els = [...document.querySelectorAll(".top,.kicker,h1,.sub,.chip,.btn,.cta p,.foot")];
      const r = (e) => e.getBoundingClientRect();
      const problems = [];
      for (const e of els) {
        const b = r(e);
        if (b.left < 0 || b.top < 0 || b.right > 1080 || b.bottom > 1350) problems.push(`keluar bingkai: ${e.className || e.tagName}`);
      }
      const solid = [...document.querySelectorAll("h1,.sub,.chip,.btn,.cta p,.zona")];
      for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
        if (solid[i].contains(solid[j]) || solid[j].contains(solid[i])) continue;
        const a = r(solid[i]), b = r(solid[j]);
        if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) problems.push(`tumpuk: ${solid[i].className || solid[i].tagName} × ${solid[j].className || solid[j].tagName}`);
      }
      return { h1Size: size, problems };
    });
    await page.screenshot({ path: out });
    return qa;
  } finally {
    await browser.close();
  }
}

async function main() {
  const file = process.argv.slice(2).find((a) => !a.startsWith("--")) || path.join(STATE, "gambar.json");
  const send = !process.argv.includes("--no-send");
  fs.mkdirSync(STATE, { recursive: true });
  const spec = loadSpec(file);
  const out = path.join(STATE, "gambar-promo.png");

  let mode = "ilustrasi";
  let qa;
  // Foto sendiri (mis. foto Bos / tim): PROMO_FOTO_FILE atau spec.fotoFile → tidak memanggil AI.
  const own = process.env.PROMO_FOTO_FILE || spec.fotoFile;
  const photo = own
    ? fs.existsSync(own) && /\.(png|jpe?g|webp)$/i.test(own) ? { file: own, model: "foto sendiri" } : { error: `foto sendiri tidak ada / bukan png-jpg-webp: ${own}` }
    : spec.foto ? await aiPhoto(spec.foto) : { error: "spesifikasi tanpa `foto`" };
  if (photo.file) {
    log(`foto ✓ (${photo.model}${photo.cost != null ? `, $${Number(photo.cost).toFixed(4)}` : ""})`);
    mode = "foto";
    qa = await render(photoHtml(spec, photo.file, own ? "" : "Foto ilustrasi (AI)"), out);
    if (qa.problems.length) {
      log(`QA foto: ${qa.problems.join("; ")} → pakai ilustrasi`);
      mode = "ilustrasi";
    }
  } else {
    log(`foto AI gagal: ${photo.error} → ilustrasi`);
  }
  if (mode === "ilustrasi") qa = await render(illustrationHtml(spec), out);
  if (qa.problems.length) throw new Error(`QA gambar gagal: ${qa.problems.join("; ")}`);
  log(`gambar ${mode} → ${out} (judul ${qa.h1Size}px, QA lulus)`);
  fs.writeFileSync(path.join(STATE, "gambar-hasil.json"), JSON.stringify({ mode, photoError: photo.error ?? null, h1Size: qa.h1Size }, null, 1));

  if (!send) return log("--no-send: tidak dikirim.");
  const form = new FormData();
  form.append("image", new Blob([fs.readFileSync(out)], { type: "image/png" }), "gambar-promo.png");
  form.append("caption", String(spec.caption ?? "").slice(0, 1000));
  form.append("channel", "gambar");
  const res = await promoFetch("/api/promo/telegram", { method: "POST", body: form });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`kirim gambar gagal: HTTP ${res.status} ${body.error ?? ""}`);
  log(`gambar terkirim (Discord: ${body.discord?.ok === false ? `gagal — ${body.discord.error}` : body.discord?.ok ? "✓" : "belum aktif"}).`);
}

main().catch((err) => {
  console.error(`✗ ${err.message}`);
  process.exit(1);
});

// Rekam aplikasi Leosiqra ASLI (UI mobile /app) dari akun demo untuk scene
// "device" — dipakai stage.html sebagai layar di mockup HP 3D, bukan ilustrasi.
//
//   node record.mjs <plan.json> <out_dir>
// Env: DEMO_EMAIL + DEMO_PASSWORD (atau promo/.demo.env), DEMO_APP_URL
//      (default https://www.leosiqra.com; workers.dev otomatis kalau ditantang).
// Menulis <out_dir>/clips/<i>.webm + <out_dir>/clips.json {"<i>": {file, start}}.
// Scene yang gagal direkam dilewati — make.mjs memakai ilustrasi sebagai cadangan.
import { launchChromium } from "./browser.mjs";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

// Rekaman video Playwright selalu 1x (deviceScaleFactor diabaikan), jadi
// halaman dirender di viewport 2x lalu di-zoom CSS 2x: tata letak tetap HP
// 390x844, tapi piksel rekamannya 780x1688 — tajam di mockup ±600px.
const W = 390;
const H = 844;
const SCALE = 2;

// Shot yang bisa direkam → apa yang dilakukan "jari" di layar. Hanya fitur yang
// ada di content.mjs FEATURES. Scan struk & suara butuh kamera/mikrofon asli,
// jadi tetap ilustrasi (scene "phone").
// Persiapan sebelum klip mulai (tidak ikut terekam di potongan video).
const PREP = {
  // Chip saran AI hanya tampil kalau riwayat chat kosong — riwayat akun demo tersimpan
  // di server dan bertambah tiap rekaman. Kosongkan dulu lewat tombol "Obrolan baru".
  async ai(page) {
    const reset = page.getByLabel("Obrolan baru");
    if (await reset.isVisible().catch(() => false)) {
      page.once("dialog", (d) => d.accept().catch(() => {}));
      await reset.click();
    }
    await page.getByText("Aku boros di mana?", { exact: false }).first().waitFor({ state: "visible", timeout: 10000 });
  },
};

export const SHOTS = {
  quick: { feature: "quick", path: "/input-cepat" },
  home: { feature: "stats", path: "/app" },
  stats: { feature: "stats", path: "/app/statistics" },
  budget: { feature: "budget", path: "/app/budget" },
  savings: { feature: "savings", path: "/app/savings" },
  ai: { feature: "ai", path: "/app/assistant/chat" },
  transactions: { feature: "quick", path: "/app/transactions" },
  wallet: { feature: "stats", path: "/app/wallet" },
  recurring: { feature: "recurring", path: "/app/recurring" },
  // Situs publik (tanpa login): beranda dan halaman pasang aplikasi (PWA/Android/iPhone).
  landing: { feature: "landing", path: "/", public: true },
  install: { feature: "install", path: "/install", public: true },
};

// Placeholder aplikasi ada yang menyebut merek bank — jangan sampai tampil di
// video (aturan: tanpa merek lain). Diganti hanya di browser perekam.
const BRANDS = /\b(bca|bri|bni|mandiri|gopay|ovo|dana|shopee\w*|jago|seabank|blu)\b/i;

const INIT = `
(() => {
  try {
    localStorage.setItem("leosiqra_app_tour_done", "1");
    // Viewport perekam (780x1688 + layar sentuh) terbaca "tablet" oleh src/lib/device.ts
    // → /app/* dialihkan ke web member. Paksa tampilan HP (kesalahan rekam-tablet-redirect-membership).
    localStorage.setItem("leosiqra_tampilan", "hp");
    for (const v of ["leosiqra", "input-cepat"]) localStorage.setItem("leosiqra:install-ad-dismissed:" + v, String(Date.now()));
  } catch {}
  const css = document.createElement("style");
  css.textContent = "html{zoom:${SCALE}} ::-webkit-scrollbar{display:none} *{scrollbar-width:none} .__tap{position:fixed;z-index:2147483647;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(99,102,241,.9);pointer-events:none;animation:__tap .55s ease-out forwards}@keyframes __tap{from{transform:scale(.4);opacity:1}to{transform:scale(1.5);opacity:0}}";
  const add = () => document.head && document.head.appendChild(css);
  add() || document.addEventListener("DOMContentLoaded", add);
  // Lingkaran sentuhan supaya penonton lihat apa yang ditekan.
  addEventListener("pointerdown", (e) => {
    const d = document.createElement("div");
    d.className = "__tap"; d.style.left = e.clientX + "px"; d.style.top = e.clientY + "px";
    document.body.appendChild(d); setTimeout(() => d.remove(), 700);
  }, true);
  const fix = () => document.querySelectorAll("input[placeholder],textarea[placeholder]").forEach((el) => {
    if (${BRANDS}.test(el.placeholder)) el.placeholder = "Ketik: kopi susu 25rb";
  });
  new MutationObserver(fix).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["placeholder"] });
})();
`;

// Situs publik: tata letak 390 px sungguhan lewat <meta viewport> (bukan zoom CSS yang merusak elemen
// position:fixed seperti header), dirender 2x supaya piksel rekaman tetap tajam.
// Situs publik: viewport HP 390x844 sungguhan dengan deviceScaleFactor 2 (bukan zoom CSS yang merusak elemen
// position:fixed seperti header). Layout asli, piksel rekaman 780x1688.
//
// Situs publik juga memuat nama merek (mock transaksi "Listrik PLN", "Dividen BBCA", rekening
// "BCA Blue" di beranda; "Play Store/App Store", "WhatsApp" di /install). Aturan video: tanpa merek
// lain — jadi teks yang tampil disaring di browser perekam saja (situs tidak berubah). Peka huruf
// besar-kecil supaya kata biasa ("dana darurat", "mandiri") tidak ikut terganti.
// Urutan penting: frasa panjang dulu.
export const PUB_BRANDS = [
  [/Play Store atau App Store/g, "toko aplikasi"],
  [/\bInstagram, WhatsApp, atau aplikasi lain\b/g, "aplikasi lain"],
  [/\bInstagram atau WhatsApp\b/g, "aplikasi chat"],
  [/\b(?:Google Play|Play Store|App Store)\b/g, "toko aplikasi"],
  [/\bDividen BBCA\b/g, "Dividen saham"],
  [/\b(?:BBCA|TLKM|BBRI|BMRI|ASII|GOTO)\b/g, "Saham"],
  [/\bEmas Antam\b/g, "Emas"],
  [/\bListrik PLN\b/g, "Tagihan listrik"],
  [/\bRDN Ajaib\b/g, "Rekening saham"],
  [/\bKopi Kenangan\b/g, "Kopi susu"],
  [/\bNetflix\b/g, "Langganan film"],
  [/\bDeposito (?:BCA|BRI|BNI|Mandiri)\b/g, "Deposito"],
  [/\bKartu (?:BCA|BRI|BNI|Mandiri)\b/g, "Kartu kredit"],
  [/\b(?:BCA|BRI|BNI|Bank Mandiri|SeaBank|Bank Jago)\b/g, "Bank"],
  [/\b(?:GoPay|OVO|DANA|ShopeePay)\b/g, "E-Wallet"],
  [/\b(?:PLN|Antam|Ajaib)\b/g, ""],
  [/\b(?:WhatsApp|Instagram|TikTok)\b/g, "chat"],
];
// Sisa merek setelah disaring = rekaman ditolak (lebih baik ilustrasi daripada merek lain tampil).
export const PUB_LEAK = /\b(BCA|BBCA|BRI|BNI|PLN|GoPay|OVO|ShopeePay|WhatsApp|Instagram|Play Store|App Store|Netflix|Ajaib|Antam)\b/;

const SCRUB = `
(() => {
  const rules = [${PUB_BRANDS.map(([re, to]) => `[${re}, ${JSON.stringify(to)}]`).join(", ")}];
  const clean = (t) => rules.reduce((acc, [re, to]) => acc.replace(re, to), t).replace(/ {2,}/g, " ");
  const walk = (root) => {
    if (!root) return;
    if (root.nodeType === 3) { const v = clean(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; return; }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()); ) { const v = clean(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  };
  new MutationObserver((ms) => ms.forEach((m) => (m.type === "characterData" ? walk(m.target) : m.addedNodes.forEach(walk))))
    .observe(document, { subtree: true, childList: true, characterData: true });
  document.addEventListener("DOMContentLoaded", () => walk(document.body));
})();
`;

const INIT_PUB = INIT.replace(/html\{zoom:\d+\} /, "") + SCRUB;

// isMobile/hasTouch saja TIDAK mengubah navigator.userAgent — tanpa ini /install mengira
// perekam adalah komputer ("Kamu membuka dari komputer… Kirim lewat WhatsApp").
const MOBILE_UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";

const readDemoEnv = () => {
  const file = join(import.meta.dirname, ".demo.env");
  if (!existsSync(file)) return {};
  return Object.fromEntries(readFileSync(file, "utf8").split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
};

const pause = (page, ms) => page.waitForTimeout(ms);

// Scroll halus (bukan lompat) — beberapa wheel kecil berjeda.
const glide = async (page, dy, ms = 1800) => {
  await page.mouse.move((W * SCALE) / 2, H * SCALE * 0.6);
  const steps = Math.max(8, Math.round(ms / 45));
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, (dy * SCALE) / steps);
    await pause(page, ms / steps);
  }
};

const tapText = async (page, text, opts = {}) => {
  const el = page.getByText(text, { exact: opts.exact ?? true }).first();
  await el.waitFor({ state: "visible", timeout: 8000 });
  await el.click();
};

const ACTIONS = {
  async quick(page, ctx) {
    const box = page.getByLabel("Ketik pintar");
    await box.waitFor({ timeout: 15000 });
    await pause(page, 900);
    await box.click();
    await box.pressSequentially("kopi susu 25rb", { delay: 120 });
    await pause(page, 500);
    await page.getByLabel("Isi form").click();
    await pause(page, 1300);
    const saved = page.waitForResponse((r) => r.url().includes("/api/member/quick-transaction") && r.request().method() === "POST", { timeout: 10000 });
    await page.getByRole("button", { name: /Simpan Pengeluaran/ }).click();
    const res = await saved;
    await pause(page, 2000);
    // Bersihkan: transaksi rekaman dihapus lagi (saldo dikembalikan) supaya
    // data demo tidak menumpuk "kopi susu" tiap hari.
    const id = (await res.json().catch(() => ({}))).id;
    if (id) ctx.cleanup.push(`/api/member/transactions/${id}?reverse=1`);
  },
  async home(page) {
    await pause(page, 1600);
    await glide(page, 520, 2400);
    await pause(page, 900);
  },
  async stats(page) {
    await pause(page, 1500);
    await tapText(page, "Pemasukan");
    await pause(page, 1500);
    await tapText(page, "Pengeluaran");
    await pause(page, 1200);
    await glide(page, 300, 1500);
  },
  async budget(page) {
    await pause(page, 1600);
    await glide(page, 380, 2200);
    await pause(page, 800);
  },
  async savings(page) {
    await pause(page, 1600);
    await glide(page, 300, 2000);
    await pause(page, 800);
  },
  async ai(page) {
    await pause(page, 600);
    await tapText(page, "Aku boros di mana?", { exact: false });
    // Tunggu jawaban AI mengalir (pakai data akun demo).
    await pause(page, 9000);
    await glide(page, 400, 1800);
    await pause(page, 1200);
  },
  async transactions(page) {
    await pause(page, 1300);
    await tapText(page, "Keluar");
    await pause(page, 1300);
    await tapText(page, "Semua");
    await pause(page, 600);
    await glide(page, 450, 2000);
  },
  async wallet(page) {
    await pause(page, 1500);
    await glide(page, 250, 1500);
    await pause(page, 1000);
  },
  // Beranda leosiqra.com di layar HP: gulir pelan dari hero ke bagian fitur.
  async landing(page) {
    await pause(page, 1800);
    await glide(page, 620, 2800);
    await pause(page, 900);
    await glide(page, 700, 2600);
    await pause(page, 900);
  },
  // Halaman pasang aplikasi (PWA, Android, iPhone).
  async install(page) {
    await pause(page, 1800);
    await glide(page, 420, 2400);
    await pause(page, 1000);
  },
  async recurring(page) {
    await pause(page, 1500);
    await glide(page, 420, 2200);
    await pause(page, 800);
  },
};

const login = async (base, email, password) => {
  const browser = await launchChromium();
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  const res = await ctx.request.post(`${base}/api/auth/login`, { data: { email, password }, headers: { origin: base } });
  if (!res.ok()) {
    await browser.close();
    throw new Error(`login demo ${res.status()}`);
  }
  const state = await ctx.storageState();
  await browser.close();
  return state;
};

const pickBase = async () => {
  const bases = [...new Set([process.env.DEMO_APP_URL || "https://www.leosiqra.com", "https://membersite-leosiqra.leowendry.workers.dev"])];
  for (const base of bases) {
    const r = await fetch(`${base}/health`).catch(() => null);
    if (r && r.ok && (r.headers.get("content-type") || "").includes("json")) return base;
  }
  return bases[0];
};

// Buka halaman tanpa bergantung pada "networkidle": aplikasi /app/* kadang
// punya koneksi yang tidak pernah diam 500 ms (goto networkidle timeout 30 dtk
// padahal halaman sudah tampil). Tunggu "load", lalu networkidle maks 8 dtk;
// kalau tidak tercapai cukup jeda 1,5 dtk — splash tetap ditunggu pemanggil.
const gotoSettled = async (page, url) => {
  await page.goto(url, { waitUntil: "load", timeout: 30000 });
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => pause(page, 1500));
};

export const recordClips = async (planPath, out, log = console.log) => {
  const plan = JSON.parse(readFileSync(planPath, "utf8"));
  const jobs = plan.scenes.map((s, i) => [i, s]).filter(([, s]) => s.type === "device" && ACTIONS[s.shot]);
  const result = {};
  if (!jobs.length) return result;
  const env = readDemoEnv();
  const email = process.env.DEMO_EMAIL || env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD || env.DEMO_PASSWORD;
  const needLogin = jobs.some(([, s]) => !SHOTS[s.shot].public);
  const base = await pickBase();
  let state = null;
  if (needLogin) {
    if (!email || !password) log("DEMO_EMAIL/DEMO_PASSWORD tidak ada — shot yang butuh login pakai ilustrasi.");
    else state = await login(base, email, password).catch((e) => { log(`login demo gagal (${e.message}) — shot yang butuh login pakai ilustrasi`); return null; });
  }
  const runnable = jobs.filter(([, s]) => SHOTS[s.shot].public || state);
  if (!runnable.length) return result;
  const dir = join(out, "clips");
  mkdirSync(dir, { recursive: true });
  const browser = await launchChromium();
  for (const [i, scene] of runnable) {
    // 2 percobaan per scene: kegagalan sesekali (timeout jaringan) tidak lagi
    // membuat scene diam-diam jatuh ke ilustrasi (kesalahan rekam-networkidle-timeout).
    for (let attempt = 1; attempt <= 2 && !result[i]; attempt++) {
      const pub = Boolean(SHOTS[scene.shot].public);
      const ctx = await browser.newContext({
        ...(pub ? { userAgent: MOBILE_UA } : { storageState: state }),
        viewport: pub ? { width: W, height: H } : { width: W * SCALE, height: H * SCALE },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
        locale: "id-ID",
        timezoneId: "Asia/Jakarta",
        ignoreHTTPSErrors: true,
        recordVideo: { dir, size: pub ? { width: W, height: H } : { width: W * SCALE, height: H * SCALE } },
      });
      await ctx.addInitScript(pub ? INIT_PUB : INIT);
      const page = await ctx.newPage();
      const t0 = Date.now();
      const job = { cleanup: [] };
      try {
        await gotoSettled(page, `${base}${SHOTS[scene.shot].path}`);
        if (!pub && /\/auth\/login|\/onboarding/.test(page.url())) throw new Error(`diarahkan ke ${page.url()}`);
        // Shot /app yang berakhir di luar /app (mis. dialihkan ke web member karena dianggap
        // tablet) = rekaman salah layout — gagalkan, jangan diam-diam lolos QA.
        if (SHOTS[scene.shot].path.startsWith("/app") && !/^\/app(\/|$)/.test(new URL(page.url()).pathname)) {
          throw new Error(`/app dialihkan ke ${new URL(page.url()).pathname}`);
        }
        // Klip mulai setelah splash "Memuat Leosiqra" hilang.
        await page.getByLabel("Memuat Leosiqra").waitFor({ state: "detached", timeout: 15000 }).catch(() => {});
        await PREP[scene.shot]?.(page);
        await pause(page, 250);
        const start = (Date.now() - t0) / 1000;
        await ACTIONS[scene.shot](page, job);
        if (pub) {
          const leak = (await page.evaluate(() => document.body.innerText)).match(PUB_LEAK);
          if (leak) throw new Error(`merek lain masih tampil: "${leak[0]}"`);
        }
        const video = page.video();
        await ctx.close();
        const file = `${i}.webm`;
        renameSync(await video.path(), join(dir, file));
        result[i] = { file: `clips/${file}`, start: Math.max(0, start - 0.1) };
        log(`rekam scene ${i} (${scene.shot}) ✓${attempt > 1 ? ` (percobaan ${attempt})` : ""}`);
      } catch (error) {
        log(`rekam scene ${i} (${scene.shot}) gagal (percobaan ${attempt}/2): ${error.message.split("\n")[0]}`);
        const video = page.video();
        await ctx.close().catch(() => {});
        // Video percobaan gagal jangan menumpuk di clips/.
        await video?.delete().catch(() => {});
      }
      for (const path of state ? job.cleanup : []) {
        const r = await fetch(`${base}${path}`, { method: "DELETE", headers: { cookie: state.cookies.map((c) => `${c.name}=${c.value}`).join("; "), origin: base } }).catch(() => null);
        if (!r || !r.ok) log(`bersih-bersih ${path} gagal (${r?.status})`);
      }
    }
  }
  await browser.close();
  writeFileSync(join(out, "clips.json"), JSON.stringify(result));
  return result;
};

if (process.argv[1] === import.meta.filename) {
  recordClips(process.argv[2], process.argv[3]).then((r) => console.log(JSON.stringify(r)), (e) => {
    console.error(e.message);
    process.exit(1);
  });
}

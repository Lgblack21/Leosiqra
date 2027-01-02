import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { launchChromium } from "./browser.mjs";

const UA = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const UA_WEB = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const STEP = 1000 / 30;

const GANTI_DATA = [
  ["Kartu Kredit BCA", "Kartu Kredit"],
  ["BCA Usaha", "Rekening Usaha"],
  ["Isi GoPay", "Isi dompet digital"],
  ["Bank Jago", "Bank Tabungan"],
  ["BCA", "Bank Utama"],
  ["Mandiri", "Bank Kantor"],
  ["GoPay", "Dompet Digital"],
  ["Netflix", "Film Streaming"],
  ["Spotify", "Musik Streaming"],
  ["Google One", "Penyimpanan Awan"],
  ["Canva Pro", "Aplikasi Desain"],
  ["MacBook Air M2", "Laptop kerja"],
  ["iPhone 14", "HP utama"],
  ["Honda Beat", "Motor harian"],
  ["BPJS Kesehatan", "Asuransi Dasar"],
];
const MEREK = [
  [/\bBiaya admin (?:GoFood|GrabFood|ShopeeFood)\b/g, "Biaya admin"],
  [/\b(?:GoFood|GrabFood|ShopeeFood|Gojek|Grab)\b/g, "Pesan antar"],
  [/\bBBCA\b/g, "Saham bank"],
  [/\bTLKM\b/g, "Saham telko"],
  [/\b(?:BBRI|BMRI|ASII|GOTO)\b/g, "Saham"],
  [/\bEmas Antam\b/g, "Emas"],
  [/\bharga emas Antam\b/gi, "harga emas"],
  [/\bbuyback Antam\b/gi, "buyback"],
  [/\bharga Antam\b/gi, "harga lokal"],
  [/\bPlay Store atau App Store\b/g, "toko aplikasi"],
  [/\bInstagram, WhatsApp, atau aplikasi lain\b/g, "aplikasi lain"],
  [/\bInstagram atau WhatsApp\b/g, "aplikasi chat"],
  [/\b(?:Google Play|Play Store|App Store)\b/g, "toko aplikasi"],
  [/\bNetflix, Spotify & kawan\b/g, "Semua langgananmu"],
  [/\b(?:Netflix|Spotify)\b/g, "Langganan"],
  [/\bGunpla RX-78-2 MG\b/g, "Model kit robot"],
  [/\bKartu Pok[eé]mon & item Steam\b/g, "Kartu & item game"],
  [/\bPok[eé]mon\b/g, "Kartu koleksi"],
  [/\bSteam\b/g, "game"],
  [/\bListrik PLN\b/g, "Tagihan listrik"],
  [/\b(?:BCA|BRI|BNI|Bank Mandiri|SeaBank|Bank Jago)\b/g, "Bank"],
  [/\b(?:GoPay|OVO|DANA|ShopeePay)\b/g, "E-Wallet"],
  [/\b(?:Apple|IKEA|Honda|Ajaib|Antam|PLN|Sony|Casio|Seiko)\b/g, ""],
  [/\bBPJS Kesehatan\b/g, "Asuransi Dasar"],
  [/\bBPJS\b/g, "Asuransi"],
  [/\bGmail\b/g, "Email"],
  [/\b(?:WhatsApp|Instagram|TikTok|Shopee|Tokopedia)\b/g, "aplikasi lain"],
  [/\s*Jawaban contoh di demo\. Di akunmu sendiri, Leo bisa ditanya bebas soal datamu\./g, ""],
  [/\b25rb kopi bca kemarin\b/gi, "kopi susu 25rb"],
];
export const BOCOR = /\b(BCA|BBCA|BRI|BNI|PLN|GoPay|OVO|ShopeePay|Bank Mandiri|Bank Jago|WhatsApp|Instagram|TikTok|Shopee|Tokopedia|Play Store|App Store|Netflix|Spotify|Ajaib|Antam|Apple|MacBook|iPhone 14|Honda|IKEA|Steam|Pok[eé]mon|Gunpla|Canva|BPJS|GoFood|GrabFood|ShopeeFood|Gojek|Grab)\b/;

export const bersihkanData = (js) =>
  GANTI_DATA.reduce((t, [a, b]) => t.replace(new RegExp(`(["'\`])${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\1`, "g"), (_, q) => `${q}${b}${q}`), js);

const PASANG = `(() => {
  delete Element.prototype.animate;
  const aturan = [${MEREK.map(([re, ke]) => `[${re}, ${JSON.stringify(ke)}]`).join(",")}];
  const bersih = (t) => aturan.reduce((a, [re, ke]) => a.replace(re, ke), t);
  const jalan = (akar) => {
    if (!akar) return;
    if (akar.nodeType === 3) { const v = bersih(akar.nodeValue); if (v !== akar.nodeValue) akar.nodeValue = v; return; }
    if (akar.nodeType !== 1) return;
    for (const el of [akar, ...akar.querySelectorAll("[placeholder]")]) if (el.placeholder) { const v = bersih(el.placeholder); if (v !== el.placeholder) el.placeholder = v; }
    const w = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()); ) { const v = bersih(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    for (const b of akar.querySelectorAll("button, a")) if (/^Keluar demo$/.test(b.textContent.trim())) b.style.setProperty("display", "none", "important");
    for (const b of akar.querySelectorAll("button")) if (b.textContent.trim() === "Mengerti") b.click();
  };
  new MutationObserver((ms) => ms.forEach((m) => (m.type === "characterData" ? jalan(m.target) : m.addedNodes.forEach(jalan)))).observe(document, { subtree: true, childList: true, characterData: true });
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    s.textContent = "*::-webkit-scrollbar{display:none}*{scrollbar-width:none}[role=status].pointer-events-none.fixed{display:none!important}";
    document.head.appendChild(s);
    jalan(document.body);
  });
})();`;

const STRUK = `<body style="margin:0;background:#cbb79c;display:grid;place-items:center;height:1100px"><div style="background:#fffdf7;width:520px;padding:46px;font:26px 'Courier New',monospace;transform:rotate(-1.5deg);box-shadow:0 20px 50px #0005"><div style="text-align:center;font-weight:700;font-size:34px">WARUNG SERBA ADA</div><p>--------------------------------</p><p>Telur 1 kg ............. 29.500</p><p>Minyak 2 L ............. 38.900</p><p>Sabun .................. 12.300</p><p>Roti tawar .............. 6.800</p><p>--------------------------------</p><p style="font-weight:700;font-size:32px">TOTAL ......... 87.500</p><p style="text-align:center">Terima kasih</p></div></body>`;

const teks = (page, t, exact = true) => page.getByText(t, { exact }).first();
const tombol = (page, name) => page.getByRole("button", { name }).first();

export const SHOTS = {
  quick: { fitur: "quick", path: "/input-cepat", awal: 12, async aksi(k) {
    const kotak = k.page.getByLabel("Ketik pintar");
    await k.ketik(kotak, "kopi susu 25rb");
    await k.f(10);
    await k.ketuk(k.page.getByLabel("Isi form"));
    await k.f(50);
    await k.ketuk(tombol(k.page, /Simpan Pengeluaran/));
    await k.f(60);
  } },
  scan: { fitur: "scan", path: "/app/assistant/scan", awal: 14, async aksi(k) {
    const p = await k.ctx.newPage();
    await p.setViewportSize({ width: 700, height: 1100 });
    await p.setContent(STRUK);
    const buffer = await p.screenshot({ type: "jpeg", quality: 88 });
    await p.close();
    await k.ketuk(teks(k.page, "Ambil Foto Struk"), async () => {
      const pilih = k.page.waitForEvent("filechooser");
      await teks(k.page, "Ambil Foto Struk").evaluate((e) => e.click());
      await (await pilih).setFiles({ name: "struk.jpg", mimeType: "image/jpeg", buffer });
      await k.page.waitForTimeout(400);
    });
    await k.f(45);
    await k.ketuk(teks(k.page, "Proses dengan AI"));
    await k.f(110);
  } },
  home: { fitur: "wallet", path: "/app", async aksi(k) { await k.gulir(430, 55); await k.f(45); } },
  transactions: { fitur: "transactions", path: "/app/transactions", async aksi(k) {
    await k.ketuk(tombol(k.page, /^Keluar$/)); await k.f(30); await k.gulir(380, 60); await k.f(25);
  } },
  stats: { fitur: "stats", path: "/app/statistics", async aksi(k) {
    await k.ketuk(tombol(k.page, /Pemasukan/)); await k.f(45); await k.ketuk(tombol(k.page, /Pengeluaran/)); await k.f(55);
  } },
  wallet: { fitur: "wallet", path: "/app/wallet", async aksi(k) { await k.gulir(260, 50); await k.f(45); } },
  budget: { fitur: "budget", path: "/app/budget", async aksi(k) { await k.gulir(360, 65); await k.f(40); } },
  savings: { fitur: "savings", path: "/app/savings", async aksi(k) { await k.gulir(300, 60); await k.f(45); } },
  ai: { fitur: "ai", path: "/app/assistant/chat", awal: 20, async siap(k) {
    k.page.on("dialog", (d) => d.accept());
    await k.page.getByLabel("Obrolan baru").evaluate((e) => e.click()).catch(() => {});
    await k.page.waitForTimeout(500);
  }, async aksi(k) {
    const kotak = k.page.getByLabel("Pesan untuk Leo");
    await k.ketik(kotak, "Bulan ini aku boros di mana?");
    await k.ketuk(k.page.getByLabel("Kirim", { exact: true }));
    await k.f(95);
  } },
  recurring: { fitur: "recurring", path: "/app/recurring", async aksi(k) { await k.gulir(420, 75); await k.f(35); } },
  langganan: { fitur: "langganan", path: "/app/langganan", awal: 72, async aksi(k) { await k.gulir(330, 65); await k.f(50); } },
  investasi: { fitur: "market", path: "/app/investments", async aksi(k) {
    await k.gulir(260, 45); await k.ketuk(tombol(k.page, /^Deposito$/)); await k.f(30); await k.ketuk(tombol(k.page, /^Semua$/)); await k.f(35);
  } },
  bersama: { fitur: "bersama", path: "/app/dompet-bersama", async aksi(k) {
    await k.ketuk(teks(k.page, "Rumah tangga")); await k.f(60); await k.gulir(320, 50); await k.f(30);
  } },
  kanvas: { fitur: "kanvas", path: "/app/kanvas", async aksi(k) {
    await k.f(20); await k.ketuk(tombol(k.page, /Rencana nikah/)); await k.f(80);
  } },
  peta: { fitur: "peta", path: "/app/peta", async aksi(k) { await k.f(15); await k.gulir(420, 75); await k.f(45); } },
  rapor: { fitur: "rapor", path: "/app/cek-keuangan", async aksi(k) { await k.f(30); await k.gulir(330, 60); await k.f(40); } },
  sehat: { fitur: "sehat", path: "/app/sehat", async aksi(k) { await k.gulir(380, 70); await k.f(40); } },
  olahraga: { fitur: "olahraga", path: "/app/olahraga", async aksi(k) { await k.f(20); await k.gulir(420, 75); await k.f(35); } },
  makan: { fitur: "makan", path: "/app/makan", async aksi(k) { await k.ketuk(k.page.getByLabel("Hari sebelumnya")); await k.f(35); await k.gulir(480, 70); await k.f(40); } },
  fokus: { fitur: "fokus", path: "/app/fokus", async aksi(k) { await k.ketuk(tombol(k.page, /Mulai fokus/)); await k.f(120); } },
  cerita: { fitur: "cerita", path: "/app/cerita", async aksi(k) {
    await k.ketuk(tombol(k.page, /Cerah/)); await k.f(12);
    await k.ketik(k.page.locator("textarea").first(), "Hari ini capek, tapi seneng.");
    await k.f(35);
  } },
  stiker: { fitur: "stiker", path: "/app/stiker", async aksi(k) {
    await k.ketuk(tombol(k.page, /^Minggu$/)); await k.f(30); await k.ketuk(tombol(k.page, /^Bulan$/)); await k.f(30); await k.ketuk(tombol(k.page, /^Grafik$/)); await k.f(50);
  } },
  usahaku: { fitur: "usahaku", path: "/app/usahaku", async aksi(k) { await k.ketuk(teks(k.page, "Kopi Senja")); await k.f(60); await k.gulir(360, 60); await k.f(30); } },
  ladang: { fitur: "ladang", path: "/app/ladang", async aksi(k) { await k.ketuk(teks(k.page, "Tagih")); await k.f(55); await k.gulir(260, 45); await k.f(35); } },
  hutang: { fitur: "debt", path: "/app/debts", async aksi(k) { await k.ketuk(tombol(k.page, /^Piutang$/)); await k.f(45); await k.ketuk(tombol(k.page, /^Hutang$/)); await k.f(50); } },
  kartu: { fitur: "kartu", path: "/app/cards", async aksi(k) { await k.gulir(260, 55); await k.f(55); } },
  barang: { fitur: "barang", path: "/app/barangku", async aksi(k) { await k.gulir(420, 75); await k.f(45); } },
  inbox: { fitur: "inbox", path: "/app/inbox", async aksi(k) { await k.gulir(300, 55); await k.f(25); await k.gulir(330, 45); await k.f(45); } },
  kategori: { fitur: "transactions", path: "/app/kategori", async aksi(k) { await k.gulir(360, 60); await k.f(40); } },
  fitur: { fitur: "tur", path: "/app/more", async aksi(k) { await k.gulir(900, 130); await k.f(25); } },
  landing: { fitur: "landing", path: "/", publik: true, async aksi(k) { await k.gulir(620, 80); await k.f(20); await k.gulir(1300, 80); await k.f(20); } },
  install: { fitur: "install", path: "/install", publik: true, async aksi(k) { await k.gulir(420, 70); await k.f(45); } },
};

const web = (fitur, path, jarak = 420) => ({ fitur, path, aksi: async (k) => { await k.f(20); await k.gulir(jarak, 80); await k.f(30); } });
export const WEB = {
  dashboard: web("wallet", "/dashboard"),
  "jejak-uang": web("stats", "/jejak-uang", 300),
  transaksi: web("transactions", "/transactions/daily"),
  laporan: web("stats", "/laporan"),
  budget: web("budget", "/budget", 300),
  tabungan: web("savings", "/tabungan", 300),
  langganan: web("langganan", "/langganan", 300),
  investasi: web("market", "/investment"),
  kekayaan: web("wallet", "/kekayaan"),
  usahaku: { fitur: "usahaku", path: "/usahaku", async aksi(k) { await k.f(10); await teks(k.page, "Kopi Senja").click(); await k.f(50); await k.gulir(300, 70); await k.f(30); } },
  rapor: web("rapor", "/cek-keuangan"),
  kanvas: web("kanvas", "/kanvas", 200),
  fitur: web("tur", "/fitur", 600),
};

export const cariAlamat = async () => {
  const daftar = [...new Set([process.env.DEMO_APP_URL || "https://www.leosiqra.com", "https://membersite-leosiqra.leowendry.workers.dev"])];
  for (const b of daftar) {
    const r = await fetch(`${b}/health`).catch(() => null);
    if (r?.ok && (r.headers.get("content-type") || "").includes("json")) return b;
  }
  return daftar[0];
};

const waktuRekam = (jam) => {
  const m = /^(\d{1,2})[.:](\d{2})$/.exec(jam || "");
  if (!m) return new Date();
  const hari = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
  return new Date(`${hari}T${m[1].padStart(2, "0")}:${m[2]}:00+07:00`);
};

const bukaKonteks = async (browser, base, shot, tinggi, jam, rapat, besar) => {
  const ctx = await browser.newContext({
    ...(besar ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25, userAgent: UA_WEB } : { viewport: { width: 390, height: tinggi }, deviceScaleFactor: rapat, isMobile: true, hasTouch: true, userAgent: UA }),
    locale: "id-ID", timezoneId: "Asia/Jakarta", serviceWorkers: "block", ignoreHTTPSErrors: true,
  });
  const asal = new URL(base).origin;
  await ctx.route((u) => u.origin !== asal && !/^(blob|data|about):/.test(u.href), (r) => r.abort());
  await ctx.route("**/demo/server.js*", async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: bersihkanData(await res.text()) });
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  await page.clock.install({ time: waktuRekam(jam) });
  await page.addInitScript(PASANG);
  if (!shot.publik) {
    await page.goto(`${base}/contoh`, { waitUntil: "load", timeout: 30000 });
    await page.evaluate(() => sessionStorage.setItem("leosiqra_demo", crypto.randomUUID()));
  }
  return { ctx, page };
};

const cariKartu = (page) => page.evaluate(() => {
  const hasil = [];
  for (const el of document.body.querySelectorAll("div, section, article, button, a, li")) {
    const r = el.getBoundingClientRect();
    if (r.width < 150 || r.width > innerWidth - 8 || r.height < 54 || r.height > 300) continue;
    if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight - 96) continue;
    const g = getComputedStyle(el);
    const sudut = parseFloat(g.borderTopLeftRadius) || 0;
    if (sudut < 12) continue;
    const warna = g.backgroundColor.match(/[\d.]+/g) ?? [];
    const isi = g.backgroundImage !== "none" || (warna.length && (warna.length < 4 || Number(warna[3]) > 0.03) && g.backgroundColor !== "transparent");
    if (!isi) continue;
    const teks = (el.innerText || "").replace(/\s+/g, " ").trim();
    if (teks.length < 6) continue;
    let tetap = false;
    for (let e = el; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === "fixed") tetap = true;
    if (tetap) continue;
    const terlihat = [[0.5, 0.5], [0.1, 0.8], [0.9, 0.8], [0.5, 0.94]].every(([x, y]) => {
      const t = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y);
      return t && (el.contains(t) || t.contains(el));
    });
    if (!terlihat) continue;
    const besar = Math.max(...[...el.querySelectorAll("*")].filter((e) => /\d/.test(e.textContent) && !e.children.length).map((e) => parseFloat(getComputedStyle(e).fontSize)), 0);
    const nilai = (/Rp\s?\d/.test(teks) ? 30 : 0) + besar + (r.width > 280 ? 12 : 0) + (g.backgroundImage !== "none" ? 10 : 0) - teks.length / 12;
    hasil.push({ x: r.left, y: r.top, w: r.width, h: r.height, sudut: Math.min(sudut, r.height / 2), teks: teks.slice(0, 160), nilai: Math.round(nilai) });
  }
  return hasil.sort((a, b) => b.nilai - a.nilai).slice(0, 6);
});

const alat = (ctx, page, simpan, simpanKartu) => {
  let n = 0;
  const ketukan = [];
  const kartu = [];
  const potret = async () => {
    if (!simpanKartu || !n || kartu.some((k) => n - k.f < 6)) return;
    for (const c of await cariKartu(page)) {
      const berkas = `kartu-${kartu.length}.png`;
      await simpanKartu(page, berkas, { x: c.x, y: c.y, width: c.w, height: c.h });
      kartu.push({ ...c, f: n, berkas });
    }
  };
  const f = async (kali = 1) => {
    for (let i = 0; i < kali; i++) {
      await page.clock.runFor(Math.round(STEP));
      await page.evaluate((ms) => {
        for (const a of document.getAnimations()) {
          try {
            if (a.__t === undefined) { a.__t = 0; a.pause(); }
            a.__t += ms;
            if (a.__t >= a.effect.getComputedTiming().endTime) a.finish();
            else a.currentTime = a.__t;
          } catch {}
        }
      }, STEP);
      await simpan(page, ++n);
    }
  };
  const titik = (x, y, o, s) => page.evaluate(([x, y, o, s]) => {
    let d = document.getElementById("__titik");
    if (!d) {
      d = document.createElement("div");
      d.id = "__titik";
      d.style.cssText = "position:fixed;z-index:2147483647;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:rgba(15,23,42,.32);border:3px solid #fff;box-shadow:0 2px 12px rgba(0,0,0,.35);pointer-events:none";
      document.body.appendChild(d);
    }
    d.style.left = `${x}px`; d.style.top = `${y}px`; d.style.opacity = o; d.style.transform = `scale(${s})`;
  }, [x, y, o, s]);
  const ketuk = async (el, ganti) => {
    await potret();
    await el.waitFor({ state: "visible" });
    await el.evaluate((e) => {
      const r = e.getBoundingClientRect();
      if (r.top < 60 || r.bottom > innerHeight - 90 || r.left < 0 || r.right > innerWidth) e.scrollIntoView({ block: "center", inline: "center" });
    });
    const r = await el.boundingBox();
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    for (const [o, s] of [[0.3, 1.5], [0.6, 1.3], [1, 1.1], [1, 0.9]]) { await titik(x, y, o, s); await f(); }
    ketukan.push({ f: n, x, y });
    if (ganti) await ganti();
    else await page.touchscreen.tap(x, y);
    for (const o of [1, 0.8, 0.5, 0.2, 0]) { await titik(x, y, o, 1.1); await f(); }
  };
  const ketik = async (el, isi) => {
    await ketuk(el, () => el.focus());
    for (const h of isi) { await page.keyboard.type(h); await f(2); }
  };
  const gulir = async (jarak, kali) => {
    await potret();
    const awal = await page.evaluate(() => scrollY);
    for (let i = 1; i <= kali; i++) {
      const t = i / kali;
      await page.evaluate((y) => scrollTo(0, y), awal + jarak * t * t * (3 - 2 * t));
      await f();
    }
  };
  return { ctx, page, f, ketuk, ketik, gulir, potret, ketukan, kartu, jumlah: () => n };
};

export const rekam = async (browser, base, nama, simpan, { tinggi = 844, jam, rapat = 2, simpanKartu, besar = false } = {}) => {
  const shot = (besar ? WEB : SHOTS)[nama];
  if (!shot) throw new Error(`shot "${nama}" tidak dikenal`);
  const { ctx, page } = await bukaKonteks(browser, base, shot, tinggi, jam, rapat, besar);
  try {
    await page.goto(`${base}${shot.path}`, { waitUntil: "load", timeout: 30000 });
    if (!shot.publik) {
      if (!(await page.evaluate(() => Boolean(window.__demoLeosiqra)))) throw new Error("demo tidak aktif");
      await page.evaluate(() => window.__demoLeosiqra.siap);
    }
    for (let i = 0; i < 9; i++) { await page.clock.runFor(700); await page.waitForTimeout(160); }
    await page.getByLabel("Memuat Leosiqra").waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
    const k = alat(ctx, page, simpan, simpanKartu);
    if (shot.siap) await shot.siap(k);
    await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 1000));
    await k.f(shot.awal ?? 24);
    await shot.aksi(k);
    await k.potret();
    const tujuan = new URL(page.url()).pathname;
    if (/\/(auth|masuk|onboarding)/.test(tujuan)) throw new Error(`diarahkan ke ${tujuan}`);
    const bocor = (await page.evaluate(() => document.body.innerText)).match(BOCOR);
    if (bocor) throw new Error(`merek lain masih tampil: "${bocor[0]}"`);
    return { count: k.jumlah(), ketukan: k.ketukan, kartu: k.kartu };
  } finally {
    await ctx.close().catch(() => {});
  }
};

export const TINGGI = { layar: 613, hp: 867 };

export const recordClips = async (scenes, out, log = console.log) => {
  const antre = scenes.map((s, i) => [i, s]).filter(([, s]) => s.shot);
  const hasil = {};
  if (!antre.length) return hasil;
  const base = await cariAlamat();
  const browser = await launchChromium();
  const kerja = async () => {
    for (let ambil; (ambil = antre.shift()); ) {
      const [i, s] = ambil;
      for (let coba = 1; coba <= 2 && !hasil[i]; coba++) {
        const dir = join(out, "frames", String(i));
        rmSync(dir, { recursive: true, force: true });
        mkdirSync(dir, { recursive: true });
        try {
          const { count, ketukan, kartu } = await rekam(browser, base, s.shot, (page, n) => page.screenshot({ path: join(dir, `${String(n).padStart(4, "0")}.jpg`), type: "jpeg", quality: 90 }), {
            tinggi: TINGGI[s.type], jam: s.jam, rapat: s.type === "layar" ? 2.5 : 2, besar: s.type === "web",
            simpanKartu: ["hook", "hp", "web"].includes(s.type) ? null : (page, nama, clip) => page.screenshot({ path: join(dir, nama), clip }),
          });
          hasil[i] = { dir: `${dir}/`, count, fps: 30, rate: 1, tinggi: TINGGI[s.type] ?? 844, ketukan, kartu };
          log(`rekam scene ${i} (${s.shot}) ✓ ${count} frame`);
        } catch (error) {
          log(`rekam scene ${i} (${s.shot}) gagal (${coba}/2): ${error.message.split("\n")[0]}`);
        }
      }
    }
  };
  await Promise.all([kerja(), kerja(), kerja()]);
  await browser.close();
  return hasil;
};

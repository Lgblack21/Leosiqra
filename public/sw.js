// Service worker Leosiqra:
// 1. Web Push — menampilkan notifikasi & membuka halamannya saat diklik.
// 2. Aplikasi terpasang (PWA/APK) tetap bisa dibuka tanpa internet: berkas aplikasi disimpan di HP.
//    Saat online halaman SELALU diambil dari jaringan (deploy baru langsung terpakai); simpanan
//    hanya dipakai kalau jaringan gagal/menggantung. Data & catatan user diurus src/lib/offline,
//    /api/* tidak pernah disentuh di sini.

const SIMPANAN = "leosiqra-aplikasi-v1";
const PENANDA = "/__paket-offline"; // isi paket yang sudah lengkap tersimpan
const TUNGGU_JARINGAN_MS = 5000;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Diminta halaman (SinkronOtomatis) hanya saat dibuka sebagai aplikasi terpasang.
self.addEventListener("message", (event) => {
  const { jenis, tampilan } = event.data || {};
  if (jenis === "siapkan-offline" && (tampilan === "hp" || tampilan === "web")) {
    event.waitUntil(siapkan(tampilan).catch(() => undefined));
  }
});

let sedangSiapkan = null;
const siapkan = (tampilan) => {
  sedangSiapkan ??= unduhPaket(tampilan).finally(() => {
    sedangSiapkan = null;
  });
  return sedangSiapkan;
};

// Unduh paket versi terbaru. Halaman (HTML) ditukar paling akhir, setelah semua berkas yang dirujuknya
// tersimpan: gagal di tengah = paket lama tetap utuh. Berkas versi lama dihapus terakhir.
async function unduhPaket(tampilan) {
  const res = await fetch("/offline-aset.json", { cache: "no-store" });
  if (!res.ok) return;
  const paket = (await res.json())[tampilan];
  if (!paket) return;
  const simpanan = await caches.open(SIMPANAN);
  const lama = await simpanan.match(PENANDA).then((r) => (r ? r.json() : null));
  if (lama && lama.id === paket.id && lama.tampilan === tampilan) return;

  const ambil = async (path, init) => {
    const r = await fetch(path, init);
    if (!r.ok || r.redirected) throw new Error(`gagal menyimpan ${path}`);
    return r;
  };
  const antre = [];
  for (const p of paket.aset) if (!(await simpanan.match(p))) antre.push(p);
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let p = antre.shift(); p; p = antre.shift()) await simpanan.put(p, await ambil(p));
    })
  );
  const isi = await Promise.all(
    [...paket.halaman, ...paket.txt].map(async (p) => [p, await ambil(p, { cache: "no-cache" })])
  );
  // Deploy baru terjadi selagi mengunduh → HTML & berkasnya bisa beda versi. Ulangi lain kali.
  const cek = await (await fetch("/offline-aset.json", { cache: "no-store" })).json();
  if (cek[tampilan]?.id !== paket.id) return;
  for (const [p, r] of isi) await simpanan.put(p, r);
  await simpanan.put(PENANDA, new Response(JSON.stringify({ id: paket.id, tampilan })));

  const dipakai = new Set([PENANDA, ...paket.aset, ...paket.halaman, ...paket.txt]);
  for (const req of await simpanan.keys()) {
    const url = new URL(req.url);
    if (!dipakai.has(url.pathname)) await simpanan.delete(req);
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(bukaHalaman(request, url));
  } else if (url.pathname.startsWith("/_next/static/")) {
    // Nama berkas ini berubah tiap isinya berubah, jadi simpanan tidak pernah basi.
    event.respondWith(dariSimpanan(url.pathname).then((r) => r || fetch(request)));
  } else if (url.pathname.startsWith("/images/ikon/") || url.pathname.endsWith(".txt")) {
    event.respondWith(fetch(request).catch(async (e) => {
      const r = await dariSimpanan(url.pathname);
      if (r) return r;
      throw e;
    }));
  }
});

const dariSimpanan = (path) => caches.match(path, { cacheName: SIMPANAN, ignoreVary: true });

async function bukaHalaman(request, url) {
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/$/, "") : url.pathname;
  const jaringan = fetch(request);
  const simpanan = await dariSimpanan(path).catch(() => undefined);
  if (simpanan) {
    // Sinyal menggantung: jangan biarkan user menatap layar kosong.
    const telat = new Promise((resolve) => setTimeout(resolve, TUNGGU_JARINGAN_MS));
    const r = await Promise.race([jaringan.catch(() => undefined), telat]);
    jaringan.catch(() => undefined);
    return r && r.status < 500 ? r : simpanan;
  }
  try {
    return await jaringan;
  } catch (e) {
    // Hanya aplikasi yang sudah punya paket offline; browser biasa menampilkan halaman offline bawaannya.
    if (!(await dariSimpanan(PENANDA).catch(() => undefined))) throw e;
    if (path === "/") return Response.redirect("/app", 302);
    return new Response(HALAMAN_BUTUH_INTERNET, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
  }
}

const HALAMAN_BUTUH_INTERNET = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Leosiqra</title><style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;box-sizing:border-box;text-align:center;font-family:system-ui,sans-serif;background:#f4f8fe;color:#0f172a}p{margin:0;max-width:300px;line-height:1.5;color:#475569}a{margin-top:8px;padding:12px 24px;border-radius:999px;background:#1e3a8a;color:#fff;font-weight:700;text-decoration:none}</style></head><body><h2 style="margin:0">Halaman ini butuh internet</h2><p>Catat transaksi tetap bisa dari Beranda. Nanti terkirim sendiri begitu tersambung.</p><a href="/app">Ke Beranda</a></body></html>`;

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Leosiqra", body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "Leosiqra";
  const options = {
    body: data.body || "",
    icon: "/images/ikon/leosiqra-192.png",
    badge: "/images/ikon/badge.png",
    data: { url: data.url || "/dashboard" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/dashboard";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(url) && "focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(url);
      }
      return undefined;
    })
  );
});

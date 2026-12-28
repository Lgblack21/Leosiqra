import { spawnSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { availableParallelism } from "node:os";
import { extname, join, normalize } from "node:path";
import { launchChromium } from "../browser.mjs";
import { recordClips } from "../record.mjs";
import { aturWaktu, BATAS } from "./naskah.mjs";

const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
const FPS = 30;
const DIR = import.meta.dirname;
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

const jalan = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${cmd} ${args[0]} gagal: ${(r.stderr || "").slice(-1200)}`);
};

const layani = (out) => new Promise((ok) => {
  const akar = [["/three/", join(DIR, "..", "node_modules", "three")], ["/rekam/", join(out, "frames")], ["/", DIR]];
  const s = createServer((q, r) => {
    const alamat = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)), [awalan, folder] = akar.find(([a]) => alamat.startsWith(a));
    const berkas = join(folder, alamat.slice(awalan.length) || "index.html");
    if (!existsSync(berkas)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "content-type": MIME[extname(berkas)] ?? "application/octet-stream" });
    createReadStream(berkas).pipe(r);
  }).listen(0, "127.0.0.1", () => ok(s));
});

export const rekamSinema = async (plan, out, log) => {
  const daftar = plan.scenes.flatMap((s, i) => [s.web && { type: "web", shot: s.web, i }, s.shot && { type: "hp", shot: s.shot, i }].filter(Boolean));
  const klip = await recordClips(daftar, out, log);
  const hilang = daftar.filter((_, k) => !(klip[k]?.count > FPS)).map((d) => d.shot);
  if (hilang.length) throw new Error(`rekaman ${hilang.join(", ")} gagal. Film TIDAK dibuat, coba lagi atau ganti layarnya.`);
  daftar.forEach((d, k) => {
    const x = plan.scenes[d.i];
    x.rekam = { ...x.rekam, [d.type]: { dir: String(k), count: klip[k].count, lewati: Math.floor(klip[k].count * (x.mulai ?? 0)) } };
  });
};

export const susunFilm = (plan, suara) => {
  plan.total = aturWaktu(plan.scenes, suara.map((s) => s.lama));
  if (plan.total > BATAS.detik) throw new Error(`film ${plan.total.toFixed(1)} detik, maksimal ${BATAS.detik}. Pendekkan narasinya.`);
  for (const x of plan.scenes) for (const r of Object.values(x.rekam ?? {})) {
    r.tunda = 0.9;
    r.rate = +Math.min(1.8, Math.max(0.6, (r.count - r.lewati) / FPS / Math.max(1, x.dur - r.tunda))).toFixed(3);
  }
};

export const buatAudio = (plan, suara, out) => {
  const mulai = (...t) => plan.scenes.find((s) => t.includes(s.type)).start;
  const film = {
    total: plan.total, tKoin: mulai("wujud", "kumpul"), tLogo: mulai("logo"), tAlat: mulai("laptop", "hp", "berdua"), tAkhir: mulai("penutup"), tAlamat: plan.scenes.at(-1).waktuAlamat,
    pindah: plan.scenes.slice(1).filter((s) => !["logo", "penutup"].includes(s.type)).map((s) => s.start), seed: plan.seed, nada: (plan.seed % 6) - 3,
    suara: suara.map((s, i) => s.berkas && { berkas: s.berkas, di: plan.scenes[i].start + plan.scenes[i].jeda }).filter(Boolean),
  };
  const data = join(out, "musik.json"), audio = join(out, "audio.wav");
  writeFileSync(data, JSON.stringify(film));
  jalan(process.env.PYTHON || "python3", [join(DIR, "musik.py"), data, audio, FFMPEG]);
  return audio;
};

export const bukaFilm = async (plan, out) => {
  const server = await layani(out), browser = await launchChromium({ args: GL });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  const galat = [];
  page.on("pageerror", (e) => galat.push(e.message));
  page.on("console", (m) => m.type() === "error" && galat.push(m.text()));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => Boolean(window.build), null, { timeout: 20000 }).catch(() => { throw new Error(`film gagal dimuat: ${galat.join("; ")}`); });
  await page.evaluate((p) => window.build(p), plan);
  return {
    frame: async (t) => Buffer.from((await page.evaluate((x) => window.render(x), t)).split(",")[1], "base64"),
    tutup: async () => { await browser.close(); server.close(); },
  };
};

export const cuplikFilm = async (plan, out) => {
  const dir = join(out, "cuplik"), film = await bukaFilm(plan, out);
  mkdirSync(dir, { recursive: true });
  let n = 0;
  for (const s of plan.scenes) for (const k of [0.12, 0.45, 0.85]) writeFileSync(join(dir, `${String(++n).padStart(2, "0")}.jpg`), await film.frame(s.start + s.dur * k));
  await film.tutup();
  jalan(FFMPEG, ["-y", "-loglevel", "error", "-i", join(dir, "%02d.jpg"), "-vf", `scale=270:480,tile=6x${Math.ceil(n / 6)}`, "-frames:v", "1", join(out, "cuplik.jpg")]);
};

export const renderFilm = async (plan, audio, out, log) => {
  const dir = join(out, "film"), jumlah = Math.round(plan.total * FPS), pekerja = Math.min(4, availableParallelism());
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  let berikut = 0;
  await Promise.all(Array.from({ length: pekerja }, async () => {
    const film = await bukaFilm(plan, out);
    try {
      while (berikut < jumlah) {
        const awal = berikut;
        berikut += 30;
        for (let f = awal; f < Math.min(awal + 30, jumlah); f++) writeFileSync(join(dir, `${String(f).padStart(5, "0")}.jpg`), await film.frame(f / FPS));
        if (awal % 300 === 0) log(`frame ${awal}/${jumlah}`);
      }
    } finally {
      await film.tutup();
    }
  }));
  const video = join(out, "leosiqra-promo.mp4"), sampul = join(out, "cover.jpg");
  jalan(FFMPEG, ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "%05d.jpg"), "-i", audio, "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", "6M", "-bufsize", "12M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-t", plan.total.toFixed(3), "-movflags", "+faststart", video]);
  const s = plan.scenes[0], film = join(dir, `${String(Math.round((s.start + s.dur * 0.7) * FPS)).padStart(5, "0")}.jpg`);
  jalan(FFMPEG, ["-y", "-loglevel", "error", "-i", film, "-q:v", "3", sampul]);
  return { video, sampul };
};

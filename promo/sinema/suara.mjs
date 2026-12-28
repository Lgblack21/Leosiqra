import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
export const SUARA = "Vindemiatrix";
const MODEL = process.env.PROMO_GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";
export const BATAS_TEKS = 1400;
const REPO = process.env.PROMO_REPO || "Lgblack21/Leosiqra";
const GAYA = "soft, warm and natural, talking to one close friend";
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

export const ucapan = (say) => String(say).replace(/leosiqra\s+titik\s+com|leosiqra\.com/gi, "Leo Sikra dot kom").replace(/leosiqra/gi, "Leo Sikra").replace(/\s+/g, " ").trim();
export const teksSuara = (scenes) => scenes.map((s) => ucapan(s.say)).join(" <short pause> ");

export const suaraGemini = async (teks, kunci, log = console.log) => {
  for (let coba = 1; ; coba++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": kunci },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: teks, speech_metadata: { style: GAYA } }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: SUARA } } } },
      }),
    });
    const isi = await res.text();
    const data = res.ok ? JSON.parse(isi).candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData : null;
    if (data) return { audio: Buffer.from(data.data, "base64"), mime: data.mimeType };
    const alasan = `Gemini ${res.status}: ${isi.replaceAll(kunci, "***").replace(/\s+/g, " ").slice(0, 300)}`;
    if (coba === 3 || (!res.ok && res.status !== 429 && res.status < 500)) throw new Error(alasan);
    log(`${alasan}, coba lagi`);
    await tidur(35_000);
  }
};

const ff = (args, opsi = {}) => {
  const r = spawnSync(FFMPEG, ["-hide_banner", ...args], { maxBuffer: 256 * 1024 * 1024, ...opsi });
  if (r.status !== 0) throw new Error(`ffmpeg gagal: ${String(r.stderr).slice(-300)}`);
  return r;
};

export const simpanWav = ({ audio, mime }, berkas) => {
  if (audio.subarray(0, 4).toString() === "RIFF") return writeFileSync(berkas, audio);
  const laju = /rate=(\d+)/.exec(mime ?? "")?.[1] ?? "24000";
  ff(["-y", "-f", "s16le", "-ar", laju, "-ac", "1", "-i", "pipe:0", berkas], { input: audio });
};

export const potong = (berkas, scenes, out) => {
  const log = String(ff(["-i", berkas, "-af", "silencedetect=n=-38dB:d=0.1", "-f", "null", "-"]).stderr);
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(log), total = +m[1] * 3600 + +m[2] * 60 + +m[3];
  const sunyi = [...log.matchAll(/silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((x) => [Math.max(0, +x[1]), +x[2]]);
  const awal = sunyi[0]?.[0] < 0.05 ? sunyi.shift()[1] : 0;
  const akhir = sunyi.length && sunyi.at(-1)[1] > total - 0.05 ? sunyi.pop()[0] : total;
  const berat = scenes.map((s) => { const u = ucapan(s.say); return u.length + 7 * (u.match(/[.,!?](?=\s|$)/g)?.length ?? 1); }), semua = berat.reduce((a, b) => a + b, 0);
  const lama = akhir - awal, laju = scenes.reduce((a, s) => a + ucapan(s.say).length, 0) / lama;
  if (laju < 7 || laju > 24) throw new Error(`panjang suara tidak wajar (${lama.toFixed(1)} detik)`);
  const n = scenes.length - 1;
  if (sunyi.length < n) throw new Error(`jeda suara kurang (${sunyi.length} dari ${n})`);
  const harap = berat.map((b) => (b / semua) * lama);
  const cocok = (a, b, k) => (b - a < 0.3 ? -Infinity : -2.4 * Math.abs(Math.log((b - a) / harap[k])));
  const jeda = (j) => Math.min(0.7, sunyi[j][1] - sunyi[j][0]) * 6;
  const terbaik = Array.from({ length: n }, () => Array(sunyi.length).fill(-Infinity)), dari = terbaik.map((x) => [...x]);
  for (let k = 0; k < n; k++) for (let j = k; j < sunyi.length; j++) {
    if (!k) terbaik[k][j] = cocok(awal, sunyi[j][0], k) + jeda(j);
    else for (let i = k - 1; i < j; i++) {
      const v = terbaik[k - 1][i] + cocok(sunyi[i][1], sunyi[j][0], k) + jeda(j);
      if (v > terbaik[k][j]) { terbaik[k][j] = v; dari[k][j] = i; }
    }
  }
  const pilih = [];
  if (n) {
    const ujung = terbaik[n - 1].map((v, j) => v + cocok(sunyi[j][1], akhir, n)), puncak = Math.max(...ujung);
    if (!Number.isFinite(puncak)) throw new Error("suara tidak bisa dipotong per adegan");
    for (let k = n - 1, j = ujung.indexOf(puncak); k >= 0; j = dari[k][j], k--) pilih.unshift(j);
  }
  return scenes.map((_, i) => {
    const a = i ? sunyi[pilih[i - 1]][1] - 0.04 : Math.max(0, awal - 0.04), b = i < n ? sunyi[pilih[i]][0] + 0.09 : Math.min(total, akhir + 0.1);
    const file = `scene-${i}.wav`;
    ff(["-y", "-i", berkas, "-af", `atrim=${a.toFixed(3)}:${b.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=${Math.max(0, b - a - 0.04).toFixed(3)}:d=0.04`, "-ar", "48000", "-ac", "1", join(out, file)]);
    const puncak = Number(/max_volume: (-?[\d.]+)/.exec(String(ff(["-i", join(out, file), "-af", "volumedetect", "-f", "null", "-"]).stderr))?.[1] ?? -99);
    if (puncak < -30) throw new Error(`potongan suara adegan ${i + 1} kosong`);
    return { file, mulai: +a.toFixed(2), lama: +(b - a).toFixed(3) };
  });
};

const gh = (...args) => {
  const r = spawnSync("gh", ["api", ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`gh ${r.error?.message ?? r.stderr.replace(/\s+/g, " ").slice(0, 200)}`);
  return r.stdout;
};

export const bacaLog = (log) => {
  const mime = /AUDIO-MULAI (\S.*)/.exec(log)?.[1]?.trim(), ukuran = Number(/AUDIO-SELESAI (\d+)/.exec(log)?.[1]);
  const audio = Buffer.concat([...log.matchAll(/AUDIO:([A-Za-z0-9+/=]+)/g)].map((m) => Buffer.from(m[1], "base64")));
  if (!mime || !ukuran || audio.length !== ukuran) throw new Error("audio dari GitHub tidak lengkap");
  return { audio, mime };
};

const suaraGitHub = async (teks, log) => {
  const tanda = `${Date.now().toString(36)}`, alur = `repos/${REPO}/actions/workflows/suara-sinema.yml`;
  gh("-X", "POST", `${alur}/dispatches`, "-f", "ref=main", "-f", `inputs[tanda]=${tanda}`, "-f", `inputs[teks]=${teks}`);
  log("suara dibuat lewat GitHub Actions, tunggu sekitar satu menit");
  for (let i = 0; i < 40; i++) {
    await tidur(8000);
    const run = JSON.parse(gh(`${alur}/runs?per_page=10`)).workflow_runs.find((r) => r.display_title.includes(tanda));
    if (run?.status !== "completed") continue;
    if (run.conclusion !== "success") throw new Error(`workflow suara ${run.conclusion}: ${run.html_url}`);
    return bacaLog(gh(`repos/${REPO}/actions/jobs/${JSON.parse(gh(`repos/${REPO}/actions/runs/${run.id}/jobs`)).jobs[0].id}/logs`));
  }
  throw new Error("workflow suara tidak selesai dalam lima menit");
};

export const suaraSinema = async (plan, out, log = console.log) => {
  const utuh = process.env.PROMO_SUARA_SINEMA, mentah = join(out, "suara-utuh.wav");
  if (utuh && existsSync(utuh)) writeFileSync(mentah, readFileSync(utuh));
  else if (process.env.GEMINI_API_KEY) simpanWav(await suaraGemini(teksSuara(plan.scenes), process.env.GEMINI_API_KEY, log), mentah);
  else simpanWav(await suaraGitHub(teksSuara(plan.scenes), log), mentah);
  const simpanan = join(out, "..", "state", "suara-sinema.wav");
  if (utuh !== simpanan) writeFileSync(simpanan, readFileSync(mentah));
  const hasil = potong(mentah, plan.scenes, out);
  writeFileSync(join(out, "voice.json"), JSON.stringify(hasil.map(({ file }) => ({ file, words: [] }))));
  log(`suara dipotong: ${hasil.map((h) => `${h.mulai}+${h.lama}`).join(" ")}`);
  return `gemini:${SUARA}`;
};

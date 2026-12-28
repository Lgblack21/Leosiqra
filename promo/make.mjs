// Bikin 1 video promo harian (1080x1920, untuk Reels & Shorts) lalu kirim ke Telegram.
//
//   node make.mjs            → render + kirim ke Telegram (kalau token ada)
//   node make.mjs --no-send  → render saja (hasil di promo/out/)
//
// Env: PROMO_SECRET (+ PROMO_API_URL) → naskah AI & kiriman Telegram lewat
//      Worker Leosiqra; atau langsung: OPENROUTER_API_KEY, TELEGRAM_BOT_TOKEN +
//      TELEGRAM_CHAT_ID. Tanpa AI → naskah cadangan. PROMO_SEED (opsional),
//      FFMPEG_PATH (default "ffmpeg"), PYTHON (default "python3").
//      OPENAI_API_KEY → suara manusia (tanpa ini: edge-tts). DEMO_EMAIL +
//      DEMO_PASSWORD → rekaman aplikasi asli untuk scene "device" (tanpa ini:
//      ilustrasi).
import { launchChromium } from "./browser.mjs";
import { layoutQA, videoQA, verdict, describe } from "./qa.mjs";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { buildPlan, SHOT_TO_SCREEN } from "./plan.mjs";
import { promoFetch } from "./api.mjs";
import { renderMusic } from "./music.mjs";
import { synthesizeVoice } from "./voice.mjs";
import { recordClips } from "./record.mjs";
import { pembuka, susunan } from "./beda.mjs";
import { suaraSinema } from "./sinema/suara.mjs";
import { buatAudio, cuplikFilm, rekamSinema, renderFilm, susunFilm } from "./sinema/render.mjs";
import { buildLessons, fetchPlaybook } from "./lessons.mjs";

const DIR = dirname(fileURLToPath(import.meta.url));
const OUT = join(DIR, "out");
const STATE = join(DIR, "state");
const HISTORY = join(STATE, "history.json");
const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
const FPS = 30;
const SEND = !process.argv.includes("--no-send") && !process.argv.includes("--cuplik");

// Durasi minimum tiap tipe scene (detik) — animasinya butuh waktu segini.
const MIN_DUR = { hook: 2, number: 3, list: 3.4, mythfact: 3.6, quiz: 4.2, phone: 3.4, device: 4.2, layar: 4.2, chat: 5, split: 4.6, komentar: 3, mozaik: 3.6, cta: 3.4 };
const TAHAN_KARTU = 2.1;
const CLIP_MAX_RATE = 1.7; // rekaman boleh dipercepat sampai segini
const LEAD = 0.25; // voice mulai sedikit setelah scene masuk

const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.slice(0, 3).join(" ")}… gagal:\n${(r.stderr || "").slice(-1500)}`);
  return r;
};

const audioDuration = (file) => {
  const r = spawnSync(FFMPEG, ["-hide_banner", "-i", file], { encoding: "utf8" });
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr || "");
  if (!m) throw new Error(`durasi ${file} tidak terbaca`);
  return +m[1] * 3600 + +m[2] * 60 + +m[3];
};

// Riwayat disimpan di Worker (R2) kalau PROMO_SECRET ada — mesin pembuat video
// (GitHub Actions / Claude Code routine) selalu mulai bersih tiap hari.
const loadHistory = async () => {
  if (process.env.PROMO_SECRET) {
    const res = await promoFetch("/api/promo/history");
    if (res.ok) return (await res.json()).items ?? [];
    log(`riwayat dari Worker gagal (${res.status}), pakai lokal`);
  }
  try {
    return JSON.parse(readFileSync(HISTORY, "utf8"));
  } catch {
    return [];
  }
};

const saveHistory = async (items) => {
  const trimmed = items.slice(-365);
  writeFileSync(HISTORY, JSON.stringify(trimmed, null, 2));
  if (process.env.PROMO_SECRET) {
    const res = await promoFetch("/api/promo/history", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items: trimmed }),
    });
    if (!res.ok) log(`simpan riwayat ke Worker gagal (${res.status})`);
  }
};

const fontsHref = (font) => {
  const fam = [...new Set([font.head, font.body])].map((f) => `family=${f.replace(/ /g, "+")}:wght@400;600;700;800;900`);
  // Archivo Black & DM Serif Display cuma punya 1 bobot.
  const fixed = fam.map((f) => (/Archivo\+Black|DM\+Serif\+Display/.test(f) ? f.replace(/:wght@[\d;]+/, "") : f));
  return `https://fonts.googleapis.com/css2?${fixed.join("&")}&family=Noto+Color+Emoji&display=block`;
};

// Kirim ke Telegram: lewat Worker Leosiqra (PROMO_SECRET — token bot tetap di
// Cloudflare) atau langsung ke Bot API (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID).
const telegramTarget = () => {
  if (process.env.PROMO_SECRET) {
    return { kind: "worker" };
  }
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) return { kind: "direct" };
  return null;
};

const appendField = (form, key, value) => {
  if (value instanceof Blob) form.append(key, value, key === "video" ? "leosiqra-promo.mp4" : "cover.jpg");
  else form.append(key, value);
};

const postTelegram = async ({ text, video }) => {
  const target = telegramTarget();
  if (!target) {
    log("Tujuan Telegram tidak dikonfigurasi — lewati pengiriman.");
    return;
  }
  if (target.kind === "worker") {
    const form = new FormData();
    form.append("text", text);
    if (video) for (const [k, v] of Object.entries(video)) appendField(form, k, v);
    const res = await promoFetch("/api/promo/telegram", { method: "POST", body: form });
    if (!res.ok) throw new Error(`Worker promo/telegram ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return (await res.json().catch(() => ({}))).messageId;
  }
  const api = (m) => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${m}`;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (video) {
    const form = new FormData();
    form.append("chat_id", chatId);
    form.append("supports_streaming", "true");
    for (const [k, v] of Object.entries(video)) appendField(form, k, v);
    const res = await fetch(api("sendVideo"), { method: "POST", body: form });
    if (!res.ok) throw new Error(`Telegram sendVideo ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const res = await fetch(api("sendMessage"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
  });
  if (!res.ok) throw new Error(`Telegram sendMessage ${res.status}: ${(await res.text()).slice(0, 300)}`);
};

const escHtml = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

// Tautan ke situs di caption/deskripsi: tanpa ini views YouTube tidak punya jalan ke
// pendaftaran. UTM per video supaya klik bisa diatribusikan begitu analitik terpasang.
const siteLink = (id) => `https://www.leosiqra.com/?utm_source=shorts&utm_medium=video&utm_campaign=${encodeURIComponent(id)}`;

// Posting otomatis: unggah video ke Worker + daftarkan antrean (19:00 WIB).
// Worker yang memposting ke Instagram/YouTube kalau token sudah dipasang.
const queuePosting = async (plan, videoPath, id) => {
  if (!process.env.PROMO_SECRET) return null;
  try {
    const up = await promoFetch(`/api/promo/upload?id=${id}`, { method: "PUT", headers: { "content-type": "video/mp4" }, body: readFileSync(videoPath) });
    if (!up.ok) throw new Error(`upload ${up.status}: ${(await up.text()).slice(0, 150)}`);
    const hook = pembuka(plan.scenes[0]) || plan.topic;
    const res = await promoFetch("/api/promo/queue", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, title: hook, caption: `${plan.caption}\n\n📲 Coba gratis 14 hari: ${siteLink(id)}\n\n${plan.hashtags.join(" ")}`, postAt: process.env.PROMO_POST_AT || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`queue ${res.status}: ${JSON.stringify(data).slice(0, 150)}`);
    const on = data.enabled || {};
    log(on.ig || on.yt || on.fb || on.th ? `antrean posting ${data.postAt} (IG ${on.ig ? "aktif" : "belum"}, YouTube ${on.yt ? "aktif" : "belum"}, Facebook ${on.fb ? "aktif" : "belum"}, Threads ${on.th ? "aktif" : "belum"})` : "antrean tersimpan; posting otomatis belum aktif (token IG/YouTube belum dipasang)");
    return data;
  } catch (error) {
    log(`antrean posting gagal (${error.message}) — video tetap dikirim ke Telegram`);
    return null;
  }
};

const sendTelegram = async (plan, videoPath, coverPath, id, queued) => {
  const hook = pembuka(plan.scenes[0]) || plan.topic;
  const fullCaption = `${plan.caption}\n\n${plan.hashtags.join(" ")}`;
  const text = `📋 <b>Caption</b> (tap untuk copy — sama untuk Reels &amp; Shorts):\n<pre>${escHtml(fullCaption)}</pre>\n\n📝 <b>Judul Shorts</b>:\n<pre>${escHtml(`${hook} #shorts`.slice(0, 95))}</pre>`;
  const messageId = await postTelegram({
    text,
    video: {
      id,
      schedule: queued ? "1" : "0",
      video: new Blob([readFileSync(videoPath)], { type: "video/mp4" }),
      thumbnail: new Blob([readFileSync(coverPath)], { type: "image/jpeg" }),
      caption: `🎬 Video promo hari ini\n“${hook}”\n\nFormat: ${plan.formatLabel} · Topik: ${plan.topic}\n\nNilai pakai tombol di bawah, atau balas video ini dengan catatan — tim konten belajar dari situ besok.${queued && queued.enabled && (queued.enabled.ig || queued.enabled.yt || queued.enabled.fb || queued.enabled.th) ? `\n\n📅 Diposting otomatis ${new Date(queued.postAt).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })} WIB ke ${[queued.enabled.ig && "Instagram", queued.enabled.yt && "YouTube", queued.enabled.fb && "Facebook", queued.enabled.th && "Threads"].filter(Boolean).join(" & ")} — tekan ⛔ kalau tidak mau.` : ""}`,
      width: "1080",
      height: "1920",
      duration: String(Math.round(plan.total)),
    },
  });
  log("Terkirim ke Telegram.");
  return messageId;
};

const prepareClips = async (plan) => {
  if (!plan.scenes.some((s) => s.shot)) return;
  const clips = await recordClips(plan.scenes, OUT, log);
  const hilang = [];
  plan.scenes.forEach((sc, i) => {
    if (!sc.shot) return;
    if (clips[i]?.count > FPS) sc.clip = { ...clips[i], dir: `out/frames/${i}/`, lewati: Math.floor(clips[i].count * (sc.mulai ?? 0)) };
    else if (sc.type === "hook") delete sc.shot;
    else if (SHOT_TO_SCREEN[sc.shot]) {
      log(`scene ${i} (${sc.shot}) tanpa rekaman → ilustrasi`);
      Object.assign(sc, { type: "phone", screen: SHOT_TO_SCREEN[sc.shot], shot: undefined });
    } else hilang.push(sc.shot);
  });
  if (hilang.length) throw new Error(`rekaman ${hilang.join(", ")} gagal dan tidak punya ilustrasi. Video TIDAK dibuat, coba lagi.`);
};

// Bersihkan hasil render lama di out/, tapi JANGAN hapus catatan kerja routine
// (log render `> out/render.log`, out/lessons.md, draft-raw, file Tower). Dulu
// rmSync(out/) menghapusnya juga — log render yang sedang ditulis ikut hilang
// (kesalahan/log-render-di-out-terhapus).
const KEEP_IN_OUT = /\.(log|md)$|^(draft|tower|catatan|notes)[\w.-]*$/i;
const cleanOut = () => {
  mkdirSync(OUT, { recursive: true });
  for (const name of readdirSync(OUT)) {
    if (KEEP_IN_OUT.test(name)) continue;
    rmSync(join(OUT, name), { recursive: true, force: true });
  }
};

const pilihKartu = (sc, i, scenes) => {
  if (sc.angkat === false || sc.type === "hook" || !sc.clip.kartu?.length) return null;
  const bisa = sc.clip.kartu.filter((k) => k.f >= sc.clip.lewati);
  if (typeof sc.angkat === "string") {
    const cari = sc.angkat.toLowerCase();
    const cocok = bisa.filter((k) => k.teks.toLowerCase().includes(cari)).sort((a, b) => a.w * a.h - b.w * b.h)[0];
    if (!cocok) log(`scene ${i}: kartu "${sc.angkat}" tidak ketemu. Ada: ${bisa.map((k) => k.teks.slice(0, 30)).join(" | ")}`);
    return cocok ?? null;
  }
  const dipakai = new Set(scenes.slice(0, i).map((s) => s.kartu?.teks));
  return bisa.filter((k) => !dipakai.has(k.teks)).sort((a, b) => b.nilai - a.nilai)[0] ?? null;
};

const aturKlip = (sc, i, scenes) => {
  const { clip } = sc;
  const sisa = (clip.count - clip.lewati) / clip.fps;
  const kartu = pilihKartu(sc, i, scenes);
  const tahan = kartu ? TAHAN_KARTU : 0;
  sc.dur = +Math.max(sc.dur, Math.min(sisa / 1.6 + tahan + 0.3, 7.5)).toFixed(3);
  const main = sc.dur - 0.3 - tahan;
  clip.rate = +Math.min(kartu ? 2.4 : CLIP_MAX_RATE, Math.max(1, sisa / main)).toFixed(3);
  const waktu = (f) => sc.start + 0.15 + (f - clip.lewati) / clip.fps / clip.rate;
  if (kartu) {
    const mulai = Math.min(Math.max(waktu(kartu.f), sc.start + 0.9), sc.start + sc.dur - tahan - 0.1);
    sc.kartu = { ...kartu, src: `${clip.dir}${kartu.berkas}`, mulai: +mulai.toFixed(3), akhir: +(mulai + tahan).toFixed(3) };
  }
  sc.ketukan = (clip.ketukan ?? []).filter((k) => k.f >= clip.lewati).map((k) => {
    const t = waktu(k.f);
    return { ...k, t: +(sc.kartu && t > sc.kartu.mulai ? t + tahan : t).toFixed(3) };
  }).filter((k) => k.t < sc.start + sc.dur - 0.3);
};

const suaraKosong = (plan) => {
  const voice = plan.scenes.map((s, i) => {
    let t = 0;
    const words = String(s.say || "").split(" ").filter(Boolean).map((w) => {
      const mulai = t;
      t += 0.16 + w.length * 0.045 + (/[.,!?]$/.test(w) ? 0.22 : 0);
      return [+mulai.toFixed(3), +(t - 0.04).toFixed(3), w];
    });
    if (!words.length) return { file: null, words: [] };
    const file = `scene-${i}.wav`;
    run(FFMPEG, ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", t.toFixed(2), join(OUT, file)]);
    return { file, words };
  });
  writeFileSync(join(OUT, "voice.json"), JSON.stringify(voice));
  return "tanpa suara";
};

const selesaikan = async (plan, { videoPath, coverPath, voiceName, history, qaLayout }) => {
  // Gerbang mutu 2: hasil akhir (resolusi, durasi, audio, loudness, hitam/beku/hening).
  const qaVideo = videoQA(FFMPEG, videoPath, plan);
  const vVideo = verdict(qaVideo);
  qaVideo.forEach((i) => log("QA video:", describe(i)));
  writeFileSync(join(OUT, "qa.json"), JSON.stringify({ ok: vVideo.ok, layout: qaLayout, video: qaVideo }, null, 2));
  if (!vVideo.ok) throw new Error(`QA video gagal: ${vVideo.heavy.map(describe).join("; ")} — TIDAK dikirim. Lihat out/qa.json.`);
  log(`QA lulus (${qaVideo.length + qaLayout.length} peringatan).`);

  // 5) Simpan caption + riwayat, lalu kirim.
  writeFileSync(join(OUT, "caption.txt"), `${plan.caption}\n\n${plan.hashtags.join(" ")}\n`);
  if (!SEND) {
    log("--no-send: video tidak dikirim & riwayat tidak diubah.");
    return;
  }
  const id = `${plan.date.slice(0, 10)}-${plan.seed.toString(36)}`;
  const queued = await queuePosting(plan, videoPath, id);
  const tgMessageId = await sendTelegram(plan, videoPath, coverPath, id, queued);
  history.push({
    id,
    tgMessageId,
    date: plan.date.slice(0, 10),
    format: plan.format,
    topic: plan.topic,
    hook: pembuka(plan.scenes[0]),
    palette: plan.style.palette.name,
    source: plan.source,
    promo: plan.promo,
    style: `${plan.style.background}/${plan.style.transition}/${plan.style.font.head}/${plan.style.subtitle}`,
    fitur: plan.fitur,
    bentuk: plan.bentuk,
    latar: plan.style.background,
    interaktif: plan.interaktif,
    teks: plan.style.teks,
    susunan: susunan(plan.scenes),
    screens: plan.scenes.filter((s) => s.type === "phone").map((s) => s.screen),
    shots: plan.shots ?? plan.scenes.filter((s) => s.clip).map((s) => s.shot),
    kind: plan.sinema || plan.scenes.some((s) => s.clip) ? "real" : "2d",
    voice: voiceName,
    dur: Math.round(plan.total),
    seed: plan.seed,
    wujud: plan.wujud,
  });
  await saveHistory(history);
};

const buatSinema = async (plan, history) => {
  const tanpaSuara = process.env.PROMO_TANPA_SUARA === "1";
  if (tanpaSuara && SEND) throw new Error("PROMO_TANPA_SUARA hanya untuk --no-send");
  await rekamSinema(plan, OUT, log);
  writeFileSync(join(OUT, "plan.json"), JSON.stringify(plan, null, 2));
  const nomorTiga = () => suaraSinema(plan, OUT, log).catch((e) => log(`suara Gemini gagal (${e.message}), pakai suara harian`));
  const voiceName = tanpaSuara ? suaraKosong(plan) : (await nomorTiga()) ?? (await synthesizeVoice(join(OUT, "plan.json"), OUT, log));
  log(`suara ${voiceName}`);
  const suara = JSON.parse(readFileSync(join(OUT, "voice.json"), "utf8")).map((v) => (v.file ? { berkas: join(OUT, v.file), lama: audioDuration(join(OUT, v.file)) } : { lama: 0 }));
  susunFilm(plan, suara);
  writeFileSync(join(OUT, "plan.json"), JSON.stringify(plan, null, 2));
  log(`durasi ${plan.total.toFixed(1)} dtk, ${plan.scenes.length} adegan`);
  if (process.argv.includes("--cuplik")) {
    await cuplikFilm(plan, OUT);
    log("--cuplik: lihat out/cuplik.jpg, video tidak dirender.");
    return;
  }
  const audio = buatAudio(plan, suara, OUT), mulai = Date.now();
  const { video, sampul } = await renderFilm(plan, audio, OUT, log);
  log(`render film ${((Date.now() - mulai) / 1000).toFixed(0)} dtk → ${video}`);
  await selesaikan(plan, { videoPath: video, coverPath: sampul, voiceName, history, qaLayout: [] });
};

const main = async () => {
  // Naskah dari routine biasanya ada di out/script.json — amankan dulu ke
  // state/ sebelum out/ dibersihkan.
  if (process.env.PROMO_SCRIPT_FILE) {
    const keep = join(STATE, "script.json");
    if (existsSync(process.env.PROMO_SCRIPT_FILE)) {
      mkdirSync(STATE, { recursive: true });
      writeFileSync(keep, readFileSync(process.env.PROMO_SCRIPT_FILE));
      process.env.PROMO_SCRIPT_FILE = keep;
    } else if (existsSync(keep)) {
      // render uji sebelumnya sudah memindah naskah ke state/ dan menghapus out/
      log(`naskah ${process.env.PROMO_SCRIPT_FILE} tidak ada — pakai salinan ${keep}`);
      process.env.PROMO_SCRIPT_FILE = keep;
    } else {
      // dulu diam-diam memakai naskah cadangan DAN langsung mengirim — jangan lagi
      throw new Error(`PROMO_SCRIPT_FILE=${process.env.PROMO_SCRIPT_FILE} tidak ditemukan (juga tidak ada ${keep}). Video TIDAK dibuat.`);
    }
  }
  cleanOut();
  mkdirSync(STATE, { recursive: true });

  const history = await loadHistory();
  const seed = Number(process.env.PROMO_SEED) || Math.floor(Math.random() * 2 ** 31);
  log(`seed ${seed}, riwayat ${history.length} video`);
  const lessons = buildLessons(history, await fetchPlaybook().catch(() => null));
  const plan = await buildPlan({ seed, history, lessons });
  const { FORMATS } = await import("./content.mjs");
  plan.formatLabel = FORMATS[plan.format]?.label ?? plan.format;
  log(`format ${plan.format} · topik "${plan.topic}" · naskah ${plan.source} · gaya ${plan.style.palette.name}/${plan.style.background}/${plan.style.transition}/${plan.style.font.head}`);
  writeFileSync(join(OUT, "plan.json"), JSON.stringify(plan, null, 2));

  if (plan.sinema) return buatSinema(plan, history);

  // 0) Rekam aplikasi asli untuk scene device (akun demo).
  await prepareClips(plan);
  writeFileSync(join(OUT, "plan.json"), JSON.stringify(plan, null, 2));

  const tanpaSuara = process.env.PROMO_TANPA_SUARA === "1";
  if (tanpaSuara && SEND) throw new Error("PROMO_TANPA_SUARA hanya untuk --no-send");
  // 1) Voice-over per scene + waktu tiap kata (OpenAI, cadangan edge-tts).
  const voiceName = tanpaSuara ? suaraKosong(plan) : await synthesizeVoice(join(OUT, "plan.json"), OUT, log);
  log(`suara ${voiceName}`);
  const voice = JSON.parse(readFileSync(join(OUT, "voice.json"), "utf8"));

  // 2) Timeline: durasi scene mengikuti panjang narasinya.
  let t = 0;
  const words = [];
  const voiceClips = [];
  plan.scenes.forEach((sc, i) => {
    const v = voice[i];
    const vDur = v.file ? audioDuration(join(OUT, v.file)) : 0;
    const lead = i === 0 ? 0.4 : LEAD;
    sc.start = +t.toFixed(3);
    sc.dur = +Math.max(MIN_DUR[sc.type] ?? 3, lead + vDur + 0.45).toFixed(3);
    if (sc.type === "cta") sc.dur += 1.2; // tahan endcard sedikit lebih lama
    if (sc.clip) {
      aturKlip(sc, i, plan.scenes);
    }
    if (v.file) {
      voiceClips.push({ file: join(OUT, v.file), at: sc.start + lead });
      for (const [ws, we, text] of v.words) words.push({ start: +(sc.start + lead + ws).toFixed(3), end: +(sc.start + lead + we).toFixed(3), text });
    }
    t += sc.dur;
  });
  plan.total = +t.toFixed(3);
  plan.words = words;
  log(`durasi ${plan.total.toFixed(1)} dtk, ${plan.scenes.length} scene`);

  // 3) Musik + mixing (musik diredam otomatis saat ada suara, lalu loudness ±-14 LUFS).
  const musicPath = join(OUT, "music.wav");
  renderMusic({
    duration: plan.total,
    music: plan.style.music,
    transitions: plan.scenes.slice(1).map((s) => s.start),
    ctaAt: plan.scenes.at(-1).start,
    efek: plan.scenes.flatMap((s) => [
      ...(s.interaktif ? s.ketukan ?? [] : []).map((k) => ({ t: k.t, jenis: "ketuk" })),
      ...(s.kartu ? [{ t: s.kartu.mulai, jenis: "angkat" }] : []),
      ...(s.type === "quiz" ? [{ t: s.start + Math.max(2.4, s.dur * 0.62), jenis: "benar" }] : []),
      ...(s.pilih ? [{ t: s.start + 0.55, jenis: "ketuk" }, { t: s.start + 0.8, jenis: "ketuk" }] : []),
    ]),
    outPath: musicPath,
  });
  const audioPath = join(OUT, "audio.wav");
  const inputs = ["-i", musicPath, ...voiceClips.flatMap((c) => ["-i", c.file])];
  const delays = voiceClips.map((c, i) => `[${i + 1}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${Math.round(c.at * 1000)}|${Math.round(c.at * 1000)}[v${i}]`);
  const filter = [
    ...delays,
    // apad: narasi diperpanjang dengan hening sampai akhir video — tanpa ini
    // sidechaincompress berhenti saat kata terakhir diucapkan dan ekor video
    // (endcard CTA) ikut terpotong.
    `${voiceClips.map((_, i) => `[v${i}]`).join("")}amix=inputs=${voiceClips.length}:normalize=0:duration=longest,volume=1.6,apad=whole_dur=${plan.total}[voice]`,
    `[voice]asplit=2[vk][vm]`,
    `[0:a]volume=0.32[mus]`,
    `[mus][vk]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350[duck]`,
    `[duck][vm]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=disabled,apad=whole_dur=${plan.total},atrim=0:${plan.total}[out]`,
  ].join(";");
  run(FFMPEG, ["-y", "-hide_banner", "-loglevel", "error", ...inputs, "-filter_complex", filter, "-map", "[out]", "-ar", "44100", audioPath]);

  // 4) Render frame (Chromium headless) → ffmpeg.
  const browser = await launchChromium();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(join(DIR, "stage.html")).href);
  await page.addStyleTag({ url: fontsHref(plan.style.font) }).catch((e) => log("font gagal dimuat:", e.message));
  await page.evaluate((p) => window.build(p), plan);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((img) => (img.complete ? null : new Promise((r) => (img.onload = img.onerror = r)))));
  });
  await page.evaluate(() => window.refit());
  await page.waitForTimeout(300);

  // Gerbang mutu 1: tata letak (teks keluar bingkai / bertumpuk / gambar rusak).
  const qaLayout = await layoutQA(page, plan);
  const kontras = await page.evaluate((ts) => Math.min(...ts.map((t) => window.cekLatar(t))), plan.scenes.flatMap((s) => [s.start + 0.6, s.start + s.dur * 0.7]));
  if (kontras < 3.5) qaLayout.push({ level: "berat", kind: "latar", detail: `tulisan sulit dibaca di latar ${plan.style.background}/${plan.style.palette.name} (kontras ${kontras.toFixed(1)}, minimal 3.5)` });
  const vLayout = verdict(qaLayout);
  qaLayout.forEach((i) => log("QA tata letak:", describe(i)));
  if (!vLayout.ok) {
    writeFileSync(join(OUT, "qa.json"), JSON.stringify({ stage: "layout", ok: false, issues: qaLayout }, null, 2));
    await browser.close();
    throw new Error(`QA tata letak gagal (${vLayout.heavy.length} masalah berat) — video TIDAK dirender/dikirim. Lihat out/qa.json; jalankan ulang dengan PROMO_SEED lain.`);
  }

  if (process.argv.includes("--cuplik")) {
    const dir = join(OUT, "cuplik");
    mkdirSync(dir, { recursive: true });
    let n = 0;
    for (const sc of plan.scenes) for (const k of [0.05, 0.2, 0.38, 0.56, 0.74, 0.92]) {
      await page.evaluate((x) => window.renderAt(x), sc.start + sc.dur * k);
      await page.screenshot({ path: join(dir, `${String(++n).padStart(2, "0")}.jpg`), type: "jpeg", quality: 85 });
    }
    await browser.close();
    run(FFMPEG, ["-y", "-loglevel", "error", "-i", join(dir, "%02d.jpg"), "-vf", `scale=360:640,tile=6x${Math.ceil(n / 6)}`, "-frames:v", "1", join(OUT, "cuplik.jpg")]);
    log("--cuplik: lihat out/cuplik.jpg, video tidak dirender.");
    return;
  }

  const coverPath = join(OUT, "cover.jpg");
  const hookEnd = plan.scenes[0].start + plan.scenes[0].dur - 0.5;
  await page.evaluate((x) => window.renderAt(x), Math.min(1.6, hookEnd));
  await page.screenshot({ path: coverPath, type: "jpeg", quality: 90 });

  const videoPath = join(OUT, "leosiqra-promo.mp4");
  const ff = spawn(FFMPEG, [
    "-y", "-hide_banner", "-loglevel", "error",
    "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    "-i", audioPath,
    "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "192k", "-t", plan.total.toFixed(3), "-movflags", "+faststart", videoPath,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  let ffExited = false;
  const ffDone = new Promise((res, rej) =>
    ff.on("close", (code) => {
      ffExited = true;
      if (code === 0) res();
      else rej(new Error(`ffmpeg keluar ${code}`));
    })
  );
  ff.stdin.on("error", () => {}); // EPIPE kalau ffmpeg berhenti duluan — ditangani lewat ffExited

  const frames = Math.ceil(plan.total * FPS);
  const started = Date.now();
  for (let f = 0; f < frames; f++) {
    await page.evaluate((x) => window.renderAt(x), f / FPS);
    const buf = await page.screenshot({ type: "jpeg", quality: 92 });
    if (ffExited) throw new Error(`ffmpeg berhenti di frame ${f}/${frames}`);
    // Jangan menunggu "drain" selamanya kalau ffmpeg keburu keluar.
    if (!ff.stdin.write(buf)) await Promise.race([new Promise((r) => ff.stdin.once("drain", r)), ffDone.catch(() => {})]);
    if (f % 150 === 0) log(`frame ${f}/${frames}`);
  }
  ff.stdin.end();
  await ffDone;
  await browser.close();
  if (!existsSync(videoPath)) throw new Error("video tidak terbentuk");
  log(`render ${frames} frame dalam ${((Date.now() - started) / 1000).toFixed(0)} dtk → ${videoPath}`);
  await selesaikan(plan, { videoPath, coverPath, voiceName, history, qaLayout });
};

main().catch(async (error) => {
  console.error(error);
  // Kabari kalau gagal, supaya tidak diam-diam tidak ada video.
  if (SEND) {
    await postTelegram({ text: `⚠️ Video promo hari ini gagal dibuat: ${escHtml(String(error.message).slice(0, 300))}` }).catch((e) =>
      console.error("Gagal mengirim pesan error:", e.message)
    );
  }
  process.exit(1);
});

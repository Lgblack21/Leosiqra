// Menyusun rencana video hari ini: format & topik (tidak mengulang riwayat),
// naskah (AI, dengan cadangan naskah bawaan), dan gaya visual/musik acak.
import { promoFetch } from "./api.mjs";
import { FORMATS, FORMAT_ORDER, FEATURES, FALLBACK_SCRIPTS, FALLBACK_CAPTION_TAIL, VALUE_CAPTION_TAIL, OFFER, HANDLES } from "./content.mjs";
import { OPENAI_VOICES } from "./voice.mjs";
import { SHOTS as REKAMAN } from "./record.mjs";
import { readFileSync } from "node:fs";
import { BENTUK, rencana } from "./jadwal.mjs";
import { LATAR, glslLatar } from "./latar.mjs";
import { namaWujud, pakaiSinema } from "./sinema/naskah.mjs";
import { cekBeda } from "./beda.mjs";

// RNG ber-seed (mulberry32) — seed dicetak di log supaya video bisa dibuat ulang persis.
export const makeRng = (seed) => {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min, max) => Math.floor(next() * (max - min + 1)) + min,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle: (arr) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
};

export const PALETTES = [
  { name: "indigo", bg1: "#1e1b4b", bg2: "#4338ca", accent: "#a5b4fc", pop: "#facc15", text: "#ffffff", card: "#ffffff", ink: "#0f172a" },
  { name: "emerald", bg1: "#022c22", bg2: "#047857", accent: "#6ee7b7", pop: "#fde047", text: "#ffffff", card: "#ffffff", ink: "#052e16" },
  { name: "sunset", bg1: "#4c0519", bg2: "#ea580c", accent: "#fdba74", pop: "#fef08a", text: "#ffffff", card: "#fff7ed", ink: "#431407" },
  { name: "ocean", bg1: "#082f49", bg2: "#0891b2", accent: "#67e8f9", pop: "#f0abfc", text: "#ffffff", card: "#ffffff", ink: "#083344" },
  { name: "grape", bg1: "#2e1065", bg2: "#c026d3", accent: "#f5d0fe", pop: "#fde047", text: "#ffffff", card: "#ffffff", ink: "#3b0764" },
  { name: "midnight", bg1: "#020617", bg2: "#1e293b", accent: "#38bdf8", pop: "#a3e635", text: "#f8fafc", card: "#0f172a", ink: "#f8fafc" },
  { name: "cream", bg1: "#fef3c7", bg2: "#fde68a", accent: "#b45309", pop: "#dc2626", text: "#1c1917", card: "#ffffff", ink: "#1c1917" },
  { name: "mint", bg1: "#ecfdf5", bg2: "#a7f3d0", accent: "#047857", pop: "#7c3aed", text: "#064e3b", card: "#ffffff", ink: "#064e3b" },
  { name: "neon", bg1: "#09090b", bg2: "#18181b", accent: "#22d3ee", pop: "#f472b6", text: "#fafafa", card: "#18181b", ink: "#fafafa" },
  { name: "rose", bg1: "#fff1f2", bg2: "#fecdd3", accent: "#be123c", pop: "#4f46e5", text: "#4c0519", card: "#ffffff", ink: "#4c0519" },
];
export const BACKGROUNDS = Object.keys(LATAR);
export const FONTS = [
  { head: "Plus Jakarta Sans", body: "Plus Jakarta Sans", weight: 800 },
  { head: "Bricolage Grotesque", body: "Plus Jakarta Sans", weight: 800 },
  { head: "Space Grotesk", body: "Inter", weight: 700 },
  { head: "Poppins", body: "Poppins", weight: 800 },
  { head: "Archivo Black", body: "Inter", weight: 400 },
  { head: "DM Serif Display", body: "Plus Jakarta Sans", weight: 400 },
];
export const TRANSITIONS = ["kubus", "tembus", "slide", "zoom", "wipe", "flip", "blur", "whip", "rise", "spin"];
export const TEKS = ["sapu", "balik", "jatuh", "pop"];
export const SUBTITLE_STYLES = ["pill", "karaoke", "bold"];
const SCREENS = ["quick", "scan", "voice", "ai", "savings", "budget", "debt", "level", "stats", "market", "recurring", "tax"];
const SCENE_TYPES = ["hook", "chat", "split", "komentar", "mozaik", "number", "list", "mythfact", "quiz", "phone", "device", "layar", "cta"];
const PEMBUKA = ["hook", "chat", "split", "komentar", "layar"];
// Scene "device" = rekaman aplikasi asli (record.mjs SHOTS) di HP 3D.
export const SHOTS = Object.keys(REKAMAN);
export const CAMERAS = ["orbit", "push", "tilt", "float", "sweep"];
// Layar ilustrasi ↔ shot rekaman untuk fitur yang sama (cadangan dua arah).
export const SCREEN_TO_SHOT = { quick: "quick", ai: "ai", savings: "savings", budget: "budget", stats: "stats", recurring: "recurring" };
export const SHOT_TO_SCREEN = { quick: "quick", scan: "scan", stats: "stats", budget: "budget", savings: "savings", ai: "ai", recurring: "recurring", hutang: "debt", investasi: "market" };
// Bagian layar yang paling menarik per shot (0 = atas, 1 = bawah) untuk kamera "push".
const SHOT_FOCUS = { quick: 0.28, home: 0.22, stats: 0.35, budget: 0.3, savings: 0.25, ai: 0.45, transactions: 0.3, wallet: 0.25, recurring: 0.3, landing: 0.25, install: 0.3 };

const clip = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const angkatDari = (s) => (s.angkat === false ? false : clip(s.angkat, 40) || undefined);
const mulaiDari = (s) => (s.mulai > 0 && s.mulai <= 0.8 ? Number(s.mulai) : undefined);
const words = (s) => clip(s, 400).split(" ").filter(Boolean).length;

// Normalisasi + validasi naskah (dari AI atau cadangan). Lempar error kalau
// tidak layak — pemanggil akan pakai cadangan.
export const normalizeScript = (raw) => {
  if (!raw || !Array.isArray(raw.scenes)) throw new Error("naskah tanpa scenes");
  const scenes = [];
  for (const s of raw.scenes) {
    if (!SCENE_TYPES.includes(s?.type)) continue;
    const base = { type: s.type, say: clip(s.say, 260), emoji: clip(s.emoji, 8) };
    if (!base.say || words(base.say) > 32) throw new Error(`say kosong/terlalu panjang: ${base.say}`);
    if (s.type === "hook") scenes.push({ ...base, text: clip(s.text, 60), shot: SHOTS.includes(s.shot) ? s.shot : undefined });
    else if (s.type === "cta") scenes.push({ ...base, text: clip(s.text, 60), button: clip(s.button, 24) || undefined, pilih: Array.isArray(s.pilih) && s.pilih.length === 2 ? s.pilih.map((x) => ({ emoji: clip(x?.emoji, 8), teks: clip(x?.teks, 22) })) : undefined, tata: ["tengah", "kiri", "kartu"].includes(s.tata) ? s.tata : undefined });
    else if (s.type === "number") {
      const to = Number(s.to);
      if (!Number.isFinite(to) || to <= 0 || to > 1e13) throw new Error("angka tidak valid");
      scenes.push({ ...base, label: clip(s.label, 40), prefix: clip(s.prefix, 6), suffix: clip(s.suffix, 14), to: Math.round(to) });
    } else if (s.type === "list") {
      const items = (Array.isArray(s.items) ? s.items : []).map((i) => clip(i, 42)).filter(Boolean).slice(0, 4);
      if (items.length < 2) throw new Error("list kurang item");
      scenes.push({ ...base, title: clip(s.title, 40), items });
    } else if (s.type === "mythfact") {
      if (!s.myth || !s.fact) throw new Error("mitos/fakta kosong");
      scenes.push({ ...base, myth: clip(s.myth, 60), fact: clip(s.fact, 60) });
    } else if (s.type === "quiz") {
      const options = (Array.isArray(s.options) ? s.options : []).map((o) => clip(o, 32)).filter(Boolean).slice(0, 3);
      const answer = Number(s.answer);
      if (options.length < 2 || !Number.isInteger(answer) || answer < 0 || answer >= options.length) throw new Error("kuis tidak valid");
      scenes.push({ ...base, question: clip(s.question, 70), options, answer });
    } else if (s.type === "layar") {
      if (!SHOTS.includes(s.shot)) throw new Error(`shot "${s.shot}" tidak dikenal`);
      scenes.push({ ...base, shot: s.shot, text: clip(s.text, 32), jam: clip(s.jam, 5) || undefined, angkat: angkatDari(s), mulai: mulaiDari(s) });
    } else if (s.type === "chat") {
      const chat = (Array.isArray(s.chat) ? s.chat : []).map((c) => ({ dari: c?.dari === "aku" ? "aku" : "dia", teks: clip(c?.teks, 80) })).filter((c) => c.teks).slice(0, 4);
      if (chat.length < 2) throw new Error("chat kurang dari 2 balon");
      scenes.push({ ...base, chat });
    } else if (s.type === "komentar") {
      if (!s.text) throw new Error("komentar kosong");
      scenes.push({ ...base, text: clip(s.text, 90) });
    } else if (s.type === "split") {
      const sisi = (x) => ({ judul: clip(x?.judul, 24), items: (Array.isArray(x?.items) ? x.items : []).map((i) => clip(i, 34)).filter(Boolean).slice(0, 3) });
      const kiri = sisi(s.kiri), kanan = sisi(s.kanan);
      if (kiri.items.length < 2 || kanan.items.length < 2) throw new Error("split kurang isi");
      scenes.push({ ...base, kiri, kanan });
    } else if (s.type === "mozaik") {
      const items = (Array.isArray(s.items) ? s.items : []).map((i) => ({ emoji: clip(i?.emoji, 8), teks: clip(i?.teks, 18) })).filter((i) => i.teks).slice(0, 6);
      if (items.length < 4) throw new Error("mozaik kurang dari 4 kotak");
      scenes.push({ ...base, title: clip(s.title, 40), items });
    } else if (s.type === "phone") {
      scenes.push({ ...base, screen: SCREENS.includes(s.screen) ? s.screen : "quick", text: clip(s.text, 40) });
    } else if (s.type === "device") {
      const { shot } = s;
      if (!SHOTS.includes(shot)) throw new Error(`shot "${shot}" tidak dikenal`);
      const focus = Number(s.focus);
      scenes.push({ ...base, shot, camera: CAMERAS.includes(s.camera) ? s.camera : undefined, focus: focus >= 0 && focus <= 1 ? focus : (SHOT_FOCUS[shot] ?? 0.3), text: clip(s.text, 40), langkah: Number(s.langkah) || undefined, jam: clip(s.jam, 5) || undefined, angkat: angkatDari(s), mulai: mulaiDari(s) });
    }
  }
  if (scenes.length < 3 || scenes.length > 7) throw new Error(`jumlah scene ${scenes.length}`);
  if (!PEMBUKA.includes(scenes[0].type)) scenes.unshift({ type: "hook", text: clip(raw.title || "Keuanganmu", 60), say: "", emoji: "💸" });
  if (scenes[scenes.length - 1].type !== "cta") {
    scenes.push({ type: "cta", text: "Simpan biar nggak lupa", button: "Simpan video ini", say: "Simpan video ini, dan follow buat bagian berikutnya!", emoji: "" });
  }
  const total = scenes.reduce((n, s) => n + words(s.say), 0);
  if (total > 90) throw new Error(`narasi terlalu panjang (${total} kata)`);
  const hashtags = (Array.isArray(raw.hashtags) ? raw.hashtags : [])
    .map((h) => "#" + String(h).replace(/[^\p{L}\p{N}_]/gu, ""))
    .filter((h) => h.length > 2)
    .slice(0, 8);
  if (!hashtags.includes("#leosiqra")) hashtags.push("#leosiqra");
  return { scenes, caption: clip(raw.caption, 600), hashtags };
};

const SYSTEM_PROMPT = `Kamu content creator TikTok/Reels/Shorts untuk Leosiqra, aplikasi pencatat & pengatur keuangan pribadi berbahasa Indonesia.
Tulis naskah video vertikal 15–25 detik yang bikin orang berhenti scroll DAN merasa dapat sesuatu: hook kuat di 2 detik pertama, bahasa santai anak muda Indonesia (boleh "gue/kamu", jangan terlalu baku), padat, tidak klise.

PRINSIP UTAMA — JELAS DULU:
- Satu video mengenalkan satu fitur. Penonton yang tidak kenal Leosiqra harus paham fiturnya apa dan gunanya apa hanya dari dua scene pertama.
- Hook = masalah sehari-hari yang konkret dengan kata biasa. Sebut nama fitur atau masalahnya langsung.
- DILARANG istilah game (quest, boss, debuff, patch notes, save game, loot, dan sejenisnya) dan kiasan yang harus ditebak.
- Jangan ceramah, jangan menakut-nakuti, jangan menghakimi.

ATURAN KETAT:
- Hanya sebut fitur Leosiqra dari daftar FITUR yang diberikan, jangan mengarang fitur/harga/angka pengguna.
- Penawaran resmi: "${OFFER}"
- Angka hitung-hitungan harus BENAR secara matematika.
- Field "say" = kalimat yang DIUCAPKAN voice-over: tulis angka dengan kata atau bentuk yang enak diucapkan (mis. "dua puluh lima ribu", bukan "Rp25.000"), maks 25 kata per scene, total semua say maks 75 kata.
- Field teks di layar (text/label/items/...) pendek & punchy, boleh pakai angka.
- 4 sampai 6 scene. Scene pertama "hook", scene terakhir "cta".
- CTA: ajak coba gratis, button "Coba gratis 14 hari".

TIPE SCENE (pilih yang cocok, variasikan):
{"type":"hook","text":"maks 6 kata","emoji":"1 emoji","say":"..."}
{"type":"number","label":"mis. Setahun jadi","prefix":"Rp","to":9125000,"suffix":"","say":"..."}
{"type":"list","title":"judul pendek","items":["2-4 poin, maks 5 kata"],"say":"..."}
{"type":"mythfact","myth":"...","fact":"...","say":"..."}
{"type":"quiz","question":"...","options":["2-3 opsi pendek"],"answer":0,"say":"pertanyaan lalu jawabannya"}
{"type":"device","shot":"${SHOTS.join("|")}","camera":"${CAMERAS.join("|")}","text":"maks 4 kata","say":"..."}  ← REKAMAN APLIKASI ASLI di HP 3D, utamakan ini (minimal 1, idealnya 2)
{"type":"phone","screen":"${SCREENS.join("|")}","text":"maks 4 kata","say":"..."}  ← ilustrasi, hanya untuk fitur yang tidak ada di shot (scan, voice, debt, level, market, tax)
{"type":"cta","text":"maks 5 kata","button":"maks 4 kata","say":"..."}

Balas HANYA JSON: {"title":"...","scenes":[...],"caption":"caption IG/YouTube 1-3 kalimat + emoji, ajakan komentar/simpan","hashtags":["5-7 hashtag relevan tanpa spasi"]}`;

const callAi = async ({ format, topic, avoidHooks, lessons, hari }) => {
  const user = [
    `FITUR HARI INI: ${hari.fitur?.name} — ${hari.fitur?.fact} Pakai shot: ${hari.fitur?.shots?.join(", ") || "scene phone"}.`,
    `BENTUK: ${hari.bentuk.label} — ${hari.bentuk.guide}`,
    hari.interaktif ? "" : "Hari ini bukan hari interaktif: jangan pakai scene quiz atau pertanyaan pilihan A/B.",
    `TOPIK: ${topic}`,
    `FITUR (hanya boleh ini):\n${FEATURES.map((x) => `- ${x.name} [screen: ${x.id}]: ${x.fact}`).join("\n")}`,
    avoidHooks.length ? `JANGAN mirip hook lama ini:\n${avoidHooks.map((h) => `- ${h}`).join("\n")}` : "",
    lessons ? `PELAJARAN DARI RATING PEMILIK (ikuti):\n${lessons}` : "",
    `Handle: Instagram ${HANDLES.instagram}, YouTube ${HANDLES.youtube}. Hari ini: ${new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" })}.`,
  ]
    .filter(Boolean)
    .join("\n\n");
  let content;
  if (process.env.PROMO_SECRET) {
    // Lewat Worker Leosiqra (memakai key OpenRouter yang dipasang di sana).
    const res = await promoFetch("/api/promo/script", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ system: SYSTEM_PROMPT, user }),
    });
    if (!res.ok) throw new Error(`Worker promo/script ${res.status}: ${(await res.text()).slice(0, 200)}`);
    content = (await res.json()).content ?? "";
  } else if (process.env.OPENROUTER_API_KEY) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`, "x-title": "Leosiqra Promo" },
      body: JSON.stringify({
        models: ["google/gemini-2.5-flash", "google/gemini-2.5-flash-lite"],
        route: "fallback",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: user },
        ],
        temperature: 1,
        max_tokens: 1500,
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${(await res.text()).slice(0, 200)}`);
    content = (await res.json()).choices?.[0]?.message?.content ?? "";
  } else {
    throw new Error("PROMO_SECRET / OPENROUTER_API_KEY tidak ada");
  }
  return JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, ""));
};

// Video "2D" (tanpa rekaman aplikasi asli) boleh, tapi jangan sering: maks 1
// dari 5 video terakhir. Kalau jatahnya habis, layar ilustrasi yang punya
// padanan rekaman diganti scene device; kalau tidak ada, sisipkan 1 shot.
export const enforceRealQuota = (scenes, recent, rng, promo = true) => {
  // Video NILAI sengaja tanpa rekaman aplikasi.
  if (!promo || scenes.some((s) => s.shot)) return scenes;
  const twoD = recent.slice(-4).filter((h) => h.kind === "2d").length;
  if (twoD === 0) return scenes;
  const out = scenes.map((s) =>
    s.type === "phone" && SCREEN_TO_SHOT[s.screen]
      ? { type: "device", say: s.say, emoji: s.emoji, text: s.text, shot: SCREEN_TO_SHOT[s.screen], focus: SHOT_FOCUS[SCREEN_TO_SHOT[s.screen]] }
      : s
  );
  if (!out.some((s) => s.type === "device")) {
    const shot = rng.pick(["quick", "stats", "budget", "savings"]);
    out.splice(out.length - 1, 0, { type: "device", say: "", emoji: "", text: "Tampilan aslinya", shot, focus: SHOT_FOCUS[shot] });
  }
  return out;
};

const rencanaSinema = (raw, { seed, history }) => {
  const salah = cekBeda(raw, history);
  if (salah.length) throw new Error(`naskah film sinema tidak lolos:\n- ${salah.join("\n- ")}`);
  const voice = makeRng(seed).pick(["coral", "shimmer", "sage"]), nuansa = raw.nuansa ?? "biru";
  return {
    seed, date: new Date().toISOString(), sinema: true, nuansa, format: "fitur", fitur: raw.fitur, bentuk: "sinema", interaktif: false, topic: raw.topic, source: "claude", promo: true,
    scenes: raw.scenes, wujud: raw.scenes.filter((s) => s.type === "wujud").map(namaWujud), shots: raw.scenes.flatMap((s) => [s.web, s.shot]).filter(Boolean),
    caption: raw.caption + FALLBACK_CAPTION_TAIL, hashtags: raw.hashtags,
    style: { palette: { name: `sinema-${nuansa}` }, background: "sinema", transition: "sinema", font: { head: "Plus Jakarta Sans" }, subtitle: "tanpa", voice },
  };
};

export const buildPlan = async ({ seed, history, lessons = "" }) => {
  if (process.env.PROMO_SCRIPT_FILE) {
    const raw = JSON.parse(readFileSync(process.env.PROMO_SCRIPT_FILE, "utf8"));
    if (pakaiSinema(raw)) return rencanaSinema(raw, { seed, history });
  }
  const rng = makeRng(seed);
  const recent = history.slice(-60);
  const lastFormat = recent.at(-1)?.format;
  const format = FORMAT_ORDER[(FORMAT_ORDER.indexOf(lastFormat) + 1) % FORMAT_ORDER.length] || rng.pick(FORMAT_ORDER);
  const usedTopics = new Set(recent.map((h) => h.topic));
  const fresh = FORMATS[format].topics.filter((t) => !usedTopics.has(t));
  const topic = rng.pick(fresh.length ? fresh : FORMATS[format].topics);
  const hariIni = rencana(process.env.PROMO_TANGGAL || undefined, history);
  // Sejak 2026-11-04 (perintah Bos): semua video mengenalkan fitur app,
  // jadi selalu promo. Naskah routine tetap boleh menimpa lewat raw.promo.
  let promo = true;

  let script;
  let source = "ai";
  try {
    // PROMO_SCRIPT_FILE: pakai naskah dari file (uji tampilan tanpa memanggil AI).
    const raw = process.env.PROMO_SCRIPT_FILE
      ? JSON.parse(readFileSync(process.env.PROMO_SCRIPT_FILE, "utf8"))
      : await callAi({ format, topic: `${hariIni.fitur.name}: ${hariIni.fitur.masalah}`, lessons, hari: hariIni, avoidHooks: recent.slice(-15).map((h) => h.hook).filter(Boolean) });
    script = normalizeScript(raw);
    // Naskah dari file (mis. ditulis Claude Code) boleh menentukan format,
    // topik, dan sebagian gaya sendiri.
    if (!process.env.PROMO_SCRIPT_FILE) {
      script.fitur = hariIni.fitur.id;
      script.topic = `${hariIni.fitur.name}: ${hariIni.fitur.masalah}`;
      script.styleOverride = hariIni.style;
      script.bentuk = hariIni.bentuk.id;
    } else {
      source = "claude";
      if (typeof raw.format === "string") script.format = raw.format;
      if (typeof raw.topic === "string") script.topic = raw.topic;
      if (raw.style && typeof raw.style === "object") script.styleOverride = raw.style;
      if (typeof raw.promo === "boolean") promo = raw.promo;
      script.fitur = raw.fitur;
      script.bentuk = raw.bentuk;
      script.styleOverride = { ...hariIni.style, ...(script.styleOverride || {}) };
      const cta = script.scenes.at(-1);
      cta.tata ??= BENTUK.find((b) => b.id === raw.bentuk)?.cta;
      const salah = cekBeda({ ...raw, style: script.styleOverride }, history, hariIni.interaktif);
      if (salah.length) throw new Error(`terlalu mirip atau kurang jelas:\n- ${salah.join("\n- ")}`);
    }
  } catch (error) {
    // Naskah dari file (ditulis routine) yang rusak harus dibetulkan, bukan diganti cadangan diam-diam.
    if (process.env.PROMO_SCRIPT_FILE) throw new Error(`Naskah ${process.env.PROMO_SCRIPT_FILE} tidak lolos: ${error.message}`);
    console.warn("Naskah AI gagal, pakai cadangan:", error.message);
    source = "fallback";
    const usedFallback = new Set(recent.filter((h) => h.source === "fallback").map((h) => h.topic));
    const pool = FALLBACK_SCRIPTS.filter((s) => !usedFallback.has(s.topic) && (s.format === "fitur") === promo);
    const fb = rng.pick(pool.length ? pool : FALLBACK_SCRIPTS.filter((s) => (s.format === "fitur") === promo));
    script = normalizeScript(fb);
    script.format = fb.format;
    script.topic = fb.topic;
  }

  script.scenes = enforceRealQuota(script.scenes, recent, rng, promo);
  script.scenes.forEach((sc, i) => {
    if (sc.type === "device" && !sc.camera) sc.camera = CAMERAS[(i + seed) % CAMERAS.length];
  });
  // Suara bergiliran; jangan sama dengan video kemarin.
  const lastVoice = String(recent.at(-1)?.voice || "").replace(/^\w+:/, "");
  const voice = rng.pick(OPENAI_VOICES.filter((v) => v !== lastVoice));

  const palette = rng.pick(PALETTES.filter((p) => p.name !== recent.at(-1)?.palette));
  const style = {
    palette,
    background: rng.pick(BACKGROUNDS),
    voice,
    font: rng.pick(FONTS),
    transition: rng.pick(TRANSITIONS),
    subtitle: rng.pick(SUBTITLE_STYLES),
    teks: rng.pick(TEKS),
    voiceRate: rng.pick(["+6%", "+8%", "+10%", "+12%"]),
    music: {
      bpm: rng.int(92, 124),
      root: rng.int(0, 11),
      progression: rng.int(0, 5),
      pattern: rng.int(0, 3),
      seed: rng.int(1, 1e9),
    },
  };

  const o = script.styleOverride || {};
  if (typeof o.palette === "string") style.palette = PALETTES.find((p) => p.name === o.palette) || style.palette;
  else if (o.palette && typeof o.palette === "object") style.palette = { ...style.palette, ...o.palette, name: o.palette.name || "custom" };
  if (BACKGROUNDS.includes(o.background)) style.background = o.background;
  const buatan = o.latar && typeof o.latar === "object" && /vec3\s+latar\s*\(/.test(o.latar.glsl ?? "") ? o.latar : null;
  if (buatan) style.background = clip(buatan.nama, 24) || "buatan";
  style.glsl = glslLatar(style.background, buatan?.glsl);
  const interaktif = Boolean(hariIni.interaktif);
  for (const sc of script.scenes) {
    sc.interaktif = interaktif;
    if (!interaktif) delete sc.pilih;
  }
  if (TRANSITIONS.includes(o.transition)) style.transition = o.transition;
  if (SUBTITLE_STYLES.includes(o.subtitle)) style.subtitle = o.subtitle;
  if (TEKS.includes(o.teks)) style.teks = o.teks;
  if (typeof o.font === "string") style.font = FONTS.find((f) => f.head === o.font) || style.font;
  if (o.music && typeof o.music === "object") style.music = { ...style.music, ...o.music };
  if (OPENAI_VOICES.includes(o.voice)) style.voice = o.voice;

  return {
    seed,
    date: new Date().toISOString(),
    format: script.format || format,
    fitur: script.fitur,
    bentuk: script.bentuk,
    interaktif,
    topic: script.topic || topic,
    source,
    promo,
    scenes: script.scenes,
    // Video NILAI: tanpa iklan di caption, cukup handle akun.
    caption: (script.caption || "") + (promo ? FALLBACK_CAPTION_TAIL : VALUE_CAPTION_TAIL),
    hashtags: script.hashtags,
    style,
  };
};

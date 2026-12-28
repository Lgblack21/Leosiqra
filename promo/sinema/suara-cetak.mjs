import { BATAS_TEKS, suaraGemini } from "./suara.mjs";

const teks = (process.env.TEKS || "").trim();
if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY belum ada di secret repo");
if (!teks || teks.length > BATAS_TEKS) throw new Error(`teks harus 1 sampai ${BATAS_TEKS} huruf`);
const { audio, mime } = await suaraGemini(teks, process.env.GEMINI_API_KEY);
console.log(`AUDIO-MULAI ${mime}`);
for (let i = 0; i < audio.length; i += 3000) console.log(`AUDIO:${audio.subarray(i, i + 3000).toString("base64")}`);
console.log(`AUDIO-SELESAI ${audio.length}`);

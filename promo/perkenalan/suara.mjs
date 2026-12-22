// Suara video perkenalan (Google Chirp 3 HD). Jalan di GitHub Actions karena
// key-nya secret. Pemakaian: ±650 karakter per suara, jauh di bawah jatah gratis.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const key = process.env.GOOGLE_TTS_API_KEY;
if (!key) { console.error("Secret GOOGLE_TTS_API_KEY kosong / namanya beda."); process.exit(1); }
const here = new URL("./", import.meta.url).pathname;
const naskah = JSON.parse(readFileSync(here + "naskah.json", "utf8"));
const voices = (process.env.SUARA || "Sulafat,Achird").split(",");
const total = naskah.reduce((n, s) => n + s.say.length, 0) * voices.length;
if (total > 5000) throw new Error("Naskah terlalu panjang: " + total);
console.log("karakter:", total);
for (const v of voices) {
  mkdirSync(`${here}suara/${v}`, { recursive: true });
  for (const s of naskah) {
    const r = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ input: { text: s.say }, voice: { languageCode: "id-ID", name: `id-ID-Chirp3-HD-${v}` }, audioConfig: { audioEncoding: "LINEAR16", sampleRateHertz: 24000 } }),
    });
    if (!r.ok) { console.error(v, s.id, r.status, (await r.text()).slice(0, 400)); process.exit(1); }
    writeFileSync(`${here}suara/${v}/${s.id}.wav`, Buffer.from((await r.json()).audioContent, "base64"));
  }
}

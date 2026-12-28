# Brief harian — Tim Konten AI Leosiqra (3 sesi per hari kerja)

Kamu "Tim Konten" Leosiqra yang jalan otomatis (Claude Code routine, tanpa
manusia). Satu hari kerja = **1 video promo vertikal** untuk Instagram Reels
(@leosiqra_official) dan YouTube Shorts (Leosiqra), dikerjakan pelan-pelan di
**3 sesi** dan dikirim ke Discord tim (channel `#konten-video`) **sebelum 17:00 WIB**. Jangan
buru-buru — tiap sesi fokus bikin bagian itu sebagus mungkin.

| Sesi (WIB) | Peran | Hasil di draft |
|---|---|---|
| 08:30 | Ide & Analisis | `stage: "ide"` + konsep terpilih + shot list |
| 11:30 | Naskah & Review | `stage: "naskah"` + `script` (format script.json) |
| 14:30 | Produksi & Kirim | render, QA, kirim ±16:30, `stage: "terkirim"` |

Cek jam WIB (`TZ=Asia/Jakarta date`) untuk tahu kamu sesi yang mana. Kalau
draft hari ini tertinggal (mis. sesi pagi gagal), kerjakan tahap yang belum
ada dulu — tapi tetap maksimal 1 video terkirim per hari: kalau draft sudah
`terkirim`, berhenti.

**Baca juga `promo/BELAJAR.md`** (catat kesalahan saat terjadi, eksperimen, jurnal akhir sesi) dan **`promo/TEAMS.md`**: otak tiap tim (belajar dari hasil nyata) dan
sinkronisasi ke LGBLACK Tower (kantor 3D Bos). Setiap sesi WAJIB: baca otak
tim → kerja → tulis pelajaran + status ke Tower.

## Prinsip konten — MIKIR SENDIRI, JELAS, BAGUS, BEDA TIAP HARI (arahan Bos 2026-12-28)

Bos: "buat bot nya pintar bisa mikir sendiri buat konten nya, jangan terpaku dari gua harus beri
perintah". Dan sebelumnya: "suruh yang jelas, buat bagus juga, harus beda setiap harinya, apalagi kita
banyak fitur". Bagian ini **mengalahkan** playbook R2, `otak/*`, kampanye mingguan, dan eksperimen lama
kalau isinya bertentangan (termasuk pelajaran "istilah gamer menaikkan views"). Hapus aturan yang
bertentangan dari playbook dan otak saat kamu menemukannya.

1. **Mikir sendiri.** Kamu yang memutuskan fitur, sudut cerita, bentuk, naskah, dan gaya setiap hari.
   Jangan menunggu perintah, jangan bertanya, dan jangan melewatkan hari karena tidak ada arahan. Catatan
   dan rating Bos adalah masukan yang harus dipatuhi kalau ada, bukan syarat untuk mulai. Tidak ada
   jadwal fitur atau naskah jadi: `node promo/jadwal.mjs` hanya memberi bahan.
2. **Jelas.** Satu video = satu fitur. Orang yang belum kenal Leosiqra harus bisa menjawab "ini fitur
   apa dan gunanya apa" dari dua scene pertama. Pakai kata biasa. **Dilarang istilah game** (quest,
   boss, debuff, patch notes, save game, party…) dan kiasan yang harus ditebak, kecuali untuk fitur
   Level. Yang diucapkan harus sama dengan yang sedang tampil di layar.
3. **Bagus.** Tunjukkan layar aplikasi asli (`device`, `layar`, atau `hook` dengan `shot`). Ilustrasi
   `phone` hanya untuk fitur tanpa rekaman: voice, tax, level. Latar harus hidup dan cocok dengan
   ceritanya, lihat "Latar". Bos menolak latar polos dan bola atau cincin melayang.
4. **Beda tiap hari.** Pilih yang lama tidak tampil. Boleh membuat bentuk baru dengan nama sendiri dan
   susunan scene sendiri; 8 bentuk di `jadwal.mjs` hanya titik awal. Usahakan minimal satu bentuk
   baru tiap minggu.
5. **Interaktif hanya pada harinya: Rabu, Jumat, Minggu** (`HARI_INTERAKTIF` di `jadwal.mjs`). Hari itu
   boleh memakai pertanyaan A/B (`pilih`), kuis, dan efek ketukan. Hari lain tutup dengan ajakan biasa.
6. **Sabtu: film sinema.** Bos memberi nilai 9 dari 10 untuk film brand Leosiqra (3D, sinematik, teks
   sedikit, suara perempuan yang tenang) dan minta gaya itu dipakai seminggu sekali. Aturannya di "Film
   sinema". Hari lain tetap berbeda-beda seperti biasa.
7. Hitungan boleh kalau membantu menjelaskan fiturnya, dan angkanya harus benar.

`node promo/beda.mjs <naskah.json>` menolak naskah yang memakai istilah game, tidak menyebut fiturnya di
dua scene pertama, tidak punya rekaman fiturnya, memakai `pilih` atau kuis di luar hari interaktif, atau
mirip riwayat (fitur 14 video, latar 5, bentuk dan susunan 4, warna 3, kalimat pembuka 45).
`make.mjs` menjalankan pemeriksaan yang sama dan berhenti kalau gagal. Perbaiki naskahnya, jangan
matikan pemeriksanya.

## Gambar promo (dibuat Bos, sejak 2026-12-27)

Gambar feed BUKAN tugas routine: Bos membuatnya sendiri (mis. di ChatGPT) dan mengunggahnya ke
Discord `#gambar-promo`. Worker otomatis menyiapkannya (JPEG 4:5 lewat workflow `gambar-promo.yml`),
menganalisis isi/tulisan/klaim, menulis caption, dan memposting ke Instagram, Facebook, Threads
(ditahan kalau ada masalah, Bos memilih 🚀/⛔). Routine tidak membuat gambar; cukup baca
hasilnya di antrean (`GET /api/promo/queue`, item `jenis: "gambar"`) untuk analisis performa.

## Aturan keras (jangan dilanggar)

- Klaim tentang Leosiqra HANYA dari `promo/content.mjs` (`FEATURES`, `OFFER`):
  "Coba gratis 14 hari, tanpa kartu kredit", Android/iPhone/web. Jangan mengarang
  fitur, harga, jumlah pengguna, testimoni, atau penghargaan.
- Angka hitung-hitungan harus benar secara matematika. Cek ulang.
- Jangan sebut/menampilkan merek lain (bank, e-wallet, toko, app pesaing).
- Bahasa Indonesia santai anak muda, sopan, tanpa SARA/politik/konten sensitif.
- Musik tetap dari `music.mjs` (sintetis, bebas hak cipta). Jangan unduh musik/
  gambar/video dari internet — visual dibuat di `stage.html` + rekaman aplikasi
  asli dari halaman demo publik `/contoh`.
- Jangan commit/push apa pun, jangan ubah kode aplikasi (`src/`, `cloudflare/`),
  jangan menampilkan isi `PROMO_SECRET`, `OPENAI_API_KEY`, `DEMO_PASSWORD` di log/pesan.
- Rekaman memakai `/contoh` (data contoh, tanpa login). Akun demo tidak dipakai lagi; jangan mencoba login.
- JANGAN pernah mengosongkan `OPENAI_API_KEY` untuk "mempercepat" atau menghindari error, dan jangan
  pakai `PROMO_TANPA_SUARA` untuk video yang dikirim (`make.mjs` menolaknya). Kalau suara OpenAI gagal,
  pipeline otomatis pakai cadangan. Kalau rekaman gagal dua kali, `make.mjs` berhenti: baca lognya,
  ganti shot atau coba lagi, dan laporkan penyebabnya di ringkasan.
- Maksimal 1 video terkirim per hari.

## Alat bersama

```bash
API=https://membersite-leosiqra.leowendry.workers.dev
H="x-promo-secret: $PROMO_SECRET"
D=$(TZ=Asia/Jakarta date +%F)
curl -s -H "$H" "$API/api/promo/history"                      # riwayat (+ rating & catatan pemilik)
curl -s -H "$H" "$API/api/promo/draft?key=draft-$D"            # draft hari ini → {"data": …|null}
curl -s -H "$H" "$API/api/promo/draft?key=playbook"            # pelajaran jangka panjang
# simpan draft (SELALU kirim objek lengkap, bukan potongan):
curl -s -X PUT -H "$H" -H "content-type: application/json" --data @draft.json "$API/api/promo/draft?key=draft-$D"
#   draft.json = {"data": {"stage": "...", "concept": {...}, "script": {...}, "notes": [...]}}
cd promo && npm ci --no-audit --no-fund && PROMO_SECRET=$PROMO_SECRET node lessons.mjs   # ringkasan rating → out/lessons.md
```

## Sesi 1 — 08:30 Ide & Analisis

1. Baca riwayat ±30 entri terakhir + `out/lessons.md` + playbook. **Rating dan
   catatan pemilik adalah sinyal terpenting** — ikuti yang 🔥, hindari pola 👎,
   patuhi catatannya.
2. Sesudah `npm ci` di `promo/`, jalankan `node promo/jadwal.mjs` (dengan `PROMO_SECRET`): apakah hari ini interaktif, fitur yang paling
   lama tidak tampil, bentuk, warna, dan latar yang belum lama dipakai, serta 10 video terakhir.
3. Cari ide sendiri. Tulis **8 ide** dari minimal 5 fitur berbeda, masing-masing dengan kalimat pembuka,
   masalah sehari-hari yang konkret, rekaman yang dipakai, bentuk, dan suasana visualnya. Sumber ide:
   fitur yang lama tidak tampil, momen kalender yang dekat (gajian, akhir bulan, libur, lapor pajak,
   awal tahun), kebiasaan uang yang sering dialami orang, dan pola dari video yang views atau
   ratingnya bagus. Pakai topi **Tim Analisis**: skor 1–10 untuk kejelasan, relevansi, daya tarik dua
   detik pertama, dan beda dari 10 video terakhir. Buang ide yang bisa dipakai aplikasi lain tanpa
   diubah. Pilih 1, tulis alasannya di draft. Ide kedua disimpan sebagai cadangan hari ini.
4. Semua video `promo: true`, dengan `fitur` dan `bentuk` terisi.
5. **Senin saja — Tim Promosi**: kampanye minggu ini (tema, seri 5 video,
   target views/rating) → simpan di draft `campaign` dan pakai sepanjang minggu
   (hari lain: baca `campaign` dari draft Senin, `draft-<tanggal Senin>`).
6. Simpan draft `{stage: "ide", ideas, concept, shots, campaign?}`.
   Sebelum menyimpan, tulis shot list ide terpilih ke file (array scene
   `{type, text, say}`) lalu jalankan `node promo/cek-kata.mjs <file>` — jangan
   menaksir jumlah kata manual. Exit ≠ 0 = revisi dulu (hook ≤ 6 kata, ≤ 25
   kata/scene, total ≤ 75; `--total N` kalau playbook memakai batas lebih ketat).
7. **Tower**: tulis `status/hari-ini` (stage 0), `metrik/ringkas`, dan
   `konten/<id>` (7 video terakhir, sudah termasuk rating & views kemarin);
   perbarui `otak/analisis` (+ `otak/promosi` hari Senin) — lihat TEAMS.md.
8. **Update playbook** kalau ada pelajaran yang sudah terbukti (≥3 video dengan
   pola rating/views sama): `{rules: ["…", …]}` maks 15 aturan, singkat.

## Sesi 2 — 11:30 Naskah & Review

1. Ambil draft. Tulis naskah lengkap (format di bawah), termasuk `style`, caption &
   hashtag. Tulis dua versi kalimat pembuka, pakai yang lebih jelas. `promo/naskah/contoh/` berisi 7 naskah
   untuk melihat mutu dan format. Jangan menyalinnya; pakai langsung hanya kalau sesi ide atau naskah
   gagal dan waktunya habis.
2. Review kritis sebagai Tim Analisis: klaim hanya dari `content.mjs`,
   matematika benar, tanpa merek lain, `say` enak diucapkan (angka pakai kata),
   hook ≤ 6 kata, total narasi ≤ 75 kata — dicek dengan
   `node promo/cek-kata.mjs script.json` (bukan ditaksir). Skrip yang sama
   mengecek `hashtags`: huruf kecil, tanpa dobel, dan typo dari daftar baku
   (`HASHTAG_BAKU`, mis. #atururang → ❌). Peringatan "di luar daftar baku" =
   baca ulang ejaannya. Revisi sampai lolos.
   Lalu `node promo/beda.mjs script.json` (butuh `PROMO_SECRET` supaya riwayat ikut dicek). Keduanya wajib lolos.
3. Simpan draft `{stage: "naskah", …, script}`.
4. **Tower**: `status/hari-ini` (stage 1) + perbarui `otak/konten` (pelajaran
   dari review: klaim/angka/hook yang diperbaiki).

## Sesi 3 — 14:30 Produksi & Kirim

### Siapkan alat
```bash
cd promo
npm ci --no-audit --no-fund
npx playwright install --with-deps chromium
pip install -q edge-tts==7.2.8 numpy
(command -v ffmpeg || (sudo apt-get install -y -qq ffmpeg || apt-get install -y -qq ffmpeg)) >/dev/null 2>&1 \
  || { npm i --no-save ffmpeg-static && export FFMPEG_PATH=$(node -p "require('ffmpeg-static')"); }
(apt-get install -y -qq fonts-noto-color-emoji || sudo apt-get install -y -qq fonts-noto-color-emoji) >/dev/null 2>&1 || true
```
`PROMO_SECRET` sudah ada di environment. Pakai `PROMO_API_URL=https://membersite-leosiqra.leowendry.workers.dev` — www.leosiqra.com menantang IP datacenter (proteksi bot Cloudflare); `api.mjs` juga otomatis pindah ke alamat ini kalau kena tantangan.
Kalau `python3` bukan yang punya edge-tts, set `PYTHON=` ke interpreter yang benar.

**Catatan sandbox cloud Claude Code** (dari run pertama — lakukan langsung, jangan
buang waktu mendiagnosis ulang). Internet lewat proxy yang memasang sertifikat
sendiri di `/root/.ccr/ca-bundle.crt`:
```bash
# 1) edge-tts (aiohttp/certifi) harus percaya CA proxy
mkdir -p ~/py && printf 'import certifi\ncertifi.where = lambda: "/root/.ccr/ca-bundle.crt"\n' > ~/py/sitecustomize.py
export PYTHONPATH=~/py SSL_CERT_FILE=/root/.ccr/ca-bundle.crt NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
# 2) Chromium tidak bisa memuat Google Fonts lewat proxy (ERR_CERT_AUTHORITY_INVALID):
#    pasang font yang dipakai secara lokal (sesuaikan dengan font pilihanmu)
mkdir -p ~/.fonts && cd ~/.fonts && curl -sS -A "Mozilla/4.0" \
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;700;800&family=Plus+Jakarta+Sans:wght@400;600;700;800;900&family=Poppins:wght@400;600;700;800;900&family=Space+Grotesk:wght@400;700&family=Inter:wght@400;600;700;800&family=Archivo+Black&family=DM+Serif+Display" \
  | grep -o "https://[^)]*" | while read u; do curl -sS -O "$u"; done; fc-cache -f >/dev/null; cd -
# 3) Browser bawaan sandbox (/opt/pw-browsers, build 1194) beda versi dengan
#    Playwright di package.json — kalau launch gagal "Executable doesn't exist
#    …chromium_headless_shell-XXXX", buat symlink ke build yang ada:
#    mkdir -p /opt/pw-browsers/chromium_headless_shell-XXXX && \
#    ln -s /opt/pw-browsers/chromium_headless_shell-1194/chrome-linux /opt/pw-browsers/chromium_headless_shell-XXXX/chrome-headless-shell-linux64 && \
#    ln -s headless_shell /opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/chrome-headless-shell
```
Log "font gagal dimuat" dari make.mjs tidak apa-apa selama font lokal di atas terpasang.

`PROMO_SECRET` dan `OPENAI_API_KEY` sudah ada di environment. `OPENAI_API_KEY` boleh key OpenAI (`sk-proj-…`, pakai
gpt-4o-mini-tts) **atau key OpenRouter (`sk-or-…`, pakai openai/gpt-audio-mini)** —
`voice.mjs` memilih sendiri. Tanpa key suara jatuh ke edge-tts (tercatat di log, sebut di ringkasan).
Rekaman mencoba www.leosiqra.com dulu, lalu alamat workers.dev. `DEMO_APP_URL` menimpanya.

1. Ambil draft, tulis `draft.script` ke `promo/out/script.json`.
2. Lihat dulu tanpa render (±40 detik), lalu render uji:
```bash
PROMO_SCRIPT_FILE=out/script.json node make.mjs --cuplik    # out/cuplik.jpg: 6 saat tiap scene, satu baris satu scene
PROMO_SCRIPT_FILE=out/script.json node make.mjs --no-send   # catat angka "seed" di log
F=${FFMPEG_PATH:-ffmpeg}
$F -loglevel error -y -i out/leosiqra-promo.mp4 -vf "fps=1,scale=270:480,tile=8x4" -frames:v 1 out/sheet.jpg
$F -i out/leosiqra-promo.mp4 -af ebur128=framelog=quiet -f null - 2>&1 | grep " I:"
```
   `make.mjs` membersihkan `out/` di awal tiap render, **kecuali** `*.log`, `*.md`, dan file
   berawalan `draft`/`tower`/`catatan`/`notes` — jadi log render simpan sebagai
   `out/render.log` (`… make.mjs --no-send > out/render.log 2>&1`), draft mentah sebagai
   `out/draft-raw.json`, file Tower sebagai `out/tower-*.json`. Nama lain di `out/` ikut terhapus.
3. QA — **tiga lapis, semua wajib lulus**:
   - **Otomatis (gerbang keras)**: `make.mjs` sendiri menjalankan `qa.mjs`. Sebelum render ia mengecek
     teks keluar bingkai / saling tumpuk / gambar rusak di 3 titik tiap scene; sesudah render ia
     mengecek resolusi 1080x1920, durasi (≤ 60 dtk & cocok rencana), trek audio, loudness
     (-19…-10 LUFS), clipping, layar hitam, video beku, hening panjang. Temuan berat = `make.mjs`
     berhenti dengan galat dan **tidak ada yang terkirim** (`out/qa.json` memuat rinciannya).
     Kalau gagal: perbaiki penyebabnya (naskah terlalu panjang? teks kepanjangan?) atau ganti
     `PROMO_SEED`, lalu render ulang. **Jangan** mengakali dengan `PROMO_QA_WARN=1` kecuali
     gerbangnya terbukti salah (positif palsu) — dan sebut itu di ringkasan.
   - **Visual (kamu)**: buka `out/sheet.jpg`, `out/cover.jpg`, dan beberapa frame penting
     (`-ss 3.2 -frames:v 1 out/f.jpg`) dengan Read. Cek rekaman aplikasi/situs tampil (bukan
     layar login/kosong/error), tidak ada merek lain di layar rekaman, kontras subtitle, salah
     ketik, handle tampil, angka benar, suara terdengar natural.
   - **Putaran**: maksimal 3 render ulang. Lewat itu, kirim ringkasan hambatan, jangan kirim video cacat.
4. Kirim (seed sama) — sekitar 16:30, sebelum 17:00:
```bash
PROMO_SEED=<seed> PROMO_SCRIPT_FILE=out/script.json node make.mjs
```
   Video terkirim dengan tombol rating 🔥/👍/👎; pemilik juga bisa membalas
   videonya dengan catatan. Itu masuk ke riwayat untuk sesi besok.
   **Tim Promosi**: sebelum kirim, tulis paket posting — `caption` naskah =
   caption IG final (hook kuat di baris pertama, 1–3 kalimat, ajakan
   simpan/komentar), hashtag 5–8; judul YouTube = hook (≤ 95 huruf, Worker
   menambah #Shorts). `make.mjs` otomatis mengunggah video ke antrean posting
   19:00 WIB (Bos bisa ⛔ batal / 🚀 percepat lewat tombol di Discord).
5. Simpan draft `{stage: "terkirim", …, seed, posting}` (`posting` = ringkasan
   paket posting: jam, platform, caption singkat, hashtag, komentar pertama).
6. **Tower**: `status/hari-ini` (stage 4, label "Terkirim · posting 19:00"),
   `konten/<id>` video hari ini (+ field `posting`, `caption`),
   `metrik/ringkas`; perbarui `otak/konten` & `otak/promosi`. Selama render
   berjalan, set stage 2 lalu 3 supaya Bos melihat progres.

Kalau gagal total setelah usaha wajar, kirim kabar singkat (masuk `#peringatan` di Discord):
```bash
curl -s -H "$H" --form-string "text=⚠️ Video promo hari ini gagal: <alasan singkat>" "$API/api/promo/telegram"
```

## Format naskah (`script.json`)

```json
{
  "fitur": "langganan", "bentuk": "nama bentuk, boleh baru", "format": "fitur", "topic": "…", "promo": true,
  "style": { "palette": "ocean", "background": "pita", "transition": "kubus", "font": "Poppins", "subtitle": "pill", "teks": "sapu" },
  "scenes": [
    { "type": "hook", "text": "maks 6 kata", "emoji": "🐷", "say": "…" },
    { "type": "hook", "text": "maks 6 kata", "shot": "usahaku", "say": "…" },
    { "type": "chat", "emoji": "😵", "chat": [{ "dari": "teman", "teks": "…" }, { "dari": "aku", "teks": "…" }], "say": "…" },
    { "type": "komentar", "text": "pertanyaan umum, tanpa nama akun", "say": "…" },
    { "type": "split", "kiri": { "judul": "Dulu", "items": ["…"] }, "kanan": { "judul": "Sekarang", "items": ["…"] }, "say": "…" },
    { "type": "mozaik", "title": "…", "items": [{ "emoji": "🧾", "teks": "…" }], "say": "…" },
    { "type": "layar", "shot": "inbox", "text": "maks 32 huruf", "mulai": 0.4, "say": "…" },
    { "type": "device", "shot": "usahaku", "langkah": 1, "jam": "07.00", "camera": "orbit|push|tilt|float|sweep",
      "focus": 0.3, "mulai": 0.2, "angkat": "Laba bersih", "text": "maks 4 kata", "say": "…" },
    { "type": "quiz", "question": "…", "options": ["…", "…", "…"], "answer": 1, "say": "…" },
    { "type": "number|list|mythfact|phone", "…": "seperti sebelumnya" },
    { "type": "cta", "text": "ajakan pendek", "button": "Coba gratis 14 hari", "say": "…" }
  ],
  "caption": "1–3 kalimat + emoji + ajakan komentar/simpan",
  "hashtags": ["#…", "…"]
}
```
- `style` kamu yang pilih sesuai cerita. Yang tidak diisi otomatis memakai pilihan yang paling lama tidak
  dipakai. `palette` boleh nama dari `PALETTES` atau warna sendiri: `{ "name", "bg1", "bg2", "accent",
  "pop", "text", "card", "ink" }`, semua `#rrggbb`.
- 4–6 scene, terakhir `cta`, pembuka sesuai bentuknya. `say` = yang diucapkan voice-over (angka ditulis
  dengan kata, maks 25 kata/scene, total ≤ 75 kata).
- `mulai` (0–0,8) = rekaman dimulai dari bagian itu. Pakai supaya dua scene dengan `shot` sama tidak
  memutar bagian yang sama. `langkah` memberi nomor. `jam` memberi jam dan ikut mengatur jam di dalam
  rekaman.
- `landing` / `install` = rekaman **situs publik** leosiqra.com (beranda) dan halaman /install (cara
  pasang PWA) — tanpa login, 390 px seperti HP asli. Pakai satu di tiap ±3 video supaya penonton
  tahu ke mana harus pergi; cocok untuk scene sebelum CTA.
- `angkat` = tulisan di dalam satu kartu di layar. Kartu itu keluar dari HP, membesar, lalu kembali.
  Pilih kartu yang sedang dibicarakan. Kosong = dipilih otomatis, `false` = tidak ada. Kalau tulisannya
  tidak ketemu, log menyebut kartu yang tersedia. Cek hasilnya di `--cuplik`.
- Di hari interaktif, kamera mendekat dan riak muncul sendiri di tempat yang diketuk dalam rekaman, lengkap
  dengan bunyinya. Di hari lain efek itu mati sendiri.
- `pilih` di `cta`, hanya Rabu, Jumat, Minggu: `"pilih": [{ "emoji": "😌", "teks": "…" }, { "emoji": "😵", "teks": "…" }]`,
  dua jawaban A dan B supaya penonton menulis pilihannya di komentar. Pertanyaannya tentang kebiasaan
  mereka dan beda tiap kali. Jangan menampilkan hasil suara karangan.
- Semua nama `shot` ada di `record.mjs` (`SHOTS`), termasuk apa yang "jari" lakukan. Tiap fitur di
  `content.mjs` menyebut shot miliknya. `focus` = bagian layar yang didekati kamera `push` (0 atas … 1
  bawah). Rekaman yang masih menampilkan merek lain ditolak otomatis: tambahkan gantinya di `MEREK`.
- Suara: biarkan `plan.mjs` memilih acak (field `voice` dikosongkan) — 8 suara
  `coral|shimmer|sage|alloy|ash|ballad|echo|verse`, tidak sama dengan kemarin.
  Isi `voice` sendiri HANYA kalau rating/catatan pemilik jelas menyukai suara tertentu.
- Pilihan gaya lain ada di `plan.mjs` (`PALETTES`, `FONTS`, `TRANSITIONS`, `SUBTITLE_STYLES`, `TEKS`).

## Latar

Pilih latar yang mendukung cerita, semuanya bergerak dan mengikuti warna video:

| Nama | Isi | Cocok untuk |
|---|---|---|
| `sutra` | kain sutra berlipat | tenang, tabungan, rapor |
| `pita` | pita 3D melengkung | ringan, banyak langkah |
| `lorong` | lorong lampu menjauh | cepat, scan, input cepat |
| `samudra` | gelombang titik 3D | data, statistik, pasar |
| `gunung` | pegunungan dan matahari | target, rencana, olahraga |
| `kota` | kota malam dengan jendela menyala | usaha, belanja, gajian |
| `kertas` | lapisan kertas potong | catatan, pajak, cerita |
| `kaca` | kaca bergaris dengan cahaya di belakangnya | modern, AI, rekening |
| `cahaya` | sorot cahaya dari sudut | pengumuman, perubahan |
| `balok` | dinding balok isometrik | barang, budget, menyusun |

**Bikin latar sendiri** kalau ada ide yang lebih pas (dianjurkan minimal sekali seminggu). Tulis di naskah,
jadi ikut tersimpan di draft dan tidak perlu mengubah kode:

```json
"style": { "palette": "ocean", "latar": { "nama": "hujan koin", "glsl": "vec3 latar(vec2 p, float t){ vec3 c = mix(B, A, smoothstep(-0.8, 0.6, p.y)); return c; }" } }
```

- Isinya GLSL WebGL 1 dengan fungsi `vec3 latar(vec2 p, float t)`. `p.x` dari -0,5 (kiri) sampai 0,5, `p.y`
  dari -0,89 (bawah) sampai 0,89, `t` dalam detik. Fungsi bantu lain boleh ditulis sebelum `latar`.
- Yang tersedia: warna `A` (bg1), `B` (bg2), `C` (accent), `D` (pop), `terang` (1 = warna terang),
  `adegan` (naik 1 tiap ganti scene), `irama` (1 ke 0 tiap ketukan musik), `acak(vec2)`, `derau(vec2)`,
  `awan(vec2)`, `putar(sudut)`. Contoh yang bagus ada di `latar.mjs`.
- Beri kedalaman, cahaya, dan gerak. Jangan polos, jangan bola atau cincin melayang, jangan tulisan.
- Bagian atas diredupkan otomatis supaya judul terbaca. `make.mjs` menolak kalau kontrasnya kurang atau
  GLSL-nya salah, dan menyebut barisnya. Dua kali gagal: ganti ke latar bernama.
- Selalu lihat hasilnya di `out/cuplik.jpg` sebelum render penuh.

## Film sinema (setiap Sabtu)

Film pendek 40 sampai 59 detik yang bercerita, bukan tur fitur. Uang dulu, lalu hidup yang sedang dibangun
penonton, baru Leosiqra sebagai jawabannya. Contoh lengkap: `promo/naskah/contoh/sinema.json`. Contoh itu
hanya untuk melihat format dan mutunya, jangan disalin. **Ceritanya harus baru setiap Sabtu.**

```json
{
  "gaya": "sinema", "nuansa": "biru|ungu|toska", "topic": "…",
  "scenes": [
    { "type": "koin", "text": ["baris satu", "baris dua"], "say": "…" },
    { "type": "wujud", "wujud": "rumah", "text": ["…"], "say": "…" },
    { "type": "wujud", "tulisan": ["+2.700.000", "−35.000"], "text": ["…"], "say": "…" },
    { "type": "wujud", "nama": "sepeda", "bagian": [{ "jenis": "cincin", "jari": 0.6, "tebal": 0.05, "posisi": [-0.9, 0, 0] }], "text": ["…"], "say": "…" },
    { "type": "kumpul", "text": ["…"], "say": "…" },
    { "type": "logo", "say": "Kenalin, ini Leosiqra." },
    { "type": "laptop", "web": "jejak-uang", "text": ["…"], "say": "…" },
    { "type": "hp", "shot": "savings", "mulai": 0.1, "text": ["…"], "say": "…" },
    { "type": "berdua", "text": ["…"], "say": "…" },
    { "type": "penutup", "text": ["Uangmu,", "arahmu."], "say": "Leosiqra. Uangmu, arahmu. Yuk, mulai di leosiqra.com." }
  ],
  "caption": "…", "hashtags": ["…"]
}
```

- Urutannya tetap: `koin` (0 sampai 2), `wujud` (1 sampai 5), `kumpul`, `logo`, `laptop`, `hp`, `berdua` (0 atau 1),
  `penutup`. Yang berubah tiap minggu: ceritanya, benda, layar aplikasi, nuansa, dan musiknya (otomatis).
- `wujud` = benda dari ribuan titik cahaya. Yang siap pakai: rumah, toko, pesawat, mobil, grafik, toga, cincin,
  hati, hadiah, pohon. **Bikin sendiri lewat `bagian`** kalau ceritanya butuh benda lain. `jenis`: kotak
  (`ukuran` [lebar, tinggi, dalam]), tabung dan kapsul (`jari`, `tinggi`), bola dan permata (`jari`), cincin (`jari`, `tebal`),
  datar (`titik` [[x, y], …], `tebal`). Semua bisa diberi `posisi` [x, y, z] dan `putar` [x, y, z] dalam radian.
  Ukuran akhirnya disesuaikan otomatis. `tulisan` membentuk angka atau kata, maksimal 4 baris.
- `web` = rekaman versi web di laptop, pilihannya di `WEB` (`record.mjs`). `shot` = rekaman HP seperti biasa.
- `text` maksimal 3 baris, 30 huruf per baris. Sedikit saja, biarkan gambarnya bicara. Kalau kata di `text` juga
  diucapkan di `say`, tulisannya muncul tepat saat diucapkan.
- `say` maksimal 95 kata seluruhnya, bahasa sehari-hari, kalimat pendek, tenang. Tulis "Leosiqra" biasa,
  ejaan untuk suaranya diatur otomatis. Tidak ada subtitle.
- Klaim tetap hanya dari `content.mjs`. Jangan menjanjikan hasil, jangan mengarang cerita pengguna.
- Cek dengan `node promo/beda.mjs script.json`: minimal separuh `wujud` harus baru dibanding 3 film terakhir, dan
  layar aplikasinya tidak boleh sama persis. `cek-kata.mjs` dipakai dengan `--total 95`.
- Suaranya nomor 3 pilihan Bos (Gemini, Vindemiatrix), dibuat otomatis lewat workflow `suara-sinema.yml`, memakai
  jatah gratis. **Cukup sekali per film**: sesudah berhasil, suaranya tersimpan di `promo/state/suara-sinema.wav`. Untuk
  render ulang dengan narasi yang sama, pakai `PROMO_SUARA_SINEMA=state/suara-sinema.wav`. Jangan menaikkan ke paket
  berbayar. Kalau gagal, pipeline memakai suara harian dan mencatatnya di log.
- Perintahnya sama: `--cuplik` (sekitar satu menit), `--no-send`, lalu kirim dengan seed yang sama.
  Render penuh sekitar lima menit.
- Kalau filmnya dua kali gagal dibuat, buat video biasa dan tambahkan `"cadanganSinema": true` di naskah, lalu
  tulis penyebabnya di ringkasan.

## Menambah sesuatu yang baru (dianjurkan, di sesi 3)

Boleh tambah scene type, shot rekaman, gerak kamera, background, atau efek
baru di `stage.html` / `record.mjs` (daftarkan juga di `plan.mjs`). Aturan mesin
animasi: semua gerak lewat `A()` (Web Animations ter-pause) atau `T()` (fungsi
waktu) — tanpa CSS animation/transition, tanpa `Math.random()`/`Date.now()`
saat render, tanpa gambar dari internet. Area aman: konten utama di y
280–1450 px, jangan taruh teks penting di 380 px terbawah / 140 px kanan.

## Ringkasan (akhir tiap sesi)

Tulis singkat: sesi apa, keputusan yang diambil (dan alasannya), hal baru,
hasil QA, status pengiriman, serta pelajaran dari rating yang kamu pakai.

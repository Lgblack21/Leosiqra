// Email bank yang diteruskan user ke catat-<kode>@leosiqra.com → usulan di Kotak Masuk.
//
// Alurnya: Cloudflare Email Routing (aturan catch-all) → handler email() → terimaEmail().
// Email berformat jelas dari bank yang dikenal dibaca di sini tanpa AI; sisanya dibaca AI dengan batas
// harian. Tidak ada yang langsung tercatat, dan isi email tidak disimpan (hanya subjek, pengirim, dan
// hasil bacanya). Email berisi OTP/kode dibuang sebelum disimpan maupun dikirim ke AI.
import { bacaEmail } from "./mime-ringan";
import { bankDariEmail } from "../../src/lib/bankEmail";

export const EMAIL_AI_PER_HARI = 10;
const EMAIL_PER_HARI = 100;
const DOMAIN = "leosiqra.com";
// Paket Workers Free cuma 10 ms CPU per email. Isi teks selalu di depan, lampiran di belakang.
const MAKS_BYTE = 200_000;
const MAKS_USIA_KONFIRMASI_MS = 7 * 24 * 3600_000;

export type UsulanEmail = {
  type: "pengeluaran" | "pemasukan";
  amount: number;
  category: string | null;
  sub_category: string | null;
  note: string | null;
  confidence: "high" | "medium" | "low";
  account_id?: string | null;
  date?: string | null;
  mungkin_transfer?: boolean;
};
type HasilAi = { ok: true; suggestion: UsulanEmail } | { ok: false; bukanTransaksi: boolean };
export type AlatEmail = {
  bacaAi: (userId: string, teks: string) => Promise<HasilAi>;
  kabari: (userId: string, judul: string, isi: string, url: string) => Promise<void>;
  htmlKeTeks: (html: string) => string;
};
export type PesanEmail = { from: string; to: string; raw: ReadableStream<Uint8Array>; setReject(alasan: string): void };
type Konfirmasi = { dari: string | null; link: string | null; kode: string | null; pada: string };
// Isi konfirmasi_json. `gmail` = Gmail yang sudah tersambung: permintaan & kiriman dari Gmail lain ditolak
// sampai user menekan Ganti alamat. `selesai` = kotak konfirmasinya tidak perlu ditampilkan lagi.
type Sambungan = Konfirmasi & { gmail?: string | null; selesai?: boolean };

const sekarang = () => new Date().toISOString();
const tanggalWib = (ms: number) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);
const satuBaris = (s: string, maks: number) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, maks);
export const tabelEmailBelumAda = (e: unknown) => e instanceof Error && /no such table: email_masuk/.test(e.message);

// Tanpa huruf/angka yang mirip (0/o, 1/l/i). 31^12 ≈ 59 bit: tidak bisa ditebak.
const HURUF = "abcdefghjkmnpqrstuvwxyz23456789";
const kodeBaru = () => {
  let kode = "";
  while (kode.length < 12) {
    for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && kode.length < 12) kode += HURUF[b % 31];
  }
  return kode;
};
const alamat = (kode: string) => `catat-${kode}@${DOMAIN}`;
const ALAMAT_TERSEMBUNYI = `catat-••••••@${DOMAIN}`;

const bacaSambungan = (isi: string | null | undefined): Sambungan | null => {
  try {
    return isi ? (JSON.parse(isi) as Sambungan) : null;
  } catch {
    return null;
  }
};
/** Gmail mengabaikan titik dan "+label" di depan @, jadi keduanya dianggap akun yang sama. */
const akunEmail = (a: string) => {
  const [depan, domain = ""] = a.trim().toLowerCase().split("@");
  const polos = depan.split("+")[0];
  return `${/^(?:gmail|googlemail)\.com$/.test(domain) ? polos.replace(/\./g, "") : polos}@${domain.replace("googlemail.com", "gmail.com")}`;
};
/** Akun yang meneruskan, dari pengirim amplop Gmail "nama+caf_=tujuan=domain@gmail.com". null = tidak diketahui. */
export const akunPenerus = (amplop: string): string | null => {
  const m = /^<?([^<>\s]+?)\+caf_=[^@\s]*@([a-z0-9.-]+)>?$/i.exec(amplop.trim());
  return m ? `${m[1]}@${m[2]}`.toLowerCase() : null;
};

// ── Membaca isi email ───────────────────────────────────────────────────────

const KATA_KODE = "(?:\\botp\\b|one[- ]?time (?:password|pin|code)|\\bkode (?:verifikasi|otorisasi|otentikasi|autentikasi|keamanan|akses|aktivasi|login|masuk|rahasia)|(?:verification|security|login|access) code)";
const KODE_DI_JUDUL = new RegExp(KATA_KODE, "i");
const KODE_DI_ISI = [
  new RegExp(`${KATA_KODE}[^\\n.]{0,40}(?:adalah|ialah|\\bis\\b|:|=)\\s*\\d(?:[ -]?\\d){3,7}\\b`, "i"),
  new RegExp(`${KATA_KODE}[\\s\\S]{0,160}?\\n\\s*\\d(?:[ -]?\\d){3,7}\\s*(?:\\n|$)`, "i"),
  new RegExp(`\\b\\d{4,8}\\b\\s+(?:adalah|is)\\s[^\\n]{0,20}${KATA_KODE}`, "i"),
];
/** Email berisi kode rahasia. Kalimat "jangan bagikan OTP" di kaki email transaksi tidak ikut terjaring. */
export const berisiKode = (judul: string, isi: string) => KODE_DI_JUDUL.test(judul) || KODE_DI_ISI.some((re) => re.test(isi));

/** "50.000", "50,000.00", "50.000,00", "1500000" → angka. */
export const angkaRupiah = (mentah: string): number => {
  const s = mentah.replace(/[.,]+$/, "");
  const desimal = /[.,](\d{1,2})$/.exec(s);
  const utuh = (desimal ? s.slice(0, desimal.index) : s).replace(/[.,]/g, "");
  const n = Number(`${utuh}.${desimal?.[1] ?? "0"}`);
  return Number.isFinite(n) && n > 0 && n < 1e12 ? n : 0;
};

const ADA_RUPIAH = /(?:\brp|\bidr)\.?\s*\d/i;
const RP = "\\s*[:=-]?\\s*(?:rp|idr)\\.?\\s*([0-9][0-9.,]*)";
const LABEL_TOTAL = new RegExp(`(?:^|\\n)\\s*(?:grand total|total(?: (?:transaksi|pembayaran|bayar|transfer|nominal|payment|amount|debit))?)${RP}`, "gi");
const LABEL_NOMINAL = new RegExp(
  `(?:^|\\n)\\s*(?:nominal(?: (?:transaksi|transfer|pembayaran|top ?-?up))?|jumlah(?: (?:transaksi|transfer|pembayaran|dana|uang))?|sejumlah|nilai transaksi|(?:transaction |transfer |payment )?amount)${RP}`,
  "gi",
);
const GAGAL = /\b(?:gagal|ditolak|dibatalkan|kedaluwarsa|kadaluarsa|menunggu|failed|declined|cancell?ed|expired|pending)\b|sedang diproses|belum (?:di)?bayar/i;
const STATUS_GAGAL = /(?:^|\n)\s*status(?: transaksi)?\s*[:-]?\s*(?:transaksi )?(?:gagal|ditolak|dibatalkan|menunggu|pending|failed|declined|expired|sedang diproses)/i;
const BELUM_TERJADI = /\b(?:tagihan|jatuh tempo|invoice|e-?statement|laporan|ringkasan|rekening koran|promo|cicilan|bill|statement|summary)\b/i;
const MASUK = /\b(?:(?:dana|uang|transfer) (?:telah |sudah )?(?:masuk|diterima)|penerimaan (?:dana|transfer)|(?:kamu|anda) (?:telah |sudah |baru saja |berhasil )*menerima|incoming transfer|(?:you(?:'ve| have)? )received|refund|pengembalian (?:dana|uang))\b/i;
const KELUAR = /\b(?:pembayaran|membayar|pembelian|belanja|transfer|qris|transaksi|debit|tarik tunai|penarikan|top ?-?up|payment|purchase|withdrawal)\b/i;
const PINDAH = /\btransfer\b|\btop ?-?up\b|isi saldo|tarik tunai|penarikan|bi-?fast/i;
const LABEL_NAMA_KELUAR = "merchant name|recipient(?: name)?|beneficiary(?: name)?|(?:payment|paid|pay|transfer(?:red)?) to|(?:pembayaran|transfer|dibayar(?:kan)?) (?:ke|kepada)|(?:nama )?(?:penerima|merchant(?: ?/ ?atm)?|toko|tujuan)";
const LABEL_NAMA_MASUK = "(?:nama )?pengirim|sender(?: name)?|dari";
const BUKAN_NAMA = /^(?:bank|rekening|rek|nomor|no|nama|tanggal|jam|waktu|status|nominal|jumlah|total|biaya|metode|sumber|jenis|kategori|berita|catatan|account|date|amount|rp|idr)\b/i;

// "Merchant PAN 9360…", "Merchant Location JAKARTA": label lain yang kebetulan berawalan sama, bukan nama tujuan.
const LANJUTAN_LABEL = /^(?:pan|m?id|nmid|name|nama|code|kode|city|kota|location|lokasi|address|alamat|category|kategori|type|tipe|criteria|kriteria|reference|referensi|ref)\b/i;

const semuaNilai = (teks: string, re: RegExp) => [...new Set([...teks.matchAll(re)].map((m) => angkaRupiah(m[1])).filter((n) => n > 0))];

// Tabel email BCA jadi tiga baris sesudah tag HTML-nya dibuang: "Pembayaran Ke", ":", lalu namanya.
const namaDariLabel = (teks: string, label: string): string | null => {
  for (const m of teks.matchAll(new RegExp(`(?:^|\\n)[ \\t]*(?:${label})(?![\\p{L}\\d])([ \\t]*(?:\\n[ \\t]*)?[:-]?[ \\t]*(?:\\n[ \\t]*)?)([^\\n]{2,80})`, "giu"))) {
    if (!/[:\n-]/.test(m[1]) && LANJUTAN_LABEL.test(m[2])) continue;
    // Nomor rekening, kartu, dan HP tidak ikut ke catatan.
    const nama = m[2].replace(/[\d*xX•.-]*\d{3,}[\d*xX•.-]*/g, " ").replace(/[*•]+/g, " ").replace(/\s+/g, " ").replace(/^[\s:(-]+|[\s,;:()-]+$/g, "");
    if (nama.length >= 2 && /^\p{L}/u.test(nama) && !BUKAN_NAMA.test(nama)) return nama.slice(0, 60);
  }
  return null;
};

/**
 * Email transaksi berlabel ("Nominal: Rp…", "Penerima: …"). null = tidak cukup jelas, serahkan ke AI.
 * Sengaja ketat: dua nominal berbeda, arah uang meragukan, atau tagihan → null, bukan tebakan.
 */
export const bacaEmailBerlabel = (judul: string, isi: string): Pick<UsulanEmail, "type" | "amount" | "note" | "mungkin_transfer"> | null => {
  if (BELUM_TERJADI.test(judul) || GAGAL.test(judul) || STATUS_GAGAL.test(isi)) return null;
  const total = semuaNilai(isi, LABEL_TOTAL);
  const nilai = total.length ? total : semuaNilai(isi, LABEL_NOMINAL);
  if (nilai.length !== 1) return null;
  const kepala = `${judul}\n${isi.slice(0, 600)}`;
  const masuk = MASUK.test(kepala);
  if (!masuk && !KELUAR.test(kepala)) return null;
  // Judul bilang keluar tapi isinya bicara uang masuk (atau sebaliknya): jangan ditebak.
  if (masuk && !MASUK.test(judul) && /\b(?:pembayaran|pembelian|payment|purchase|tarik tunai)\b/i.test(judul)) return null;
  return {
    type: masuk ? "pemasukan" : "pengeluaran",
    amount: nilai[0],
    note: namaDariLabel(isi, masuk ? LABEL_NAMA_MASUK : LABEL_NAMA_KELUAR),
    ...(PINDAH.test(kepala) ? { mungkin_transfer: true } : {}),
  };
};

/** Teks untuk AI: nomor panjang (rekening, kartu, HP) disamarkan, nominal tetap utuh. */
export const samarkanNomor = (teks: string) =>
  teks.replace(/((?:\brp|\bidr)\.?\s*)?(?<![\d.,])\d(?:[ -]?\d){7,18}(?![\d.,]*\d)/gi, (asli, uang) => (uang ? asli : "[nomor]"));

/** Bentuk link untuk log: host + 4 huruf awal tiap bagian, supaya token & isi email tidak ikut tercatat. */
const bentukLink = (isi: string) =>
  [...isi.matchAll(/https?:\/\/([a-z0-9.-]+)(\/[^\s"'<>?#]*)?/gi)]
    .slice(0, 8)
    .map(([, host, jalur = ""]) => `${host}${jalur.split("/").map((b) => (b.length > 4 ? `${b.slice(0, 4)}~${b.length}` : b)).join("/")}`)
    .join(" ");

/** Permintaan verifikasi dari Gmail saat user menambah alamat penerusan. */
export const bacaKonfirmasiGmail = (dari: string, judul: string, mentah: string): Omit<Konfirmasi, "pada"> | null => {
  const resmi = dari.toLowerCase() === "forwarding-noreply@google.com";
  if (!resmi && !/@google\.com$/i.test(dari)) return null;
  const isi = mentah.replace(/&#(?:x2f|47);/gi, "/").replace(/&#(?:x3a|58);/gi, ":");
  // Hanya link konfirmasi (vf-) di host Gmail. Link pembatalan (uf-) dan link lain tidak pernah ditampilkan.
  const link = /https:\/\/(?:[a-z0-9-]+\.)*mail(?:-settings)?\.google\.com\/(?:[\w%.-]+\/)*vf-[^\s"'<>]+/i.exec(isi)?.[0]?.replace(/&amp;/g, "&").replace(/[.,)]+$/, "") ?? null;
  const kode = /(?<!\d)(\d{6,12})(?!\d)/.exec(judul.replace(/\S+@\S+/g, " "))?.[1] ?? /(?:confirmation code|kode konfirmasi)\s*:?\s*(\d{6,12})/i.exec(isi)?.[1] ?? null;
  // Alamat resmi penerusan tapi isinya tidak terbaca: tetap dikabarkan, jangan hilang diam-diam.
  if (!link && !resmi) return null;
  if (!link) console.warn(`Konfirmasi Gmail tanpa link yang dikenal. Kode: ${kode ? "ada" : "tidak"}, panjang isi: ${isi.length}, link: ${bentukLink(isi) || "tidak ada"}`);
  const email = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
  const pemilik = [...(judul.match(email) ?? []), ...(isi.match(email) ?? [])].find((a) => !a.toLowerCase().endsWith(`@${DOMAIN}`) && !/@google\.com$/i.test(a));
  return { dari: pemilik?.slice(0, 120) ?? null, link: link && link.length <= 600 ? link : null, kode };
};

/** konfirmasi_json sesudah tersambung: link & kodenya dibuang, Gmail-nya dikunci. */
const tersambung = (s: Sambungan | null, penerus: string | null): string | null => {
  const gmail = s?.gmail ?? penerus ?? s?.dari ?? null;
  return gmail ? JSON.stringify({ dari: null, link: null, kode: null, pada: s?.pada ?? sekarang(), gmail, selesai: true } satisfies Sambungan) : null;
};

// ── Menerima email ──────────────────────────────────────────────────────────

const bacaAwal = async (raw: ReadableStream<Uint8Array>): Promise<Uint8Array> => {
  const reader = raw.getReader();
  const potongan: Uint8Array[] = [];
  let n = 0;
  while (n < MAKS_BYTE) {
    const { done, value } = await reader.read();
    if (done) break;
    const sisa = value.subarray(0, MAKS_BYTE - n);
    potongan.push(sisa);
    n += sisa.length;
  }
  await reader.cancel().catch(() => undefined);
  const hasil = new Uint8Array(n);
  let i = 0;
  for (const p of potongan) {
    hasil.set(p, i);
    i += p.length;
  }
  return hasil;
};

const sidik = async (data: string | Uint8Array<ArrayBuffer>) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", typeof data === "string" ? new TextEncoder().encode(data) : data))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);

/**
 * Galat sementara (D1) sengaja dilempar: Cloudflare membalas 4xx dan Gmail mengirim ulang.
 * Kirim ulang tidak jadi dobel karena Message-ID-nya sama.
 */
export async function terimaEmail(db: D1Database, pesan: PesanEmail, alat: AlatEmail): Promise<void> {
  const kode = /^catat-([a-z0-9]{12})@/.exec(pesan.to.toLowerCase())?.[1];
  let pemilik: { user_id: string; konfirmasi_json: string | null } | null = null;
  if (kode) {
    try {
      pemilik = await db
        .prepare("SELECT e.user_id, e.konfirmasi_json FROM email_masuk e JOIN users u ON u.id = e.user_id WHERE e.kode = ? AND COALESCE(u.status, '') <> 'NONAKTIF'")
        .bind(kode)
        .first<{ user_id: string; konfirmasi_json: string | null }>();
    } catch (error) {
      if (!tabelEmailBelumAda(error)) throw error;
    }
  }
  if (!pemilik) {
    pesan.setReject("Alamat tidak dikenal");
    return;
  }
  const userId = pemilik.user_id;
  const sambungan = bacaSambungan(pemilik.konfirmasi_json);
  const terkunci = sambungan?.gmail ?? null;
  // Yang ditolak hanya penerus yang jelas akun lain. Kalau tidak diketahui, emailnya tetap diterima
  // supaya email bank milik user sendiri tidak hilang; usulannya toh harus disetujui dulu.
  const penerus = akunPenerus(pesan.from);
  if (terkunci && penerus && akunEmail(penerus) !== akunEmail(terkunci)) {
    pesan.setReject("Alamat ini terhubung ke akun email lain");
    return;
  }

  const hari = tanggalWib(Date.now());
  // Batas harian: alamat yang bocor tidak bisa membanjiri Kotak Masuk.
  const jatah = await db
    .prepare(
      `UPDATE email_masuk SET jumlah_email = CASE WHEN hari = ?1 THEN jumlah_email + 1 ELSE 1 END,
              jumlah_ai = CASE WHEN hari = ?1 THEN jumlah_ai ELSE 0 END, hari = ?1
        WHERE user_id = ?2 AND (hari IS NULL OR hari <> ?1 OR jumlah_email < ?3)`,
    )
    .bind(hari, userId, EMAIL_PER_HARI)
    .run();
  if (!jatah.meta.changes) {
    console.warn("Email masuk: batas harian tercapai");
    return;
  }

  const mentah = await bacaAwal(pesan.raw);
  const email = bacaEmail(mentah);
  const dari = email.dari;
  const judul = satuBaris(email.judul, 300);
  // HTML diutamakan: versi teks polos email bank sering kosong atau cuma "buka di browser".
  const dariHtml = email.html ? alat.htmlKeTeks(email.html) : "";
  const isi = (ADA_RUPIAH.test(dariHtml) || !email.teks.trim() ? dariHtml : email.teks)
    .slice(0, 40_000)
    .split("\n")
    .map((b) => b.replaceAll("\u00a0", " ").trim())
    .filter(Boolean) // baris kosong beruntun membuat regex label lambat
    .join("\n")
    .slice(0, 12_000);

  const konfirmasi = bacaKonfirmasiGmail(dari, judul, `${email.teks}\n${email.html}`);
  if (konfirmasi) {
    if (terkunci && konfirmasi.dari && akunEmail(konfirmasi.dari) !== akunEmail(terkunci)) {
      pesan.setReject("Alamat ini terhubung ke akun email lain");
      return;
    }
    const baru: Sambungan = { ...konfirmasi, pada: sekarang(), gmail: terkunci };
    await db.prepare("UPDATE email_masuk SET konfirmasi_json = ? WHERE user_id = ?").bind(JSON.stringify(baru), userId).run();
    await alat.kabari(userId, "Konfirmasi penerusan email", "Gmail minta konfirmasi. Buka Notifikasi & email bank untuk menyelesaikan.", "/dashboard?pengaturan=notif-reader");
    return;
  }

  // Bukan transaksi rupiah, atau berisi kode rahasia: dibuang tanpa jejak.
  if (!ADA_RUPIAH.test(`${judul}\n${isi}`) || berisiKode(judul, isi)) return;

  const ref = await sidik(email.messageId ? `${dari}\n${email.messageId}` : (mentah as Uint8Array<ArrayBuffer>));
  if (await db.prepare("SELECT 1 FROM inbox_items WHERE user_id = ? AND source = 'email' AND source_ref = ?").bind(userId, ref).first()) return;

  const bank = bankDariEmail(dari);
  const pengirim = bank ?? satuBaris(email.namaDari || dari, 120);
  const kirim = Date.parse(email.tanggal);
  const waktu = Number.isFinite(kirim) && kirim > Date.now() - 60 * 86400_000 ? Math.min(kirim, Date.now()) : Date.now();

  let usulan: UsulanEmail | null = null;
  const berlabel = bank ? bacaEmailBerlabel(judul, isi) : null;
  if (berlabel) {
    // Kategori dari transaksi terakhir dengan catatan yang sama.
    const lama = berlabel.note
      ? await db
          .prepare("SELECT category, sub_category FROM transactions WHERE user_id = ? AND type = ? AND LOWER(TRIM(note)) = LOWER(?) ORDER BY date DESC LIMIT 1")
          .bind(userId, berlabel.type, berlabel.note)
          .first<{ category: string; sub_category: string | null }>()
      : null;
    usulan = { ...berlabel, category: lama?.category ?? null, sub_category: lama?.sub_category ?? null, confidence: "medium", date: tanggalWib(waktu) };
  } else {
    const boleh = await db.prepare("UPDATE email_masuk SET jumlah_ai = jumlah_ai + 1 WHERE user_id = ? AND jumlah_ai < ?").bind(userId, EMAIL_AI_PER_HARI).run();
    if (boleh.meta.changes) {
      const ai = await alat.bacaAi(
        userId,
        `Email yang diteruskan pengguna. Kalau ini promo, tagihan yang belum dibayar, ringkasan bulanan, atau transaksi yang gagal, isi amount 0.\nDari: ${pengirim}\nSubjek: ${samarkanNomor(judul)}\n\n${samarkanNomor(isi)}`.slice(0, 3500),
      );
      if (ai.ok) usulan = { ...ai.suggestion, date: ai.suggestion.date ?? tanggalWib(waktu), ...(PINDAH.test(judul) ? { mungkin_transfer: true } : {}) };
      else if (ai.bukanTransaksi) return;
    }
    // Jatah AI habis atau AI gangguan: emailnya tetap muncul, user mengisi sendiri.
  }

  const [simpan] = await db.batch([
    db
      .prepare(
        `INSERT OR IGNORE INTO inbox_items (id, user_id, source, source_ref, status, title, sender, suggestion_json, received_at, created_at)
         VALUES (?, ?, 'email', ?, 'BARU', ?, ?, ?, ?, ?)`,
      )
      .bind(crypto.randomUUID(), userId, ref, samarkanNomor(judul) || null, pengirim || null, usulan ? JSON.stringify(usulan) : null, new Date(waktu).toISOString(), sekarang()),
    db.prepare("UPDATE email_masuk SET terakhir_pada = ?, konfirmasi_json = ? WHERE user_id = ?").bind(sekarang(), tersambung(sambungan, penerus), userId),
  ]);
  if (!simpan.meta.changes) return;
  await alat.kabari(
    userId,
    "Transaksi baru dari email",
    usulan ? `${usulan.type === "pemasukan" ? "Masuk" : "Keluar"} Rp${Math.round(usulan.amount).toLocaleString("id-ID")} (${pengirim}). Simpan atau tolak di Kotak Masuk.` : "Buka Kotak Masuk untuk melengkapi catatannya.",
    "/kotak-masuk",
  );
}

// ── Pengaturan user ─────────────────────────────────────────────────────────

type Baris = { kode: string; konfirmasi_json: string | null; terakhir_pada: string | null; hari: string | null; jumlah_ai: number };

export const statusEmail = async (db: D1Database, userId: string) => {
  const r = await db.prepare("SELECT kode, konfirmasi_json, terakhir_pada, hari, jumlah_ai FROM email_masuk WHERE user_id = ?").bind(userId).first<Baris>();
  const s = bacaSambungan(r?.konfirmasi_json);
  const tampil = s && !s.selesai && Date.now() - Date.parse(s.pada) < MAKS_USIA_KONFIRMASI_MS;
  return {
    // Alamat utuhnya hanya keluar lewat alamatUtuh(), sesudah kata sandi dicek.
    alamat: r ? ALAMAT_TERSEMBUNYI : null,
    gmail: s?.gmail ?? null,
    konfirmasi: tampil ? { dari: s.dari, link: s.link, kode: s.kode } : null,
    terakhir: r?.terakhir_pada ?? null,
    ai: { terpakai: r?.hari === tanggalWib(Date.now()) ? r.jumlah_ai : 0, batas: EMAIL_AI_PER_HARI },
  };
};

export const alamatUtuh = async (db: D1Database, userId: string): Promise<string | null> => {
  const r = await db.prepare("SELECT kode FROM email_masuk WHERE user_id = ?").bind(userId).first<{ kode: string }>();
  return r ? alamat(r.kode) : null;
};

export const AKSI_EMAIL = ["aktifkan", "ganti", "matikan", "selesai"] as const;
export type AksiEmail = (typeof AKSI_EMAIL)[number];
export const ubahEmail = async (db: D1Database, userId: string, aksi: AksiEmail) => {
  if (aksi === "aktifkan")
    await db.prepare("INSERT OR IGNORE INTO email_masuk (user_id, kode, created_at) VALUES (?, ?, ?)").bind(userId, kodeBaru(), sekarang()).run();
  // Hitungan harian dibiarkan, supaya ganti alamat tidak mengisi ulang jatah AI.
  else if (aksi === "ganti") await db.prepare("UPDATE email_masuk SET kode = ?, konfirmasi_json = NULL, terakhir_pada = NULL WHERE user_id = ?").bind(kodeBaru(), userId).run();
  else if (aksi === "matikan") await db.prepare("DELETE FROM email_masuk WHERE user_id = ?").bind(userId).run();
  else {
    const r = await db.prepare("SELECT konfirmasi_json FROM email_masuk WHERE user_id = ?").bind(userId).first<{ konfirmasi_json: string | null }>();
    await db.prepare("UPDATE email_masuk SET konfirmasi_json = ? WHERE user_id = ?").bind(tersambung(bacaSambungan(r?.konfirmasi_json), null), userId).run();
  }
  return statusEmail(db, userId);
};

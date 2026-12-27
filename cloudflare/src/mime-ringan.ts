// Pembaca MIME seperlunya untuk email yang masuk: hanya header penting + bagian teks/HTML pertama.
// Paket Workers Free memberi 10 ms CPU per email; pustaka MIME umum mengurai baris demi baris termasuk
// lampiran dan memakan 10–50 ms. Di sini lampiran dilewati dan penguraiannya memakai fungsi bawaan.
export type EmailRingan = { dari: string; namaDari: string; judul: string; tanggal: string; messageId: string; teks: string; html: string };

const MAKS_BAGIAN = 30;
const MAKS_DALAM = 5;

// Uint8Array.from(…, fn) belasan kali lebih lambat dari perulangan biasa.
const keByte = (biner: string): Uint8Array => {
  const b = new Uint8Array(biner.length);
  for (let i = 0; i < b.length; i++) b[i] = biner.charCodeAt(i);
  return b;
};
const dekode = (isi: string | Uint8Array, charset: string): string => {
  const bytes = typeof isi === "string" ? keByte(isi) : isi;
  try {
    return new TextDecoder(charset || "utf-8").decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
};
const dariBase64 = (s: string): string => {
  const bersih = s.replace(/[^A-Za-z0-9+/]/g, "");
  // Email yang terpotong batas ukuran: buang sisa yang tidak genap 4 huruf.
  const utuh = bersih.length % 4 === 1 ? bersih.slice(0, -1) : bersih;
  try {
    return atob(utuh);
  } catch {
    return "";
  }
};
const dariQp = (s: string): string => s.replace(/[ \t]+$/gm, "").replace(/=\r?\n/g, "").replace(/=([0-9A-Fa-f]{2})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));

/** Header ber-encoding: "=?UTF-8?B?…?=" dan "=?UTF-8?Q?…?=". */
const dekodeHeader = (s: string): string => {
  return s
    .replace(/(=\?[^?\s]+\?[bq]\?[^?]*\?=)\s+(?==\?)/gi, "$1")
    .replace(/=\?([^?\s*]+)(?:\*[^?]*)?\?([bq])\?([^?]*)\?=/gi, (_, cs: string, jenis: string, isi: string) =>
      dekode(jenis.toLowerCase() === "b" ? dariBase64(isi) : dariQp(isi.replace(/_/g, " ")), cs),
    );
};

const header = (kepala: string, nama: string): string => new RegExp(`(?:^|\\n)${nama}:[ \\t]*([^\\n]*(?:\\n[ \\t][^\\n]*)*)`, "i").exec(kepala)?.[1].replace(/\r?\n[ \t]+/g, " ").trim() ?? "";
const param = (nilai: string, nama: string): string => {
  const m = new RegExp(`;\\s*${nama}\\s*=\\s*(?:"([^"]*)"|([^;\\s]+))`, "i").exec(nilai);
  return m?.[1] ?? m?.[2] ?? "";
};

export const bacaEmail = (mentah: Uint8Array): EmailRingan => {
  // windows-1252 = satu byte jadi tepat satu huruf, jadi posisi di `s` sama dengan posisi di `mentah`.
  // `s` hanya untuk mencari struktur; isinya didekode dari byte asli sesuai charset-nya.
  const s = new TextDecoder("windows-1252").decode(mentah);
  // Akhir header & awal badan bagian yang dimulai di `awal`.
  const pisah = (awal: number, akhir: number): [akhirKepala: number, awalBadan: number] => {
    const re = /\r?\n\r?\n/g;
    re.lastIndex = awal;
    const m = re.exec(s);
    return m && m.index < akhir ? [m.index, Math.min(m.index + m[0].length, akhir)] : [akhir, akhir];
  };

  const hasil = { teks: "", html: "" };
  let bagian = 0;
  const telusuri = (awal: number, akhir: number, dalam: number) => {
    if (dalam > MAKS_DALAM || ++bagian > MAKS_BAGIAN || (hasil.teks && hasil.html)) return;
    const [akhirKepala, awalBadan] = pisah(awal, akhir);
    const kepala = s.slice(awal, akhirKepala);
    const jenis = header(kepala, "Content-Type") || "text/plain";
    const tipe = jenis.split(";")[0].trim().toLowerCase();
    if (tipe.startsWith("multipart/")) {
      const batas = param(jenis, "boundary");
      if (!batas) return;
      const pembatas = `--${batas}`;
      let mulai = s.indexOf(pembatas, awalBadan);
      while (mulai >= 0 && mulai < akhir) {
        const sesudah = mulai + pembatas.length;
        if (s.startsWith("--", sesudah)) return;
        const baris = s.indexOf("\n", sesudah);
        if (baris < 0 || baris >= akhir) return;
        const lanjut = s.indexOf(`\n${pembatas}`, sesudah);
        const ujung = lanjut < 0 || lanjut > akhir ? akhir : lanjut;
        telusuri(Math.min(baris + 1, ujung), ujung, dalam + 1);
        if (ujung === akhir) return;
        mulai = lanjut + 1;
      }
      return;
    }
    if (tipe !== "text/plain" && tipe !== "text/html") return;
    if (/^attachment/i.test(header(kepala, "Content-Disposition"))) return;
    const kunci = tipe === "text/html" ? "html" : "teks";
    if (hasil[kunci]) return;
    const sandi = header(kepala, "Content-Transfer-Encoding").toLowerCase();
    const badan = mentah.subarray(awalBadan, akhir);
    // base64 & quoted-printable selalu ASCII, jadi aman diambil dari `s`.
    const isi = dekode(sandi === "base64" ? dariBase64(s.slice(awalBadan, akhir)) : sandi === "quoted-printable" ? dariQp(s.slice(awalBadan, akhir)) : badan, param(jenis, "charset"));
    // delsp=yes (RFC 3676): spasi di ujung baris cuma penanda sambungan. Tanpa ini link panjang terpotong.
    hasil[kunci] = param(jenis, "delsp").toLowerCase() === "yes" ? isi.replace(/ \r?\n/g, "") : isi;
  };
  telusuri(0, s.length, 0);

  const kepala = dekode(mentah.subarray(0, pisah(0, s.length)[0]), "utf-8");
  const from = header(kepala, "From");
  const alamat = /<([^<>\s]+@[^<>\s]+)>\s*$/.exec(from)?.[1] ?? /[^\s<>"(),;]+@[^\s<>"(),;]+/.exec(from)?.[0] ?? "";
  return {
    dari: alamat,
    namaDari: dekodeHeader(from.replace(/<[^<>]*>\s*$/, "").trim().replace(/^"(.*)"$/, "$1")),
    judul: dekodeHeader(header(kepala, "Subject")),
    tanggal: header(kepala, "Date"),
    messageId: header(kepala, "Message-ID"),
    ...hasil,
  };
};

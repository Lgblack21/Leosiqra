import { waitUntil } from "cloudflare:workers";
import { signSession } from "../akun/sesi";
import { hashPassword, verifyPassword } from "../akun/sandi";
import { type Env } from "../dasar/env";
import { decryptAppSecret, saveAppSecret } from "../dasar/rahasia-aplikasi";
import { catatanKecil, judulEmail, kerangkaEmail, paragraf } from "../../../src/lib/email/template";
import { perintahAlarm } from "./alarm";

const RAHASIA_PIN = "alarm_pin";
const GAGAL_LAYANAN = "Penjaga PIN tidak menjawab. Coba lagi sebentar.";

type Pin = { sandi: string; admin: string };
type Hasil = { galat: string; status: number } | null;

const kodeAcak = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
const mudahDitebak = (pin: string) => /^(\d)\1{5}$/.test(pin) || "01234567890".includes(pin) || "09876543210".includes(pin);

export const bacaPin = async (env: Env): Promise<Pin | null> => {
  const baris = await env.DB.prepare("SELECT value_enc FROM app_secrets WHERE id = ?").bind(RAHASIA_PIN).first<{ value_enc: string }>();
  const isi = baris && (await decryptAppSecret(env, baris.value_enc));
  return isi ? (JSON.parse(isi) as Pin) : null;
};

export const cekPin = async (env: Env, pin: unknown): Promise<Hasil> => {
  const tersimpan = await bacaPin(env);
  if (!tersimpan) return { galat: "Buat PIN dulu.", status: 400 };
  if (typeof pin !== "string" || !/^\d{6}$/.test(pin)) return { galat: "Masukkan 6 angka PIN.", status: 400 };
  const jatah = await perintahAlarm<{ boleh: boolean; terakhir: boolean; menit: number }>(env, { aksi: "pin-coba" });
  if (!jatah) return { galat: GAGAL_LAYANAN, status: 503 };
  if (!jatah.boleh) return { galat: `PIN dikunci karena terlalu banyak salah. Coba lagi ${jatah.menit} menit lagi, atau ganti PIN lewat Discord.`, status: 429 };
  if ((await verifyPassword(env, pin, tersimpan.sandi)).ok) {
    await perintahAlarm(env, { aksi: "pin-lepas" });
    return null;
  }
  if (jatah.terakhir) {
    await perintahAlarm(env, {
      aksi: "terima",
      sumber: "situs",
      alarm: { sumber: "situs", judul: "PIN Alarm Keamanan salah 5 kali", baris: ["PIN dikunci 1 jam.", "Bukan kamu? Ganti sandi admin dan keluarkan semua perangkat."], genting: true, tombolPin: true },
    });
    return { galat: "PIN salah 5 kali, jadi dikunci 1 jam. Lupa PIN? Ganti lewat Discord.", status: 429 };
  }
  return { galat: "PIN salah.", status: 400 };
};

export const kirimKodePin = async (env: Env, admin: { id: string; email: string }): Promise<Hasil> => {
  if (!env.RESEND_API_KEY) return { galat: "Pengiriman email belum aktif.", status: 503 };
  const kode = kodeAcak();
  const simpan = await perintahAlarm<{ ok: boolean }>(env, { aksi: "pin-kode", tanda: await signSession(env, `alarm-pin:${admin.id}:${kode}`) });
  if (!simpan) return { galat: GAGAL_LAYANAN, status: 503 };
  if (!simpan.ok) return { galat: "Kode baru saja dikirim. Tunggu 1 menit sebelum minta lagi.", status: 429 };
  const judul = "Kode PIN Alarm Keamanan Leosiqra";
  const abaikan = "Bukan kamu yang meminta? Jangan berikan kode ini ke siapa pun, lalu ganti sandi admin.";
  const html = kerangkaEmail({
    bahasa: "id",
    judul,
    intip: "Berlaku 10 menit, sekali pakai.",
    banner: "kode",
    isi:
      judulEmail("Kode untuk PIN Alarm Keamanan") +
      paragraf("Pakai kode ini untuk membuat atau mengganti PIN Alarm Keamanan:") +
      `<p style="font-size:36px;font-weight:800;letter-spacing:9px;text-align:center;margin:22px 0">${kode}</p>` +
      catatanKecil(`Berlaku 10 menit, sekali pakai. ${abaikan}`),
  });
  const jawaban = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: env.RESEND_FROM || "Leosiqra <no-reply@leosiqra.com>",
      to: [admin.email],
      subject: judul,
      html,
      text: `Kode untuk PIN Alarm Keamanan: ${kode}\n\nBerlaku 10 menit, sekali pakai. ${abaikan}`,
    }),
  }).catch(() => null);
  if (jawaban?.ok) return null;
  console.error("Kode PIN alarm gagal dikirim:", jawaban?.status ?? "jaringan");
  await perintahAlarm(env, { aksi: "pin-kode-hapus" });
  return { galat: "Email kode gagal dikirim. Coba lagi sebentar.", status: 502 };
};

export const simpanPin = async (env: Env, admin: { id: string; email: string }, kode: unknown, pin: unknown): Promise<Hasil> => {
  if (typeof pin !== "string" || !/^\d{6}$/.test(pin)) return { galat: "PIN harus 6 angka.", status: 400 };
  if (mudahDitebak(pin)) return { galat: "PIN ini gampang ditebak. Pilih angka lain.", status: 400 };
  if (typeof kode !== "string" || !/^\d{6}$/.test(kode)) return { galat: "Masukkan 6 angka kode dari email.", status: 400 };
  const cocok = await perintahAlarm<{ ok: boolean }>(env, { aksi: "pin-kode-cek", tanda: await signSession(env, `alarm-pin:${admin.id}:${kode}`) });
  if (!cocok) return { galat: GAGAL_LAYANAN, status: 503 };
  if (!cocok.ok) return { galat: "Kode salah atau sudah habis. Minta kode baru kalau perlu.", status: 400 };
  await saveAppSecret(env, RAHASIA_PIN, JSON.stringify({ sandi: await hashPassword(env, pin), admin: admin.id }), admin.email);
  await perintahAlarm(env, { aksi: "pin-lepas" });
  waitUntil(
    perintahAlarm(env, {
      aksi: "terima",
      sumber: "situs",
      alarm: {
        sumber: "situs",
        judul: "PIN Alarm Keamanan baru dipasang",
        baris: ["Bukan kamu? Ganti sandi admin dan sandi email sekarang.", "Mau ganti PIN lagi? Tekan tombol di bawah. Hanya pemilik server Discord yang bisa."],
        genting: true,
        tombolPin: true,
      },
    }),
  );
  return null;
};

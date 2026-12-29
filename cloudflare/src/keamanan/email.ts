import { type Env } from "../dasar/env";
import { constantTimeEqual } from "../dasar/kripto";
import { bacaAwal, bacaKonfirmasiGmail, type PesanEmail } from "../email-masuk";
import { bacaEmail } from "../mime-ringan";
import { perintahAlarm } from "./alarm";
import { alamatAlarm } from "./kunci";
import { type Alarm, polos } from "./pesan";

const GITHUB = /^(?:noreply|support)@github\.com$/i;
const CLOUDFLARE = /@(?:notify\.)?cloudflare\.com$/i;
const RUTIN_GITHUB = /about to expire|has expired|requesting updated permissions|\bactions\b|verify your email address/i;
const PENTING_CLOUDFLARE = /log.?in|sign.?in|password|token|api key|two.?factor|2fa|member|invit|email address|recovery|suspicious|unauthori[sz]ed|ddos|attack/i;
const RUTIN_CLOUDFLARE = /email routing/i;

const alarmEmail = (dari: string, judul: string): Alarm | null => {
  const github = GITHUB.test(dari);
  if (github ? RUTIN_GITHUB.test(judul) : !CLOUDFLARE.test(dari) || RUTIN_CLOUDFLARE.test(judul) || !PENTING_CLOUDFLARE.test(judul)) return null;
  const asal = github ? "GitHub" : "Cloudflare";
  return {
    sumber: "email",
    judul: `${asal} mengirim email keamanan`,
    baris: [
      `"${polos(judul.replace(/^\[GitHub\]\s*/i, "").replace(/\d{4,}/g, "•••"), 140)}"`,
      `Bukan kamu yang melakukannya? Buka emailnya lalu amankan akun: ${github ? "github.com/settings/security" : "dash.cloudflare.com/profile"}`,
    ],
    genting: true,
  };
};

export const terimaEmailAlarm = async (env: Env, pesan: PesanEmail): Promise<boolean> => {
  const tujuan = pesan.to.trim().toLowerCase();
  if (!tujuan.startsWith("alarm-") || !constantTimeEqual(tujuan, await alamatAlarm(env))) return false;
  const email = bacaEmail(await bacaAwal(pesan.raw));
  const konfirmasi = bacaKonfirmasiGmail(email.dari, email.judul, `${email.teks}\n${email.html}`);
  const alarm: Alarm | null = konfirmasi
    ? {
        sumber: "email",
        judul: "Gmail minta konfirmasi penerusan email",
        baris: [
          "Abaikan kalau kamu tidak sedang menyambungkan alarm email.",
          konfirmasi.kode ? `Kode: ${konfirmasi.kode}` : "",
          konfirmasi.link ? `Atau buka: <${konfirmasi.link}>` : "",
        ],
      }
    : alarmEmail(email.dari, email.judul);
  await perintahAlarm(env, { aksi: "terima", sumber: "email", alarm });
  return true;
};

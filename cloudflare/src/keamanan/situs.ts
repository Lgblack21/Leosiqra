import { waitUntil } from "cloudflare:workers";
import { type Env } from "../dasar/env";
import { clientIpOf } from "../dasar/http";
import { sha256Hex } from "../dasar/kripto";
import { type Hitungan, perintahAlarm } from "./alarm";
import { polos, samarkanAkun } from "./pesan";

const BATAS_AKUN = 8;
const BATAS_ADMIN = 3;
const BATAS_ALAMAT = 15;
const BATAS_SEMUA = 40;
const BATAS_PINTU_ADMIN = 3;

const asal = (request: Request) => {
  const cf = (request as Request & { cf?: { city?: string; country?: string; asOrganization?: string } }).cf;
  const isi = [cf?.city, cf?.country, cf?.asOrganization].filter(Boolean).join(", ");
  return isi ? `Asal: ${polos(isi, 100)}` : "";
};

const diLatar = (tugas: () => Promise<unknown>) =>
  waitUntil(tugas().catch((error) => console.error("Alarm keamanan:", error instanceof Error ? error.message : error)));

const bolehCatat = async (env: Env, kunci: string) =>
  !env.AI_PARSE_RATE_LIMITER || (await env.AI_PARSE_RATE_LIMITER.limit({ key: `alarm:${kunci}` })).success;

export const catatGagalMasuk = (env: Env, request: Request, identitas: string, admin = false) => {
  if (!env.ALARM_KEAMANAN) return;
  diLatar(async () => {
    if (!(await bolehCatat(env, admin ? "admin" : "masuk"))) return;
    const [akun, alamat] = await Promise.all([sha256Hex(`akun:${identitas.toLowerCase()}`), sha256Hex(`ip:${clientIpOf(request)}`)]);
    const dari = asal(request);
    const hitungan: Hitungan[] = [
      {
        kunci: `akun:${akun}`,
        batas: BATAS_AKUN,
        alarm: { sumber: "situs", judul: "Ada yang menebak sandi satu akun", baris: [`Akun: ${samarkanAkun(identitas)}`, dari] },
      },
      {
        kunci: `alamat:${alamat}`,
        batas: BATAS_ALAMAT,
        alarm: { sumber: "situs", judul: "Satu alamat terus mencoba masuk", baris: [dari], genting: true },
      },
      {
        kunci: "semua",
        batas: BATAS_SEMUA,
        alarm: { sumber: "situs", judul: "Banyak percobaan masuk gagal di situs", baris: ["Bisa jadi serangan dari banyak alamat sekaligus."], genting: true },
      },
    ];
    if (admin) {
      hitungan[0] = {
        kunci: "admin",
        batas: BATAS_ADMIN,
        alarm: { sumber: "situs", judul: "Ada yang mencoba masuk ke akun admin", baris: [dari, "Bukan kamu? Ganti sandi admin sekarang."], genting: true },
      };
    }
    await perintahAlarm(env, { aksi: "hitung", hitungan });
  });
};

export const catatPintuAdmin = (env: Env, request: Request, user: { id: string; email: string }) => {
  if (!env.ALARM_KEAMANAN) return;
  diLatar(async () => {
    if (!(await bolehCatat(env, "pintu"))) return;
    await perintahAlarm(env, {
      aksi: "hitung",
      hitungan: [
        {
          kunci: `pintu:${user.id}`,
          batas: BATAS_PINTU_ADMIN,
          alarm: { sumber: "situs", judul: "Akun biasa mencoba membuka halaman admin", baris: [`Akun: ${samarkanAkun(user.email)}`, asal(request), "Permintaannya ditolak."], genting: true },
        },
      ],
    });
  });
};

export const kabarkanAdminMasuk = (env: Env, request: Request, perangkat: string, menunggu = false) => {
  if (!env.ALARM_KEAMANAN) return;
  diLatar(() =>
    perintahAlarm(env, {
      aksi: "terima",
      sumber: "situs",
      alarm: {
        sumber: "situs",
        judul: menunggu ? "Ada yang masuk ke akun admin, menunggu kode" : "Akun admin Leosiqra baru saja masuk",
        baris: [`Perangkat: ${polos(perangkat, 80)}`, asal(request), menunggu ? "Bukan kamu? Jangan berikan kodenya, lalu ganti sandi admin." : "Bukan kamu? Ganti sandi admin dan keluarkan semua perangkat."],
        genting: true,
      },
    }),
  );
};

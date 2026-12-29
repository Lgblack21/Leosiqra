import { DurableObject } from "cloudflare:workers";
import { type Env } from "../dasar/env";
import { json } from "../dasar/http";
import { readAppSecret } from "../dasar/rahasia-aplikasi";
import { discordChannels, discordPost } from "../notifikasi/telegram";
import { type Alarm, type Sumber, SUMBER, tulisAlarm } from "./pesan";
import { bacaSambunganCloudflare, periksaCloudflare, RAHASIA_CLOUDFLARE, type PosisiCloudflare } from "./cloudflare";

export type Hitungan = { kunci: string; batas: number; alarm: Alarm };
export type StatusAlarm = Record<Sumber, { diterima: number | null; galat: string | null }>;
type PerintahAlarm =
  | { aksi: "hitung"; hitungan: Hitungan[] }
  | { aksi: "terima"; sumber: Sumber; alarm: Alarm | null }
  | { aksi: "tes" }
  | { aksi: "status" }
  | { aksi: "periksa-cloudflare" }
  | { aksi: "ulang-cloudflare" };

type Simpanan = {
  get<T>(kunci: string): Promise<T | undefined>;
  put(kunci: string, isi: unknown): Promise<void>;
  delete(kunci: string | string[]): Promise<unknown>;
  list<T>(pilihan: { prefix: string; limit?: number }): Promise<Map<string, T>>;
  setAlarm(waktu: number): Promise<void>;
  getAlarm(): Promise<number | null>;
};
type Catatan = { mulai: number; jumlah: number; bisu: number };

const JENDELA_MS = 15 * 60_000;
const BISU_MS = 60 * 60_000;
const MAKS_PER_JAM = 20;
const GAGAL_SEBELUM_KABAR = 3;

export class AlarmKeamanan extends DurableObject {
  private simpanan: Simpanan;
  private lingkungan: Env;

  constructor(state: unknown, env: unknown) {
    super(state, env);
    this.simpanan = (state as { storage: Simpanan }).storage;
    this.lingkungan = env as Env;
  }

  async fetch(request: Request): Promise<Response> {
    const perintah = (await request.json()) as PerintahAlarm;
    if (perintah.aksi === "hitung") {
      for (const h of perintah.hitungan) await this.hitung(h);
      return json({ ok: true });
    }
    if (perintah.aksi === "terima") {
      await this.simpanan.put(`diterima:${perintah.sumber}`, Date.now());
      if (perintah.alarm) await this.kirim(perintah.alarm);
      return json({ ok: true });
    }
    if (perintah.aksi === "tes") {
      const terkirim = await this.pos("✅ **Tes alarm keamanan**\nKalau pesan ini muncul, alarm Leosiqra bisa sampai ke channel ini.", false);
      return json({ ok: terkirim });
    }
    if (perintah.aksi === "periksa-cloudflare") {
      await this.periksa();
      return json({ ok: true });
    }
    if (perintah.aksi === "ulang-cloudflare") {
      await this.simpanan.delete(["posisi:cloudflare", "galat:cloudflare", "gagal:cloudflare", "diterima:cloudflare"]);
      return json({ ok: true });
    }
    const status = {} as StatusAlarm;
    for (const s of SUMBER) {
      status[s] = {
        diterima: (await this.simpanan.get<number>(`diterima:${s}`)) ?? null,
        galat: (await this.simpanan.get<string>(`galat:${s}`)) ?? null,
      };
    }
    return json(status);
  }

  async alarm(): Promise<void> {
    const sekarang = Date.now();
    const semua = await this.simpanan.list<Catatan>({ prefix: "hitung:", limit: 1000 });
    const basi = [...semua].filter(([, c]) => c.bisu < sekarang && c.mulai + JENDELA_MS < sekarang).map(([k]) => k);
    for (let i = 0; i < basi.length; i += 100) await this.simpanan.delete(basi.slice(i, i + 100));
    if (basi.length < semua.size || semua.size === 1000) await this.simpanan.setAlarm(sekarang + BISU_MS);
  }

  private async hitung({ kunci, batas, alarm }: Hitungan) {
    const sekarang = Date.now();
    const nama = `hitung:${kunci}`;
    const lama = await this.simpanan.get<Catatan>(nama);
    const berlaku = lama && (lama.bisu > sekarang || lama.mulai + JENDELA_MS > sekarang);
    const c: Catatan = berlaku ? { ...lama, jumlah: lama.jumlah + 1 } : { mulai: sekarang, jumlah: 1, bisu: 0 };
    const bunyi = c.jumlah >= batas && c.bisu <= sekarang;
    const { jumlah, mulai } = c;
    if (bunyi) Object.assign(c, { bisu: sekarang + BISU_MS, jumlah: 0, mulai: sekarang });
    await this.simpanan.put(nama, c);
    if ((await this.simpanan.getAlarm()) === null) await this.simpanan.setAlarm(sekarang + BISU_MS + JENDELA_MS);
    if (!bunyi) return;
    const menit = Math.max(1, Math.ceil((sekarang - mulai) / 60_000));
    await this.kirim({ ...alarm, baris: [`Sedikitnya ${jumlah} kali dalam ${menit} menit.`, ...alarm.baris] });
  }

  private async kirim(alarm: Alarm) {
    const jam = Math.floor(Date.now() / 3600_000);
    const nama = `ramai:${alarm.sumber}`;
    const lama = await this.simpanan.get<{ jam: number; jumlah: number }>(nama);
    const jumlah = lama?.jam === jam ? lama.jumlah + 1 : 1;
    await this.simpanan.put(nama, { jam, jumlah });
    if (jumlah > MAKS_PER_JAM) return;
    await this.pos(tulisAlarm(alarm, Date.now()), Boolean(alarm.genting));
    if (jumlah === MAKS_PER_JAM) await this.pos(`🚨 **Alarm dari ${alarm.sumber} terlalu ramai.** Sisanya ditahan sampai jam berikutnya. Cek langsung sekarang.`, true);
  }

  private async pos(isi: string, panggil: boolean): Promise<boolean> {
    const env = this.lingkungan;
    const ch = discordChannels(env);
    const channel = ch.peringatan ?? ch.admin ?? ch.laporan;
    if (!env.DISCORD_BOT_TOKEN || !channel) {
      console.error("Alarm keamanan: Discord belum diatur");
      return false;
    }
    const pesan = {
      content: `${panggil ? "@here " : ""}${isi}`.slice(0, 1900),
      flags: 4,
      ...(panggil ? { allowed_mentions: { parse: ["everyone"] } } : {}),
    };
    for (let ke = 0; ke < 2; ke++) {
      try {
        await discordPost(env, channel, pesan);
        return true;
      } catch (error) {
        console.error("Alarm keamanan gagal terkirim:", error instanceof Error ? error.message : error);
        if (ke === 0) await new Promise((lanjut) => setTimeout(lanjut, 1500));
      }
    }
    return false;
  }

  private async periksa() {
    const sambungan = bacaSambunganCloudflare(await readAppSecret(this.lingkungan, RAHASIA_CLOUDFLARE));
    if (!sambungan) return;
    const posisi = await this.simpanan.get<PosisiCloudflare>("posisi:cloudflare");
    try {
      const hasil = await periksaCloudflare(sambungan, posisi, Date.now());
      await this.simpanan.put("posisi:cloudflare", hasil.posisi);
      await this.simpanan.put("diterima:cloudflare", Date.now());
      await this.simpanan.delete(["galat:cloudflare", "gagal:cloudflare"]);
      for (const a of hasil.alarm) await this.kirim(a);
    } catch (error) {
      const galat = error instanceof Error ? error.message : "gagal";
      const gagal = ((await this.simpanan.get<number>("gagal:cloudflare")) ?? 0) + 1;
      await this.simpanan.put("gagal:cloudflare", gagal);
      await this.simpanan.put("galat:cloudflare", galat);
      if (gagal === GAGAL_SEBELUM_KABAR) {
        await this.kirim({
          sumber: "cloudflare",
          judul: "Pemantauan Cloudflare putus",
          baris: [galat, "Kalau bukan kamu yang menghapus token-nya, cek akun Cloudflare sekarang."],
          genting: true,
        });
      }
    }
  }
}

export const perintahAlarm = async <T>(env: Env, perintah: PerintahAlarm): Promise<T | null> => {
  if (!env.ALARM_KEAMANAN) return null;
  const ruang = env.ALARM_KEAMANAN.get(env.ALARM_KEAMANAN.idFromName("utama"));
  const jawaban = await ruang.fetch("https://alarm/", { method: "POST", body: JSON.stringify(perintah) });
  return (await jawaban.json()) as T;
};

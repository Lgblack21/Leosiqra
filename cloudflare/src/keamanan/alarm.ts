import { DurableObject } from "cloudflare:workers";
import { type Env } from "../dasar/env";
import { json } from "../dasar/http";
import { constantTimeEqual } from "../dasar/kripto";
import { readAppSecret } from "../dasar/rahasia-aplikasi";
import { discordChannels, discordPost } from "../notifikasi/telegram";
import { type Alarm, jamWib, type Sumber, SUMBER, tulisAlarm } from "./pesan";
import { bacaSambunganCloudflare, cekMasaToken, periksaCloudflare, RAHASIA_CLOUDFLARE, type PosisiCloudflare, type SambunganCloudflare } from "./cloudflare";

export type Hitungan = { kunci: string; batas: number; alarm: Alarm };
export type StatusAlarm = Record<Sumber, { diterima: number | null; galat: string | null }> & { habisCloudflare?: number | null };
type PerintahAlarm =
  | { aksi: "hitung"; hitungan: Hitungan[] }
  | { aksi: "terima"; sumber: Sumber; alarm: Alarm | null }
  | { aksi: "tes"; tombolPin: boolean }
  | { aksi: "status" }
  | { aksi: "periksa-cloudflare" }
  | { aksi: "ulang-cloudflare"; lanjut?: boolean }
  | { aksi: "lupa-github" }
  | { aksi: "pin-coba" | "pin-lepas" | "pin-kode-hapus" }
  | { aksi: "pin-kode" | "pin-kode-cek"; tanda: string };

type Simpanan = {
  get<T>(kunci: string): Promise<T | undefined>;
  put(kunci: string, isi: unknown): Promise<void>;
  delete(kunci: string | string[]): Promise<unknown>;
  list<T>(pilihan: { prefix: string; limit?: number }): Promise<Map<string, T>>;
  setAlarm(waktu: number): Promise<void>;
  getAlarm(): Promise<number | null>;
};
type MasaToken = { habis?: number | null; dicek: number; kabar: number | null };
type KodePin = { tanda: string; dibuat: number; salah: number };
type Catatan = { mulai: number; jumlah: number; bisu: number };

const JENDELA_MS = 15 * 60_000;
const BISU_MS = 60 * 60_000;
const MAKS_PER_JAM = 20;
const GAGAL_SEBELUM_KABAR = 3;
const HARI_MS = 86_400_000;
const MAKS_SALAH = 5;
const KODE_MS = 10 * 60_000;
const INGATKAN_HARI = [1, 7];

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
      const terkirim = await this.pos("✅ **Tes alarm keamanan**\nKalau pesan ini muncul, alarm Leosiqra bisa sampai ke channel ini.", false, perintah.tombolPin);
      return json({ ok: terkirim });
    }
    if (perintah.aksi === "periksa-cloudflare") {
      await this.periksa();
      return json({ ok: true });
    }
    if (perintah.aksi === "ulang-cloudflare") {
      await this.simpanan.delete(["galat:cloudflare", "gagal:cloudflare", "diterima:cloudflare", "masa:cloudflare"]);
      if (!perintah.lanjut) await this.simpanan.delete("posisi:cloudflare");
      return json({ ok: true });
    }
    if (perintah.aksi === "lupa-github") {
      await this.simpanan.delete("diterima:github");
      return json({ ok: true });
    }
    if (perintah.aksi === "pin-coba") return json(await this.cobaPin());
    if (perintah.aksi === "pin-lepas") {
      await this.simpanan.delete("pin:coba");
      return json({ ok: true });
    }
    if (perintah.aksi === "pin-kode-hapus") {
      await this.simpanan.delete("pin:kode");
      return json({ ok: true });
    }
    if (perintah.aksi === "pin-kode") {
      const lama = await this.simpanan.get<KodePin>("pin:kode");
      if (lama && Date.now() - lama.dibuat < 60_000) return json({ ok: false });
      await this.simpanan.put("pin:kode", { tanda: perintah.tanda, dibuat: Date.now(), salah: 0 });
      return json({ ok: true });
    }
    if (perintah.aksi === "pin-kode-cek") return json({ ok: await this.cekKodePin(perintah.tanda) });
    const status = {} as StatusAlarm;
    for (const s of SUMBER) {
      status[s] = {
        diterima: (await this.simpanan.get<number>(`diterima:${s}`)) ?? null,
        galat: (await this.simpanan.get<string>(`galat:${s}`)) ?? null,
      };
    }
    status.habisCloudflare = (await this.simpanan.get<MasaToken>("masa:cloudflare"))?.habis;
    return json(status);
  }

  private async cobaPin() {
    const sekarang = Date.now();
    const lama = await this.simpanan.get<{ salah: number; sampai: number }>("pin:coba");
    if (lama && lama.sampai > sekarang) return { boleh: false, terakhir: false, menit: Math.ceil((lama.sampai - sekarang) / 60_000) };
    const salah = (lama?.salah ?? 0) + 1;
    const terakhir = salah >= MAKS_SALAH;
    await this.simpanan.put("pin:coba", terakhir ? { salah: 0, sampai: sekarang + BISU_MS } : { salah, sampai: 0 });
    return { boleh: true, terakhir, menit: 0 };
  }

  private async cekKodePin(tanda: string) {
    const kode = await this.simpanan.get<KodePin>("pin:kode");
    if (!kode || Date.now() - kode.dibuat > KODE_MS || kode.salah >= MAKS_SALAH) return false;
    if (constantTimeEqual(kode.tanda, tanda)) {
      await this.simpanan.delete("pin:kode");
      return true;
    }
    await this.simpanan.put("pin:kode", { ...kode, salah: kode.salah + 1 });
    return false;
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

  private async kirim(alarm: Alarm): Promise<boolean> {
    const jam = Math.floor(Date.now() / 3600_000);
    const nama = `ramai:${alarm.sumber}`;
    const lama = await this.simpanan.get<{ jam: number; jumlah: number }>(nama);
    const jumlah = lama?.jam === jam ? lama.jumlah + 1 : 1;
    await this.simpanan.put(nama, { jam, jumlah });
    if (jumlah > MAKS_PER_JAM) return false;
    const terkirim = await this.pos(tulisAlarm(alarm, Date.now()), Boolean(alarm.genting), alarm.tombolPin);
    if (jumlah === MAKS_PER_JAM) await this.pos(`🚨 **Alarm dari ${alarm.sumber} terlalu ramai.** Sisanya ditahan sampai jam berikutnya. Cek langsung sekarang.`, true);
    return terkirim;
  }

  private async pos(isi: string, panggil: boolean, tombolPin = false): Promise<boolean> {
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
      ...(tombolPin ? { components: [{ type: 1, components: [{ type: 2, style: 2, label: "Ganti PIN", custom_id: "p:kode" }] }] } : {}),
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

  private async masihBerlaku(sambungan: SambunganCloudflare, sekarang: number): Promise<boolean> {
    const lama = await this.simpanan.get<MasaToken>("masa:cloudflare");
    let masa: MasaToken = lama ?? { dicek: 0, kabar: null };
    const baruHabis = typeof masa.habis === "number" && masa.habis <= sekarang && masa.kabar !== 0;
    if (baruHabis || sekarang - masa.dicek >= HARI_MS) {
      const terbaca = await cekMasaToken(sambungan).catch(() => undefined);
      const habis = terbaca === undefined ? masa.habis : terbaca;
      masa = { habis, dicek: sekarang, kabar: habis === masa.habis ? masa.kabar : null };
      await this.simpanan.put("masa:cloudflare", masa);
    }
    if (typeof masa.habis !== "number") return true;
    const sisa = masa.habis - sekarang;
    const tahap = sisa <= 0 ? 0 : INGATKAN_HARI.find((h) => sisa <= h * HARI_MS);
    if (tahap === 0) await this.simpanan.put("galat:cloudflare", "Token Cloudflare sudah kedaluwarsa. Buat token baru, lalu tempel di sini.");
    if (tahap !== undefined && (masa.kabar === null || tahap < masa.kabar)) {
      const terkirim = await this.kirim({
        sumber: "cloudflare",
        judul: tahap === 0 ? "Token Cloudflare sudah kedaluwarsa" : `Token Cloudflare habis dalam ${tahap === 1 ? "kurang dari 1 hari" : `${Math.ceil(sisa / HARI_MS)} hari`}`,
        baris: [
          `${tahap === 0 ? "Habis sejak" : "Berlaku sampai"} ${jamWib(masa.habis)}.`,
          tahap === 0 ? "Akun Cloudflare tidak dipantau sampai token-nya diganti." : "Sesudah itu akun Cloudflare tidak dipantau lagi.",
          "Buat token baru dan tempel di halaman admin Alarm Keamanan.",
        ],
        genting: tahap === 0,
      });
      if (terkirim) await this.simpanan.put("masa:cloudflare", { ...masa, kabar: tahap });
    }
    return tahap !== 0;
  }

  private async periksa() {
    const sambungan = bacaSambunganCloudflare(await readAppSecret(this.lingkungan, RAHASIA_CLOUDFLARE));
    if (!sambungan) return;
    if (!(await this.masihBerlaku(sambungan, Date.now()))) return;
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

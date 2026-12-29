import { type Alarm, jamWib, polos } from "./pesan";

export const RAHASIA_CLOUDFLARE = "alarm_cloudflare";
const API = "https://api.cloudflare.com/client/v4";
const TUMPANG_MS = 15 * 60_000;
const MAKS_HALAMAN = 4;
const MAKS_BARIS = 12;
const MUNDUR_MS = 7 * 86_400_000;

export type SambunganCloudflare = { token: string; akun: string };
export type PosisiCloudflare = { sampai: number; sudah: string[] };
type Kejadian = {
  id: string;
  action?: { description?: string; result?: string; time?: string; type?: string };
  actor?: { type?: string; context?: string; email?: string; ip_address?: string; token?: { name?: string } };
  resource?: { product?: string; type?: string };
};
type Riwayat = { id?: string; name?: string; alert_type?: string; sent?: string };

export const bacaSambunganCloudflare = (isi: string | null): SambunganCloudflare | null => {
  try {
    const s = JSON.parse(isi ?? "null") as SambunganCloudflare | null;
    return s?.token && s.akun ? s : null;
  } catch {
    return null;
  }
};

const minta = async <T>(token: string, jalur: string): Promise<{ result: T[]; kursor: string | null }> => {
  const jawaban = await fetch(`${API}${jalur}`, { headers: { authorization: `Bearer ${token}` } });
  if (!jawaban.ok) {
    throw new Error(
      jawaban.status === 401 || jawaban.status === 403 || jawaban.status === 400
        ? "Token Cloudflare ditolak atau izinnya kurang."
        : `Cloudflare tidak menjawab (${jawaban.status}).`,
    );
  }
  const isi = (await jawaban.json()) as { result?: T[] | null; result_info?: { cursor?: string } };
  return { result: isi.result ?? [], kursor: isi.result_info?.cursor || null };
};

const cariAktivitas = (s: SambunganCloudflare, sejak: number, sampai: number, kursor: string | null) => {
  const q = new URLSearchParams({
    since: new Date(sejak).toISOString(),
    before: new Date(sampai).toISOString(),
    "action_type.not": "view",
    direction: "asc",
    limit: "200",
    ...(kursor ? { cursor: kursor } : {}),
  });
  return minta<Kejadian>(s.token, `/accounts/${s.akun}/logs/audit?${q}`);
};

const cariRiwayat = (s: SambunganCloudflare, sejak: number, sampai: number) =>
  minta<Riwayat>(
    s.token,
    `/accounts/${s.akun}/alerting/v3/history?${new URLSearchParams({ since: new Date(sejak).toISOString(), before: new Date(sampai).toISOString(), per_page: "25" })}`,
  );

export const sambungkanCloudflare = async (token: string): Promise<SambunganCloudflare> => {
  const { result } = await minta<{ id: string }>(token, "/accounts?per_page=5");
  if (result.length !== 1) throw new Error(result.length ? "Token ini membuka lebih dari satu akun. Batasi ke satu akun saja." : "Token ini tidak membuka akun mana pun.");
  const sambungan = { token, akun: result[0].id };
  const sekarang = Date.now();
  await cariAktivitas(sambungan, sekarang - TUMPANG_MS, sekarang, null);
  await cariRiwayat(sambungan, sekarang - TUMPANG_MS, sekarang);
  return sambungan;
};

export const cekMasaToken = async (s: SambunganCloudflare): Promise<number | null | undefined> => {
  for (const jalur of ["/user/tokens/verify", `/accounts/${s.akun}/tokens/verify`]) {
    const jawaban = await fetch(`${API}${jalur}`, { headers: { authorization: `Bearer ${s.token}` } });
    if (!jawaban.ok) continue;
    const { result } = (await jawaban.json()) as { result?: { status?: string; expires_on?: string } };
    if (!result?.status) continue;
    if (!result.expires_on) return null;
    const habis = Date.parse(result.expires_on);
    return Number.isFinite(habis) ? habis : undefined;
  }
  return undefined;
};

const LEWAT: Record<string, string> = { dash: "dashboard", api_token: "token API", api_key: "API key", oauth: "aplikasi terhubung", api: "dashboard" };
const MASUK = /log.?in/i;
const KUNCI = /token|api.?key|secret|member|role|2fa|two.?factor|password|email address|sso/i;

const sehariHari = (k: Kejadian) => {
  if (k.actor?.type !== "user") return true;
  const produk = k.resource?.product ?? "";
  const deskripsi = k.action?.description ?? "";
  if (produk === "workers" && k.actor.context === "api_token") return true;
  return produk === "d1" && /query/i.test(deskripsi);
};

const barisKejadian = (k: Kejadian) => {
  const d = k.action?.description || `${k.action?.type ?? "ubah"} ${k.resource?.product ?? ""} ${k.resource?.type ?? ""}`;
  const lewat = LEWAT[k.actor?.context ?? ""] ?? k.actor?.context ?? "";
  const waktu = Date.parse(k.action?.time ?? "");
  return [
    `• ${MASUK.test(d) ? "Masuk ke akun" : polos(d, 90)}${k.action?.result === "failure" ? " (GAGAL)" : ""}`,
    lewat && `lewat ${polos(lewat, 30)}`,
    k.actor?.ip_address && `IP ${polos(k.actor.ip_address, 45)}`,
    Number.isFinite(waktu) && jamWib(waktu),
  ]
    .filter(Boolean)
    .join(", ");
};

const alarmAktivitas = (daftar: Kejadian[]): Alarm | null => {
  if (!daftar.length) return null;
  const teks = daftar.map((k) => k.action?.description ?? "");
  const masuk = teks.some((d) => MASUK.test(d));
  const kunci = daftar.some((k, i) => KUNCI.test(`${teks[i]} ${k.resource?.type ?? ""}`) && !MASUK.test(teks[i]));
  return {
    sumber: "cloudflare",
    judul: masuk ? "Ada yang masuk ke Cloudflare" : kunci ? "Kunci atau akses Cloudflare berubah" : "Ada perubahan di Cloudflare",
    baris: [
      ...daftar.slice(0, MAKS_BARIS).map(barisKejadian),
      daftar.length > MAKS_BARIS ? `…dan ${daftar.length - MAKS_BARIS} lagi.` : "",
      "Bukan kamu? Ganti sandi, lalu cabut sesi dan token: dash.cloudflare.com/profile",
    ],
    genting: masuk || kunci,
  };
};

export const periksaCloudflare = async (s: SambunganCloudflare, posisi: PosisiCloudflare | undefined, sekarang: number) => {
  if (!posisi) return { posisi: { sampai: sekarang, sudah: [] }, alarm: [] as Alarm[] };
  const sejak = Math.max(posisi.sampai - TUMPANG_MS, sekarang - MUNDUR_MS);
  const sudah = new Set(posisi.sudah);
  const kejadian: Kejadian[] = [];
  let kursor: string | null = null;
  let halaman = 0;
  do {
    const h: { result: Kejadian[]; kursor: string | null } = await cariAktivitas(s, sejak, sekarang, kursor);
    kejadian.push(...h.result);
    kursor = h.result.length ? h.kursor : null;
  } while (kursor && ++halaman < MAKS_HALAMAN);
  const riwayat = (await cariRiwayat(s, sejak, sekarang)).result;

  const baru = kejadian.filter((k) => !sehariHari(k) && !sudah.has(k.id));
  const serangan = riwayat.filter((r) => /^dos_attack/.test(r.alert_type ?? "") && r.id && !sudah.has(r.id));
  const alarm = [alarmAktivitas(baru)].filter((a): a is Alarm => a !== null);
  if (kursor) {
    alarm.push({ sumber: "cloudflare", judul: "Aktivitas Cloudflare terlalu banyak untuk dibaca semua", baris: ["Cek Manage Account, lalu Audit Logs."], genting: true });
  }
  if (serangan.length) {
    alarm.push({
      sumber: "cloudflare",
      judul: "Situs sedang diserang (DDoS)",
      baris: ["Cloudflare mendeteksi dan menahan banjir permintaan ke situsmu.", "Lihat: dash.cloudflare.com, Security, Events"],
      genting: true,
    });
  }
  const ingat = [...baru.map((k) => k.id), ...serangan.map((r) => r.id as string)];
  return { posisi: { sampai: sekarang, sudah: [...posisi.sudah, ...ingat].slice(-500) }, alarm };
};

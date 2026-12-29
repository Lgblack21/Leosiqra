import { insertAdminLog } from "../admin/log";
import { type Env } from "../dasar/env";
import { json } from "../dasar/http";
import { samarkanEmail } from "../dasar/umum";
import { DISCORD_API } from "../notifikasi/telegram";
import { bacaPin, kirimKodePin, simpanPin } from "./pin";

type TekanPin = { jenis: number; id: string; uid: string; isian: Record<string, string> };

const kotak = (custom_id: string, label: string) => ({
  type: 1,
  components: [{ type: 4, custom_id, label, style: 1, min_length: 6, max_length: 6, required: true }],
});

const pemilikServer = async (env: Env, uid: string) => {
  if (!uid || !env.DISCORD_GUILD_ID) return false;
  const jawaban = await fetch(`${DISCORD_API}/guilds/${env.DISCORD_GUILD_ID}`, { headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` } });
  return jawaban.ok && ((await jawaban.json()) as { owner_id?: string }).owner_id === uid;
};

export async function handlePinDiscord(env: Env, { jenis, id, uid, isian }: TekanPin) {
  const balas = (content: string, tombol = false) =>
    json({
      type: 4,
      data: {
        content,
        flags: 64,
        allowed_mentions: { parse: [] },
        ...(tombol ? { components: [{ type: 1, components: [{ type: 2, style: 1, label: "Isi kode dan PIN baru", custom_id: "p:isi" }] }] } : {}),
      },
    });
  if (!(await pemilikServer(env, uid).catch(() => false))) return balas("Hanya pemilik server Discord yang bisa mengganti PIN.");
  if (jenis === 3 && id === "p:isi") {
    return json({
      type: 9,
      data: { custom_id: "p:simpan", title: "Ganti PIN Alarm Keamanan", components: [kotak("kode", "Kode dari email"), kotak("pin", "PIN baru (6 angka)"), kotak("ulang", "Ulangi PIN baru")] },
    });
  }
  const pin = await bacaPin(env);
  if (!pin) return balas("PIN belum dibuat. Buat dulu di halaman Alarm Keamanan.");
  const admin = await env.DB.prepare("SELECT id, email FROM users WHERE id = ? AND role = 'admin'").bind(pin.admin).first<{ id: string; email: string }>();
  if (!admin) return balas("Akun admin pembuat PIN tidak ditemukan.");
  if (jenis === 3 && id === "p:kode") {
    const galat = await kirimKodePin(env, admin);
    return galat ? balas(galat.galat, galat.status === 429) : balas(`Kode terkirim ke ${samarkanEmail(admin.email).replace("***", "•••")}, berlaku 10 menit. Jangan tulis kode atau PIN di chat, isi lewat tombol ini.`, true);
  }
  if (jenis === 5 && id === "p:simpan") {
    if (isian.pin !== isian.ulang) return balas("PIN-nya belum sama. Isi lagi.", true);
    const galat = await simpanPin(env, admin, isian.kode?.trim(), isian.pin);
    if (galat) return balas(galat.galat, true);
    await insertAdminLog(env, admin.email, "Ganti PIN alarm", "Alarm keamanan", "Diganti dari Discord dengan kode email", "indigo");
    return balas("✅ PIN baru sudah dipakai. PIN lama tidak berlaku lagi.");
  }
  return balas("Tombol tidak dikenali.");
}

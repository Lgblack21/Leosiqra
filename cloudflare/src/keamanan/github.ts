import { type Env } from "../dasar/env";
import { json } from "../dasar/http";
import { constantTimeEqual } from "../dasar/kripto";
import { perintahAlarm } from "./alarm";
import { kunciGithub } from "./kunci";
import { type Alarm, polos } from "./pesan";

const MAKS_BYTE = 3_000_000;
type Kiriman = {
  action?: string;
  ref?: string;
  forced?: boolean;
  deleted?: boolean;
  pusher?: { name?: string };
  sender?: { login?: string };
  member?: { login?: string };
  key?: { title?: string; read_only?: boolean };
  alert?: { secret_type_display_name?: string; secret_type?: string };
  repository?: { default_branch?: string; owner?: { login?: string } };
};

const kabarGithub = (jenis: string, k: Kiriman): Pick<Alarm, "judul" | "baris"> | null => {
  const pemilik = k.repository?.owner?.login ?? "";
  if (jenis === "member") return { judul: "Kolaborator repo berubah", baris: [`${polos(k.action)}: ${polos(k.member?.login)}`] };
  if (jenis === "deploy_key" && k.action === "created") {
    return { judul: "Kunci deploy baru dipasang di repo", baris: [`Nama: ${polos(k.key?.title)}`, k.key?.read_only === false ? "Kunci ini bisa menulis ke repo." : ""] };
  }
  if (jenis === "public") return { judul: "Repo dibuka jadi publik", baris: [] };
  if (jenis === "repository" && ["deleted", "archived", "renamed", "transferred", "publicized", "privatized"].includes(k.action ?? "")) {
    return { judul: "Repo diubah", baris: [`Perubahan: ${polos(k.action)}`] };
  }
  if (jenis === "meta") return { judul: "Webhook alarm GitHub dihapus", baris: ["Setelah ini perubahan di repo tidak terpantau lagi."] };
  if (jenis === "secret_scanning_alert" && ["created", "publicly_leaked", "reopened"].includes(k.action ?? "")) {
    return { judul: "Kunci rahasia bocor di repo", baris: [`Jenis: ${polos(k.alert?.secret_type_display_name ?? k.alert?.secret_type)}`, "Cabut kuncinya sekarang."] };
  }
  if ((jenis === "branch_protection_rule" || jenis === "repository_ruleset") && k.action !== "created") {
    return { judul: "Aturan pelindung branch diubah", baris: [`Perubahan: ${polos(k.action)}`] };
  }
  if (jenis === "push" && k.ref === `refs/heads/${k.repository?.default_branch}`) {
    if (k.deleted) return { judul: "Branch utama dihapus", baris: [] };
    if (k.forced) return { judul: "Riwayat branch utama ditimpa (force push)", baris: [] };
    if ((k.sender?.login ?? k.pusher?.name) !== pemilik) return { judul: "Orang lain mengubah branch utama", baris: [] };
  }
  return null;
};

export async function handleAlarmGithub(request: Request, env: Env) {
  if (Number(request.headers.get("content-length") ?? 0) > MAKS_BYTE) return json({ error: "Terlalu besar" }, { status: 413 });
  const tanda = request.headers.get("x-hub-signature-256") ?? "";
  if (!/^sha256=[0-9a-f]{64}$/.test(tanda)) return json({ error: "Unauthorized" }, { status: 401 });
  const isi = new Uint8Array(await request.arrayBuffer());
  const kunci = await crypto.subtle.importKey("raw", new TextEncoder().encode(await kunciGithub(env)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const benar = [...new Uint8Array(await crypto.subtle.sign("HMAC", kunci, isi))].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!constantTimeEqual(tanda.slice(7), benar)) return json({ error: "Unauthorized" }, { status: 401 });

  let kiriman: Kiriman;
  try {
    kiriman = JSON.parse(new TextDecoder().decode(isi)) as Kiriman;
  } catch {
    return json({ error: "Isi harus JSON" }, { status: 400 });
  }
  const kabar = kabarGithub(request.headers.get("x-github-event") ?? "", kiriman);
  await perintahAlarm(env, {
    aksi: "terima",
    sumber: "github",
    alarm: kabar && {
      sumber: "github",
      judul: `GitHub: ${kabar.judul}`,
      baris: [...kabar.baris, `Oleh: ${polos(kiriman.sender?.login ?? "tidak diketahui")}`, "Cek: github.com/settings/security-log"],
      genting: true,
    },
  });
  return json({ ok: true });
}

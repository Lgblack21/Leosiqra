import { type Env } from "../dasar/env";
import { decryptAppSecret, saveAppSecret } from "../dasar/rahasia-aplikasi";

const RAHASIA_GITHUB = "alarm_github";

const turunkan = async (env: Env, untuk: string) => {
  const kunci = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const hasil = await crypto.subtle.sign("HMAC", kunci, new TextEncoder().encode(`alarm-keamanan|${untuk}`));
  return [...new Uint8Array(hasil)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

export const kunciGithub = async (env: Env) => {
  const baris = await env.DB.prepare("SELECT value_enc FROM app_secrets WHERE id = ?").bind(RAHASIA_GITHUB).first<{ value_enc: string }>();
  if (!baris) return turunkan(env, "github");
  const kunci = await decryptAppSecret(env, baris.value_enc);
  if (!kunci) throw new Error("Kunci webhook GitHub tidak bisa dibuka.");
  return kunci;
};

export const gantiKunciGithub = async (env: Env, oleh: string) => {
  const kunci = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
  await saveAppSecret(env, RAHASIA_GITHUB, kunci, oleh);
  return kunci;
};

export const alamatAlarm = async (env: Env) => `alarm-${(await turunkan(env, "email")).slice(0, 20)}@leosiqra.com`;

import { type Env } from "../dasar/env";

const turunkan = async (env: Env, untuk: string) => {
  const kunci = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const hasil = await crypto.subtle.sign("HMAC", kunci, new TextEncoder().encode(`alarm-keamanan|${untuk}`));
  return [...new Uint8Array(hasil)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

export const kunciGithub = (env: Env) => turunkan(env, "github");
export const alamatAlarm = async (env: Env) => `alarm-${(await turunkan(env, "email")).slice(0, 20)}@leosiqra.com`;

import { type Env } from "./env";

export const sniffImageType = (bytes: Uint8Array) => {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45) return "image/webp";
  return null;
};

export const deleteItemPhotos = async (env: Env, keys: (string | null)[]) => {
  const list = keys.filter((k): k is string => Boolean(k));
  if (list.length && env.FILES_BUCKET) await env.FILES_BUCKET.delete(list).catch((e) => console.error("Hapus foto barang gagal:", e));
};

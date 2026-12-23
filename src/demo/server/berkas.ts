// R2 tiruan: foto yang diunggah di demo hanya ada di memori (ikut salinan sesi, lihat pekerja.ts).
export type BerkasDemo = { isi: Uint8Array<ArrayBuffer>; tipe: string };

export const buatR2 = (berkas: Map<string, BerkasDemo>) => {
  const objek = (key: string) => {
    const b = berkas.get(key);
    if (!b) return null;
    const salin = () => b.isi.slice().buffer;
    return {
      key,
      size: b.isi.byteLength,
      etag: key,
      httpEtag: `"${key}"`,
      uploaded: new Date(),
      httpMetadata: { contentType: b.tipe },
      customMetadata: {},
      get body() {
        return new Response(salin()).body;
      },
      arrayBuffer: async () => salin(),
      text: async () => new TextDecoder().decode(b.isi),
      writeHttpMetadata: (h: Headers) => h.set('content-type', b.tipe),
    };
  };
  return {
    async put(key: string, isi: BodyInit | null, opsi?: { httpMetadata?: { contentType?: string } }) {
      const data = new Uint8Array(await new Response(isi).arrayBuffer());
      berkas.set(key, { isi: data, tipe: opsi?.httpMetadata?.contentType ?? 'application/octet-stream' });
      return objek(key);
    },
    get: async (key: string) => objek(key),
    head: async (key: string) => objek(key),
    async delete(keys: string | string[]) {
      for (const k of [keys].flat()) berkas.delete(k);
    },
    async list({ prefix = '' }: { prefix?: string } = {}) {
      return { objects: [...berkas.keys()].filter((k) => k.startsWith(prefix)).map(objek), truncated: false };
    },
  };
};

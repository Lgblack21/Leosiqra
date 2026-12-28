// Bukti pembayaran: berkas di R2 (`bukti/<userId>/<id>`), dibuka lewat endpoint admin yang berlogin.
//
// payments.proof_image_url berisi kunci R2 itu. Bukti lama masih berupa alamat Cloudinary; pindahkanBuktiLama
// menyalinnya ke R2, lalu menghapus aslinya (hanya kalau PINDAHKAN_BUKTI_LAMA = "1").

type EnvBukti = {
  DB: D1Database;
  FILES_BUCKET?: R2Bucket;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  PINDAHKAN_BUKTI_LAMA?: string;
};

export const FOLDER_BUKTI = "bukti";
export const BUKTI_MAX_BYTES = 5 * 1024 * 1024;
const BUKTI_PER_HARI = 20;
const HARI_MS = 86_400_000;
const ID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const POLA_KUNCI = `${FOLDER_BUKTI}/%`;

const kunciBukti = (userId: string, id: string) => `${FOLDER_BUKTI}/${userId}/${id}`;

const jenisGambar = (b: Uint8Array) => {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
};

/** Simpan unggahan (body mentah). Melempar galat kalau R2 gagal. */
export const simpanBukti = async (env: EnvBukti, userId: string, request: Request): Promise<{ id: string } | { galat: string; status: number }> => {
  const bucket = env.FILES_BUCKET;
  if (!bucket) return { galat: "Penyimpanan foto belum aktif.", status: 503 };
  const terlaluBesar = { galat: "Foto terlalu besar (maks. ±5 MB).", status: 413 };
  if (Number(request.headers.get("content-length") ?? 0) > BUKTI_MAX_BYTES) return terlaluBesar;
  const isi = new Uint8Array(await request.arrayBuffer());
  if (isi.length > BUKTI_MAX_BYTES) return terlaluBesar;
  const jenis = jenisGambar(isi);
  if (!jenis) return { galat: "Format foto harus JPG, PNG, atau WebP.", status: 400 };
  const milik = await bucket.list({ prefix: `${FOLDER_BUKTI}/${userId}/` });
  const sejak = Date.now() - HARI_MS;
  if (milik.objects.filter((o) => o.uploaded.getTime() > sejak).length >= BUKTI_PER_HARI) {
    return { galat: "Terlalu banyak upload. Coba lagi sebentar.", status: 429 };
  }
  const id = crypto.randomUUID();
  await bucket.put(kunciBukti(userId, id), isi, { httpMetadata: { contentType: jenis } });
  return { id };
};

/** Kunci R2 untuk bukti yang memang diunggah user ini, atau null. */
export const kunciBuktiMilik = async (env: EnvBukti, userId: string, id: unknown) => {
  if (typeof id !== "string" || !ID_RE.test(id)) return null;
  const kunci = kunciBukti(userId, id);
  return (await env.FILES_BUCKET?.head(kunci)) ? kunci : null;
};

/**
 * public_id gambar Cloudinary kalau alamatnya benar di folder milik user ini. Pemeriksaan pemilik penting:
 * alamatnya dikirim klien, dan gambar yang lolos di sini nantinya dihapus dari Cloudinary.
 */
export const idCloudinaryMilik = (env: EnvBukti, userId: string, alamat: string) => {
  const m = /^https:\/\/res\.cloudinary\.com\/([\w-]+)\/image\/upload\/(?:v\d+\/)?(leosiqra\/([\w-]+)\/[\w-]+)\.\w+$/.exec(alamat);
  if (!m || !env.CLOUDINARY_CLOUD_NAME || m[1] !== env.CLOUDINARY_CLOUD_NAME || m[3] !== userId.replace(/[^\w-]/g, "")) return null;
  return m[2];
};

/** Yang dikirim ke panel admin: endpoint berlogin untuk berkas R2, alamat apa adanya untuk yang belum dipindah. */
export const alamatBuktiAdmin = (paymentId: string, tersimpan: unknown) =>
  typeof tersimpan === "string" && tersimpan.startsWith(`${FOLDER_BUKTI}/`) ? `/api/admin/payments/${encodeURIComponent(paymentId)}/bukti` : (tersimpan ?? null);

/** Berkas bukti sebuah pembayaran. Pemanggil WAJIB sudah memastikan peminta adalah admin. */
export const bacaBukti = async (env: EnvBukti, paymentId: string) => {
  const baris = await env.DB.prepare("SELECT proof_image_url FROM payments WHERE id = ? AND proof_image_url LIKE ?")
    .bind(paymentId, POLA_KUNCI)
    .first<{ proof_image_url: string }>();
  const berkas = baris ? await env.FILES_BUCKET?.get(baris.proof_image_url) : null;
  if (!berkas) return null;
  return new Response(berkas.body, {
    headers: {
      "content-type": berkas.httpMetadata?.contentType || "image/jpeg",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
};

const hapusDiCloudinary = async (env: EnvBukti, publicId: string) => {
  const url = `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/resources/image/upload?public_ids[]=${encodeURIComponent(publicId)}&invalidate=true`;
  const r = await fetch(url, { method: "DELETE", headers: { authorization: `Basic ${btoa(`${env.CLOUDINARY_API_KEY}:${env.CLOUDINARY_API_SECRET}`)}` } });
  const isi = (await r.json().catch(() => null)) as { deleted?: Record<string, string> } | null;
  const hasil = isi?.deleted?.[publicId];
  if (!r.ok || (hasil !== "deleted" && hasil !== "not_found")) throw new Error(`Cloudinary ${r.status} ${hasil ?? ""}`);
};

/**
 * Bukti lama: salin ke R2 → pastikan salinannya utuh → hapus aslinya → arahkan barisnya ke R2. Barisnya diubah
 * paling akhir, jadi langkah yang gagal diulang pada putaran berikutnya; salinan yang sudah ada dipakai lagi.
 */
export const pindahkanBuktiLama = async (env: EnvBukti) => {
  const bucket = env.FILES_BUCKET;
  if (env.PINDAHKAN_BUKTI_LAMA !== "1" || !bucket || !env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) return;
  const daftar = await env.DB.prepare(
    "SELECT id, user_id, proof_image_url FROM payments WHERE proof_image_url LIKE 'https://res.cloudinary.com/%' ORDER BY RANDOM() LIMIT 3"
  ).all<{ id: string; user_id: string; proof_image_url: string }>();
  for (const p of daftar.results ?? []) {
    try {
      const publicId = idCloudinaryMilik(env, p.user_id, p.proof_image_url);
      if (!publicId) continue;
      const kunci = kunciBukti(p.user_id, `lama-${p.id}`);
      if (!(await bucket.head(kunci))) {
        const r = await fetch(p.proof_image_url);
        if (!r.ok) throw new Error(`unduh ${r.status}`);
        const isi = new Uint8Array(await r.arrayBuffer());
        const jenis = r.headers.get("content-type")?.split(";")[0] ?? "";
        if (!isi.length || !/^image\/(jpeg|png|webp|heic|heif)$/.test(jenis)) throw new Error(`bukan gambar (${jenis})`);
        await bucket.put(kunci, isi, { httpMetadata: { contentType: jenis } });
        if ((await bucket.head(kunci))?.size !== isi.length) throw new Error("salinan tidak utuh");
      }
      await hapusDiCloudinary(env, publicId);
      const u = await env.DB.prepare("UPDATE payments SET proof_image_url = ? WHERE id = ? AND proof_image_url = ?").bind(kunci, p.id, p.proof_image_url).run();
      // Akunnya dihapus di tengah jalan: salinannya ikut dibuang.
      if (!u.meta.changes) await bucket.delete(kunci);
    } catch (e) {
      console.error("Pindah bukti bayar gagal:", p.id, e instanceof Error ? e.message : e);
    }
  }
};

/** Unggahan yang tidak jadi dikirim (lebih dari 2 hari, tidak dipakai pembayaran mana pun). */
export const bersihkanBuktiYatim = async (env: EnvBukti) => {
  const bucket = env.FILES_BUCKET;
  if (!bucket) return;
  const dipakai = new Set(
    ((await env.DB.prepare("SELECT proof_image_url AS k FROM payments WHERE proof_image_url LIKE ?").bind(POLA_KUNCI).all<{ k: string }>()).results ?? []).map((r) => r.k)
  );
  const batas = Date.now() - 2 * HARI_MS;
  let cursor: string | undefined;
  do {
    const hal: Awaited<ReturnType<R2Bucket["list"]>> = await bucket.list({ prefix: `${FOLDER_BUKTI}/`, cursor });
    // "lama-" = salinan pindahkanBuktiLama yang barisnya mungkin belum diarahkan; jangan disentuh.
    const buang = hal.objects.filter((o) => o.uploaded.getTime() < batas && !dipakai.has(o.key) && !o.key.includes("/lama-")).map((o) => o.key);
    if (buang.length) await bucket.delete(buang);
    cursor = hal.truncated ? hal.cursor : undefined;
  } while (cursor);
};

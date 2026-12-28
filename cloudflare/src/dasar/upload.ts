import { type Env } from "./env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "./http";
import { simpanBukti } from "../bukti-bayar";

export async function handleUploadBukti(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  if (env.AI_PARSE_RATE_LIMITER) {
    const { success } = await env.AI_PARSE_RATE_LIMITER.limit({ key: `upload-sign:user:${userId}` });
    if (!success) return json({ error: "Terlalu banyak upload. Coba lagi sebentar." }, { status: 429 });
  }
  const hasil = await simpanBukti(env, userId, request);
  return "id" in hasil ? json({ id: hasil.id }, { status: 201 }) : json({ error: hasil.galat }, { status: hasil.status });
}

export async function handleSignedUpload(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<{ fileName?: string; contentType?: string }>(request);
  const fileName = payload.fileName?.replace(/[^\w.-]/g, "_") ?? "upload.bin";
  const key = `payments/${authResult.session.user.id}/${Date.now()}-${fileName}`;

  return json({
    key,
    publicUrl: env.R2_PUBLIC_BASE_URL ? `${env.R2_PUBLIC_BASE_URL}/${key}` : null,
    uploadStrategy: "Direct upload ke R2/Images perlu ditambahkan sesuai bucket policy. Endpoint ini sudah menyiapkan key yang tervalidasi.",
    contentType: payload.contentType ?? "application/octet-stream",
  });
}

const CLOUDINARY_ALLOWED_FORMATS = "jpg,jpeg,png,webp,heic,heif";

export async function handleCloudinarySignature(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    return json({ error: "Upload bertanda tangan belum dikonfigurasi." }, { status: 503 });
  }
  const userId = authResult.session.user.id;
  if (env.AI_PARSE_RATE_LIMITER) {
    const { success } = await env.AI_PARSE_RATE_LIMITER.limit({ key: `upload-sign:user:${userId}` });
    if (!success) return json({ error: "Terlalu banyak upload. Coba lagi sebentar." }, { status: 429 });
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `leosiqra/${userId.replace(/[^\w-]/g, "")}`;
  const toSign = `allowed_formats=${CLOUDINARY_ALLOWED_FORMATS}&folder=${folder}&timestamp=${timestamp}`;
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(toSign + env.CLOUDINARY_API_SECRET));
  const signature = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return json({
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    timestamp,
    folder,
    allowedFormats: CLOUDINARY_ALLOWED_FORMATS,
    signature,
  });
}

// Posting video promo ke Threads (Threads API, host & token terpisah dari Instagram/Facebook).
//
// Secret Worker: THREADS_ACCESS_TOKEN (wajib) dan THREADS_APP_SECRET (Threads app secret, dipakai
// menukar token 1 jam menjadi token 60 hari). Token hasil tukar/perpanjangan disimpan di R2, karena
// Worker tidak bisa menulis secret-nya sendiri. Mengganti secret THREADS_ACCESS_TOKEN = mulai dari
// token baru itu (sidik jarinya dibandingkan), jadi token lama di R2 tidak menang.
const API = "https://graph.threads.com";
const VERSI = "v1.0";
const HARI = 86400e3;
export const THREADS_TOKEN_KEY = "promo/threads-token.json";
export const THREADS_MAKS = 500;

export type ThreadsEnv = { THREADS_ACCESS_TOKEN?: string; THREADS_APP_SECRET?: string; FILES_BUCKET?: R2Bucket };
export type ThreadsPostState = { id?: string; container?: string; url?: string; error?: string; tries?: number; doneAt?: string };
export type ThreadsAkun = {
  /** Sidik jari secret asal. */
  asal: string;
  token: string;
  userId: string;
  username: string;
  /** true = sudah dipastikan token 60 hari. */
  panjang: boolean;
  diperbarui: number;
  berakhir?: number;
  gagal: number;
  cobaLagi: number;
  error?: string;
};

type Balasan = Record<string, unknown> & { error?: { message?: string } };

const panggil = async (path: string, params: Record<string, string>, method: "GET" | "POST" = "GET") => {
  const qs = new URLSearchParams(params);
  const res = await fetch(`${API}/${path}${method === "GET" ? `?${qs}` : ""}`, method === "POST" ? { method, body: qs } : undefined);
  const data = (await res.json().catch(() => ({}))) as Balasan;
  if (!res.ok || data.error) throw new Error(`Threads ${res.status}: ${data.error?.message ?? "gagal"}`.slice(0, 200));
  return data;
};

const pesan = (error: unknown) => String(error instanceof Error ? error.message : error).slice(0, 200);
const sidik = async (token: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`threads:${token}`)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
const tanggal = (ms: number) => new Date(ms).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });

const pakaiTokenBaru = (akun: ThreadsAkun, data: Balasan) => {
  if (!data.access_token) throw new Error("Threads tidak memberi token baru");
  akun.token = String(data.access_token);
  akun.panjang = true;
  akun.diperbarui = Date.now();
  akun.berakhir = Date.now() + Number(data.expires_in ?? 60 * 86400) * 1000;
};

/** Token baru dari secret: cek akun & izin, pastikan umurnya 60 hari. */
const siapkan = async (env: ThreadsEnv, akun: ThreadsAkun) => {
  const me = await panggil(`${VERSI}/me`, { fields: "id,username", access_token: akun.token });
  akun.userId = String(me.id ?? "");
  akun.username = String(me.username ?? "");
  if (!akun.userId) throw new Error("Threads tidak memberi id akun");

  const info = await panggil(`${VERSI}/debug_token`, { input_token: akun.token, access_token: akun.token })
    .then((d) => (d.data ?? {}) as { expires_at?: number; scopes?: string[] })
    .catch(() => ({}) as { expires_at?: number; scopes?: string[] });
  if (info.scopes?.length && !info.scopes.includes("threads_content_publish")) throw new Error("izin threads_content_publish belum ada di token");
  if (info.expires_at) akun.berakhir = info.expires_at * 1000;
  if (akun.berakhir && akun.berakhir - Date.now() > 2 * HARI) {
    akun.panjang = true;
    return;
  }
  if (!env.THREADS_APP_SECRET) throw new Error("token belum bisa dipastikan berlaku 60 hari; pasang secret THREADS_APP_SECRET");
  pakaiTokenBaru(akun, await panggil("access_token", { grant_type: "th_exchange_token", client_secret: env.THREADS_APP_SECRET, access_token: akun.token }));
};

/**
 * Akun Threads siap pakai (null = belum dipasang). Dipanggil tiap 10 menit oleh cron, tapi hanya
 * menghubungi Threads kalau token baru dipasang atau sudah waktunya diperpanjang (tiap ±20 hari).
 */
export async function akunThreads(env: ThreadsEnv, kabari: (teks: string) => Promise<unknown> = async () => null): Promise<ThreadsAkun | null> {
  const secret = env.THREADS_ACCESS_TOKEN?.trim();
  if (!secret || !env.FILES_BUCKET) return null;
  const asal = await sidik(secret);
  const obj = await env.FILES_BUCKET.get(THREADS_TOKEN_KEY);
  const simpanan = obj ? (JSON.parse(await obj.text()) as ThreadsAkun) : null;
  const akun: ThreadsAkun =
    simpanan?.asal === asal ? simpanan : { asal, token: secret, userId: "", username: "", panjang: false, diperbarui: Date.now(), gagal: 0, cobaLagi: 0 };

  const perluPerpanjang = akun.panjang && (Date.now() - akun.diperbarui > 20 * HARI || (akun.berakhir ?? Infinity) - Date.now() < 30 * HARI);
  if ((akun.panjang && !perluPerpanjang) || Date.now() < akun.cobaLagi) return akun;

  const baru = !akun.panjang;
  let kabar = "";
  try {
    if (baru) await siapkan(env, akun);
    else pakaiTokenBaru(akun, await panggil("refresh_access_token", { grant_type: "th_refresh_token", access_token: akun.token }));
    akun.gagal = 0;
    akun.cobaLagi = 0;
    akun.error = undefined;
    if (baru) kabar = `✅ Threads tersambung ke @${akun.username}. Token berlaku sampai ${tanggal(akun.berakhir ?? Date.now())} dan diperpanjang otomatis.`;
  } catch (error) {
    akun.gagal += 1;
    akun.error = pesan(error);
    // Token 1 jam: coba lagi beberapa kali dalam jam pertama, setelah itu sekali sehari.
    akun.cobaLagi = Date.now() + (akun.gagal < 4 ? 9 * 60e3 : HARI);
    if (akun.gagal === 1 || akun.gagal >= 4) {
      kabar = baru
        ? `⚠️ Token Threads belum siap: ${akun.error}`
        : `⚠️ Token Threads gagal diperpanjang: ${akun.error}${akun.berakhir ? ` (berlaku sampai ${tanggal(akun.berakhir)})` : ""}`;
    }
  }
  // Simpan dulu, baru kabari: kalau penyimpanan gagal, jangan sampai mengaku tersambung.
  await env.FILES_BUCKET.put(THREADS_TOKEN_KEY, JSON.stringify(akun), { httpMetadata: { contentType: "application/json" } });
  if (kabar) await kabari(kabar);
  return akun;
}

// Threads menghitung emoji sebagai jumlah byte UTF-8. Semua karakter dihitung begitu supaya pasti muat.
export const panjangThreads = (teks: string) => new TextEncoder().encode(teks).length;

const potong = (teks: string, maks: number) => {
  if (panjangThreads(teks) <= maks) return teks;
  let hasil = "";
  // Per grafem, supaya emoji gabungan tidak terbelah.
  for (const { segment } of new Intl.Segmenter("id", { granularity: "grapheme" }).segment(teks)) {
    if (panjangThreads(hasil + segment) > maks - 3) break;
    hasil += segment;
  }
  const spasi = hasil.search(/\s\S*$/);
  return `${(spasi > hasil.length / 2 ? hasil.slice(0, spasi) : hasil).trimEnd()}…`;
};

/**
 * Caption Instagram → Threads: maks 500, tautan situs dipertahankan (utm_source=threads), dan deretan
 * hashtag di ujung diganti satu topik karena Threads hanya memakai satu.
 */
export function captionThreads(caption: string): { teks: string; topik?: string } {
  const blok = caption.trim().split(/\n{2,}/);
  let tagar: string[] = [];
  if (/^(#\S+\s*)+$/.test(blok.at(-1) ?? "")) tagar = (blok.pop() ?? "").trim().split(/\s+/);
  const situs = blok.map((b) => /https:\/\/www\.leosiqra\.com\//.test(b)).lastIndexOf(true);
  const ajakan = situs > 0 ? blok.splice(situs, 1)[0].replace(/utm_source=[^&\s]+/, "utm_source=threads") : "";
  const ekor = ajakan && panjangThreads(ajakan) < THREADS_MAKS / 2 ? `\n\n${ajakan}` : "";
  const teks = potong(blok.join("\n\n"), THREADS_MAKS - panjangThreads(ekor)) + ekor;
  const topik = tagar.map((t) => t.replace(/^#+/, "")).find((t) => t && t.length <= 50 && !/[.&]/.test(t) && !/leosiqra/i.test(t));
  // Tagar yang ditulis di kalimat sudah menjadi topik.
  return { teks, topik: /(^|\s)#\S/.test(teks) ? undefined : topik };
}

/**
 * Satu langkah per cron: buat wadah → tunggu selesai diproses → terbitkan. Wadah tetap diingat saat
 * penerbitan gagal, dan statusnya dicek dulu, supaya jawaban yang hilang tidak membuat posting dobel.
 */
export async function stepThreads(
  akun: ThreadsAkun | null,
  st: ThreadsPostState,
  videoUrl: () => Promise<string>,
  caption: string,
  jenis: "VIDEO" | "IMAGE" = "VIDEO"
) {
  if (st.id) return;
  if (!akun?.userId) throw new Error(akun?.error ?? "token Threads belum siap");
  const { token, userId } = akun;
  if (!st.container) {
    const { teks, topik } = captionThreads(caption);
    const wadah = await panggil(
      `${VERSI}/${userId}/threads`,
      {
        media_type: jenis,
        ...(jenis === "IMAGE" ? { image_url: await videoUrl() } : { video_url: await videoUrl() }),
        text: teks,
        ...(topik ? { topic_tag: topik } : {}),
        access_token: token,
      },
      "POST"
    );
    if (!wadah.id) throw new Error("Threads tidak memberi id wadah");
    st.container = String(wadah.id);
    return;
  }
  const cek = await panggil(`${VERSI}/${st.container}`, { fields: "status,error_message", access_token: token });
  if (cek.status === "ERROR" || cek.status === "EXPIRED") {
    st.container = undefined;
    throw new Error(`Threads gagal memproses ${jenis === "IMAGE" ? "gambar" : "video"}: ${String(cek.error_message ?? cek.status)}`);
  }
  if (cek.status === "PUBLISHED") {
    // Sudah terbit di percobaan sebelumnya, tapi jawabannya tidak sampai.
    st.id = st.container;
    st.url = `https://www.threads.com/@${akun.username}`;
  } else if (cek.status === "FINISHED") {
    const terbit = await panggil(`${VERSI}/${userId}/threads_publish`, { creation_id: st.container, access_token: token }, "POST");
    if (!terbit.id) throw new Error("Threads tidak memberi id posting");
    st.id = String(terbit.id);
    const info = await panggil(`${VERSI}/${st.id}`, { fields: "permalink", access_token: token }).catch(() => ({}) as Balasan);
    st.url = String(info.permalink ?? `https://www.threads.com/@${akun.username}`);
  } else return;
  st.doneAt = new Date().toISOString();
}

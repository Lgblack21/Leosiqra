import { after, before } from "node:test";
import { createHmac, pbkdf2Sync, randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { Miniflare, Response, convertV4MiniflareOptions } from "miniflare";
import { generateSync } from "otplib";
import { rakitSkema } from "../../scripts/rakit-skema.mjs";

const AKAR = fileURLToPath(new URL("../../", import.meta.url));
const ALAMAT = "https://www.leosiqra.com";
export const RAHASIA_PROMO = "rahasia-promo-khusus-tes-32-karakter";
const RAHASIA = "rahasia-khusus-tes";
const LAMA = "2026-01-01T00:00:00.000Z";
export const SANDI = "Rahasia#123";
export const HARI = 86_400_000;

export const PAKET = [
  { id: "basic-1", tier: "BASIC", name: "Basic 1 bulan", durationMonths: 1, price: 15000 },
  { id: "pro-1", tier: "PRO", name: "PRO 1 bulan", durationMonths: 1, price: 29000 },
  { id: "max-1", tier: "MAX", name: "MAX 1 bulan", durationMonths: 1, price: 59000 },
];

const PINTU_TES = `
import worker, { RealtimeRoom, AlarmKeamanan } from "./index.ts";
const jeda = () => new Promise((lanjut) => setTimeout(lanjut, 25));
const lambat = (env) => ({
  ...env,
  DB: {
    prepare: (q) => env.DB.prepare(q),
    batch: async (daftar) => {
      await jeda();
      return env.DB.batch(daftar);
    },
  },
});
const DateAsli = Date;
let geser = 0;
globalThis.Date = class extends DateAsli {
  constructor(...isi) {
    if (isi.length) super(...isi);
    else super(DateAsli.now() + geser);
  }
  static now() {
    return DateAsli.now() + geser;
  }
};
const khususTes = async (permintaan, env) => {
  const isi = await permintaan.json();
  if ("jam" in isi) {
    geser = isi.jam ? DateAsli.parse(isi.jam) - DateAsli.now() : 0;
    return Response.json({});
  }
  let ditolak = null;
  await worker.email({ from: isi.dari, to: isi.ke, raw: new Response(isi.mentah).body, setReject: (alasan) => (ditolak = alasan) }, lambat(env));
  return Response.json({ ditolak });
};
export { RealtimeRoom, AlarmKeamanan };
export default {
  fetch: (permintaan, env, ctx) => (new URL(permintaan.url).hostname === "khusus.tes" ? khususTes(permintaan, env) : worker.fetch(permintaan, lambat(env), ctx)),
  scheduled: (acara, env, ctx) => worker.scheduled(acara, lambat(env), ctx),
};
`;

const rakitWorker = async () => {
  const folder = await mkdtemp(join(tmpdir(), "leosiqra-tes-"));
  try {
    const berkas = join(folder, "worker.mjs");
    await build({
      stdin: { contents: PINTU_TES, resolveDir: join(AKAR, "cloudflare/src"), loader: "js" },
      outfile: berkas,
      bundle: true,
      format: "esm",
      target: "es2022",
      conditions: ["workerd", "worker", "browser"],
      external: ["cloudflare:*", "node:*"],
      tsconfig: join(AKAR, "tsconfig.json"),
      logLevel: "warning",
    });
    return await readFile(berkas, "utf8");
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
};

const hashSandi = (sandi) => {
  const garam = randomBytes(16);
  return `pbkdf2$100000$${garam.toString("base64url")}$${pbkdf2Sync(sandi, garam, 100000, 32, "sha256").toString("base64url")}`;
};
const HASH_SANDI = hashSandi(SANDI);

export const siapkanServer = (rahasiaTambahan = {}) => {
  const s = { keluar: [], palsu: {}, aset: {} };
  let mf;
  let db;
  let nomor = 0;

  before(async () => {
    const batas = (id, limit) => ({ namespace_id: id, simple: { limit, period: 60 } });
    mf = new Miniflare(convertV4MiniflareOptions({
      modules: true,
      script: await rakitWorker(),
      compatibilityDate: "2026-04-22",
      compatibilityFlags: ["nodejs_compat"],
      d1Databases: ["DB"],
      r2Buckets: ["FILES_BUCKET", "BUCKET_CADANGAN"],
      durableObjects: { REALTIME_ROOM: { className: "RealtimeRoom", useSQLite: true }, ALARM_KEAMANAN: { className: "AlarmKeamanan", useSQLite: true } },
      ratelimits: {
        LOGIN_RATE_LIMITER: batas("1001", 5),
        AI_PARSE_RATE_LIMITER: batas("1002", 12),
        MCP_RATE_LIMITER: batas("1003", 60),
        MCP_WRITE_RATE_LIMITER: batas("1004", 10),
      },
      serviceBindings: {
        ASSETS: ({ url }) => {
          const isi = s.aset[new URL(url).pathname];
          return new Response(isi ?? "aset", { status: isi ? 200 : 404 });
        },
      },
      bindings: {
        APP_NAME: "Leosiqra",
        PROMO_SECRET: RAHASIA_PROMO,
        APP_ENV: "production",
        APP_URL: ALAMAT,
        SESSION_COOKIE_NAME: "leosiqra_session",
        SESSION_SECRET: RAHASIA,
        RESEND_API_KEY: "kunci-palsu",
        GOOGLE_CLIENT_ID: "google-palsu",
        GOOGLE_CLIENT_SECRET: "google-palsu",
        ...rahasiaTambahan,
      },
      outboundService: async (permintaan) => {
        const isi = await permintaan.text();
        s.keluar.push({ url: permintaan.url, isi });
        if (permintaan.url === "https://oauth2.googleapis.com/token") return Response.json({ access_token: new URLSearchParams(isi).get("code") });
        if (permintaan.url === "https://openidconnect.googleapis.com/v1/userinfo") {
          return Response.json({ email: permintaan.headers.get("authorization").slice(7), email_verified: true, name: "Orang Google" });
        }
        if (permintaan.url.startsWith("https://api.resend.com/")) return Response.json({ id: "palsu" }, { status: s.resendMati ? 500 : 200 });
        if (s.openRouterHidup && permintaan.url === "https://openrouter.ai/api/v1/key") return Response.json({ data: { label: "tes", usage: 0 } });
        if (permintaan.url.startsWith("https://open.er-api.com/v6/latest/USD")) return Response.json({ rates: { IDR: 16000 } });
        const palsu = Object.keys(s.palsu).find((awal) => permintaan.url.startsWith(awal));
        if (palsu) return typeof s.palsu[palsu] === "function" ? s.palsu[palsu](isi, permintaan) : Response.json(s.palsu[palsu]);
        return Response.json({ error: "internet dimatikan saat tes" }, { status: 599 });
      },
    }));
    db = await mf.getD1Database("DB");
    await db.batch((await rakitSkema()).map((q) => db.prepare(q)));
    await s.ubah("INSERT INTO admin_settings (id, free_plan_days, value_json, updated_at) VALUES ('global', 7, ?, ?)", JSON.stringify({ proPackages: PAKET }), LAMA);
  });

  after(async () => {
    await mf?.dispose();
  });

  s.baris = async (q, ...nilai) => (await db.prepare(q).bind(...nilai).all()).results;
  s.satu = async (q, ...nilai) => db.prepare(q).bind(...nilai).first();
  s.ubah = async (q, ...nilai) => db.prepare(q).bind(...nilai).run();

  s.daftarBerkas = async (prefix) => (await (await mf.getR2Bucket("FILES_BUCKET")).list({ prefix })).objects.map((o) => o.key);
  s.simpanBerkas = async (nama, isi) => (await mf.getR2Bucket("FILES_BUCKET")).put(nama, JSON.stringify(isi));

  s.berkasCadangan = async () => {
    const ember = await mf.getR2Bucket("BUCKET_CADANGAN");
    return Promise.all((await ember.list()).objects.map(async ({ key }) => ({ nama: key, isi: await (await ember.get(key)).text() })));
  };
  s.kosongkanCadangan = async () => {
    const ember = await mf.getR2Bucket("BUCKET_CADANGAN");
    await Promise.all((await ember.list()).objects.map((o) => ember.delete(o.key)));
  };

  s.pengunjung = (kuki = {}, ip = `10.0.${(nomor >> 8) & 255}.${nomor++ & 255}`) => {
    const kepala = {};
    const kirim = async (metode, jalur, isi, header = {}) => {
      const jawaban = await mf.dispatchFetch(ALAMAT + jalur, {
        method: metode,
        redirect: "manual",
        headers: {
          "cf-connecting-ip": ip,
          cookie: Object.entries(kuki).map(([k, v]) => `${k}=${v}`).join("; "),
          ...(isi === undefined ? {} : { "content-type": "application/json" }),
          ...kepala,
          ...header,
        },
        body: isi === undefined || isi instanceof Uint8Array ? isi : JSON.stringify(isi),
      });
      for (const baris of jawaban.headers.getSetCookie()) {
        const [pasangan] = baris.split(";");
        const batas = pasangan.indexOf("=");
        const nama = pasangan.slice(0, batas);
        const nilai = pasangan.slice(batas + 1);
        if (nilai) kuki[nama] = nilai;
        else delete kuki[nama];
      }
      const teks = await jawaban.text();
      let data = null;
      try {
        data = JSON.parse(teks);
      } catch {}
      return { status: jawaban.status, data, teks, header: jawaban.headers };
    };
    return {
      kuki,
      kepala,
      get: (jalur, header) => kirim("GET", jalur, undefined, header),
      post: (jalur, isi = {}, header) => kirim("POST", jalur, isi, header),
      put: (jalur, isi = {}, header) => kirim("PUT", jalur, isi, header),
      patch: (jalur, isi = {}, header) => kirim("PATCH", jalur, isi, header),
      hapus: (jalur, header, isi) => kirim("DELETE", jalur, isi, header),
    };
  };

  s.buatAkun = async ({ role = "user", plan = "FREE", status = "AKTIF", paket = null, habis = null, rahasia2fa = null } = {}) => {
    const id = randomUUID();
    const email = `${id}@tes.id`;
    await s.ubah(
      `INSERT INTO users (id, name, email, password_hash, role, plan, status, expired_at, two_factor_secret, currency_initialized, metadata_json, created_at, updated_at)
       VALUES (?, 'Orang Tes', ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      id, email, HASH_SANDI, role, plan, status, habis, rahasia2fa, JSON.stringify(paket ? { paket } : {}), LAMA, LAMA,
    );
    return { id, email };
  };

  s.sesi = async (akun, role = "user") => {
    const id = randomUUID();
    await s.ubah(
      "INSERT INTO sessions (id, user_id, role, expires_at, created_at, last_seen_at) VALUES (?, ?, ?, '2099-01-01T00:00:00.000Z', ?, ?)",
      id, akun.id, role, LAMA, LAMA,
    );
    return s.pengunjung({ leosiqra_session: `${id}.${createHmac("sha256", RAHASIA).update(id).digest("base64url")}` });
  };

  s.member = async (pilihan) => {
    const akun = await s.buatAkun(pilihan);
    return { ...akun, ...(await s.sesi(akun)) };
  };

  s.admin = async () => {
    const akun = await s.buatAkun({ role: "admin" });
    return { ...akun, ...(await s.sesi(akun, "admin")) };
  };

  s.PIN = "482915";
  s.masukPin = async (admin, pin = s.PIN) => {
    const jawaban = await admin.post("/api/admin/pin", { aksi: "masuk", pin });
    if (jawaban.data?.tiket) admin.kepala["x-leosiqra-pin"] = jawaban.data.tiket;
    return jawaban;
  };
  s.adminPin = async () => {
    const admin = await s.admin();
    if (!(await s.satu("SELECT 1 AS x FROM app_secrets WHERE id = 'alarm_pin'"))) {
      const kirim = await admin.post("/api/admin/pin", { aksi: "kode" });
      if (kirim.status !== 200) throw new Error(`kode PIN gagal: ${kirim.teks}`);
      await admin.post("/api/admin/pin", { aksi: "simpan", kode: s.kodeDariEmail(admin.email), pin: s.PIN });
    }
    const masuk = await s.masukPin(admin);
    if (masuk.status !== 200) throw new Error(`PIN gagal: ${masuk.teks}`);
    return admin;
  };

  s.rekening = async (member, balance = 100_000, currency = "IDR") => {
    const jawaban = await member.post("/api/member/accounts", { name: `Rekening ${randomUUID().slice(0, 8)}`, type: "Cash", balance, currency });
    if (jawaban.status !== 201) throw new Error(`rekening gagal dibuat: ${jawaban.status} ${jawaban.teks}`);
    return jawaban.data.id;
  };

  s.catat = async (orang, type, amount, category, date, lain = {}) => {
    orang.rekeningTes ??= await s.rekening(orang);
    const isi = { id: randomUUID(), user_id: orang.id, type, amount, category, account_id: orang.rekeningTes, date, status: "VERIFIED", created_at: date, updated_at: date, ...lain };
    const kolom = Object.keys(isi);
    await s.ubah(`INSERT INTO transactions (${kolom.join(", ")}) VALUES (${kolom.map(() => "?").join(", ")})`, ...Object.values(isi));
  };

  s.usaha = async (pemilik, { jenis, saldo = 1_000_000 } = {}) => {
    const id = (await pemilik.post("/api/member/shops", { name: "Usaha Tes" })).data.id;
    const jalur = `/api/member/shops/${id}`;
    if (jenis) await pemilik.put(jalur, { kind: jenis });
    const kas = (await pemilik.post(`${jalur}/accounts`, { name: "Kas toko", kind: "kas", opening: saldo, request_id: randomUUID() })).data.id;
    return { id, jalur, kas };
  };
  s.saldoKas = async (id) => (await s.satu("SELECT balance FROM shop_accounts WHERE id = ?", id)).balance;

  s.emailUntuk = (alamat) => s.keluar.filter((k) => k.url.startsWith("https://api.resend.com/") && k.isi.includes(alamat)).at(-1);
  s.kodeDariEmail = (alamat) => /\b\d{6}\b/.exec(JSON.parse(s.emailUntuk(alamat).isi).text)[0];
  s.saldo = async (id) => (await s.satu("SELECT balance FROM accounts WHERE id = ?", id)).balance;
  const khusus = async (isi) => (await mf.dispatchFetch("https://khusus.tes/", { method: "POST", body: JSON.stringify(isi) })).json();
  s.dengar = async (orang) => {
    const jawaban = await mf.dispatchFetch(`${ALAMAT}/api/realtime`, { headers: { cookie: `leosiqra_session=${orang.kuki.leosiqra_session}` } });
    const pembaca = jawaban.body.getReader();
    return {
      baca: async () => new TextDecoder().decode((await pembaca.read()).value),
      tutup: () => pembaca.cancel().catch(() => {}),
    };
  };
  s.jam = (waktu) => khusus({ jam: waktu });
  s.kirimEmail = (dari, ke, mentah) => khusus({ dari, ke, mentah });
  s.notif = async (orang) =>
    (await s.baris("SELECT title, body, url FROM notifications WHERE user_id = ? ORDER BY rowid", orang.id)).map((n) => ({ ...n, title: n.title.replaceAll("\u00a0", " "), body: n.body.replaceAll("\u00a0", " ") }));
  s.cron = async (cron, waktu = new Date()) => (await mf.getWorker()).scheduled({ cron, scheduledTime: waktu });

  return s;
};

export const formulir = async (isi) => {
  const form = new FormData();
  for (const [nama, nilai] of Object.entries(isi)) form.append(nama, nilai, ...(nilai instanceof Blob ? [nilai.name ?? "berkas"] : []));
  const jawaban = new globalThis.Response(form);
  return [new Uint8Array(await jawaban.arrayBuffer()), { "content-type": jawaban.headers.get("content-type") }];
};
export const kodeOtp = async (rahasia) => {
  const sisa = 30_000 - (Date.now() % 30_000);
  if (sisa < 5_000) await new Promise((lanjut) => setTimeout(lanjut, sisa + 100));
  return generateSync({ secret: rahasia });
};
export const hariIni = (geser = 0) => new Date(Date.now() + 7 * 3_600_000 + geser * HARI).toISOString().slice(0, 10);
export const FOTO = `data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]).toString("base64")}`;
export const sisaHari = (tanggal) => (new Date(tanggal).getTime() - Date.now()) / HARI;

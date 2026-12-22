// Kunci aplikasi gaya aplikasi bank (tanpa PIN/pola), di APK/iOS dan PWA terpasang di iPhone.
//
// Layar kunci: "Halo, NAMA · username disensor · Masuk". Masuk = biometrik (Face ID / wajah /
// sidik jari, sesuai HP). Gagal atau belum dipasang → kata sandi akun.
// - Kata sandi SELALU dicek server (tidak pernah disimpan/di-hash di HP), jadi butuh internet.
//   Menyimpan hash sandi di HP akan membuka peluang menebak sandi akun dari salinan HP.
// - Biometrik jalan tanpa internet: rahasia di Keystore/Keychain (APK/iOS) atau passkey (PWA).
//   Di APK rahasianya dikirim ke server begitu online (sesi terkunci ditolak 423 sampai itu).
// Catatan di HP ini hanya penanda + nama/username tersensor untuk ditampilkan saat offline.
import { Capacitor } from '@capacitor/core';

const KEY = 'leosiqra_kunci_v1';
const SERVER_BIO = 'kunci.leosiqra.com';
export const KUNCI_SETELAH_MS = 60_000; // aplikasi di latar belakang ≥ 1 menit → terkunci lagi
export const MAKS_SALAH = 5;

export type KunciLokal = {
  uid: string;
  nama: string;
  /** Username (atau depan email kalau belum ada) yang sudah disensor server, mis. "LE*********1". */
  label: string;
  bio: boolean;
  /** PWA: kata sandi salah berturut-turut (APK dihitung server). */
  salah: number;
  /** APK/iOS: rahasia biometrik di kunci terikat biometrik kelas 3 (true) atau penyimpanan biasa (false). */
  bioKuat?: boolean;
  /** PWA iPhone: passkey untuk Face ID. */
  passkey?: { id: string; spki: string };
};

export const asliAplikasi = () => typeof window !== 'undefined' && Capacitor.isNativePlatform();

export const bacaKunci = (): KunciLokal | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as (KunciLokal & { email?: string; hash?: string }) | null;
    if (!v || typeof v.uid !== 'string') return null;
    // Catatan lama (PIN, aplikasi 1.1.0): tetap dianggap kunci aktif, PIN-nya dibuang.
    return { uid: v.uid, nama: v.nama ?? '', label: v.label ?? '', bio: Boolean(v.bio), salah: v.salah ?? 0, bioKuat: v.bioKuat, passkey: v.passkey };
  } catch {
    return null;
  }
};
const tulis = (v: KunciLokal | null) => {
  if (v) localStorage.setItem(KEY, JSON.stringify(v));
  else localStorage.removeItem(KEY);
};

/** Tandai kunci aktif di HP ini (sesudah server/sandi mengizinkan). Data biometrik akun yang sama dipertahankan. */
export function simpanKunciLokal(user: { uid: string; nama: string; label: string }) {
  const lama = bacaKunci();
  const sama = lama?.uid === user.uid;
  tulis({
    ...user,
    bio: sama ? lama.bio : false,
    salah: 0,
    ...(sama ? { bioKuat: lama.bioKuat, passkey: lama.passkey } : {}),
  });
}

/** PWA: catat sandi salah. Mengembalikan sisa percobaan. */
export function catatSalah(): number {
  const k = bacaKunci();
  if (!k) return 0;
  const salah = k.salah + 1;
  tulis({ ...k, salah });
  return Math.max(0, MAKS_SALAH - salah);
}
export const nolkanSalah = () => {
  const k = bacaKunci();
  if (k && k.salah) tulis({ ...k, salah: 0 });
};

export const tandaiBio = (bio: boolean) => {
  const k = bacaKunci();
  if (k) tulis({ ...k, bio });
};

export async function hapusKunciLokal() {
  tulis(null);
  await hapusRahasiaBio();
}

// ── Biometrik (Face ID, Touch ID, sidik jari, wajah) ─────────────────────────
// Android: kalau HP-nya cuma punya sidik jari, rahasia disimpan di kunci Keystore yang terikat
// biometrik kelas 3 ("kuat", dilindungi hardware). Kalau HP punya buka wajah, Android biasanya
// menilainya kelas 2 dan tidak mengizinkan kunci Keystore dibuka dengannya
// (source.android.com/docs/security/features/biometric) — supaya wajah tetap bisa dipakai,
// rahasia disimpan terenkripsi biasa lalu dibuka sesudah verifyIdentity ("biasa").
// iOS: Face ID/Touch ID selalu "kuat" (Keychain dengan kontrol akses biometrik).
// PWA iPhone: passkey (WebAuthn) di perangkat; tanda tangannya dicek di HP (lihat bukaPasskey).
export type JenisBio = 'faceid' | 'touchid' | 'wajah' | 'jari' | 'keduanya';
export type InfoBio = { ada: boolean; jenis: JenisBio; kuat: boolean };

export const namaBio = (j: JenisBio) =>
  j === 'faceid' ? 'Face ID' : j === 'touchid' ? 'Touch ID' : j === 'wajah' ? 'wajah' : j === 'jari' ? 'sidik jari' : 'sidik jari atau wajah';
export const pakaiWajah = (j: JenisBio) => j === 'faceid' || j === 'wajah';

const modul = () => import('@capgo/capacitor-native-biometric');
// Catatan: proxy plugin Capacitor tidak boleh dikembalikan dari fungsi async (Promise akan memanggil
// `.then` di proxy → "NativeBiometric.then() is not implemented"). Ambil modulnya, lalu panggil langsung.

const iPhone = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
const terpasang = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

/**
 * Di mana kunci aplikasi berlaku:
 * - 'asli': APK/iOS. Server ikut menegakkan (sesi terkunci ditolak 423).
 * - 'pwa': PWA yang terpasang (iPhone, Android, dll). Kunci di perangkat (opsional). Di iPhone, PWA punya
 *   penyimpanan & cookie sendiri (terpisah dari Safari). Di Android, PWA berbagi login dengan Chrome, jadi
 *   kuncinya hanya menutup PWA (website di Chrome tetap bisa dibuka) — tetap lebih baik daripada tanpa kunci:
 *   tautan leosiqra.com di Android bisa terbuka di PWA terpasang (celah yang dilaporkan Bos 22 Des 2026).
 */
export const tempatKunci = (): 'asli' | 'pwa' | null =>
  asliAplikasi() ? 'asli' : terpasang() ? 'pwa' : null;

export async function bioTersedia(): Promise<InfoBio> {
  const tidak: InfoBio = { ada: false, jenis: 'jari', kuat: true };
  const tempat = tempatKunci();
  if (tempat === 'pwa') {
    try {
      const ada = Boolean(await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.());
      return { ada, jenis: iPhone() ? 'faceid' : 'keduanya', kuat: true };
    } catch {
      return tidak;
    }
  }
  if (tempat !== 'asli') return tidak;
  try {
    const { NativeBiometric, BiometryType } = await modul();
    const r = await NativeBiometric.isAvailable({ useFallback: false, preferMultipleBiometryType: true });
    const t = r.biometryType;
    const ios = Capacitor.getPlatform() === 'ios';
    const jenis: JenisBio =
      t === BiometryType.FACE_ID
        ? 'faceid'
        : t === BiometryType.TOUCH_ID
          ? 'touchid'
          : t === BiometryType.MULTIPLE
            ? 'keduanya'
            : t === BiometryType.FACE_AUTHENTICATION
              ? 'wajah'
              : 'jari';
    // Android dengan wajah → jalur "biasa" supaya wajah kelas 2 tetap diterima.
    const kuat = ios || !(jenis === 'wajah' || jenis === 'keduanya');
    return { ada: r.isAvailable, jenis, kuat };
  } catch {
    return tidak;
  }
}

const acak = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const b64u = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const dariB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** APK/iOS: buat rahasia acak, simpan di Keystore/Keychain. Mengembalikan rahasianya untuk didaftarkan ke server. */
export async function buatRahasiaBio(uid: string, info: InfoBio): Promise<string> {
  const { NativeBiometric, AccessControl } = await modul();
  const rahasia = b64u(acak(32));
  if (info.kuat) {
    await NativeBiometric.setCredentials({
      server: SERVER_BIO,
      username: uid,
      password: rahasia,
      accessControl: AccessControl.BIOMETRY_CURRENT_SET,
      title: 'Nyalakan biometrik',
      negativeButtonText: 'Batal',
    });
  } else {
    await NativeBiometric.verifyIdentity({ title: 'Nyalakan biometrik', subtitle: 'Pakai sidik jari atau wajah', negativeButtonText: 'Batal' });
    await NativeBiometric.setCredentials({ server: SERVER_BIO, username: uid, password: rahasia });
  }
  const k = bacaKunci();
  if (k) tulis({ ...k, bio: true, bioKuat: info.kuat });
  return rahasia;
}

/** APK/iOS: minta biometrik lalu ambil rahasianya. null kalau dibatalkan/gagal. */
export async function ambilRahasiaBio(): Promise<string | null> {
  try {
    const { NativeBiometric } = await modul();
    if (bacaKunci()?.bioKuat === false) {
      await NativeBiometric.verifyIdentity({ title: 'Buka Leosiqra', negativeButtonText: 'Pakai kata sandi', maxAttempts: 5 });
      const c = await NativeBiometric.getCredentials({ server: SERVER_BIO });
      return c.password || null;
    }
    const c = await NativeBiometric.getSecureCredentials({
      server: SERVER_BIO,
      title: 'Buka Leosiqra',
      reason: 'Buka Leosiqra',
      negativeButtonText: 'Pakai kata sandi',
    });
    return c.password || null;
  } catch {
    return null;
  }
}

export async function hapusRahasiaBio() {
  const k = bacaKunci();
  if (k?.passkey) tulis({ ...k, bio: false, passkey: undefined });
  if (!asliAplikasi()) return;
  try {
    const { NativeBiometric } = await modul();
    await NativeBiometric.deleteCredentials({ server: SERVER_BIO });
  } catch {
    // belum pernah disimpan
  }
}

// ── PWA iPhone: passkey sebagai Face ID ──────────────────────────────────────
/** Daftarkan passkey di perangkat ini (memunculkan Face ID). */
export async function buatPasskey(user: { uid: string; email: string }) {
  const cred = (await navigator.credentials.create({
    publicKey: {
      rp: { id: location.hostname, name: 'Leosiqra' },
      user: { id: acak(16), name: user.email || 'kunci-leosiqra', displayName: 'Kunci aplikasi Leosiqra' },
      challenge: acak(32),
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      attestation: 'none',
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;
  const res = cred?.response as AuthenticatorAttestationResponse | undefined;
  const spki = res?.getPublicKey?.();
  if (!cred || !spki || res?.getPublicKeyAlgorithm?.() !== -7) throw new Error('Biometrik belum bisa dipakai di HP ini.');
  const k = bacaKunci();
  if (!k) throw new Error('Nyalakan kunci aplikasi dulu.');
  tulis({ ...k, bio: true, passkey: { id: b64u(cred.rawId), spki: b64u(spki) } });
}

// Tanda tangan WebAuthn ES256 berformat DER → r||s mentah untuk WebCrypto.
function derKeMentah(der: Uint8Array) {
  let i = 2;
  const ambil = () => {
    i++; // 0x02
    const len = der[i++];
    let v = der.slice(i, i + len);
    i += len;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    const out = new Uint8Array(32);
    out.set(v, 32 - v.length);
    return out;
  };
  const r = ambil();
  const s = ambil();
  const hasil = new Uint8Array(64);
  hasil.set(r, 0);
  hasil.set(s, 32);
  return hasil;
}

/** Buka kunci PWA dengan Face ID: minta tanda tangan passkey lalu periksa di perangkat. Jalan tanpa internet. */
export async function bukaPasskey(): Promise<boolean> {
  const k = bacaKunci();
  if (!k?.passkey) return false;
  try {
    const challenge = acak(32);
    const cred = (await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: location.hostname,
        allowCredentials: [{ type: 'public-key', id: dariB64u(k.passkey.id) }],
        userVerification: 'required',
        timeout: 60_000,
      },
    })) as PublicKeyCredential | null;
    const res = cred?.response as AuthenticatorAssertionResponse | undefined;
    if (!cred || !res) return false;
    const client = JSON.parse(new TextDecoder().decode(res.clientDataJSON)) as { type: string; challenge: string };
    if (client.type !== 'webauthn.get' || client.challenge !== b64u(challenge)) return false;
    const auth = new Uint8Array(res.authenticatorData);
    if ((auth[32] & 0x05) !== 0x05) return false; // UP + UV (Face ID/kode HP benar-benar dipakai)
    const key = await crypto.subtle.importKey('spki', dariB64u(k.passkey.spki), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const hash = await crypto.subtle.digest('SHA-256', res.clientDataJSON);
    const data = new Uint8Array(auth.length + 32);
    data.set(auth, 0);
    data.set(new Uint8Array(hash), auth.length);
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derKeMentah(new Uint8Array(res.signature)), data);
  } catch {
    return false;
  }
}

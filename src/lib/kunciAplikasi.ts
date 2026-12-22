// Kunci aplikasi (PIN 6 angka + sidik jari/Face ID) di APK/iOS.
//
// Server tetap penentu: sesi aplikasi yang terkunci ditolak (423) sampai PIN/sidik jari dikirim
// ke /api/member/app-lock/unlock. Salinan di HP hanya supaya kunci tetap jalan tanpa internet
// (data offline tersimpan di HP): hash PBKDF2 PIN di localStorage, rahasia sidik jari di
// Keystore/Keychain (plugin native-biometric, dilindungi biometrik). Begitu online lagi,
// PIN/rahasia yang baru dipakai dikirim ke server untuk membuka sesi.
import { Capacitor } from '@capacitor/core';

const KEY = 'leosiqra_kunci_v1';
const SERVER_BIO = 'kunci.leosiqra.com';
export const KUNCI_SETELAH_MS = 60_000; // aplikasi di latar belakang ≥ 1 menit → terkunci lagi
const MAKS_SALAH_LOKAL = 5;

export type KunciLokal = {
  uid: string;
  nama: string;
  email: string;
  salt: string;
  hash: string;
  bio: boolean;
  salah: number;
};

export const asliAplikasi = () => typeof window !== 'undefined' && Capacitor.isNativePlatform();

export const bacaKunci = (): KunciLokal | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as KunciLokal | null;
    return v && typeof v.hash === 'string' ? v : null;
  } catch {
    return null;
  }
};
const tulis = (v: KunciLokal | null) => {
  if (v) localStorage.setItem(KEY, JSON.stringify(v));
  else localStorage.removeItem(KEY);
};

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function hashPin(pin: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150_000 },
    key,
    256,
  );
  return hex(bits);
}

/** Simpan salinan PIN di HP (setelah server menerima PIN baru / PIN benar). */
export async function simpanPinLokal(user: { uid: string; nama: string; email: string }, pin: string, bio?: boolean) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const lama = bacaKunci();
  tulis({ ...user, salt, hash: await hashPin(pin, salt), bio: bio ?? (lama?.uid === user.uid && lama.bio), salah: 0 });
}

export async function cocokPinLokal(pin: string): Promise<'cocok' | 'salah' | 'habis'> {
  const k = bacaKunci();
  if (!k) return 'salah';
  if ((await hashPin(pin, k.salt)) === k.hash) {
    tulis({ ...k, salah: 0 });
    return 'cocok';
  }
  const salah = k.salah + 1;
  if (salah >= MAKS_SALAH_LOKAL) {
    await hapusKunciLokal();
    return 'habis';
  }
  tulis({ ...k, salah });
  return 'salah';
}

export const tandaiBio = (bio: boolean) => {
  const k = bacaKunci();
  if (k) tulis({ ...k, bio });
};

export async function hapusKunciLokal() {
  tulis(null);
  await hapusRahasiaBio();
}

// ── Sidik jari / Face ID ────────────────────────────────────────────────────
// Catatan: proxy plugin Capacitor tidak boleh dikembalikan dari fungsi async (Promise akan memanggil
// `.then` di proxy → "NativeBiometric.then() is not implemented"). Ambil modulnya, lalu panggil langsung.
const modul = () => import('@capgo/capacitor-native-biometric');

export async function bioTersedia(): Promise<{ ada: boolean; jenis: 'wajah' | 'jari' }> {
  if (!asliAplikasi()) return { ada: false, jenis: 'jari' };
  try {
    const { NativeBiometric, BiometryType } = await modul();
    const r = await NativeBiometric.isAvailable({ useFallback: false });
    const wajah = r.biometryType === BiometryType.FACE_ID || r.biometryType === BiometryType.FACE_AUTHENTICATION;
    return { ada: r.isAvailable, jenis: wajah ? 'wajah' : 'jari' };
  } catch {
    return { ada: false, jenis: 'jari' };
  }
}

/** Buat rahasia acak, simpan di Keystore/Keychain yang terkunci biometrik. Mengembalikan rahasianya untuk didaftarkan ke server. */
export async function buatRahasiaBio(uid: string): Promise<string> {
  const { NativeBiometric, AccessControl } = await modul();
  const rahasia = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  await NativeBiometric.setCredentials({
    server: SERVER_BIO,
    username: uid,
    password: rahasia,
    accessControl: AccessControl.BIOMETRY_CURRENT_SET,
    title: 'Nyalakan sidik jari / Face ID',
    negativeButtonText: 'Batal',
  });
  return rahasia;
}

/** Minta sidik jari/Face ID lalu ambil rahasianya. null kalau dibatalkan/gagal. */
export async function ambilRahasiaBio(): Promise<string | null> {
  try {
    const { NativeBiometric } = await modul();
    const c = await NativeBiometric.getSecureCredentials({
      server: SERVER_BIO,
      title: 'Buka Leosiqra',
      reason: 'Buka Leosiqra',
      negativeButtonText: 'Pakai PIN',
    });
    return c.password || null;
  } catch {
    return null;
  }
}

export async function hapusRahasiaBio() {
  if (!asliAplikasi()) return;
  try {
    const { NativeBiometric } = await modul();
    await NativeBiometric.deleteCredentials({ server: SERVER_BIO });
  } catch {
    // belum pernah disimpan
  }
}

export const samarkanEmail = (email: string) => {
  const [nama, domain] = email.split('@');
  if (!domain) return email;
  return `${nama.slice(0, 2)}${'*'.repeat(Math.max(2, nama.length - 3))}${nama.slice(-1)}@${domain}`;
};

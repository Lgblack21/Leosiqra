import { Capacitor } from '@capacitor/core';

const KEY = 'leosiqra_kunci_v1';
const SERVER_BIO = 'kunci.leosiqra.com';
export const KUNCI_SETELAH_MS = 60_000;

export const PILIHAN_JEDA_MENIT = [1, 2, 5, 10] as const;
const JEDA_KEY = 'leosiqra_kunci_jeda_menit';
export const bacaJedaMenit = (): number => {
  try {
    const v = Number(localStorage.getItem(JEDA_KEY));
    return (PILIHAN_JEDA_MENIT as readonly number[]).includes(v) ? v : 5;
  } catch {
    return 5;
  }
};
export const simpanJedaMenit = (m: number) => {
  try {
    localStorage.setItem(JEDA_KEY, String(m));
  } catch {
  }
};
export const MAKS_SALAH = 5;

export type KunciLokal = {
  uid: string;
  nama: string;
  label: string;
  bio: boolean;
  salah: number;
  bioKuat?: boolean;
  passkey?: { id: string; spki: string };
  wajibSandi?: boolean;
  gagalBio?: number;
};

const TERBUKA_KEY = 'leosiqra_kunci_terbuka';

export function masihTerbuka(): boolean {
  try {
    const v = JSON.parse(sessionStorage.getItem(TERBUKA_KEY) ?? 'null') as { uid?: string; at?: number } | null;
    const lama = Date.now() - (v?.at ?? 0);
    return Boolean(v?.uid) && v?.uid === bacaKunci()?.uid && lama >= 0 && lama < KUNCI_SETELAH_MS;
  } catch {
    return false;
  }
}
export function tandaiTerbuka(uid: string | null) {
  try {
    if (uid) sessionStorage.setItem(TERBUKA_KEY, JSON.stringify({ uid, at: Date.now() }));
    else sessionStorage.removeItem(TERBUKA_KEY);
  } catch {
  }
}
export function perbaruiTerbuka() {
  try {
    const uid = (JSON.parse(sessionStorage.getItem(TERBUKA_KEY) ?? 'null') as { uid?: string } | null)?.uid;
    if (uid) tandaiTerbuka(uid);
  } catch {
  }
}

export const asliAplikasi = () => typeof window !== 'undefined' && Capacitor.isNativePlatform();

export const bacaKunci = (): KunciLokal | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as (KunciLokal & { email?: string; hash?: string }) | null;
    if (!v || typeof v.uid !== 'string') return null;
    return {
      uid: v.uid,
      nama: v.nama ?? '',
      label: v.label ?? '',
      bio: Boolean(v.bio),
      salah: v.salah ?? 0,
      bioKuat: v.bioKuat,
      passkey: v.passkey,
      wajibSandi: v.wajibSandi,
      gagalBio: v.gagalBio,
    };
  } catch {
    return null;
  }
};
const tulis = (v: KunciLokal | null) => {
  if (v) localStorage.setItem(KEY, JSON.stringify(v));
  else localStorage.removeItem(KEY);
};

export function simpanKunciLokal(user: { uid: string; nama: string; label: string }) {
  const lama = bacaKunci();
  const sama = lama?.uid === user.uid;
  tulis({
    ...user,
    bio: sama ? lama.bio : false,
    salah: 0,
    ...(sama ? { bioKuat: lama.bioKuat, passkey: lama.passkey, wajibSandi: lama.wajibSandi, gagalBio: lama.gagalBio } : {}),
  });
}

export function catatSalah(): number {
  const k = bacaKunci();
  if (!k) return 0;
  const salah = k.salah + 1;
  tulis({ ...k, salah });
  return Math.max(0, MAKS_SALAH - salah);
}
export const nolkanSalah = () => {
  const k = bacaKunci();
  if (k && (k.salah || k.wajibSandi || k.gagalBio)) tulis({ ...k, salah: 0, wajibSandi: false, gagalBio: 0 });
};

export const MAKS_GAGAL_BIO = 3;
export const wajibSandi = () => Boolean(bacaKunci()?.wajibSandi);
export function catatGagalBio(langsungWajib: boolean) {
  const k = bacaKunci();
  if (!k) return;
  const gagalBio = (k.gagalBio ?? 0) + 1;
  tulis({ ...k, gagalBio, wajibSandi: langsungWajib || gagalBio >= MAKS_GAGAL_BIO });
}

export const tandaiBio = (bio: boolean) => {
  const k = bacaKunci();
  if (k) tulis({ ...k, bio });
};

export async function hapusKunciLokal() {
  tulis(null);
  tandaiTerbuka(null);
  await hapusRahasiaBio();
}

export type JenisBio = 'faceid' | 'touchid' | 'wajah' | 'jari' | 'keduanya';
export type InfoBio = { ada: boolean; jenis: JenisBio; kuat: boolean };

export const namaBio = (j: JenisBio) =>
  j === 'faceid' ? 'Face ID' : j === 'touchid' ? 'Touch ID' : j === 'wajah' ? 'wajah' : j === 'jari' ? 'sidik jari' : 'sidik jari atau wajah';
export const pakaiWajah = (j: JenisBio) => j === 'faceid' || j === 'wajah';

const modul = () => import('@capgo/capacitor-native-biometric');

const iPhone = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
const terpasang = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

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

export async function ambilRahasiaBio(): Promise<{ rahasia: string } | 'batal' | 'gagal'> {
  try {
    const { NativeBiometric } = await modul();
    if (bacaKunci()?.bioKuat === false) {
      await NativeBiometric.verifyIdentity({ title: 'Buka Leosiqra', negativeButtonText: 'Pakai kata sandi', maxAttempts: MAKS_GAGAL_BIO });
      const c = await NativeBiometric.getCredentials({ server: SERVER_BIO });
      return c.password ? { rahasia: c.password } : 'batal';
    }
    const c = await NativeBiometric.getSecureCredentials({
      server: SERVER_BIO,
      title: 'Buka Leosiqra',
      reason: 'Buka Leosiqra',
      negativeButtonText: 'Pakai kata sandi',
      maxAttempts: MAKS_GAGAL_BIO,
    });
    return c.password ? { rahasia: c.password } : 'batal';
  } catch (e) {
    const kode = Number((e as { code?: string | number }).code);
    if (kode === 10 || kode === 2 || kode === 4) {
      catatGagalBio(true);
      return 'gagal';
    }
    return 'batal';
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
  }
}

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

function derKeMentah(der: Uint8Array) {
  let i = 2;
  const ambil = () => {
    i++;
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
    if ((auth[32] & 0x05) !== 0x05) return false;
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

import { auth } from './cf-client';

// Hasil fetch terakhir per jenis data (transaksi, rekening), disimpan di memori selama
// aplikasi terbuka. Halaman /app memakainya sebagai isi awal saat dibuka lagi — pindah tab
// langsung tampil, tidak berkedip kosong dulu — lalu tetap mengambil data terbaru di
// belakang (stale-while-revalidate). Dikunci ke uid supaya ganti akun tidak menampilkan
// data akun sebelumnya. Hilang sendiri saat aplikasi ditutup/dimuat ulang.
const store = new Map<string, { uid: string; data: unknown }>();

export function rememberLast<T>(key: string, data: T): T {
  const uid = auth.currentUser?.uid;
  if (uid) store.set(key, { uid, data });
  return data;
}

export function peekLast<T>(key: string): T | undefined {
  const uid = auth.currentUser?.uid;
  const hit = store.get(key);
  if (!uid || !hit || hit.uid !== uid) return undefined;
  return hit.data as T;
}

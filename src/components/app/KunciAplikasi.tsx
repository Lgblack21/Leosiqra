'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { AlertTriangle, Loader2, MapPin, ShieldCheck, Smartphone, X } from 'lucide-react';
import { cloudflareApi, GagalJaringan, KUNCI_EVENT } from '@/lib/cloudflare-api';
import { auth } from '@/lib/cf-client';
import { onAuthStateChanged, type User } from '@/lib/cf-auth';
import { refreshAllData } from '@/lib/cf-firestore';
import { EntranceBackdrop, Wordmark } from '@/components/app/AppEntrance';
import { PinPad } from '@/components/app/PinPad';
import {
  KUNCI_SETELAH_MS,
  ambilRahasiaBio,
  asliAplikasi,
  bacaKunci,
  bioTersedia,
  cocokPinLokal,
  hapusKunciLokal,
  samarkanEmail,
  simpanPinLokal,
} from '@/lib/kunciAplikasi';
import { cn } from '@/lib/utils';

// Lapisan keamanan aplikasi (APK/iOS saja), dipasang sekali di root layout supaya ikut
// menutupi tampilan web di tablet:
// - Layar kunci "Halo, nama" + PIN / sidik jari / Face ID (kalau user menyalakannya).
// - Permintaan masuk dari perangkat lain (angka pencocok) → izinkan / tolak.
// - Pesan saat akun dipakai di HP lain (HP ini dikeluarkan).
// - Info sekali tentang fitur keamanan (tanpa paksaan, diatur di Keamanan akun).
type Pemilik = { uid: string; displayName: string | null; email: string | null };
type StatusKunci = { pin: boolean; bio: boolean; terkunci: boolean; hp: string | null };
type Permintaan = { id: string; pilihan: number[]; target: 'web' | 'app'; label: string | null; lokasi: string | null; createdAt: string };
const INFO_KEY = 'leosiqra_info_keamanan_v1';

const tanpaLangganan = () => () => {};
export default function KunciAplikasi() {
  // Hanya di aplikasi asli; server render & hidrasi selalu kosong.
  const aktif = useSyncExternalStore(tanpaLangganan, asliAplikasi, () => false);
  if (!aktif) return null;
  return <Lapisan />;
}

function Lapisan() {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<StatusKunci | null>(null);
  // Ada salinan PIN di HP → langsung terkunci sejak dibuka (isi aplikasi tidak sempat terlihat).
  const [terkunci, setTerkunci] = useState(() => Boolean(bacaKunci()));
  const [pindah, setPindah] = useState<string | null>(null);
  const [permintaan, setPermintaan] = useState<Permintaan | null>(null);
  const [info, setInfo] = useState(false);
  const latarSejak = useRef<number | null>(null);
  const awal = useRef(true);
  // PIN/rahasia yang dipakai membuka kunci tanpa internet, dikirim ke server begitu online.
  const tertunda = useRef<{ pin?: string; secret?: string } | null>(null);

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        if (!u) setTerkunci(false); // belum masuk: layar masuk yang tampil
        // Salinan PIN milik akun lain (ganti akun di HP ini) → buang, tunggu status dari server.
        const k = bacaKunci();
        if (u && k && k.uid !== u.uid) {
          void hapusKunciLokal();
          setTerkunci(false);
        }
      }),
    [],
  );
  const lokal = bacaKunci();
  const pemilik: Pemilik | null = user
    ? { uid: user.uid, displayName: user.displayName ?? null, email: user.email }
    : lokal
      ? { uid: lokal.uid, displayName: lokal.nama, email: lokal.email }
      : null;

  const kunciSekarang = useCallback(() => {
    setTerkunci(true);
    void cloudflareApi('/api/member/app-lock/lock', { method: 'POST' }).catch(() => undefined);
  }, []);

  // Cek status kunci di server. Dibuka pertama kali / kembali dari latar belakang ≥ 1 menit → kunci.
  const periksa = useCallback(
    async (harusKunci: boolean) => {
      try {
        const s = await cloudflareApi<StatusKunci>('/api/member/app-lock', { cache: 'no-store', tanpaSalinan: true });
        setStatus(s);
        if (!s.pin) {
          if (bacaKunci()) await hapusKunciLokal(); // dimatikan dari tempat lain / sesudah lupa PIN
          setTerkunci(false);
          if (!localStorage.getItem(INFO_KEY)) setInfo(true);
        } else if (s.terkunci || harusKunci) {
          if (harusKunci && !s.terkunci) kunciSekarang();
          else setTerkunci(true);
        }
      } catch (e) {
        // Tanpa internet: kunci tetap jalan memakai salinan PIN di HP.
        if (e instanceof GagalJaringan && harusKunci && bacaKunci()) setTerkunci(true);
      }
    },
    [kunciSekarang],
  );

  useEffect(() => {
    if (!user) return;
    void periksa(awal.current);
    awal.current = false;
  }, [user, periksa]);

  // Latar belakang ↔ aktif lagi.
  useEffect(() => {
    const h = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        latarSejak.current = Date.now();
        return;
      }
      const lama = latarSejak.current ? Date.now() - latarSejak.current : 0;
      latarSejak.current = null;
      if (auth.currentUser) void periksa(lama >= KUNCI_SETELAH_MS);
    });
    return () => {
      void h.then((l) => l.remove());
    };
  }, [periksa]);

  // Server menolak karena terkunci / HP dipindah.
  useEffect(() => {
    const onKunci = (e: Event) => {
      const { code, pesan } = (e as CustomEvent<{ code: string; pesan?: string }>).detail;
      if (code === 'app_locked') {
        const t = tertunda.current;
        if (t) {
          tertunda.current = null;
          void cloudflareApi('/api/member/app-lock/unlock', { method: 'POST', json: t })
            .then(() => refreshAllData())
            .catch(() => setTerkunci(true));
        } else setTerkunci(true);
        return;
      }
      void hapusKunciLokal();
      setTerkunci(false);
      setPindah(pesan || 'Kamu dikeluarkan dari HP ini. Masuk lagi untuk melanjutkan.');
    };
    window.addEventListener(KUNCI_EVENT, onKunci);
    return () => window.removeEventListener(KUNCI_EVENT, onKunci);
  }, []);

  // Online lagi setelah dibuka tanpa internet → kirim PIN/rahasia ke server.
  useEffect(() => {
    const online = () => {
      const t = tertunda.current;
      if (!t) return;
      tertunda.current = null;
      void cloudflareApi('/api/member/app-lock/unlock', { method: 'POST', json: t })
        .then(() => refreshAllData())
        .catch(() => undefined);
    };
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, []);

  // Permintaan masuk: saat dibuka/aktif lagi dan berkala selama aplikasi tampil.
  const cekPermintaan = useCallback(async () => {
    if (!auth.currentUser || document.visibilityState !== 'visible') return;
    try {
      const r = await cloudflareApi<{ items: Permintaan[] }>('/api/member/persetujuan', { cache: 'no-store', tanpaSalinan: true });
      setPermintaan((lama) => r.items[0] ?? (lama && r.items.some((x) => x.id === lama.id) ? lama : null));
    } catch {
      // bukan HP utama / fitur belum aktif / offline: diam saja
    }
  }, []);
  useEffect(() => {
    if (!user || !status || terkunci) return;
    const segera = setTimeout(cekPermintaan, 0);
    const t = setInterval(cekPermintaan, 10_000);
    document.addEventListener('visibilitychange', cekPermintaan);
    return () => {
      clearTimeout(segera);
      clearInterval(t);
      document.removeEventListener('visibilitychange', cekPermintaan);
    };
  }, [user, status, terkunci, cekPermintaan]);

  return (
    <>
      {terkunci && pemilik && (
        <LayarKunci
          user={pemilik}
          bioAktif={Boolean(status?.bio ?? bacaKunci()?.bio)}
          onTerbuka={(t) => {
            tertunda.current = t ?? null;
            setTerkunci(false);
            // Data yang tadi ditolak server (423) dimuat ulang; antrean offline ikut terkirim.
            if (!t) void refreshAllData().catch(() => undefined);
          }}
          onPinDimatikan={() => setStatus((s) => (s ? { ...s, pin: false, bio: false } : s))}
        />
      )}
      {pindah && <Dikeluarkan pesan={pindah} />}
      {!terkunci && !pindah && permintaan && (
        <SheetPermintaan p={permintaan} onSelesai={() => setPermintaan(null)} />
      )}
      {!terkunci && !pindah && !permintaan && info && (
        <InfoSekali
          onTutup={() => {
            localStorage.setItem(INFO_KEY, '1');
            setInfo(false);
          }}
        />
      )}
    </>
  );
}

function LayarKunci({
  user,
  bioAktif,
  onTerbuka,
  onPinDimatikan,
}: {
  user: Pemilik;
  bioAktif: boolean;
  onTerbuka: (tertunda?: { pin?: string; secret?: string }) => void;
  onPinDimatikan: () => void;
}) {
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState('');
  const [jenisBio, setJenisBio] = useState<'jari' | 'wajah' | null>(null);
  const [lupa, setLupa] = useState(false);
  const [sandi, setSandi] = useState('');
  const nama = (user.displayName || 'Sobat Leosiqra').split(' ')[0];
  const email = user.email ? samarkanEmail(user.email) : '';
  const bioDicoba = useRef(false);

  const buka = useCallback(
    async (kirim: { pin?: string; secret?: string }) => {
      setSibuk(true);
      setPesan('');
      try {
        await cloudflareApi('/api/member/app-lock/unlock', { method: 'POST', json: kirim });
        if (kirim.pin) await simpanPinLokal({ uid: user.uid, nama: user.displayName ?? '', email: user.email ?? '' }, kirim.pin);
        onTerbuka();
        return true;
      } catch (e) {
        if (e instanceof GagalJaringan) {
          // Tanpa internet: cocokkan dengan salinan di HP.
          if (kirim.secret) {
            onTerbuka(kirim);
            return true;
          }
          const hasil = await cocokPinLokal(kirim.pin ?? '');
          if (hasil === 'cocok') {
            onTerbuka(kirim);
            return true;
          }
          setPesan(hasil === 'habis' ? 'PIN salah terlalu sering. Sambungkan internet lalu masuk lagi dengan sandi.' : 'PIN salah.');
          return false;
        }
        setPesan(e instanceof Error ? e.message : 'Gagal membuka kunci.');
        return false;
      } finally {
        setSibuk(false);
      }
    },
    [user, onTerbuka],
  );

  const pakaiBio = useCallback(async () => {
    const secret = await ambilRahasiaBio();
    if (secret) await buka({ secret });
  }, [buka]);

  useEffect(() => {
    if (!bioAktif) return;
    void bioTersedia().then((b) => {
      if (!b.ada) return;
      setJenisBio(b.jenis);
      if (!bioDicoba.current) {
        bioDicoba.current = true;
        void pakaiBio();
      }
    });
  }, [bioAktif, pakaiBio]);

  const resetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSibuk(true);
    setPesan('');
    try {
      await cloudflareApi('/api/member/app-lock/reset', { method: 'POST', json: { password: sandi } });
      await hapusKunciLokal();
      onPinDimatikan();
      onTerbuka();
    } catch (err) {
      setPesan(err instanceof Error ? err.message : 'Gagal.');
    } finally {
      setSibuk(false);
    }
  };

  const gantiAkun = async () => {
    setSibuk(true);
    await cloudflareApi('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    await hapusKunciLokal();
    window.location.replace('/masuk');
  };

  return (
    <div className="fixed inset-0 z-[9998] flex flex-col overflow-y-auto" style={{ colorScheme: 'light' }} role="dialog" aria-modal="true" aria-label="Aplikasi terkunci">
      <EntranceBackdrop className="fixed" />
      <div className="relative flex flex-1 flex-col items-center px-6 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-[calc(env(safe-area-inset-top)+7vh)]">
        <Wordmark size={48} tagline={false} />
        <p className="mt-6 fs-22 font-extrabold text-slate-900">Halo, {nama}</p>
        {email && <p className="mt-0.5 fs-13 font-medium text-slate-500">{email}</p>}

        {lupa ? (
          <form onSubmit={resetPin} className="mt-8 w-full max-w-sm rounded-3xl bg-white p-5 shadow-lg">
            <p className="fs-15 font-bold text-slate-900">Lupa PIN?</p>
            <p className="mt-1 fs-13 leading-relaxed text-slate-500">
              Masukkan kata sandi akunmu. Kunci PIN & sidik jari akan dimatikan, lalu kamu bisa membuat PIN baru di Keamanan akun.
            </p>
            <input
              type="password"
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              autoComplete="current-password"
              placeholder="Kata sandi"
              className="mt-4 w-full rounded-2xl border border-slate-200 px-4 py-3 fs-15 outline-none focus:border-indigo-400"
            />
            <button type="submit" disabled={!sandi || sibuk} className="mt-3 flex h-12 w-full items-center justify-center rounded-2xl bg-indigo-600 fs-15 font-bold text-white disabled:opacity-50">
              {sibuk ? <Loader2 size={18} className="animate-spin" /> : 'Buka dengan sandi'}
            </button>
            <button type="button" onClick={() => setLupa(false)} className="mt-2 w-full py-2 fs-13 font-bold text-slate-500">
              Kembali ke PIN
            </button>
          </form>
        ) : (
          <div className="mt-10 w-full">
            <p className="mb-5 text-center fs-14 font-semibold text-slate-600">Masukkan PIN Leosiqra</p>
            <PinPad onSelesai={(pin) => buka({ pin })} sibuk={sibuk} bio={jenisBio} onBio={pakaiBio} />
          </div>
        )}

        {pesan && (
          <p role="alert" className="mt-4 max-w-sm text-center fs-13 font-semibold text-rose-600">
            {pesan}
          </p>
        )}

        <div className="mt-auto flex w-full max-w-sm justify-between pt-8 fs-13 font-bold text-indigo-700">
          <button type="button" onClick={gantiAkun} disabled={sibuk} className="py-2">
            Ganti akun
          </button>
          {!lupa && (
            <button type="button" onClick={() => setLupa(true)} className="py-2">
              Lupa PIN?
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Dikeluarkan({ pesan }: { pesan: string }) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/60 sm:items-center" role="alertdialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-t-3xl bg-white p-6 pb-[calc(env(safe-area-inset-bottom)+24px)] sm:rounded-3xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <AlertTriangle size={24} />
        </div>
        <h2 className="mt-4 fs-18 font-extrabold text-slate-900">Kamu keluar dari HP ini</h2>
        <p className="mt-1.5 fs-14 leading-relaxed text-slate-600">{pesan}</p>
        <p className="mt-2 fs-13 leading-relaxed text-slate-500">
          Satu akun hanya aktif di satu HP aplikasi. PIN dan sidik jari di HP ini sudah dihapus. Kalau bukan kamu yang pindah, segera ganti kata sandi.
        </p>
        <button
          type="button"
          onClick={() => window.location.replace('/masuk')}
          className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-indigo-600 fs-15 font-bold text-white"
        >
          Masuk lagi
        </button>
      </div>
    </div>
  );
}

const jam = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(iso));

function SheetPermintaan({ p, onSelesai }: { p: Permintaan; onSelesai: () => void }) {
  const [sibuk, setSibuk] = useState(false);
  const [hasil, setHasil] = useState<{ ok: boolean; teks: string } | null>(null);

  const jawab = async (setuju: boolean, angka?: number) => {
    setSibuk(true);
    try {
      const r = await cloudflareApi<{ status: string; error?: string }>(`/api/member/persetujuan/${p.id}`, {
        method: 'POST',
        json: { setuju, angka },
      });
      setHasil(
        r.status === 'disetujui'
          ? { ok: true, teks: p.target === 'app' ? 'Diizinkan. Akunmu pindah ke HP baru, HP ini akan keluar.' : 'Diizinkan. Perangkat itu sekarang bisa masuk.' }
          : { ok: false, teks: r.error ?? 'Ditolak. Perangkat itu tidak bisa masuk.' },
      );
    } catch (e) {
      setHasil({ ok: false, teks: e instanceof Error ? e.message : 'Gagal mengirim jawaban.' });
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9990] flex items-end justify-center bg-slate-900/60 sm:items-center" role="dialog" aria-modal="true">
      <div className="relative w-full max-w-sm rounded-t-3xl bg-white p-6 pb-[calc(env(safe-area-inset-bottom)+24px)] sm:rounded-3xl" style={{ colorScheme: 'light' }}>
        {hasil ? (
          <>
            <p className={cn('fs-16 font-bold', hasil.ok ? 'text-emerald-700' : 'text-slate-800')}>{hasil.teks}</p>
            {!hasil.ok && (
              <p className="mt-1.5 fs-13 text-slate-500">Bukan kamu yang mencoba masuk? Sebaiknya ganti kata sandi di Keamanan akun.</p>
            )}
            <button type="button" onClick={onSelesai} className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-slate-900 fs-15 font-bold text-white">
              Tutup
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onSelesai} aria-label="Nanti" className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400">
              <X size={18} />
            </button>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Smartphone size={24} />
            </div>
            <h2 className="mt-4 fs-18 font-extrabold text-slate-900">
              {p.target === 'app' ? 'Ada yang mau memakai akunmu di HP lain' : 'Ada yang mau masuk ke akunmu'}
            </h2>
            <div className="mt-3 space-y-1 rounded-2xl bg-slate-50 px-4 py-3 fs-13 text-slate-600">
              <p className="font-semibold text-slate-800">{p.label || 'Perangkat tidak dikenal'}</p>
              <p className="flex items-center gap-1.5">
                <MapPin size={13} /> {p.lokasi || 'Lokasi tidak diketahui'} · jam {jam(p.createdAt)}
              </p>
            </div>
            <p className="mt-4 fs-14 font-semibold text-slate-700">Kalau itu kamu, pilih angka yang tampil di layar perangkat tersebut:</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {p.pilihan.map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={sibuk}
                  onClick={() => jawab(true, n)}
                  className="h-16 rounded-2xl border-2 border-slate-200 text-2xl font-black text-slate-900 active:border-indigo-500 active:bg-indigo-50 disabled:opacity-50"
                >
                  {n}
                </button>
              ))}
            </div>
            {p.target === 'app' && <p className="mt-3 fs-12 text-amber-700">Setelah diizinkan, HP ini akan keluar dan PIN/sidik jarinya dihapus.</p>}
            <button
              type="button"
              disabled={sibuk}
              onClick={() => jawab(false)}
              className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl bg-rose-50 fs-15 font-bold text-rose-700 disabled:opacity-50"
            >
              {sibuk ? <Loader2 size={18} className="animate-spin" /> : 'Bukan saya, tolak'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function InfoSekali({ onTutup }: { onTutup: () => void }) {
  return (
    <div className="fixed inset-0 z-[9980] flex items-end justify-center bg-slate-900/50 sm:items-center" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-t-3xl bg-white p-6 pb-[calc(env(safe-area-inset-bottom)+24px)] sm:rounded-3xl" style={{ colorScheme: 'light' }}>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <ShieldCheck size={24} />
        </div>
        <h2 className="mt-4 fs-18 font-extrabold text-slate-900">Keamanan baru di Leosiqra</h2>
        <ul className="mt-2 space-y-1.5 fs-14 leading-relaxed text-slate-600">
          <li>• Kunci aplikasi pakai PIN, sidik jari, atau Face ID. Boleh dinyalakan, boleh tidak.</li>
          <li>• Akunmu aktif di satu HP aplikasi saja. Masuk dari website atau HP lain perlu persetujuan dari HP ini.</li>
        </ul>
        <a
          href="/app/keamanan"
          onClick={onTutup}
          className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-indigo-600 fs-15 font-bold text-white"
        >
          Atur di Keamanan akun
        </a>
        <button type="button" onClick={onTutup} className="mt-2 w-full py-2.5 fs-14 font-bold text-slate-500">
          Nanti saja
        </button>
      </div>
    </div>
  );
}

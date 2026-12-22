'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { AlertTriangle, ArrowLeft, Eye, EyeOff, Loader2, MapPin, ShieldCheck, Smartphone, X } from 'lucide-react';
import { cloudflareApi, GagalJaringan, KUNCI_EVENT } from '@/lib/cloudflare-api';
import { auth } from '@/lib/cf-client';
import { onAuthStateChanged, type User } from '@/lib/cf-auth';
import { refreshAllData } from '@/lib/cf-firestore';
import { EntranceBackdrop, useBarDepan, useGelapDepan } from '@/components/app/AppEntrance';
import { appField, appInput, appPrimaryBtn } from '@/components/app/AppAuthLayout';
import { BerandaDepan } from '@/components/app/BerandaDepan';
import { t, useBahasa } from '@/lib/bahasaDepan';
import { IkonBio } from '@/components/app/IkonBio';
import {
  KUNCI_SETELAH_MS,
  ambilRahasiaBio,
  bacaKunci,
  bioTersedia,
  bukaPasskey,
  catatSalah,
  hapusKunciLokal,
  nolkanSalah,
  simpanKunciLokal,
  tandaiBio,
  tempatKunci,
  type JenisBio,
} from '@/lib/kunciAplikasi';
import { cn } from '@/lib/utils';

// Lapisan keamanan aplikasi, dipasang sekali di root layout supaya ikut menutupi tampilan web di tablet:
// - Layar kunci gaya aplikasi bank (kalau user menyalakannya): "Halo, NAMA", username disensor,
//   Masuk = biometrik; gagal → kata sandi akun. Tanpa PIN/pola (keputusan Bos 22 Des 2026).
// - Permintaan masuk dari perangkat lain (angka pencocok) → izinkan / tolak. (APK/iOS)
// - Pesan saat akun dipakai di HP lain (HP ini dikeluarkan).
// - Info sekali tentang fitur keamanan (tanpa paksaan, diatur di Keamanan akun).
type StatusKunci = { aktif: boolean; bio: boolean; terkunci: boolean; hp: string | null; nama?: string; label?: string };
type Permintaan = { id: string; pilihan: number[]; target: 'web' | 'app'; label: string | null; lokasi: string | null; createdAt: string };
const INFO_KEY = 'leosiqra_info_keamanan_v1';

const tanpaLangganan = () => () => {};
export default function KunciAplikasi() {
  // APK/iOS ('asli') atau PWA terpasang di iPhone ('pwa', kunci di perangkat). Server render & hidrasi kosong.
  const aktif = useSyncExternalStore(tanpaLangganan, tempatKunci, () => null);
  if (!aktif) return null;
  return <Lapisan tempat={aktif} />;
}

function Lapisan({ tempat }: { tempat: 'asli' | 'pwa' }) {
  const pwa = tempat === 'pwa';
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<StatusKunci | null>(null);
  // Ada catatan kunci di HP → langsung terkunci sejak dibuka (isi aplikasi tidak sempat terlihat).
  const [terkunci, setTerkunci] = useState(() => Boolean(bacaKunci()));
  const [pindah, setPindah] = useState<string | null>(null);
  const [permintaan, setPermintaan] = useState<Permintaan | null>(null);
  const [info, setInfo] = useState(false);
  const latarSejak = useRef<number | null>(null);
  const awal = useRef(true);
  // Rahasia biometrik yang dipakai membuka kunci tanpa internet, dikirim ke server begitu online.
  const tertunda = useRef<{ secret: string } | null>(null);

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        if (!u) setTerkunci(false); // belum masuk: layar masuk yang tampil
        // Catatan kunci milik akun lain (ganti akun di HP ini) → buang, tunggu status dari server.
        const k = bacaKunci();
        if (u && k && k.uid !== u.uid) {
          void hapusKunciLokal();
          setTerkunci(false);
        }
      }),
    [],
  );

  const kunciSekarang = useCallback(() => {
    setTerkunci(true);
    if (pwa) return;
    void cloudflareApi('/api/member/app-lock/lock', { method: 'POST' }).catch(() => undefined);
  }, [pwa]);

  // Cek status kunci. Dibuka pertama kali / kembali dari latar belakang ≥ 1 menit → kunci.
  const periksa = useCallback(
    async (harusKunci: boolean) => {
      if (pwa) {
        const k = bacaKunci();
        setStatus({ aktif: Boolean(k), bio: Boolean(k?.passkey), terkunci: false, hp: null });
        if (k && harusKunci) setTerkunci(true);
        return;
      }
      try {
        const s = await cloudflareApi<StatusKunci>('/api/member/app-lock', { cache: 'no-store', tanpaSalinan: true });
        setStatus(s);
        const u = auth.currentUser;
        if (!s.aktif) {
          if (bacaKunci()) await hapusKunciLokal(); // dimatikan dari tempat lain
          setTerkunci(false);
          if (!localStorage.getItem(INFO_KEY)) setInfo(true);
          return;
        }
        if (u) simpanKunciLokal({ uid: u.uid, nama: s.nama ?? u.displayName ?? '', label: s.label ?? '' });
        if (!s.bio && bacaKunci()?.bio) tandaiBio(false);
        if (s.terkunci || harusKunci) {
          if (harusKunci && !s.terkunci) kunciSekarang();
          else setTerkunci(true);
        }
      } catch (e) {
        // Tanpa internet: kunci tetap jalan memakai catatan di HP.
        if (e instanceof GagalJaringan && harusKunci && bacaKunci()) setTerkunci(true);
      }
    },
    [kunciSekarang, pwa],
  );

  useEffect(() => {
    if (!user) return;
    void periksa(awal.current);
    awal.current = false;
  }, [user, periksa]);

  // Latar belakang ↔ aktif lagi.
  useEffect(() => {
    const ubah = (isActive: boolean) => {
      if (!isActive) {
        latarSejak.current = Date.now();
        return;
      }
      const lama = latarSejak.current ? Date.now() - latarSejak.current : 0;
      latarSejak.current = null;
      if (auth.currentUser) void periksa(lama >= KUNCI_SETELAH_MS);
    };
    if (pwa) {
      const lihat = () => ubah(document.visibilityState === 'visible');
      document.addEventListener('visibilitychange', lihat);
      return () => document.removeEventListener('visibilitychange', lihat);
    }
    const h = CapacitorApp.addListener('appStateChange', ({ isActive }) => ubah(isActive));
    return () => {
      void h.then((l) => l.remove());
    };
  }, [periksa, pwa]);

  // Server menolak karena terkunci / HP dipindah / sandi salah 5x.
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

  // Online lagi setelah dibuka dengan biometrik tanpa internet → kirim rahasianya ke server.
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
    if (pwa || !user || !status || terkunci) return;
    const segera = setTimeout(cekPermintaan, 0);
    const t = setInterval(cekPermintaan, 10_000);
    document.addEventListener('visibilitychange', cekPermintaan);
    return () => {
      clearTimeout(segera);
      clearInterval(t);
      document.removeEventListener('visibilitychange', cekPermintaan);
    };
  }, [pwa, user, status, terkunci, cekPermintaan]);

  const lokal = bacaKunci();
  const nama = status?.nama || lokal?.nama || user?.displayName || '';
  const label = status?.label || lokal?.label || '';

  return (
    <>
      {terkunci && (user || lokal) && (
        <LayarKunci
          pwa={pwa}
          nama={nama}
          label={label}
          bioAktif={Boolean(status?.bio ?? lokal?.bio)}
          onTerbuka={(t) => {
            tertunda.current = t ?? null;
            setTerkunci(false);
            // Data yang tadi ditolak server (423) dimuat ulang; antrean offline ikut terkirim.
            if (!t) void refreshAllData().catch(() => undefined);
          }}
        />
      )}
      {pindah && <Dikeluarkan pesan={pindah} />}
      {!terkunci && !pindah && permintaan && <SheetPermintaan p={permintaan} onSelesai={() => setPermintaan(null)} />}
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

/** Keluar dari akun di HP ini, lalu ke halaman tujuan. Tanpa internet sesi belum bisa diputus → kunci tetap. */
async function keluarLalu(tujuan: string): Promise<boolean> {
  try {
    await cloudflareApi('/api/auth/logout', { method: 'POST' });
  } catch (e) {
    if (e instanceof GagalJaringan) return false;
  }
  await hapusKunciLokal();
  window.location.replace(tujuan);
  return true;
}

function LayarKunci({
  pwa,
  nama,
  label,
  bioAktif,
  onTerbuka,
}: {
  pwa: boolean;
  nama: string;
  label: string;
  bioAktif: boolean;
  onTerbuka: (tertunda?: { secret: string }) => void;
}) {
  const b = useBahasa();
  const [tahap, setTahap] = useState<'awal' | 'sandi'>('awal');
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState('');
  const [jenisBio, setJenisBio] = useState<JenisBio | null>(null);
  const [sandi, setSandi] = useState('');
  const [lihat, setLihat] = useState(false);
  const [goyang, setGoyang] = useState(false);
  const namaBesar = (nama || 'Sobat Leosiqra').toUpperCase();
  const bioNama = jenisBio ? t(b, `bio.${jenisBio}`) : '';
  const gelap = useGelapDepan();
  useBarDepan();

  useEffect(() => {
    if (!bioAktif) return;
    void bioTersedia().then((x) => setJenisBio(x.ada ? x.jenis : null));
  }, [bioAktif]);

  const salah = (teks: string) => {
    setPesan(teks);
    setGoyang(true);
    setTimeout(() => setGoyang(false), 450);
  };

  /** Biometrik: true kalau terbuka. */
  const pakaiBio = async (): Promise<boolean> => {
    setPesan('');
    if (pwa) {
      if (await bukaPasskey()) {
        nolkanSalah();
        onTerbuka();
        return true;
      }
      return false;
    }
    const secret = await ambilRahasiaBio();
    if (!secret) return false;
    setSibuk(true);
    try {
      await cloudflareApi('/api/member/app-lock/unlock', { method: 'POST', json: { secret } });
      onTerbuka();
      return true;
    } catch (e) {
      // Tanpa internet: biometrik di HP sudah lolos → buka, rahasianya dikirim begitu online.
      if (e instanceof GagalJaringan) {
        onTerbuka({ secret });
        return true;
      }
      setPesan(e instanceof Error ? e.message : t(b, 'bioGagal', { bio: bioNama }));
      return false;
    } finally {
      setSibuk(false);
    }
  };

  const masuk = async () => {
    if (jenisBio && (await pakaiBio())) return;
    setTahap('sandi');
  };

  const kirimSandi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sandi || sibuk) return;
    setSibuk(true);
    setPesan('');
    try {
      if (pwa) {
        await cloudflareApi('/api/member/kunci-web', { method: 'POST', json: { password: sandi } });
        nolkanSalah();
      } else {
        await cloudflareApi('/api/member/app-lock/unlock', { method: 'POST', json: { password: sandi } });
      }
      setSandi('');
      onTerbuka();
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (err instanceof GagalJaringan) {
        setPesan(jenisBio ? t(b, 'sandiButuhNetBio', { bio: bioNama }) : t(b, 'sandiButuhNet'));
      } else if (pwa && status === 401) {
        const sisa = catatSalah();
        if (sisa <= 0) {
          setPesan(t(b, 'dikeluarkan5x'));
          await keluarLalu('/masuk');
          return;
        }
        salah(t(b, 'sandiSalahSisa', { n: sisa }));
      } else {
        const sisa = (err as { sisa?: number }).sisa;
        // Pesan server berbahasa Indonesia; untuk bahasa lain pakai terjemahan kalau polanya dikenal.
        salah(status === 401 && b !== 'id' && typeof sisa === 'number' ? t(b, 'sandiSalahSisa', { n: sisa }) : err instanceof Error ? err.message : 'Gagal.');
      }
      setSandi('');
    } finally {
      setSibuk(false);
    }
  };

  const pergi = async (tujuan: string) => {
    setSibuk(true);
    if (!(await keluarLalu(tujuan))) {
      setSibuk(false);
      setPesan(t(b, 'butuhNet'));
    }
  };

  const kepala = (
    <>
      <p className="fs-14 font-medium text-slate-600 dark:text-slate-300">{t(b, 'halo')}</p>
      <p className="mt-0.5 max-w-xs text-center fs-17 font-extrabold uppercase leading-tight tracking-wide text-slate-800 dark:text-white">{namaBesar}</p>
      {label && <p className="mt-0.5 fs-13 font-semibold tracking-wider text-slate-500 dark:text-slate-400">{label}</p>}
    </>
  );

  return (
    <div className={cn('fixed inset-0 z-[10000] overflow-y-auto', gelap && 'dark')} style={{ colorScheme: gelap ? 'dark' : 'light' }} role="dialog" aria-modal="true" aria-label="Aplikasi terkunci">
      {tahap === 'awal' ? (
        <BerandaDepan
          tengah={
            <>
              {kepala}
              <button type="button" onClick={() => pergi('/masuk')} disabled={sibuk} className="mt-1.5 py-1 fs-14 font-extrabold text-[#1E3A8A] disabled:opacity-50 dark:text-blue-200">
                {t(b, 'gantiAkun')}
              </button>
              {pesan && (
                <p role="alert" className="mt-2 max-w-sm fs-13 font-semibold text-rose-600">
                  {pesan}
                </p>
              )}
            </>
          }
          aksi={
            <>
              <button type="button" onClick={masuk} disabled={sibuk} className={cn(appPrimaryBtn, 'h-12 fs-15')}>
                {sibuk ? <Loader2 size={20} className="animate-spin" /> : t(b, 'masuk')}
              </button>
              {jenisBio && (
                <p className="mt-2.5 flex items-center justify-center gap-1.5 fs-12 font-medium text-slate-500 dark:text-slate-400">
                  <IkonBio jenis={jenisBio} size={14} /> {t(b, 'pakaiBio', { bio: bioNama })}
                </p>
              )}
            </>
          }
        />
      ) : (
        <div className="relative flex min-h-full flex-col items-center px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-[calc(env(safe-area-inset-top)+16px)]" lang={b === 'zh' ? 'zh-Hans' : b}>
          <EntranceBackdrop className="fixed" />
          <form onSubmit={kirimSandi} className="relative flex w-full max-w-sm flex-1 flex-col">
            <div className="relative flex h-11 items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  setTahap('awal');
                  setPesan('');
                }}
                aria-label={t(b, 'kembali')}
                className="absolute left-0 flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-slate-700 shadow-sm ring-1 ring-white dark:bg-white/10 dark:text-slate-200 dark:ring-white/10"
              >
                <ArrowLeft size={20} />
              </button>
              <p className="fs-17 font-bold text-slate-900 dark:text-white">{t(b, 'masuk')}</p>
            </div>
            <div className="mt-10 flex flex-col items-center">{kepala}</div>

            <label className="mt-9 block fs-13 font-semibold text-slate-600 dark:text-slate-300" htmlFor="sandi-kunci">
              {t(b, 'kataSandi')}
            </label>
            <div className={cn(appField, 'mt-1.5 bg-white dark:bg-white/5', goyang && 'animate-[goyang_0.4s_ease-in-out]')}>
              <input
                id="sandi-kunci"
                type={lihat ? 'text' : 'password'}
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
                autoComplete="current-password"
                autoFocus
                placeholder={t(b, 'sandiPlaceholder')}
                className={appInput}
              />
              <button type="button" onClick={() => setLihat((v) => !v)} aria-label={t(b, lihat ? 'sembunyiSandi' : 'lihatSandi')} className="shrink-0 p-1 text-slate-400">
                {lihat ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <button type="button" onClick={() => pergi('/masuk/lupa-sandi')} disabled={sibuk} className="mt-2 self-end py-1 fs-13 font-extrabold text-[#1E3A8A] disabled:opacity-50 dark:text-blue-200">
              {t(b, 'resetSandi')}
            </button>
            {pesan && (
              <p role="alert" className="mt-2 text-center fs-13 font-semibold text-rose-600">
                {pesan}
              </p>
            )}

            <div className="mt-auto flex items-center gap-3 pt-10">
              <button type="submit" disabled={!sandi || sibuk} className={cn(appPrimaryBtn, 'flex-1')}>
                {sibuk ? <Loader2 size={20} className="animate-spin" /> : t(b, 'masuk')}
              </button>
              {jenisBio && (
                <button
                  type="button"
                  onClick={() => void pakaiBio().then((ok) => ok || setPesan(t(b, 'bioGagal', { bio: bioNama })))}
                  disabled={sibuk}
                  aria-label={t(b, 'pakaiBio', { bio: bioNama })}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1E3A8A]/25 bg-white text-[#1E3A8A] disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-blue-200"
                >
                  <IkonBio jenis={jenisBio} size={jenisBio === 'keduanya' ? 20 : 26} />
                </button>
              )}
            </div>
          </form>
        </div>
      )}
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
          Satu akun hanya aktif di satu HP aplikasi. Kunci aplikasi dan biometrik di HP ini sudah dihapus. Kalau bukan kamu yang pindah, segera ganti kata sandi.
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
            {p.target === 'app' && <p className="mt-3 fs-12 text-amber-700">Setelah diizinkan, HP ini akan keluar dan kunci aplikasinya dihapus.</p>}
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
          <li>• Kunci aplikasi: masuk pakai biometrik (Face ID, wajah, sidik jari) atau kata sandi akun. Boleh dinyalakan, boleh tidak.</li>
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

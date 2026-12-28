'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { App as CapacitorApp } from '@capacitor/app';
import { AlertTriangle, ArrowLeft, Eye, EyeOff, Loader2, MapPin, ShieldCheck, Smartphone, X } from 'lucide-react';
import { cloudflareApi, GagalJaringan, KUNCI_EVENT, MASUK_EVENT } from '@/lib/cloudflare-api';
import { auth } from '@/lib/cf-client';
import { onAuthStateChanged, type User } from '@/lib/cf-auth';
import { refreshAllData } from '@/lib/cf-firestore';
import { EntranceBackdrop, useBarDepan, useGelapDepan } from '@/components/app/AppEntrance';
import { appField, appInput, appPrimaryBtn } from '@/components/app/AppAuthLayout';
import { BerandaDepan } from '@/components/app/BerandaDepan';
import { t, useBahasa } from '@/lib/bahasaDepan';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';
import { IkonBio } from '@/components/app/IkonBio';
import {
  KUNCI_SETELAH_MS,
  bacaJedaMenit,
  buatRahasiaBio,
  type InfoBio,
  ambilRahasiaBio,
  catatGagalBio,
  wajibSandi,
  bacaKunci,
  bioTersedia,
  bukaPasskey,
  catatSalah,
  hapusKunciLokal,
  masihTerbuka,
  nolkanSalah,
  perbaruiTerbuka,
  simpanKunciLokal,
  tandaiBio,
  tandaiTerbuka,
  tempatKunci,
  type JenisBio,
} from '@/lib/kunciAplikasi';
import { PUSH_EVENT, kirimTokenTertunda } from '@/lib/nativePush';
import { cn } from '@/lib/utils';

type StatusKunci = { aktif: boolean; bio: boolean; terkunci: boolean; hp: string | null; nama?: string; label?: string; wajib?: boolean; adaPermintaan?: boolean };
const TAWAR_BIO_KEY = 'leosiqra_tawar_bio_v1';
type Permintaan = { id: string; pilihan: number[]; target: 'web' | 'app'; label: string | null; lokasi: string | null; createdAt: string };
const INFO_KEY = 'leosiqra_info_keamanan_v1';

const DI_PINTU = /^\/(masuk|mulai|auth)(\/|$)/;
const JEDA_CEK_MS = 5_000;
const JEDA_PINDAH_MS = 1_000;
const LAMA_PINDAH_MS = 20_000;

const tanpaLangganan = () => () => {};
export default function KunciAplikasi() {
  const aktif = useSyncExternalStore(tanpaLangganan, tempatKunci, () => null);
  if (!aktif) return null;
  return <Lapisan tempat={aktif} />;
}

function Lapisan({ tempat }: { tempat: 'asli' | 'pwa' }) {
  const pwa = tempat === 'pwa';
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<StatusKunci | null>(null);
  const [lanjutan] = useState(masihTerbuka);
  const [terkunci, setTerkunci] = useState(() => Boolean(bacaKunci()) && !lanjutan);
  const [pindah, setPindah] = useState<string | null>(null);
  const [permintaan, setPermintaan] = useState<Permintaan | null>(null);
  const [info, setInfo] = useState(false);
  const [sedangPindah, setSedangPindah] = useState(false);
  const [adaPermintaan, setAdaPermintaan] = useState(false);
  const pathname = usePathname();
  const userRef = useRef<User | null>(null);
  const baruMasuk = useRef(false);
  const latarSejak = useRef<number | null>(null);
  const awal = useRef(true);
  const adaCatatanAwal = useRef(Boolean(bacaKunci()) && !lanjutan);
  const [tawarBio, setTawarBio] = useState<InfoBio | null>(null);
  const tertunda = useRef<{ secret: string } | null>(null);

  const tanyaAkun = useCallback(
    () =>
      onAuthStateChanged(auth, (u) => {
        userRef.current = u;
        setUser((lama) => (lama && lama.uid === u?.uid ? lama : u));
        if (!u) setTerkunci(false);
        const k = bacaKunci();
        if (u && k && k.uid !== u.uid) {
          void hapusKunciLokal();
          setTerkunci(false);
        }
      }),
    [],
  );

  useEffect(() => {
    if (userRef.current && !DI_PINTU.test(pathname)) return;
    return tanyaAkun();
  }, [pathname, tanyaAkun]);

  useEffect(() => {
    let batal = () => {};
    const tanya = () => {
      batal();
      batal = tanyaAkun();
    };
    const masuk = () => {
      awal.current = false;
      baruMasuk.current = true;
      setPindah(null);
      setSedangPindah(false);
      tanya();
    };
    const cobaLagi = () => {
      if (!userRef.current && document.visibilityState === 'visible' && !DI_PINTU.test(window.location.pathname)) tanya();
    };
    window.addEventListener(MASUK_EVENT, masuk);
    window.addEventListener('online', cobaLagi);
    document.addEventListener('visibilitychange', cobaLagi);
    return () => {
      batal();
      window.removeEventListener(MASUK_EVENT, masuk);
      window.removeEventListener('online', cobaLagi);
      document.removeEventListener('visibilitychange', cobaLagi);
    };
  }, [tanyaAkun]);

  const kunciSekarang = useCallback(() => {
    setTerkunci(true);
    if (pwa) return;
    void cloudflareApi('/api/member/app-lock/lock', { method: 'POST' }).catch(() => undefined);
  }, [pwa]);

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
        if (!baruMasuk.current && !localStorage.getItem(INFO_KEY)) setInfo(true);
        if (!s.aktif) {
          if (bacaKunci()) await hapusKunciLokal();
          setTerkunci(false);
          return;
        }
        if (u) simpanKunciLokal({ uid: u.uid, nama: s.nama ?? u.displayName ?? '', label: s.label ?? '' });
        if (!s.bio && bacaKunci()?.bio) tandaiBio(false);
        if (s.terkunci || harusKunci) {
          if (harusKunci && !s.terkunci) kunciSekarang();
          else setTerkunci(true);
        }
      } catch (e) {
        if (e instanceof GagalJaringan && harusKunci && bacaKunci()) setTerkunci(true);
      }
    },
    [kunciSekarang, pwa],
  );

  useEffect(() => {
    if (!user) return;
    const harus = awal.current && adaCatatanAwal.current;
    awal.current = false;
    const id = setTimeout(() => void periksa(harus), 0);
    return () => clearTimeout(id);
  }, [user, periksa]);

  const uidTerbuka = user && status?.aktif && !terkunci ? user.uid : null;
  useEffect(() => {
    if (terkunci) tandaiTerbuka(null);
    else if (uidTerbuka) tandaiTerbuka(uidTerbuka);
  }, [terkunci, uidTerbuka]);
  useEffect(() => {
    let tampil = document.visibilityState === 'visible';
    const lihat = () => {
      const tadi = tampil;
      tampil = document.visibilityState === 'visible';
      if (!tampil) {
        if (tadi) perbaruiTerbuka();
      } else if (!masihTerbuka()) tandaiTerbuka(null);
      else perbaruiTerbuka();
    };
    const pergi = () => {
      if (tampil) perbaruiTerbuka();
    };
    document.addEventListener('visibilitychange', lihat);
    window.addEventListener('pagehide', pergi);
    return () => {
      document.removeEventListener('visibilitychange', lihat);
      window.removeEventListener('pagehide', pergi);
    };
  }, []);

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

  const kunciAktif = Boolean(status?.aktif);
  useEffect(() => {
    if (!user || !kunciAktif || terkunci) return;
    let terakhir = Date.now();
    let ping = Date.now();
    const sentuh = () => {
      terakhir = Date.now();
    };
    const opsi = { capture: true, passive: true } as const;
    const jenis = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
    jenis.forEach((j) => window.addEventListener(j, sentuh, opsi));
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - terakhir >= bacaJedaMenit() * 60_000) {
        kunciSekarang();
        return;
      }
      if (!pwa && terakhir > ping && now - ping >= 4 * 60_000) {
        ping = now;
        void cloudflareApi('/api/member/app-lock', { cache: 'no-store', tanpaSalinan: true }).catch(() => undefined);
      }
    }, 10_000);
    return () => {
      clearInterval(t);
      jenis.forEach((j) => window.removeEventListener(j, sentuh, opsi));
    };
  }, [user, kunciAktif, terkunci, kunciSekarang, pwa]);

  const cekPermintaan = useCallback(async () => {
    if (!auth.currentUser || document.visibilityState !== 'visible') return;
    try {
      const r = await cloudflareApi<{ items: Permintaan[] }>('/api/member/persetujuan', { cache: 'no-store', tanpaSalinan: true });
      setPermintaan((lama) => r.items[0] ?? (lama && r.items.some((x) => x.id === lama.id) ? lama : null));
    } catch {
    }
  }, []);
  useEffect(() => {
    if (pwa || !user || !status || terkunci || pindah) return;
    const segera = setTimeout(cekPermintaan, 0);
    const t = setInterval(cekPermintaan, sedangPindah ? JEDA_PINDAH_MS : JEDA_CEK_MS);
    document.addEventListener('visibilitychange', cekPermintaan);
    window.addEventListener(PUSH_EVENT, cekPermintaan);
    return () => {
      clearTimeout(segera);
      clearInterval(t);
      document.removeEventListener('visibilitychange', cekPermintaan);
      window.removeEventListener(PUSH_EVENT, cekPermintaan);
    };
  }, [pwa, user, status, terkunci, pindah, sedangPindah, cekPermintaan]);

  useEffect(() => {
    if (!sedangPindah) return;
    const t = setTimeout(() => setSedangPindah(false), LAMA_PINDAH_MS);
    return () => clearTimeout(t);
  }, [sedangPindah]);

  useEffect(() => {
    if (pwa || !user || !terkunci || pindah) return;
    let berhenti = false;
    const cek = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const s = await cloudflareApi<StatusKunci>('/api/member/app-lock', { cache: 'no-store', tanpaSalinan: true });
        if (!berhenti) setAdaPermintaan(Boolean(s.adaPermintaan));
      } catch {
      }
    };
    const segera = setTimeout(cek, 0);
    const t = setInterval(cek, JEDA_CEK_MS);
    document.addEventListener('visibilitychange', cek);
    window.addEventListener(PUSH_EVENT, cek);
    return () => {
      berhenti = true;
      clearTimeout(segera);
      clearInterval(t);
      document.removeEventListener('visibilitychange', cek);
      window.removeEventListener(PUSH_EVENT, cek);
      setAdaPermintaan(false);
    };
  }, [pwa, user, terkunci, pindah]);

  const lokal = bacaKunci();
  const nama = status?.nama || lokal?.nama || user?.displayName || '';
  const label = status?.label || lokal?.label || '';

  return (
    <>
      {terkunci && (user || lokal) && (
        <LayarKunci
          pwa={pwa}
          adaPermintaan={adaPermintaan}
          nama={nama}
          label={label}
          bioAktif={Boolean(status?.bio ?? lokal?.bio)}
          onTerbuka={(t, cara) => {
            tertunda.current = t ?? null;
            setTerkunci(false);
            tandaiTerbuka(bacaKunci()?.uid ?? null);
            if (cara === 'sandi' && !pwa && !status?.bio && !localStorage.getItem(TAWAR_BIO_KEY)) {
              void bioTersedia().then((x) => x.ada && setTawarBio(x));
            }
            if (!t) {
              kirimTokenTertunda();
              void refreshAllData().catch(() => undefined);
            }
          }}
        />
      )}
      {pindah && <Dikeluarkan pesan={pindah} />}
      {!terkunci && !pindah && tawarBio && (
        <TawarBio
          info={tawarBio}
          onSelesai={(nyala) => {
            localStorage.setItem(TAWAR_BIO_KEY, '1');
            setTawarBio(null);
            if (nyala) setStatus((x) => (x ? { ...x, bio: true } : x));
          }}
        />
      )}
      {!terkunci && !pindah && permintaan && <SheetPermintaan key={permintaan.id} p={permintaan} onPindah={() => setSedangPindah(true)} onSelesai={() => setPermintaan(null)} />}
      {!terkunci && !pindah && !permintaan && !tawarBio && info && (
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
  adaPermintaan,
  nama,
  label,
  bioAktif,
  onTerbuka,
}: {
  pwa: boolean;
  adaPermintaan: boolean;
  nama: string;
  label: string;
  bioAktif: boolean;
  onTerbuka: (tertunda?: { secret: string }, cara?: 'sandi' | 'bio') => void;
}) {
  const b = useBahasa();
  const [tahap, setTahap] = useState<'awal' | 'sandi'>('awal');
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState('');
  const [jenisBioAsli, setJenisBio] = useState<JenisBio | null>(null);
  const [harusSandi, setHarusSandi] = useState(wajibSandi);
  const jenisBio = harusSandi ? null : jenisBioAsli;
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

  const pakaiBio = async (): Promise<boolean> => {
    setPesan('');
    if (pwa) {
      if (await bukaPasskey()) {
        nolkanSalah();
        onTerbuka();
        return true;
      }
      catatGagalBio(false);
      if (wajibSandi()) paksaSandi();
      return false;
    }
    const hasil = await ambilRahasiaBio();
    if (hasil === 'gagal') {
      paksaSandi();
      return false;
    }
    if (hasil === 'batal') return false;
    const secret = hasil.rahasia;
    setSibuk(true);
    try {
      await cloudflareApi('/api/member/app-lock/unlock', { method: 'POST', json: { secret } });
      onTerbuka();
      return true;
    } catch (e) {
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

  const paksaSandi = () => {
    setHarusSandi(true);
    setTahap('sandi');
    setPesan(t(b, 'masukkanSandi'));
  };

  const masuk = async () => {
    if (harusSandi) {
      setTahap('sandi');
      setPesan(t(b, 'masukkanSandi'));
      return;
    }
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
      } else {
        await cloudflareApi('/api/member/app-lock/unlock', { method: 'POST', json: { password: sandi } });
      }
      nolkanSalah();
      setSandi('');
      onTerbuka(undefined, 'sandi');
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (err instanceof GagalJaringan) {
        setPesan(jenisBio ? t(b, 'sandiButuhNetBio', { bio: bioNama }) : t(b, 'sandiButuhNet'));
      } else if (pwa && status === 401) {
        if (catatSalah() <= 0) {
          setPesan(t(b, 'dikeluarkan5x'));
          await keluarLalu('/masuk');
          return;
        }
        salah(t(b, 'sandiSalah'));
      } else {
        salah(status === 401 ? t(b, 'sandiSalah') : err instanceof Error ? err.message : 'Gagal.');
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
      {adaPermintaan && (
        <p role="status" className="mt-3 flex max-w-sm items-start gap-2 rounded-2xl bg-white px-4 py-3 text-left fs-13 font-semibold leading-snug text-[#1E3A8A] shadow-sm ring-1 ring-blue-100 dark:bg-white/10 dark:text-blue-100 dark:ring-white/10">
          <Smartphone size={18} className="shrink-0" /> {t(b, 'adaPermintaan')}
        </p>
      )}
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
                  <TeksBebas isi={pesan} />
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
                <TeksBebas isi={pesan} />
              </p>
            )}

            <div className="mt-auto flex items-center gap-3 pt-10">
              <button type="submit" disabled={!sandi || sibuk} className={cn(appPrimaryBtn, 'flex-1')}>
                {sibuk ? <Loader2 size={20} className="animate-spin" /> : t(b, 'masuk')}
              </button>
              {jenisBio && (
                <button
                  type="button"
                  onClick={() => void pakaiBio().then((ok) => ok || wajibSandi() || setPesan(t(b, 'bioGagal', { bio: bioNama })))}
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
  const { tr, trBebas } = useTeks(true);
  return (
    <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/60 sm:items-center" role="alertdialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-t-3xl bg-white p-6 pb-[calc(env(safe-area-inset-bottom)+24px)] sm:rounded-3xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <AlertTriangle size={24} />
        </div>
        <h2 className="mt-4 fs-18 font-extrabold text-slate-900">{tr('Kamu keluar dari HP ini')}</h2>
        <p className="mt-1.5 fs-14 leading-relaxed text-slate-600">{trBebas(pesan)}</p>
        <p className="mt-2 fs-13 leading-relaxed text-slate-500">
          {tr('Satu akun hanya aktif di satu HP aplikasi. Kunci aplikasi dan biometrik di HP ini sudah dihapus. Kalau bukan kamu yang pindah, segera ganti kata sandi.')}
        </p>
        <button
          type="button"
          onClick={() => window.location.replace('/masuk')}
          className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-indigo-600 fs-15 font-bold text-white"
        >
          {tr('Masuk lagi')}
        </button>
      </div>
    </div>
  );
}

const jam = (iso: string) =>
  new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(iso));

function SheetPermintaan({ p, onSelesai, onPindah }: { p: Permintaan; onSelesai: () => void; onPindah: () => void }) {
  const { tr, trBebas } = useTeks(true);
  const [sibuk, setSibuk] = useState(false);
  const [hasil, setHasil] = useState<{ ok: boolean; teks: string } | null>(null);

  const jawab = async (setuju: boolean, angka?: number) => {
    setSibuk(true);
    try {
      const r = await cloudflareApi<{ status: string; error?: string }>(`/api/member/persetujuan/${p.id}`, {
        method: 'POST',
        json: { setuju, angka },
      });
      if (r.status === 'disetujui' && p.target === 'app') onPindah();
      setHasil(
        r.status === 'disetujui'
          ? { ok: true, teks: p.target === 'app' ? tr('Diizinkan. Akunmu pindah ke HP baru, HP ini akan keluar.') : tr('Diizinkan. Perangkat itu sekarang bisa masuk.') }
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
            <p className={cn('fs-16 font-bold', hasil.ok ? 'text-emerald-700' : 'text-slate-800')}>{trBebas(hasil.teks)}</p>
            {!hasil.ok && (
              <p className="mt-1.5 fs-13 text-slate-500">{tr('Bukan kamu yang mencoba masuk? Sebaiknya ganti kata sandi di Keamanan akun.')}</p>
            )}
            <button type="button" onClick={onSelesai} className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-slate-900 fs-15 font-bold text-white">
              {tr('Tutup')}
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onSelesai} aria-label={tr('Nanti')} className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400">
              <X size={18} />
            </button>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Smartphone size={24} />
            </div>
            <h2 className="mt-4 fs-18 font-extrabold text-slate-900">
              {p.target === 'app' ? tr('Ada yang mau memakai akunmu di HP lain') : tr('Ada yang mau masuk ke akunmu')}
            </h2>
            <div className="mt-3 space-y-1 rounded-2xl bg-slate-50 px-4 py-3 fs-13 text-slate-600">
              <p className="font-semibold text-slate-800">{p.label || tr('Perangkat tidak dikenal')}</p>
              <p className="flex items-center gap-1.5">
                <MapPin size={13} /> {p.lokasi || tr('Lokasi tidak diketahui')} · {tr('jam {a}', { a: jam(p.createdAt) })}
              </p>
            </div>
            <p className="mt-4 fs-14 font-semibold text-slate-700">{tr('Kalau itu kamu, pilih angka yang tampil di layar perangkat tersebut:')}</p>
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
            {p.target === 'app' && <p className="mt-3 fs-12 text-amber-700">{tr('Setelah diizinkan, HP ini akan keluar dan kunci aplikasinya dihapus.')}</p>}
            <button
              type="button"
              disabled={sibuk}
              onClick={() => jawab(false)}
              className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl bg-rose-50 fs-15 font-bold text-rose-700 disabled:opacity-50"
            >
              {sibuk ? <Loader2 size={18} className="animate-spin" /> : tr('Bukan saya, tolak')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function TawarBio({ info, onSelesai }: { info: InfoBio; onSelesai: (nyala: boolean) => void }) {
  const b = useBahasa();
  const { tr, trBebas } = useTeks(true);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState('');
  const nama = t(b, `bio.${info.jenis}`);
  const nyalakan = async () => {
    setSibuk(true);
    setPesan('');
    try {
      const rahasia = await buatRahasiaBio(auth.currentUser?.uid ?? '', info);
      await cloudflareApi('/api/member/app-lock/bio', { method: 'POST', json: { secret: rahasia } });
      tandaiBio(true);
      onSelesai(true);
    } catch (e) {
      const batal = e instanceof Error && /NotAllowed|cancel/i.test(`${e.name} ${e.message}`);
      setPesan(batal ? 'Dibatalkan.' : e instanceof Error && e.message ? e.message : 'Biometrik belum bisa dinyalakan.');
    } finally {
      setSibuk(false);
    }
  };
  return (
    <div className="fixed inset-0 z-[9985] flex items-end justify-center bg-slate-900/50 sm:items-center" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-t-3xl bg-white p-6 pb-[calc(env(safe-area-inset-bottom)+24px)] sm:rounded-3xl" style={{ colorScheme: 'light' }}>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1E3A8A]">
          <IkonBio jenis={info.jenis} size={24} />
        </div>
        <h2 className="mt-4 fs-18 font-extrabold text-slate-900">{tr('Masuk lebih cepat pakai {a}?', { a: nama })}</h2>
        <p className="mt-1.5 fs-14 leading-relaxed text-slate-600">
          {tr(
            'Tidak perlu mengetik kata sandi tiap membuka Leosiqra. {a} juga tetap bisa dipakai saat tidak ada internet, jadi kamu tetap bisa mencatat. Bisa dimatikan kapan saja di Keamanan akun.',
            { a: nama[0].toUpperCase() + nama.slice(1) },
          )}
        </p>
        {pesan && <p className="mt-2 fs-13 font-semibold text-rose-600">{trBebas(pesan)}</p>}
        <button type="button" onClick={nyalakan} disabled={sibuk} className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-[#1E3A8A] fs-15 font-bold text-white disabled:opacity-50">
          {sibuk ? <Loader2 size={18} className="animate-spin" /> : tr('Nyalakan {a}', { a: nama })}
        </button>
        <button type="button" onClick={() => onSelesai(false)} className="mt-2 w-full py-2.5 fs-14 font-bold text-slate-500">
          {tr('Nanti saja')}
        </button>
      </div>
    </div>
  );
}

function InfoSekali({ onTutup }: { onTutup: () => void }) {
  const { tr } = useTeks(true);
  return (
    <div className="fixed inset-0 z-[9980] flex items-end justify-center bg-slate-900/50 sm:items-center" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-t-3xl bg-white p-6 pb-[calc(env(safe-area-inset-bottom)+24px)] sm:rounded-3xl" style={{ colorScheme: 'light' }}>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <ShieldCheck size={24} />
        </div>
        <h2 className="mt-4 fs-18 font-extrabold text-slate-900">{tr('Keamanan baru di Leosiqra')}</h2>
        <ul className="mt-2 space-y-1.5 fs-14 leading-relaxed text-slate-600">
          <li>• {tr('Akunmu tetap tersimpan di HP ini seperti aplikasi bank. Leosiqra terkunci saat ditutup atau lama tidak dipakai; masuk lagi cukup pakai biometrik (Face ID, wajah, sidik jari) atau kata sandi akun.')}</li>
          <li>• {tr('Akunmu aktif di satu HP aplikasi saja. Masuk dari website atau HP lain perlu persetujuan dari HP ini.')}</li>
        </ul>
        <a
          href="/app/keamanan"
          onClick={onTutup}
          className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-indigo-600 fs-15 font-bold text-white"
        >
          {tr('Atur di Keamanan akun')}
        </a>
        <button type="button" onClick={onTutup} className="mt-2 w-full py-2.5 fs-14 font-bold text-slate-500">
          {tr('Nanti saja')}
        </button>
      </div>
    </div>
  );
}

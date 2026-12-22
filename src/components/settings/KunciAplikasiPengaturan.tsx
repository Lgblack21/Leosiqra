'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Eye, EyeOff, Loader2, LockKeyhole, Smartphone, Timer, X } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { auth } from '@/lib/cf-client';
import { IkonBio } from '@/components/app/IkonBio';
import {
  PILIHAN_JEDA_MENIT,
  bacaJedaMenit,
  bacaKunci,
  simpanJedaMenit,
  bioTersedia,
  buatPasskey,
  buatRahasiaBio,
  hapusKunciLokal,
  hapusRahasiaBio,
  namaBio,
  simpanKunciLokal,
  tandaiBio,
  tempatKunci,
  type InfoBio,
} from '@/lib/kunciAplikasi';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Keamanan akun › "Kunci aplikasi": APK/iOS (ditegakkan server) dan PWA terpasang di iPhone
// (kunci di perangkat, Face ID lewat passkey). Tanpa PIN: dibuka dengan biometrik atau kata sandi akun.
// Semua opsional — kecuali aturan 1 HP per akun yang memang berlaku untuk semua akun aplikasi.
type Status = {
  aktif: boolean;
  bio: boolean;
  hp: string | null;
  nama: string;
  label: string;
  punyaSandi: boolean;
  wajib?: boolean;
};

const tanpaLangganan = () => () => {};

export function KunciAplikasiPengaturan() {
  const tempat = useSyncExternalStore(tanpaLangganan, tempatKunci, () => null);
  if (!tempat) return null;
  return <Isi pwa={tempat === 'pwa'} />;
}

function Isi({ pwa }: { pwa: boolean }) {
  const { tr, trBebas } = useTeks();
  const [status, setStatus] = useState<Status | null>(null);
  const [galat, setGalat] = useState('');
  const [bio, setBio] = useState<InfoBio>({ ada: false, jenis: 'jari', kuat: true });
  const [tanya, setTanya] = useState<'nyalakan' | 'matikan' | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [jeda, setJeda] = useState(bacaJedaMenit);

  useEffect(() => {
    void bioTersedia().then(setBio);
    if (pwa) {
      cloudflareApi<{ nama: string; label: string; punyaSandi: boolean }>('/api/member/kunci-web', {
        cache: 'no-store',
        tanpaSalinan: true,
      })
        .then((r) => {
          const k = bacaKunci();
          setStatus({ ...r, aktif: Boolean(k), bio: Boolean(k?.passkey), hp: null });
        })
        .catch((e) => setGalat(e instanceof Error ? e.message : 'Tidak bisa memuat kunci aplikasi.'));
      return;
    }
    cloudflareApi<Status>('/api/member/app-lock', { cache: 'no-store', tanpaSalinan: true })
      .then(setStatus)
      .catch((e) => setGalat(e instanceof Error ? e.message : 'Tidak bisa memuat kunci aplikasi.'));
  }, [pwa]);

  const uid = () => auth.currentUser?.uid ?? '';

  /** Kata sandi benar → nyalakan / matikan kunci. Mengembalikan pesan galat atau ''. */
  const konfirmasi = async (password: string): Promise<string> => {
    if (!status || !tanya) return '';
    try {
      if (pwa) {
        await cloudflareApi('/api/member/kunci-web', { method: 'POST', json: { password } });
        if (tanya === 'nyalakan') simpanKunciLokal({ uid: uid(), nama: status.nama, label: status.label });
        else await hapusKunciLokal();
        setStatus({ ...status, aktif: tanya === 'nyalakan', bio: false });
      } else {
        const s = await cloudflareApi<Status>('/api/member/app-lock/aktif', {
          method: tanya === 'nyalakan' ? 'POST' : 'DELETE',
          json: { password },
        });
        if (s.aktif) simpanKunciLokal({ uid: uid(), nama: s.nama, label: s.label });
        else await hapusKunciLokal();
        setStatus(s);
      }
      setTanya(null);
      return '';
    } catch (e) {
      return e instanceof Error ? e.message : 'Gagal.';
    }
  };

  const ubahBio = async () => {
    if (!status) return;
    setSibuk(true);
    setGalat('');
    try {
      if (pwa) {
        if (status.bio) await hapusRahasiaBio();
        else await buatPasskey({ uid: uid(), email: auth.currentUser?.email ?? '' });
        setStatus({ ...status, bio: Boolean(bacaKunci()?.passkey) });
        return;
      }
      if (status.bio) {
        const s = await cloudflareApi<Status>('/api/member/app-lock/bio', { method: 'DELETE' });
        await hapusRahasiaBio();
        tandaiBio(false);
        setStatus(s);
      } else {
        const rahasia = await buatRahasiaBio(uid(), bio);
        const s = await cloudflareApi<Status>('/api/member/app-lock/bio', {
          method: 'POST',
          json: { secret: rahasia },
        });
        tandaiBio(true);
        setStatus(s);
      }
    } catch (e) {
      const batal = e instanceof Error && /NotAllowed|cancel/i.test(`${e.name} ${e.message}`);
      setGalat(
        batal ? 'Dibatalkan.' : e instanceof Error && e.message ? e.message : 'Biometrik belum bisa dinyalakan.',
      );
    } finally {
      setSibuk(false);
    }
  };

  const nama = trBebas(namaBio(bio.jenis));

  return (
    <div className="space-y-2">
      <p className="px-1 pb-1 pt-1 fs-14 text-slate-500">{tr('Kunci aplikasi')}</p>
      <div className="divide-y divide-slate-200/60 overflow-hidden rounded-[22px] bg-slate-50">
        {pwa ? (
          <div className="flex items-start gap-4 px-5 py-4">
            <Smartphone size={20} className="mt-0.5 shrink-0 text-slate-500" strokeWidth={1.8} />
            <p className="min-w-0 flex-1 fs-13 leading-relaxed text-slate-500">
              {tr(
                'Berlaku untuk Leosiqra yang terpasang di layar utama HP ini. Biometrik jalan tanpa internet; kata sandi dicek ke server.',
              )}
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-4 px-5 py-4">
            <Smartphone size={20} className="mt-0.5 shrink-0 text-slate-500" strokeWidth={1.8} />
            <div className="min-w-0 flex-1">
              <p className="fs-16 font-medium text-slate-900">{tr('HP utama akun ini')}</p>
              <p className="fs-13 leading-relaxed text-slate-500">
                {status?.hp ? `${status.hp}. ` : ''}
                {tr(
                  'Akunmu aktif di satu HP aplikasi saja. Masuk dari website atau HP lain perlu persetujuan dari HP ini, atau kode email kalau HP ini tidak ada.',
                )}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 px-5 py-4">
          <LockKeyhole size={20} className="shrink-0 text-slate-500" strokeWidth={1.8} />
          <div className="min-w-0 flex-1">
            <p className="fs-16 font-medium text-slate-900">{tr('Kunci aplikasi')}</p>
            <p className="fs-13 text-slate-500">
              {!status
                ? tr('Memuat…')
                : !status.punyaSandi
                  ? status.wajib
                    ? tr(
                        'Akunmu masuk dengan Google. Buat kata sandi di bawah; sesudah itu kunci aplikasi langsung aktif.',
                      )
                    : tr('Akunmu masuk dengan Google. Buat kata sandi dulu di bawah, baru kunci bisa dinyalakan.')
                  : status.wajib && status.aktif
                    ? tr(
                        'Selalu aktif di aplikasi. Akunmu tetap tersimpan di HP ini; tiap dibuka cukup biometrik atau kata sandi.',
                      )
                    : status.aktif
                      ? tr('Aktif. Akunmu tetap tersimpan di HP ini; tiap dibuka cukup biometrik atau kata sandi.')
                      : tr('Mati. Nyalakan supaya HP yang dipinjam orang tidak bisa membuka keuanganmu.')}
            </p>
          </div>
          {status && !status.wajib && (
            <Saklar
              on={status.aktif}
              disabled={sibuk || (!status.punyaSandi && !status.aktif)}
              label={tr('Kunci aplikasi')}
              onClick={() => setTanya(status.aktif ? 'matikan' : 'nyalakan')}
            />
          )}
        </div>

        {status?.aktif && (
          <div className="px-5 py-4">
            <div className="flex items-start gap-4">
              <Timer size={20} className="mt-0.5 shrink-0 text-slate-500" strokeWidth={1.8} />
              <div className="min-w-0 flex-1">
                <p className="fs-16 font-medium text-slate-900">{tr('Kunci otomatis')}</p>
                <p className="fs-13 leading-relaxed text-slate-500">
                  {tr(
                    'Terkunci saat aplikasi ditutup, ditinggal ke aplikasi lain lebih dari 1 menit, atau layar tidak disentuh selama:',
                  )}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2 pl-9">
              {PILIHAN_JEDA_MENIT.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={jeda === m}
                  onClick={() => {
                    simpanJedaMenit(m);
                    setJeda(m);
                  }}
                  className={cn(
                    'h-10 rounded-xl fs-14 font-semibold',
                    jeda === m ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200',
                  )}
                >
                  {tr('{n} mnt', { n: m })}
                </button>
              ))}
            </div>
          </div>
        )}

        {bio.ada && (
          <div className="flex items-center gap-4 px-5 py-4">
            <IkonBio jenis={bio.jenis} size={20} className="shrink-0 text-slate-500" />
            <div className="min-w-0 flex-1">
              <p className="fs-16 font-medium text-slate-900">{tr('Biometrik')}</p>
              <p className="fs-13 text-slate-500">
                {status?.aktif
                  ? tr('Masuk pakai {x}. Kata sandi tetap bisa dipakai.', { x: nama })
                  : tr('Pakai {x}. Nyalakan kunci aplikasi dulu.', { x: nama })}
              </p>
            </div>
            {status && (
              <Saklar on={status.bio} disabled={sibuk || !status.aktif} label={tr('Biometrik')} onClick={ubahBio} />
            )}
          </div>
        )}
      </div>
      {galat && <p className="px-1 fs-13 font-semibold text-rose-600">{trBebas(galat)}</p>}

      {tanya &&
        createPortal(
          <TanyaSandi
            judul={tr(tanya === 'nyalakan' ? 'Nyalakan kunci aplikasi' : 'Matikan kunci aplikasi')}
            onBatal={() => setTanya(null)}
            onKirim={konfirmasi}
          />,
          document.body,
        )}
    </div>
  );
}

function TanyaSandi({
  judul,
  onBatal,
  onKirim,
}: {
  judul: string;
  onBatal: () => void;
  onKirim: (sandi: string) => Promise<string>;
}) {
  const { tr, trBebas } = useTeks();
  const [sandi, setSandi] = useState('');
  const [lihat, setLihat] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState('');
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/50"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!sandi) return;
          setSibuk(true);
          setPesan(await onKirim(sandi));
          setSibuk(false);
        }}
        className="relative w-full max-w-md rounded-t-3xl bg-white px-6 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-6"
        style={{ colorScheme: 'light' }}
      >
        <button
          type="button"
          onClick={onBatal}
          aria-label={tr('Batal')}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400"
        >
          <X size={18} />
        </button>
        <p className="fs-16 font-bold text-slate-900">{judul}</p>
        <p className="mt-1 fs-13 text-slate-500">
          {tr('Masukkan kata sandi akun Leosiqra untuk memastikan ini kamu.')}
        </p>
        <div className="mt-4 flex items-center rounded-2xl border border-slate-200 pr-2 focus-within:border-indigo-400">
          <input
            type={lihat ? 'text' : 'password'}
            value={sandi}
            onChange={(e) => setSandi(e.target.value)}
            autoComplete="current-password"
            autoFocus
            placeholder={tr('Kata sandi')}
            className="min-w-0 flex-1 rounded-2xl bg-transparent px-4 py-3 fs-15 text-slate-900 outline-none"
          />
          <button
            type="button"
            onClick={() => setLihat((v) => !v)}
            aria-label={lihat ? tr('Sembunyikan kata sandi') : tr('Tampilkan kata sandi')}
            className="p-2 text-slate-400"
          >
            {lihat ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
        {pesan && <p className="mt-2 fs-13 font-semibold text-rose-600">{trBebas(pesan)}</p>}
        <button
          type="submit"
          disabled={!sandi || sibuk}
          className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl bg-indigo-600 fs-15 font-bold text-white disabled:bg-slate-300"
        >
          {sibuk ? <Loader2 size={18} className="animate-spin" /> : tr('Lanjut')}
        </button>
      </form>
    </div>
  );
}

function Saklar({
  on,
  onClick,
  label,
  disabled,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={on}
      className={cn(
        'relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60',
        on ? 'bg-emerald-500' : 'bg-slate-300',
      )}
    >
      <span
        className={cn(
          'absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
          on ? 'right-1' : 'left-1',
        )}
      />
    </button>
  );
}

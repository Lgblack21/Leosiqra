'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Fingerprint, KeyRound, Loader2, ScanFace, Smartphone, X } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { auth } from '@/lib/cf-client';
import { PinPad } from '@/components/app/PinPad';
import {
  asliAplikasi,
  bioTersedia,
  buatRahasiaBio,
  hapusKunciLokal,
  hapusRahasiaBio,
  simpanPinLokal,
  tandaiBio,
} from '@/lib/kunciAplikasi';
import { cn } from '@/lib/utils';

// Keamanan akun › bagian "Kunci aplikasi" (APK/iOS saja). Semua opsional — tidak ada yang dipaksa,
// kecuali aturan 1 HP per akun yang memang berlaku untuk semua akun aplikasi.
type Status = { pin: boolean; bio: boolean; terkunci: boolean; hp: string | null };
type Langkah =
  | { jenis: 'pasang'; pinPertama?: string }
  | { jenis: 'ganti'; lama?: string; pinPertama?: string }
  | { jenis: 'matikan' };

const tanpaLangganan = () => () => {};

export function KunciAplikasiPengaturan() {
  const asli = useSyncExternalStore(tanpaLangganan, asliAplikasi, () => false);
  if (!asli) return null;
  return <Isi />;
}

function Isi() {
  const [status, setStatus] = useState<Status | null>(null);
  const [galat, setGalat] = useState('');
  const [bio, setBio] = useState<{ ada: boolean; jenis: 'jari' | 'wajah' }>({ ada: false, jenis: 'jari' });
  const [langkah, setLangkah] = useState<Langkah | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [pesanPin, setPesanPin] = useState('');

  useEffect(() => {
    cloudflareApi<Status>('/api/member/app-lock', { cache: 'no-store', tanpaSalinan: true })
      .then(setStatus)
      .catch((e) => setGalat(e instanceof Error ? e.message : 'Tidak bisa memuat kunci aplikasi.'));
    void bioTersedia().then(setBio);
  }, []);

  const pemilik = () => {
    const u = auth.currentUser;
    return { uid: u?.uid ?? '', nama: u?.displayName ?? '', email: u?.email ?? '' };
  };

  const isiPin = async (pin: string): Promise<boolean> => {
    if (!langkah) return false;
    setPesanPin('');
    if (langkah.jenis === 'matikan') {
      try {
        setSibuk(true);
        const s = await cloudflareApi<Status>('/api/member/app-lock/pin', { method: 'DELETE', json: { pin } });
        await hapusKunciLokal();
        setStatus((p) => (p ? { ...p, ...s } : s));
        setLangkah(null);
        return true;
      } catch (e) {
        setPesanPin(e instanceof Error ? e.message : 'PIN salah.');
        return false;
      } finally {
        setSibuk(false);
      }
    }
    if (langkah.jenis === 'ganti' && !langkah.lama) {
      setLangkah({ ...langkah, lama: pin });
      return true;
    }
    if (!langkah.pinPertama) {
      setLangkah({ ...langkah, pinPertama: pin });
      return true;
    }
    if (pin !== langkah.pinPertama) {
      setPesanPin('PIN tidak sama. Ulangi dari awal.');
      setLangkah({ ...langkah, pinPertama: undefined });
      return false;
    }
    try {
      setSibuk(true);
      const s = await cloudflareApi<Status>('/api/member/app-lock/pin', {
        method: 'POST',
        json: { pin, currentPin: langkah.jenis === 'ganti' ? langkah.lama : undefined },
      });
      await simpanPinLokal(pemilik(), pin);
      setStatus((p) => (p ? { ...p, ...s } : s));
      setLangkah(null);
      return true;
    } catch (e) {
      setPesanPin(e instanceof Error ? e.message : 'Gagal menyimpan PIN.');
      setLangkah(langkah.jenis === 'ganti' ? { jenis: 'ganti' } : { jenis: 'pasang' });
      return false;
    } finally {
      setSibuk(false);
    }
  };

  const ubahBio = async () => {
    if (!status) return;
    setSibuk(true);
    setGalat('');
    try {
      if (status.bio) {
        const s = await cloudflareApi<Status>('/api/member/app-lock/bio', { method: 'DELETE' });
        await hapusRahasiaBio();
        tandaiBio(false);
        setStatus((p) => (p ? { ...p, ...s } : s));
      } else {
        const rahasia = await buatRahasiaBio(pemilik().uid);
        const s = await cloudflareApi<Status>('/api/member/app-lock/bio', { method: 'POST', json: { secret: rahasia } });
        tandaiBio(true);
        setStatus((p) => (p ? { ...p, ...s } : s));
      }
    } catch (e) {
      setGalat(e instanceof Error && e.message ? e.message : 'Sidik jari / Face ID belum bisa dinyalakan.');
    } finally {
      setSibuk(false);
    }
  };

  const judulPin = !langkah
    ? ''
    : langkah.jenis === 'matikan'
      ? 'Masukkan PIN untuk mematikan kunci'
      : langkah.jenis === 'ganti' && !langkah.lama
        ? 'Masukkan PIN lama'
        : langkah.pinPertama
          ? 'Ulangi PIN baru'
          : 'Buat PIN 6 angka';
  const BioIcon = bio.jenis === 'wajah' ? ScanFace : Fingerprint;
  const namaBio = bio.jenis === 'wajah' ? 'Face ID' : 'Sidik jari';

  return (
    <div className="space-y-2">
      <p className="px-1 pb-1 pt-1 fs-14 text-slate-500">Kunci aplikasi</p>
      <div className="divide-y divide-slate-200/60 overflow-hidden rounded-[22px] bg-slate-50">
        <div className="flex items-start gap-4 px-5 py-4">
          <Smartphone size={20} className="mt-0.5 shrink-0 text-slate-500" strokeWidth={1.8} />
          <div className="min-w-0 flex-1">
            <p className="fs-16 font-medium text-slate-900">HP utama akun ini</p>
            <p className="fs-13 leading-relaxed text-slate-500">
              {status?.hp ? `${status.hp}. ` : ''}Akunmu aktif di satu HP aplikasi saja. Masuk dari website atau HP lain perlu persetujuan dari HP ini, atau kode email kalau HP ini tidak ada.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 px-5 py-4">
          <KeyRound size={20} className="shrink-0 text-slate-500" strokeWidth={1.8} />
          <div className="min-w-0 flex-1">
            <p className="fs-16 font-medium text-slate-900">PIN aplikasi</p>
            <p className="fs-13 text-slate-500">
              {status?.pin ? 'Aktif. PIN diminta tiap Leosiqra dibuka.' : 'Mati. Nyalakan supaya HP yang dipinjam orang tidak bisa membuka keuanganmu.'}
            </p>
          </div>
          {status && (
            <Saklar on={status.pin} disabled={sibuk} label="PIN aplikasi" onClick={() => setLangkah(status.pin ? { jenis: 'matikan' } : { jenis: 'pasang' })} />
          )}
        </div>
        {status?.pin && (
          <button type="button" onClick={() => setLangkah({ jenis: 'ganti' })} className="w-full px-5 py-3.5 text-left fs-15 font-medium text-indigo-700">
            Ganti PIN
          </button>
        )}

        {bio.ada && (
          <div className="flex items-center gap-4 px-5 py-4">
            <BioIcon size={20} className="shrink-0 text-slate-500" strokeWidth={1.8} />
            <div className="min-w-0 flex-1">
              <p className="fs-16 font-medium text-slate-900">{namaBio}</p>
              <p className="fs-13 text-slate-500">{status?.pin ? `Buka Leosiqra pakai ${namaBio.toLowerCase()}, PIN tetap bisa dipakai.` : 'Nyalakan PIN dulu.'}</p>
            </div>
            {status && <Saklar on={status.bio} disabled={sibuk || !status.pin} label={namaBio} onClick={ubahBio} />}
          </div>
        )}
      </div>
      {galat && <p className="px-1 fs-13 font-semibold text-rose-600">{galat}</p>}

      {langkah && (
        <div className="fixed inset-0 z-[9970] flex items-end justify-center bg-slate-900/50" role="dialog" aria-modal="true">
          <div className="relative w-full max-w-md rounded-t-3xl bg-white px-6 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-6" style={{ colorScheme: 'light' }}>
            <button
              type="button"
              onClick={() => {
                setLangkah(null);
                setPesanPin('');
              }}
              aria-label="Batal"
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400"
            >
              <X size={18} />
            </button>
            <p className="mb-6 text-center fs-16 font-bold text-slate-900">{judulPin}</p>
            <PinPad onSelesai={isiPin} sibuk={sibuk} />
            {pesanPin && <p className="mt-3 text-center fs-13 font-semibold text-rose-600">{pesanPin}</p>}
            {sibuk && <Loader2 size={18} className="mx-auto mt-3 animate-spin text-slate-400" />}
            {langkah.jenis === 'pasang' && (
              <p className="mt-4 text-center fs-12 text-slate-400">Hindari tanggal lahir, angka kembar, atau angka berurutan.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Saklar({ on, onClick, label, disabled }: { on: boolean; onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={on}
      className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60', on ? 'bg-emerald-500' : 'bg-slate-300')}
    >
      <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all', on ? 'right-1' : 'left-1')} />
    </button>
  );
}

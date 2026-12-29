'use client';

import { type FormEvent, type ReactNode, useCallback, useEffect, useState } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { clearApiCache, cloudflareApi } from '@/lib/cloudflare-api';
import { PIN_ADMIN_EVENT, pasangTiketPin } from '@/lib/pinAdmin';
import { IsianAngka } from './IsianAngka';

type Info = { ada: boolean; email: string };
const TOMBOL = 'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold disabled:opacity-50';
const GELAP = `${TOMBOL} bg-slate-900 text-white hover:bg-slate-800`;
const TERANG = `${TOMBOL} border border-slate-200 bg-white text-slate-600 hover:bg-slate-50`;

export function PintuPin({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [pernah, setPernah] = useState(false);
  const [terbuka, setTerbuka] = useState(false);
  const [terkirim, setTerkirim] = useState(false);
  const [kode, setKode] = useState('');
  const [pin, setPin] = useState('');
  const [ulang, setUlang] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');

  const muat = useCallback(async () => {
    setGalat('');
    try {
      setInfo(await cloudflareApi<Info>('/api/admin/pin', { cache: 'no-store' }));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Gagal memuat. Coba lagi.');
    }
  }, []);

  useEffect(() => {
    const kunci = () => {
      pasangTiketPin(null);
      clearApiCache();
      setTerbuka(false);
      muat();
    };
    muat();
    window.addEventListener(PIN_ADMIN_EVENT, kunci);
    return () => {
      window.removeEventListener(PIN_ADMIN_EVENT, kunci);
      pasangTiketPin(null);
      clearApiCache();
    };
  }, [muat]);

  const kirim = async (isi: Record<string, string>) => {
    setSibuk(true);
    setGalat('');
    try {
      return await cloudflareApi<{ tiket?: string }>('/api/admin/pin', { method: 'POST', json: isi });
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Gagal. Coba lagi.');
      return null;
    } finally {
      setSibuk(false);
    }
  };
  const mintaKode = async () => {
    if (await kirim({ aksi: 'kode' })) setTerkirim(true);
  };
  const masuk = async (e: FormEvent) => {
    e.preventDefault();
    const hasil = await kirim(info?.ada ? { aksi: 'masuk', pin } : { aksi: 'simpan', kode, pin });
    if (!hasil?.tiket) {
      if (info?.ada) setPin('');
      return;
    }
    pasangTiketPin(hasil.tiket);
    setKode('');
    setPin('');
    setUlang('');
    setTerkirim(false);
    setPernah(true);
    setTerbuka(true);
  };

  const siap = pin.length === 6 && (info?.ada || (kode.length === 6 && ulang === pin));
  const putar = sibuk && <Loader2 size={16} className="animate-spin" />;

  return (
    <>
      {pernah && <div hidden={!terbuka}>{children}</div>}
      {!terbuka && (
        <div className="mx-auto mt-6 max-w-sm space-y-5 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm md:mt-16">
          <div className="text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
              <Lock size={20} />
            </span>
            <h1 className="mt-3 text-xl font-black text-slate-900">{info && !info.ada ? 'Buat PIN' : 'Masukkan PIN'}</h1>
            {info && !info.ada && (
              <p className="mt-1 text-sm text-slate-500">
                {terkirim ? `Kode terkirim ke ${info.email}. Cek juga folder spam.` : 'Halaman ini dikunci dengan PIN 6 angka. Kode untuk membuatnya dikirim ke email admin.'}
              </p>
            )}
          </div>
          {galat && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">
              {galat}
            </p>
          )}
          {!info ? (
            galat ? (
              <button type="button" onClick={muat} className={TERANG}>
                Coba lagi
              </button>
            ) : (
              <Loader2 className="mx-auto animate-spin text-slate-300" />
            )
          ) : !info.ada && !terkirim ? (
            <button type="button" onClick={mintaKode} disabled={sibuk} className={GELAP}>
              {putar} Kirim kode ke email
            </button>
          ) : (
            <form className="space-y-4" onSubmit={masuk}>
              {!info.ada && <IsianAngka label="Kode dari email" nilai={kode} ubah={setKode} fokus />}
              <IsianAngka label={info.ada ? 'PIN' : 'PIN baru'} nilai={pin} ubah={setPin} rahasia fokus={info.ada} />
              {!info.ada && <IsianAngka label="Ulangi PIN" nilai={ulang} ubah={setUlang} rahasia />}
              {!info.ada && ulang.length === 6 && ulang !== pin && <p className="text-sm font-semibold text-rose-700">PIN-nya belum sama.</p>}
              <button type="submit" disabled={sibuk || !siap} className={GELAP}>
                {putar} {info.ada ? 'Buka' : 'Simpan PIN'}
              </button>
              {!info.ada && (
                <button type="button" onClick={mintaKode} disabled={sibuk} className={TERANG}>
                  Kirim ulang kode
                </button>
              )}
            </form>
          )}
        </div>
      )}
    </>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { reloadAllData } from '@/lib/cf-firestore';
import { cloudflareApi, DATA_TELAT_TIBA } from '@/lib/cloudflare-api';
import { prefersWebLayout } from '@/lib/device';
import { idCatatan } from '@/lib/offline/tempelan';
import {
  adaAntrean,
  ANTREAN_BERUBAH,
  antreanGagal,
  batalkanAntrean,
  cobaLagi,
  kirimAntrean,
} from '@/lib/offline/antrean';
import { AKUN_SIAP, bacaJawaban, modeAplikasi, uidSekarang, type ItemAntrean } from '@/lib/offline/simpanan';

// Mesin mode offline aplikasi terpasang (PWA/APK), sengaja tanpa penanda online/offline di layar:
// menyiapkan berkas supaya aplikasi bisa dibuka tanpa internet, dan mengirim catatan yang menunggu
// begitu tersambung. Yang tampil hanya kalau server MENOLAK sebuah catatan (mis. rekeningnya sudah
// dihapus), karena itu perlu keputusan user dan tidak boleh hilang diam-diam.
const ULANG_MS = 30_000;
const SIAPKAN_SETELAH_MS = 6_000;
// Data yang dibutuhkan form catat. Diambil sendiri walau layarnya belum pernah dibuka, supaya input
// pertama saat offline tidak bertemu daftar rekening/kategori kosong.
const DATA_WAJIB = [
  '/api/member/accounts',
  '/api/member/categories',
  '/api/member/currencies',
  '/api/member/profile',
  '/api/member/preferences',
  '/api/member/transactions?limit=2000',
];
const siapkanData = async () => {
  if (!(await uidSekarang())) return;
  for (const path of DATA_WAJIB) {
    // Kategori diperbarui tiap aplikasi dibuka (bisa ditambah dari perangkat lain); sisanya selalu ikut
    // terbaca layar utama, jadi cukup kalau belum ada.
    if (path !== '/api/member/categories' && (await bacaJawaban(path))) continue;
    await cloudflareApi(path).catch(() => undefined);
  }
};

export default function SinkronOtomatis() {
  const [gagal, setGagal] = useState<ItemAntrean[]>([]);
  const [sibuk, setSibuk] = useState(false);

  const kirim = useCallback(async () => {
    try {
      if ((await kirimAntrean()) > 0) reloadAllData();
    } catch (e) {
      console.warn('Sinkron catatan offline gagal, dicoba lagi nanti:', e);
    }
    setGagal(await antreanGagal());
  }, []);

  useEffect(() => {
    if (!modeAplikasi() || typeof indexedDB === 'undefined') return;
    void kirim();
    const saatTampil = () => {
      if (document.visibilityState === 'visible') void kirim();
    };
    const saatOnline = () => void kirim().then(reloadAllData);
    const saatBerubah = (e: Event) => {
      if ((e as CustomEvent<boolean>).detail) void kirim();
      else void antreanGagal().then(setGagal);
    };
    // "online" tidak selalu muncul (sinyal lemah → pulih), jadi antrean juga dicoba berkala.
    const ulang = setInterval(() => {
      if (document.visibilityState === 'visible') void adaAntrean().then((ada) => (ada ? kirim() : undefined));
    }, ULANG_MS);
    let terakhir = 0;
    const saatTelat = () => {
      if (Date.now() - terakhir < 60_000) return;
      terakhir = Date.now();
      reloadAllData();
    };
    document.addEventListener('visibilitychange', saatTampil);
    const saatAkunSiap = () => void kirim();
    window.addEventListener('online', saatOnline);
    window.addEventListener(AKUN_SIAP, saatAkunSiap);
    window.addEventListener(ANTREAN_BERUBAH, saatBerubah);
    window.addEventListener(DATA_TELAT_TIBA, saatTelat);
    return () => {
      clearInterval(ulang);
      document.removeEventListener('visibilitychange', saatTampil);
      window.removeEventListener('online', saatOnline);
      window.removeEventListener(AKUN_SIAP, saatAkunSiap);
      window.removeEventListener(ANTREAN_BERUBAH, saatBerubah);
      window.removeEventListener(DATA_TELAT_TIBA, saatTelat);
    };
  }, [kirim]);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !modeAplikasi() || typeof indexedDB === 'undefined') return;
    // Ditunda supaya unduhannya tidak berebut dengan layar yang sedang dibuka.
    const timer = setTimeout(async () => {
      void siapkanData();
      if (!('serviceWorker' in navigator)) return;
      try {
        await navigator.serviceWorker.register('/sw.js');
        const reg = await navigator.serviceWorker.ready;
        reg.active?.postMessage({ jenis: 'siapkan-offline', tampilan: prefersWebLayout() ? 'web' : 'hp' });
      } catch {
        // WebView lama / iOS native tanpa service worker: aplikasi tetap jalan, hanya butuh internet saat dibuka.
      }
    }, SIAPKAN_SETELAH_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!gagal.length) return null;
  const item = gagal[0];
  const nominal = Number(item.json?.amount) || 0;
  const nama = String(
    item.json?.sub_category || item.json?.category || (item.jenis === 'transfer' ? 'Transfer' : 'Catatan'),
  );
  const jalankan = async (kerja: () => Promise<unknown>) => {
    setSibuk(true);
    try {
      await kerja();
      reloadAllData();
      setGagal(await antreanGagal());
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div
      role="alert"
      className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+96px)] z-[9998] flex justify-center px-4 pointer-events-none"
    >
      <div className="web-keep pointer-events-auto w-full max-w-sm rounded-3xl bg-slate-900 p-4 text-white shadow-2xl">
        <div className="flex items-start gap-3">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-400" />
          <div className="min-w-0 flex-1">
            <p className="fs-13 font-black">
              {gagal.length > 1 ? `${gagal.length} catatan belum tersimpan` : 'Catatan ini belum tersimpan'}
            </p>
            <p className="mt-0.5 truncate fs-12 font-bold text-white/80">
              {nama} · {nominal.toLocaleString('id-ID')} · {String(item.json?.date ?? '').slice(0, 10)}
            </p>
            <p className="mt-1 fs-12 text-white/60">{item.gagal}</p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={sibuk}
            onClick={() => void jalankan(() => batalkanAntrean(idCatatan(item.txId)))}
            className="flex-1 rounded-xl bg-white/10 py-2.5 fs-12 font-black disabled:opacity-50"
          >
            Hapus catatan
          </button>
          <button
            type="button"
            disabled={sibuk}
            onClick={() => void jalankan(() => cobaLagi(item))}
            className="flex-1 rounded-xl bg-white py-2.5 fs-12 font-black text-slate-900 disabled:opacity-50"
          >
            Coba lagi
          </button>
        </div>
      </div>
    </div>
  );
}

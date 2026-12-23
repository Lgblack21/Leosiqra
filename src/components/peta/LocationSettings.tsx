'use client';

import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { LocationPicker } from '@/components/peta/LocationPicker';
import {
  currentPosition,
  distanceKm,
  placePrefs,
  placeService,
  ZONE_META,
  ZONE_RADII,
  type PlacedTx,
  type PrivateZone,
} from '@/lib/places';
import { cn } from '@/lib/utils';
import { Tebal } from '@/components/peta/Tebal';
import { useTeks } from '@/lib/bahasa/teks';

// Lokasi & privasi Peta Belanja. Setelan otomatis & zona privat tersimpan HANYA di perangkat ini.
export function LocationSettings({
  items,
  onClose,
  onChanged,
}: {
  items: PlacedTx[];
  onClose: () => void;
  onChanged: () => Promise<void> | void;
}) {
  const { tr, trBebas } = useTeks();
  const zona = (id: PrivateZone['id']) => trBebas(ZONE_META[id].label);
  const [auto, setAuto] = useState(placePrefs.auto());
  const [zones, setZones] = useState(placePrefs.zones());
  const [pickZone, setPickZone] = useState<PrivateZone['id'] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);

  const toggleAuto = async () => {
    setMsg(null);
    if (auto) {
      placePrefs.setAuto(false);
      setAuto(false);
      return;
    }
    // Minta izin lokasi sekarang, supaya saat mencatat tidak tiba-tiba muncul pop-up.
    setBusy(true);
    try {
      await currentPosition();
      placePrefs.setAuto(true);
      setAuto(true);
      setMsg({ ok: true, text: tr('Lokasi otomatis aktif di perangkat ini.') });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? trBebas(e.message) : tr('Izin lokasi belum diberikan.') });
    } finally {
      setBusy(false);
    }
  };
  const refreshZones = () => setZones(placePrefs.zones());
  const inZone = (z: PrivateZone) => items.filter((t) => distanceKm(z, t) * 1000 <= z.radius);
  const clearInZone = async (z: PrivateZone) => {
    const list = inZone(z);
    setBusy(true);
    try {
      for (const t of list) await placeService.remove(t.tx_id);
      setMsg({ ok: true, text: tr('{n} lokasi di zona {zona} dihapus.', { n: list.length, zona: zona(z.id) }) });
      await onChanged();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? trBebas(e.message) : tr('Gagal menghapus lokasi.') });
    } finally {
      setBusy(false);
    }
  };
  const removeAll = async () => {
    setBusy(true);
    try {
      const r = await placeService.removeAll();
      setMsg({ ok: true, text: tr('Semua lokasi dihapus ({n}). Transaksimu tetap utuh.', { n: r.deleted }) });
      setConfirmAll(false);
      await onChanged();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? trBebas(e.message) : tr('Gagal menghapus lokasi.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end justify-center bg-slate-950/40 sm:items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-[#f6f5f1] sm:max-w-lg sm:rounded-[28px] dark:bg-slate-950"
      >
        <div className="flex items-center gap-3 px-5 pb-2 pt-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <ShieldCheck size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="fs-17 font-black">{tr('Lokasi & privasi')}</p>
            <p className="fs-12 text-slate-500">{tr('Kamu yang pegang kendali lokasimu.')}</p>
          </div>
          <button
            type="button"
            aria-label={tr('Tutup')}
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 pb-6 pt-2">
          {msg ? (
            <p
              className={cn(
                'rounded-2xl px-3.5 py-2.5 fs-12.5 font-semibold',
                msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700',
              )}
            >
              {msg.text}
            </p>
          ) : null}

          <section className="rounded-[22px] bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="fs-14.5 font-black">{tr('Lokasi otomatis saat mencatat')}</p>
                <p className="mt-0.5 fs-12.5 leading-relaxed text-slate-500">
                  <Tebal
                    teks={tr(
                      'Saat mencatat pengeluaran **hari ini**, posisimu diambil sekali dan ditempel ke transaksi itu — bisa kamu hapus sebelum menyimpan. Tidak ada pelacakan di latar belakang. Berlaku di perangkat ini.',
                    )}
                  />
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={auto}
                aria-label={tr('Lokasi otomatis')}
                disabled={busy}
                onClick={() => void toggleAuto()}
                className={cn(
                  'relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60',
                  auto ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700',
                )}
              >
                <span
                  className={cn(
                    'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all',
                    auto ? 'left-[22px]' : 'left-0.5',
                  )}
                />
              </button>
            </div>
          </section>

          <section className="rounded-[22px] bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <p className="fs-14.5 font-black">{tr('Zona privat')}</p>
            <p className="mt-0.5 fs-12.5 leading-relaxed text-slate-500">
              <Tebal
                teks={tr(
                  'Di dalam zona ini, lokasi otomatis **tidak menyimpan koordinat**. Titik & radiusnya hanya ada di perangkat ini — server Leosiqra tidak pernah tahu letak rumahmu.',
                )}
              />
            </p>
            <div className="mt-3 space-y-2">
              {(Object.keys(ZONE_META) as PrivateZone['id'][]).map((id) => {
                const z = zones.find((x) => x.id === id);
                const meta = ZONE_META[id];
                const stale = z ? inZone(z).length : 0;
                return (
                  <div key={id} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
                    <div className="flex items-center gap-3">
                      <span className="fsh-22">{meta.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="fs-14 font-bold">{zona(id)}</p>
                        <p className="fs-12 text-slate-500">
                          {z ? tr('Radius {n} m', { n: z.radius }) : tr('Belum diatur')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPickZone(id)}
                        className="h-8 rounded-full bg-slate-900 px-3 fs-12.5 font-bold text-white dark:bg-white dark:text-slate-900"
                      >
                        {z ? tr('Pindah titik') : tr('Atur')}
                      </button>
                      {z ? (
                        <button
                          type="button"
                          aria-label={tr('Hapus zona {zona}', { zona: zona(id) })}
                          onClick={() => {
                            placePrefs.removeZone(id);
                            refreshZones();
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <X size={15} />
                        </button>
                      ) : null}
                    </div>
                    {z ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-9">
                        {ZONE_RADII.map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => {
                              placePrefs.setZone({ ...z, radius: r });
                              refreshZones();
                            }}
                            className={cn(
                              'h-8 rounded-full px-3 fs-12.5 font-bold',
                              z.radius === r
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700',
                            )}
                          >
                            {r} m
                          </button>
                        ))}
                        {stale ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void clearInZone(z)}
                            className="h-8 rounded-full px-2 fs-12 font-bold text-rose-600 disabled:opacity-50"
                          >
                            {tr('Hapus {n} lokasi lama di zona ini', { n: stale })}
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <p className="mt-2 fs-11.5 text-slate-400">
              {tr('Saran: 200 m. GPS di dalam rumah bisa meleset 30–100 m.')}
            </p>
          </section>

          <section className="rounded-[22px] bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <p className="fs-14.5 font-black">{tr('Data lokasimu')}</p>
            <p className="mt-0.5 fs-12.5 leading-relaxed text-slate-500">
              {tr('{n} transaksi punya lokasi. Lokasi hanya terlihat olehmu dan ikut terhapus bersama transaksinya.', {
                n: items.length,
              })}
            </p>
            {confirmAll ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="fs-12.5 font-semibold text-rose-700">
                  {tr('Hapus semua lokasi? Transaksinya tetap ada.')}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void removeAll()}
                  className="h-9 rounded-full bg-rose-600 px-4 fs-13 font-bold text-white disabled:opacity-60"
                >
                  {busy ? tr('Menghapus…') : tr('Ya, hapus')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAll(false)}
                  className="h-9 rounded-full px-3 fs-13 font-bold text-slate-500"
                >
                  {tr('Batal')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!items.length}
                onClick={() => setConfirmAll(true)}
                className="mt-3 h-10 rounded-full px-4 fs-13 font-bold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50 disabled:opacity-40 dark:ring-rose-500/30 dark:hover:bg-rose-500/10"
              >
                {tr('Hapus semua lokasiku')}
              </button>
            )}
          </section>
        </div>
      </div>

      {pickZone ? (
        <div onClick={(e) => e.stopPropagation()}>
          <LocationPicker
            zone
            title={tr('Titik zona {zona}', { zona: zona(pickZone) })}
            defaultName={zona(pickZone)}
            start={zones.find((z) => z.id === pickZone) ?? null}
            onClose={() => setPickZone(null)}
            onSave={async (p) => {
              const prev = zones.find((z) => z.id === pickZone);
              placePrefs.setZone({ id: pickZone, lat: p.lat, lng: p.lng, radius: prev?.radius ?? 200 });
              refreshZones();
              setPickZone(null);
              setMsg({ ok: true, text: tr('Zona {zona} tersimpan di perangkat ini.', { zona: zona(pickZone) }) });
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

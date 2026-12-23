'use client';

import { useEffect, useMemo, useState } from 'react';
import type { GeoJSONSource, Map as MlMap } from 'maplibre-gl';
import type { MapLib } from '@/components/peta/PlaceMap';
import { fmtKm } from '@/components/peta/JejakView';
import { areaCache, areaKey, areaService, namaTampil, type AreaGroup, type Place, type PlaceArea } from '@/lib/places';
import { categoryVisual } from '@/lib/categoryEmoji';
import { pendek, rp } from '@/lib/kanvas/data';
import { cn } from '@/lib/utils';
import { useTeks, type AlatTeks } from '@/lib/bahasa/teks';

// Wilayah tiap tempat: cache perangkat dulu, lalu server (bertahap — server membatasi titik baru per panggilan).
export function useAreas(places: Place[], active: boolean) {
  const [areas, setAreas] = useState<Record<string, PlaceArea | null>>(() => areaCache.read());
  const [busy, setBusy] = useState(false);
  const [stalled, setStalled] = useState(false);
  const want = useMemo(() => {
    const seen = new Set<string>();
    return places.filter((p) => {
      const k = areaKey(p);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [places]);
  const missingKey = want
    .filter((p) => areas[areaKey(p)] === undefined)
    .map(areaKey)
    .join('|');

  useEffect(() => {
    if (!active || !missingKey) return;
    let alive = true;
    (async () => {
      setBusy(true);
      setStalled(false);
      let todo = want.filter((p) => areas[areaKey(p)] === undefined);
      for (let round = 0; round < 25 && todo.length && alive; round++) {
        try {
          const r = await areaService.lookup(todo.slice(0, 40).map((p) => ({ lat: p.lat, lng: p.lng })));
          if (!alive) return;
          const got = Object.keys(r.areas).length;
          if (got) {
            areaCache.write(r.areas);
            setAreas((a) => ({ ...a, ...r.areas }));
          }
          todo = todo.filter((p) => r.areas[areaKey(p)] === undefined);
          if (!todo.length) break;
          // Tidak ada kemajuan (dibatasi/gangguan) → tunggu lebih lama.
          await new Promise((res) => setTimeout(res, got ? 600 : 6000));
        } catch {
          break;
        }
      }
      if (alive) {
        setBusy(false);
        setStalled(todo.length > 0);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cukup saat daftar titik yang belum dikenal berubah
  }, [active, missingKey]);

  return {
    areas,
    busy,
    stalled,
    known: want.length - (missingKey ? missingKey.split('|').length : 0),
    all: want.length,
  };
}

const HEX = (lat: number, lng: number, m: number) => {
  const pts: [number, number][] = [];
  for (let k = 0; k <= 6; k++) {
    const a = (Math.PI / 3) * k + Math.PI / 6;
    pts.push([lng + (m * Math.sin(a)) / (111320 * Math.cos((lat * Math.PI) / 180)), lat + (m * Math.cos(a)) / 111320]);
  }
  return pts;
};

// Lapisan peta Rekap: lingkaran intensitas (2D) atau tiang 3D setinggi nominal belanja per wilayah.
export function useAreaLayer(map: { m: MlMap; ml: MapLib } | null, groups: AreaGroup[] | null, threeD: boolean) {
  useEffect(() => {
    if (!map) return;
    const { m } = map;
    const max = Math.max(1, ...(groups ?? []).map((g) => g.total));
    const pts = {
      type: 'FeatureCollection' as const,
      features: (groups ?? []).map((g) => ({
        type: 'Feature' as const,
        properties: { r: Math.sqrt(g.total / max) },
        geometry: { type: 'Point' as const, coordinates: [g.lng, g.lat] },
      })),
    };
    const cols = {
      type: 'FeatureCollection' as const,
      features: (groups ?? []).map((g) => {
        const f = g.total / max;
        return {
          type: 'Feature' as const,
          properties: { h: 150 + 2600 * f, f },
          geometry: { type: 'Polygon' as const, coordinates: [HEX(g.lat, g.lng, 160 + 260 * Math.sqrt(f))] },
        };
      }),
    };
    try {
      if (!m.getSource('rekap-pt')) {
        m.addSource('rekap-pt', { type: 'geojson', data: pts });
        m.addLayer({
          id: 'rekap-circle',
          type: 'circle',
          source: 'rekap-pt',
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['get', 'r'], 0, 14, 1, 64],
            'circle-color': '#6366f1',
            'circle-opacity': 0.22,
            'circle-stroke-color': '#6366f1',
            'circle-stroke-width': 2,
            'circle-stroke-opacity': 0.55,
          },
        });
        m.addSource('rekap-col', { type: 'geojson', data: cols });
        m.addLayer({
          id: 'rekap-3d',
          type: 'fill-extrusion',
          source: 'rekap-col',
          paint: {
            'fill-extrusion-color': [
              'interpolate',
              ['linear'],
              ['get', 'f'],
              0,
              '#a5b4fc',
              0.5,
              '#6366f1',
              1,
              '#c026d3',
            ],
            'fill-extrusion-height': ['get', 'h'],
            'fill-extrusion-base': 0,
            'fill-extrusion-opacity': 0.88,
          },
        });
      } else {
        (m.getSource('rekap-pt') as GeoJSONSource).setData(pts);
        (m.getSource('rekap-col') as GeoJSONSource).setData(cols);
      }
      m.setLayoutProperty('rekap-circle', 'visibility', groups && !threeD ? 'visible' : 'none');
      m.setLayoutProperty('rekap-3d', 'visibility', groups && threeD ? 'visible' : 'none');
    } catch {
      /* gaya peta belum siap */
    }
  }, [map, groups, threeD]);

  // Lepas lapisan saat komponen hilang.
  useEffect(
    () => () => {
      const m = map?.m;
      if (!m) return;
      try {
        for (const l of ['rekap-3d', 'rekap-circle']) if (m.getLayer(l)) m.removeLayer(l);
        for (const s of ['rekap-col', 'rekap-pt']) if (m.getSource(s)) m.removeSource(s);
      } catch {
        /* peta sudah dihapus */
      }
    },
    [map],
  );
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const LEVEL_NOTE: Record<AreaGroup['level'], string> = {
  kec: 'Kec.',
  kel: 'Kel.',
  kota: '',
  lain: '',
};
/** "Kec. Cilandak" / "Cilandak District" / "Cilandak 区". */
const namaWilayah = (g: AreaGroup, t: AlatTeks) =>
  t.b === 'id'
    ? `${LEVEL_NOTE[g.level]} ${g.name}`
    : g.level === 'kec'
      ? t.tr('Kec. {nama}', { nama: g.name })
      : g.level === 'kel'
        ? t.tr('Kel. {nama}', { nama: g.name })
        : t.trBebas(g.name);

export function RekapPanel({
  rekap,
  status,
  periodLabel,
  hasPrev,
  sel,
  onSelect,
}: {
  rekap: { groups: AreaGroup[]; pending: number; radius80: number };
  status: { busy: boolean; stalled: boolean; known: number; all: number };
  periodLabel: string;
  hasPrev: boolean;
  sel: string | null;
  onSelect: (g: AreaGroup | null) => void;
}) {
  const teks = useTeks();
  const { tr } = teks;
  const { groups } = rekap;
  const top = groups[0];
  const top2 = groups.slice(0, 2).reduce((a, g) => a + g.share, 0);
  const fresh = hasPrev ? groups.filter((g) => g.prev === 0) : [];

  if (!status.all)
    return (
      <div className="rounded-[22px] bg-white p-5 text-center ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <p className="fsh-30">🗺️</p>
        <p className="mt-1 fs-15 font-black">{tr('Belum ada wilayah untuk direkap')}</p>
        <p className="mx-auto mt-1 max-w-xs fs-12.5 text-slate-500">
          {tr('Tandai lokasi pengeluaranmu dulu — rekap per kecamatan muncul otomatis.')}
        </p>
      </div>
    );

  return (
    <div className="space-y-4">
      {status.busy || rekap.pending ? (
        <div className="rounded-2xl bg-indigo-50 px-3.5 py-2.5 dark:bg-indigo-500/10">
          <p className="fs-12.5 font-bold text-indigo-800 dark:text-indigo-200">
            {status.stalled
              ? tr('Sebagian wilayah belum bisa dikenali sekarang — coba buka lagi nanti.')
              : tr('Mengenali wilayah… {a}/{n} tempat', { a: status.known, n: status.all })}
          </p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-500/20">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all"
              style={{ width: `${(status.known / Math.max(1, status.all)) * 100}%` }}
            />
          </div>
        </div>
      ) : null}

      {top ? (
        <div className="web-keep overflow-hidden rounded-[22px] bg-slate-950 p-4 text-white">
          <p className="fs-11 font-black uppercase tracking-[0.18em] text-white/50">
            {tr('Wilayah terboros')} · {periodLabel}
          </p>
          <p className="mt-1 fsh-24 font-black leading-tight">{namaWilayah(top, teks)}</p>
          <p className="fs-12.5 text-white/60">{top.kota ?? ''}</p>
          <div className="mt-3 flex items-end justify-between gap-3">
            <div>
              <p className="fsh-22 font-black tabular-nums">{rp(top.total)}</p>
              <p className="fs-12 text-white/60">
                {tr('{n} tempat', { n: top.places.length })} · {tr('{n} kunjungan', { n: top.visits })}
              </p>
            </div>
            <p className="fsh-34 font-black leading-none text-fuchsia-300">{pct(top.share)}</p>
          </div>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-white/10">
            {groups.slice(0, 6).map((g, i) => (
              <div
                key={g.key}
                style={{ width: pct(g.share), opacity: 1 - i * 0.13 }}
                className={i === 0 ? 'bg-fuchsia-400' : 'bg-indigo-400'}
              />
            ))}
          </div>
        </div>
      ) : null}

      {groups.length ? (
        <div className="grid grid-cols-3 gap-2">
          {[
            [tr('Wilayah'), String(groups.length)],
            [tr('2 teratas'), pct(top2)],
            [tr('Radius 80%'), rekap.radius80 ? fmtKm(rekap.radius80, teks) : '—'],
          ].map(([k, v]) => (
            <div
              key={k}
              className="rounded-2xl bg-white px-3 py-2.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
            >
              <p className="fs-11 font-bold text-slate-400">{k}</p>
              <p className="fs-17 font-black tabular-nums">{v}</p>
            </div>
          ))}
        </div>
      ) : null}
      {groups.length ? (
        <p className="fs-12.5 leading-relaxed text-slate-500">
          {rekap.radius80
            ? `${tr('80% belanjamu terjadi dalam ±{a} dari pusat belanjamu.', { a: fmtKm(rekap.radius80, teks) })} `
            : ''}
          {fresh.length
            ? tr('Wilayah baru dibanding periode sebelumnya: {daftar}.', {
                daftar: fresh
                  .slice(0, 3)
                  .map((g) => teks.trBebas(g.name))
                  .join(teks.b === 'zh' ? '、' : ', '),
              })
            : ''}
        </p>
      ) : null}

      <ol className="space-y-1.5">
        {groups.map((g, i) => {
          const open = sel === g.key;
          const delta = hasPrev && g.prev > 0 ? (g.total - g.prev) / g.prev : null;
          return (
            <li
              key={g.key}
              className={cn(
                'overflow-hidden rounded-2xl bg-white ring-1 dark:bg-slate-900',
                open ? 'ring-2 ring-indigo-400' : 'ring-slate-200 dark:ring-slate-800',
              )}
            >
              <button
                type="button"
                onClick={() => onSelect(open ? null : g)}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
              >
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl fs-13 font-black',
                    i === 0
                      ? 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                  )}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate fs-14 font-bold">{namaWilayah(g, teks)}</span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500"
                      style={{ width: pct(g.share) }}
                    />
                  </span>
                  <span className="mt-0.5 block truncate fs-11.5 text-slate-500">
                    {g.kota ? `${g.kota} · ` : ''}
                    {tr('{n} tempat', { n: g.places.length })} · {pct(g.share)}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block fs-14 font-black tabular-nums">{pendek(g.total, teks)}</span>
                  {delta !== null ? (
                    <span
                      className={cn(
                        'block fs-11.5 font-bold',
                        delta > 0.05 ? 'text-rose-600' : delta < -0.05 ? 'text-emerald-600' : 'text-slate-400',
                      )}
                    >
                      {delta > 0 ? '▲' : delta < 0 ? '▼' : '•'} {Math.abs(Math.round(delta * 100))}%
                    </span>
                  ) : hasPrev ? (
                    <span className="block fs-11.5 font-bold text-indigo-600">{tr('baru')}</span>
                  ) : null}
                </span>
              </button>
              {open ? (
                <div className="space-y-1 border-t border-slate-100 px-3 py-2 dark:border-slate-800">
                  {g.places.slice(0, 5).map((p) => (
                    <div key={p.key} className="flex items-center gap-2 fs-12.5">
                      <span>{categoryVisual(p.category, 'pengeluaran').emoji}</span>
                      <span className="min-w-0 flex-1 truncate font-semibold">
                        {namaTampil(p.name, p.txs[0], teks.kat)}
                      </span>
                      <span className="text-slate-500">{p.visits}×</span>
                      <span className="w-16 text-right font-bold tabular-nums">{pendek(p.total, teks)}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      {groups.some((g) => g.level === 'kel') ? (
        <p className="fs-11.5 text-slate-400">
          {tr(
            'Kecamatan diambil dari data OpenStreetMap. Wilayah bertanda “Kel.” belum punya data kecamatan, jadi ditampilkan per kelurahan.',
          )}
        </p>
      ) : null}
    </div>
  );
}

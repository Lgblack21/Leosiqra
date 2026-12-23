'use client';

import { useEffect, useMemo, useState } from 'react';
import { Lock, Trash2 } from 'lucide-react';
import type { Timbangan } from '@/lib/olahraga/api';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Tab Progres: catat timbangan + grafik berat vs target. FREE: riwayat 7 hari terakhir (server membatasi).

const card = 'rounded-[24px] bg-white p-5 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800';
const input =
  'h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 fs-15 font-semibold text-slate-900 outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white';

// Lebar SVG = lebar kartu sebenarnya (bukan viewBox tetap) supaya teks & titik tetap terbaca di HP maupun web.
function useWidth() {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, w] as const;
}

function Grafik({ data, goal }: { data: Timbangan[]; goal: number | null }) {
  const { tr, tgl, angka } = useTeks();
  const fmt = (n: number) => angka(n, 1);
  const tglPendek = (d: string) => tgl(new Date(`${d}T00:00:00`), { day: 'numeric', month: 'short' });
  const [ref, W] = useWidth();
  const pts = [...data].sort((a, b) => (a.date < b.date ? -1 : 1));
  if (pts.length < 2) {
    return (
      <p className="py-10 text-center fs-13 text-slate-500 dark:text-slate-400">
        {tr('Grafik muncul setelah ada 2 catatan timbangan.')}
      </p>
    );
  }
  const H = W && W < 500 ? 190 : 230;
  const padL = 34;
  const padR = 14;
  const padT = 22;
  const padB = 26;
  const kgs = pts.map((p) => p.kg).concat(goal ? [goal] : []);
  const lo = Math.floor(Math.min(...kgs) - 0.5);
  const hi = Math.ceil(Math.max(...kgs) + 0.5);
  const t0 = Date.parse(pts[0].date);
  const t1 = Date.parse(pts[pts.length - 1].date);
  const x = (d: string) => padL + ((Date.parse(d) - t0) / Math.max(1, t1 - t0)) * (W - padL - padR);
  const y = (kg: number) => padT + ((hi - kg) / Math.max(1, hi - lo)) * (H - padT - padB);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.kg).toFixed(1)}`).join(' ');
  const area = `${line} L${x(pts[pts.length - 1].date).toFixed(1)},${H - padB} L${padL},${H - padB} Z`;
  const ticks = [hi, (hi + lo) / 2, lo];
  const last = pts[pts.length - 1];
  const r = pts.length > 24 ? 2.5 : 4;
  return (
    <div ref={ref} className="mt-3 w-full">
      {W ? (
        <svg width={W} height={H} className="block" role="img" aria-label={tr('Grafik berat badan')}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} className="stroke-slate-100 dark:stroke-slate-800" />
              <text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize={11} className="fill-slate-400">
                {fmt(t)}
              </text>
            </g>
          ))}
          {goal ? (
            <g>
              <line
                x1={padL}
                x2={W - padR}
                y1={y(goal)}
                y2={y(goal)}
                className="stroke-emerald-400"
                strokeDasharray="5 5"
                strokeWidth={1.5}
              />
              <text
                x={padL + 4}
                y={y(goal) - 6}
                className="fill-emerald-600 dark:fill-emerald-400"
                fontSize={11}
                fontWeight={700}
              >
                {tr('target {a}', { a: `${fmt(goal)} kg` })}
              </text>
            </g>
          ) : null}
          <path d={area} className="fill-slate-900/[0.06] dark:fill-white/[0.06]" />
          <path
            d={line}
            fill="none"
            className="stroke-slate-900 dark:stroke-white"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {pts.map((p) => (
            <circle
              key={p.date}
              cx={x(p.date)}
              cy={y(p.kg)}
              r={p === last ? r + 1.5 : r}
              className={
                p === last
                  ? 'fill-emerald-500 stroke-white dark:stroke-slate-900'
                  : 'fill-white stroke-slate-900 dark:fill-slate-900 dark:stroke-white'
              }
              strokeWidth={2}
            />
          ))}
          <text
            x={Math.min(x(last.date), W - padR)}
            y={y(last.kg) - 10}
            textAnchor="end"
            fontSize={12}
            fontWeight={800}
            className="fill-slate-900 dark:fill-white"
          >
            {fmt(last.kg)} kg
          </text>
          <text x={padL} y={H - 6} fontSize={11} className="fill-slate-400">
            {tglPendek(pts[0].date)}
          </text>
          <text x={W - padR} y={H - 6} textAnchor="end" fontSize={11} className="fill-slate-400">
            {tglPendek(last.date)}
          </text>
        </svg>
      ) : (
        <div style={{ height: 190 }} />
      )}
    </div>
  );
}

export function ProgresView({
  weights,
  goal,
  today,
  historyDays,
  onSave,
  onDelete,
}: {
  weights: Timbangan[];
  goal: number | null;
  today: string;
  historyDays: number | null;
  onSave: (w: Timbangan) => Promise<void>;
  onDelete: (date: string) => Promise<void>;
}) {
  const { tr, trBebas, tgl, angka } = useTeks();
  const fmt = (n: number) => angka(n, 1);
  const [date, setDate] = useState(today);
  const [kg, setKg] = useState('');
  const [waist, setWaist] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [semua, setSemua] = useState(false);
  const first = useMemo(() => [...weights].sort((a, b) => (a.date < b.date ? -1 : 1))[0], [weights]);
  const last = weights[0];

  const save = async () => {
    const k = Number(kg.replace(',', '.'));
    const w = waist.trim() ? Number(waist.replace(',', '.')) : null;
    if (!Number.isFinite(k) || k < 25 || k > 400) return setErr(tr('Berat 25–400 kg.'));
    if (w !== null && (!Number.isFinite(w) || w < 40 || w > 250)) return setErr(tr('Lingkar perut 40–250 cm.'));
    setErr('');
    setBusy(true);
    try {
      await onSave({ date, kg: Math.round(k * 10) / 10, waist_cm: w === null ? null : Math.round(w * 10) / 10 });
      setKg('');
      setWaist('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : tr('Gagal menyimpan.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className={card}>
        <p className="fs-15 font-black text-slate-900 dark:text-white">{tr('Catat timbangan')}</p>
        <p className="fs-12 text-slate-500 dark:text-slate-400">
          {tr('Timbang di jam yang sama (pagi, setelah ke toilet) 1–2× seminggu. Naik-turun harian itu normal.')}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <input
            type="date"
            className={cn(input, 'dark:[color-scheme:dark]')}
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            aria-label={tr('Tanggal')}
          />
          <input
            className={input}
            inputMode="decimal"
            placeholder={tr('Berat (kg)')}
            value={kg}
            onChange={(e) => setKg(e.target.value)}
          />
          <input
            className={input}
            inputMode="decimal"
            placeholder={tr('Perut (cm)')}
            value={waist}
            onChange={(e) => setWaist(e.target.value)}
          />
          <button
            type="button"
            onClick={save}
            disabled={busy || !kg}
            className="h-12 rounded-full bg-slate-950 fs-14 font-black text-white disabled:opacity-50 dark:bg-white dark:text-slate-900"
          >
            {busy ? tr('Menyimpan…') : tr('Simpan')}
          </button>
        </div>
        {err ? <p className="mt-2 fs-13 font-semibold text-rose-600">{trBebas(err)}</p> : null}
      </div>

      <div className={card}>
        <div className="flex items-baseline justify-between gap-2">
          <p className="fs-15 font-black text-slate-900 dark:text-white">{tr('Perjalanan beratmu')}</p>
          {first && last && first.date !== last.date ? (
            <p
              className={cn(
                'fs-13 font-bold',
                last.kg < first.kg ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {last.kg < first.kg ? '−' : last.kg > first.kg ? '+' : '±'}
              {fmt(Math.abs(last.kg - first.kg))} kg
            </p>
          ) : null}
        </div>
        <Grafik data={weights} goal={goal} />
        {historyDays ? (
          <p className="mt-2 flex items-center gap-1.5 fs-12 text-slate-500 dark:text-slate-400">
            <Lock size={13} />{' '}
            {tr('Akun Gratis melihat {n} hari terakhir. Semua riwayat tetap tersimpan — buka dengan PRO.', {
              n: historyDays,
            })}
          </p>
        ) : null}
      </div>

      {weights.length ? (
        <ul className={cn(card, 'divide-y divide-slate-100 p-0 dark:divide-slate-800')}>
          {(semua ? weights : weights.slice(0, 6)).map((w) => (
            <li key={w.date} className="flex items-center justify-between gap-3 px-5 py-3">
              <div>
                <p className="fs-14 font-bold text-slate-900 dark:text-white">{fmt(w.kg)} kg</p>
                <p className="fs-12 text-slate-500 dark:text-slate-400">
                  {tgl(new Date(`${w.date}T00:00:00`), {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                  {w.waist_cm ? ` · ${tr('perut {n} cm', { n: fmt(w.waist_cm) })}` : ''}
                </p>
              </div>
              <button
                type="button"
                aria-label={tr('Hapus catatan {t}', { t: w.date })}
                onClick={() => onDelete(w.date)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
          {weights.length > 6 ? (
            <li>
              <button
                type="button"
                onClick={() => setSemua((v) => !v)}
                className="w-full px-5 py-3 text-center fs-13 font-bold text-emerald-700 dark:text-emerald-400"
              >
                {semua ? tr('Tampilkan lebih sedikit') : tr('Lihat semua ({n})', { n: weights.length })}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

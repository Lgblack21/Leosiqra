'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Footprints, Lightbulb, Sparkles } from 'lucide-react';
import { transactionService, type Transaction } from '@/lib/services/transactionService';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { HeaderSlot } from '@/components/Header';
import { cn, formatIDR, isInvestmentFlow } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Aturan sama dengan Laporan (beli/jual investasi bukan pengeluaran). Kalau pengeluaran > pemasukan,
// selisihnya digambar sebagai "Dari simpanan" (hanya penyeimbang, bukan data).

type Mode = 'bulanan' | 'tahunan';
type NodeKind = 'in' | 'deficit' | 'mid' | 'sisa' | 'cat' | 'place';
type N = {
  id: string;
  label: string;
  value: number;
  color: string;
  col: number;
  kind: NodeKind;
  cat?: string;
  y: number;
  h: number;
};
type L = {
  from: string;
  to: string;
  value: number;
  color: string;
  toColor: string;
  cat?: string;
  sy: number;
  ty: number;
  h0: number;
  h1: number;
};

const IN_COLORS = ['#22c55e', '#14b8a6', '#06b6d4', '#84cc16', '#10b981'];
const OUT_COLORS = ['#6366f1', '#3b82f6', '#0ea5e9', '#ec4899', '#f97316', '#a855f7', '#eab308'];
const GREY = '#94a3b8';
const idr = (t: Transaction) => Number(t.amountIDR) || Number(t.amount) || 0;
const shortId = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e9) return `Rp${(a / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`;
  if (a >= 1e6) return `Rp${(a / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`;
  if (a >= 1e3) return `Rp${Math.round(a / 1e3)} rb`;
  return formatIDR(a);
};
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const group = (list: Transaction[], key: (t: Transaction) => string) => {
  const m = new Map<string, { value: number; n: number }>();
  for (const t of list) {
    const k = key(t);
    const p = m.get(k) ?? { value: 0, n: 0 };
    m.set(k, { value: p.value + idr(t), n: p.n + 1 });
  }
  return [...m.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.value - a.value);
};
// Pita boleh beda tebal di kedua ujung (node punya tinggi minimum supaya yang
// kecil tetap terbaca — lihat MINH).
const ribbon = (x0: number, y0: number, x1: number, y1: number, h0: number, h1: number) => {
  const xm = (x0 + x1) / 2;
  return `M${x0},${y0} C${xm},${y0} ${xm},${y1} ${x1},${y1} L${x1},${y1 + h1} C${xm},${y1 + h1} ${xm},${y0 + h0} ${x0},${y0 + h0} Z`;
};
const centerLine = (x0: number, y0: number, x1: number, y1: number) => {
  const xm = (x0 + x1) / 2;
  return `M${x0},${y0} C${xm},${y0} ${xm},${y1} ${x1},${y1}`;
};

export function JejakUang() {
  const { b, tr, kat, tgl, bln, ringkas } = useTeks();
  const short = (n: number) => (b === 'id' ? shortId(n) : ringkas(Math.abs(n)));
  const reduce = useReducedMotion();
  const [all, setAll] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>('bulanan');
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [month, setMonth] = useState(() => new Date().getMonth());
  const [focus, setFocus] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () =>
      transactionService
        .getUserTransactions('session')
        .then(
          (list) =>
            active &&
            setAll(list.filter((t) => (t.type === 'pengeluaran' || t.type === 'pemasukan') && !isInvestmentFlow(t))),
        )
        .catch(console.error)
        .finally(() => active && setLoading(false));
    load();
    const unsub = subscribeToCollectionChanges('transactions', load);
    const mq = window.matchMedia('(max-width: 767px)');
    const onMq = () => setNarrow(mq.matches);
    onMq();
    mq.addEventListener('change', onMq);
    return () => {
      active = false;
      unsub();
      mq.removeEventListener('change', onMq);
    };
  }, []);

  const now = new Date();
  const atLatest =
    mode === 'tahunan'
      ? year >= now.getFullYear()
      : year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth());
  const step = (d: number) => {
    setFocus(null);
    if (mode === 'tahunan') {
      setYear((y) => y + d);
      return;
    }
    const m = month + d;
    setYear((y) => y + Math.floor(m / 12));
    setMonth(((m % 12) + 12) % 12);
  };
  const periodLabel = mode === 'tahunan' ? String(year) : b === 'id' ? `${bln(month)} '${String(year).slice(2)}` : tgl(new Date(year, month, 1), { month: 'short', year: 'numeric' });

  const period = useMemo(
    () =>
      all.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === year && (mode === 'tahunan' || d.getMonth() === month);
      }),
    [all, year, month, mode],
  );
  // Periode sebelumnya (bulan/tahun lalu) — untuk "naik/turun" per kategori.
  const prevSpend = useMemo(() => {
    const py = mode === 'tahunan' ? year - 1 : month === 0 ? year - 1 : year;
    const pm = month === 0 ? 11 : month - 1;
    const m = new Map<string, number>();
    let total = 0;
    for (const t of all) {
      if (t.type !== 'pengeluaran') continue;
      const d = new Date(t.date);
      if (d.getFullYear() !== py || (mode === 'bulanan' && d.getMonth() !== pm)) continue;
      const k = t.category || 'Lainnya';
      m.set(k, (m.get(k) ?? 0) + idr(t));
      total += idr(t);
    }
    return { byCat: m, total, has: total > 0 };
  }, [all, year, month, mode]);
  const incomeList = period.filter((t) => t.type === 'pemasukan');
  const spendList = period.filter((t) => t.type === 'pengeluaran');
  const totalIn = incomeList.reduce((s, t) => s + idr(t), 0);
  const totalOut = spendList.reduce((s, t) => s + idr(t), 0);
  const net = totalIn - totalOut;

  const spendCats = useMemo(() => {
    const g = group(spendList, (t) => t.category || 'Lainnya');
    const top = g.slice(0, 6);
    const rest = g.slice(6);
    const cats = top.map((c, i) => ({ ...c, color: OUT_COLORS[i % OUT_COLORS.length], members: [c.name] }));
    if (rest.length)
      cats.push({
        name: 'Lainnya',
        value: rest.reduce((s, r) => s + r.value, 0),
        n: rest.reduce((s, r) => s + r.n, 0),
        color: GREY,
        members: rest.map((r) => r.name),
      });
    return cats.map((c) => {
      const list = spendList.filter((t) => c.members.includes(t.category || 'Lainnya'));
      const places = group(list, (t) => (t.note || '').trim() || '—');
      return { ...c, places };
    });
  }, [spendList]);
  const incomeCats = useMemo(() => {
    const g = group(incomeList, (t) => t.category || 'Pemasukan lain');
    const top = g.slice(0, 4).map((c, i) => ({ ...c, color: IN_COLORS[i % IN_COLORS.length] }));
    const rest = g.slice(4);
    if (rest.length) top.push({ name: 'Lainnya', value: rest.reduce((s, r) => s + r.value, 0), n: 0, color: GREY });
    return top;
  }, [incomeList]);

  // Kolom "tempat" (dari keterangan transaksi) hanya muncul kalau memang ada keterangannya —
  // dulu kolom ini penuh "Tanpa keterangan" yang tidak menjelaskan apa-apa.
  const hasPlaces = spendCats.some((c) => c.places.some((p) => p.name !== '—'));
  const cols = narrow || !hasPlaces ? 3 : 4;
  const W = narrow ? 420 : 1000;
  const XS = narrow ? [90, 184, 282] : cols === 4 ? [170, 400, 630, 850] : [230, 500, 770];
  const NW = narrow ? 9 : 12;
  const GAP = narrow ? 8 : 12;
  const MINH = narrow ? 20 : 22;
  const PAD = 44; // ruang label node tengah
  const layout = useMemo(() => {
    if (totalIn <= 0 && totalOut <= 0) return null;
    const big = Math.max(totalIn, totalOut);
    const c0: Omit<N, 'y' | 'h'>[] = incomeCats.map((c) => ({
      id: `in:${c.name}`,
      label: kat(c.name),
      value: c.value,
      color: c.color,
      col: 0,
      kind: 'in',
    }));
    if (totalOut > totalIn)
      c0.push({
        id: 'deficit',
        label: tr('Dari simpanan'),
        value: totalOut - totalIn,
        color: '#f43f5e',
        col: 0,
        kind: 'deficit',
      });
    const c1: Omit<N, 'y' | 'h'>[] = [
      {
        id: 'mid',
        label: totalOut > totalIn ? tr('Pengeluaran') : tr('Pemasukan'),
        value: big,
        color: 'var(--color-indigo-500)',
        col: 1,
        kind: 'mid',
      },
    ];
    const c2: Omit<N, 'y' | 'h'>[] = [];
    if (totalIn > totalOut)
      c2.push({ id: 'sisa', label: tr('Sisa'), value: totalIn - totalOut, color: '#22c55e', col: 2, kind: 'sisa' });
    for (const c of spendCats)
      c2.push({ id: `cat:${c.name}`, label: kat(c.name), value: c.value, color: c.color, col: 2, kind: 'cat', cat: c.name });
    const c3: Omit<N, 'y' | 'h'>[] = [];
    if (cols === 4) {
      for (const c of spendCats) {
        const top = c.places.filter((p) => p.name !== '—').slice(0, 3);
        if (!top.length) continue;
        const restVal = c.value - top.reduce((s, p) => s + p.value, 0);
        const restCount = c.places.length - top.length;
        for (const p of top)
          c3.push({
            id: `pl:${c.name}:${p.name}`,
            label: p.name,
            value: p.value,
            color: c.color,
            col: 3,
            kind: 'place',
            cat: c.name,
          });
        if (restVal > 0.5) {
          const onlyBlank = restCount === 1 && c.places.some((p) => p.name === '—');
          c3.push({
            id: `pl:${c.name}:__rest`,
            label: onlyBlank ? tr('Tanpa keterangan') : tr('{n} tempat lain', { n: restCount }),
            value: restVal,
            color: c.color,
            col: 3,
            kind: 'place',
            cat: c.name,
          });
        }
      }
    }
    const columns = [c0, c1, c2, ...(cols === 4 ? [c3] : [])];
    const maxNodes = Math.max(...columns.map((c) => c.length));
    const H = Math.max(narrow ? 340 : 420, maxNodes * (MINH + GAP) + 100);
    // Tinggi node = MINH + nilai × k: urutan & proporsi tetap, yang kecil tetap kelihatan.
    const k = Math.min(
      ...columns.map(
        (c) =>
          (H - GAP * (c.length - 1) - MINH * c.length) /
          Math.max(
            1,
            c.reduce((s, n) => s + n.value, 0),
          ),
      ),
    );
    const nodes = new Map<string, N>();
    columns.forEach((col) => {
      const stack = col.reduce((s, n) => s + MINH + n.value * k, 0) + GAP * (col.length - 1);
      let y = PAD + (H - stack) / 2;
      for (const n of col) {
        const h = MINH + n.value * k;
        nodes.set(n.id, { ...n, y, h });
        y += h + GAP;
      }
    });
    // Tautan dengan offset bertumpuk di sisi asal & tujuan.
    const outOff = new Map<string, number>();
    const inOff = new Map<string, number>();
    const links: L[] = [];
    const link = (from: string, to: string, value: number, cat?: string) => {
      const a = nodes.get(from)!;
      const b = nodes.get(to)!;
      const h0 = a.value > 0 ? (value / a.value) * a.h : 0;
      const h1 = b.value > 0 ? (value / b.value) * b.h : 0;
      const sy = a.y + (outOff.get(from) ?? 0);
      const ty = b.y + (inOff.get(to) ?? 0);
      outOff.set(from, (outOff.get(from) ?? 0) + h0);
      inOff.set(to, (inOff.get(to) ?? 0) + h1);
      links.push({
        from,
        to,
        value,
        color: a.kind === 'mid' ? b.color : a.color,
        toColor: b.kind === 'mid' ? a.color : b.color,
        cat,
        sy,
        ty,
        h0,
        h1,
      });
    };
    for (const n of c0) link(n.id, 'mid', n.value);
    for (const n of c2) link('mid', n.id, n.value, n.cat);
    for (const n of c3) link(`cat:${n.cat}`, n.id, n.value, n.cat);
    return { nodes: [...nodes.values()], links, H: H + PAD + 8, k };
  }, [incomeCats, spendCats, totalIn, totalOut, cols, narrow, GAP, MINH, tr, kat]);

  const active = hover ?? focus;
  const dim = (cat?: string) => (active ? cat !== active : false);
  const animKey = `${mode}-${year}-${month}-${cols}`;
  const pct = (v: number, of: number) => (of > 0 ? Math.round((v / of) * 100) : 0);
  const saveRate = totalIn > 0 ? Math.max(0, Math.round((net / totalIn) * 100)) : 0;
  const prevLabel = mode === 'tahunan' ? String(year - 1) : bln(month === 0 ? 11 : month - 1);
  const periodLong = mode === 'tahunan' ? tr('tahun {y}', { y: year }) : tgl(new Date(year, month, 1), { month: 'long', year: 'numeric' });
  // Bar alokasi di kartu utama: ke mana setiap rupiah pemasukan pergi (+ sisa).
  const allocBase = Math.max(totalIn, totalOut);
  const alloc = [
    ...spendCats.map((c) => ({ key: c.name, color: c.color, value: c.value })),
    ...(net > 0 ? [{ key: '__sisa', color: '#22c55e', value: net }] : []),
  ];
  const top = spendCats[0];
  const tips: string[] = [];
  if (top && totalOut > 0) tips.push(tr('{x} paling banyak makan uang: {p}% dari semua pengeluaran.', { x: kat(top.name), p: pct(top.value, totalOut) }));
  if (prevSpend.has && totalOut > 0) {
    const d = totalOut - prevSpend.total;
    const p = Math.round((Math.abs(d) / prevSpend.total) * 100);
    if (p >= 1) tips.push(tr(d > 0 ? 'Total keluar naik {p}% dibanding {m}.' : 'Total keluar turun {p}% dibanding {m}.', { p, m: prevLabel }));
  }
  if (totalIn > 0 && net > 0) tips.push(tr('{p}% pemasukan masih tersisa. Pindahkan sebagian ke tabungan biar tidak ikut terpakai.', { p: saveRate }));
  if (totalOut > totalIn && totalIn > 0) tips.push(tr('Pengeluaran lebih besar {a} dari pemasukan, selisihnya ditutup dari saldo.', { a: short(totalOut - totalIn) }));
  const fresh = !hasPlaces && spendCats.length > 0;

  return (
    <div className="mx-auto mb-12 max-w-6xl space-y-4 md:space-y-5">
      <style>{`@keyframes jejak-flow { to { stroke-dashoffset: -22; } } .jejak-flow { animation: jejak-flow 1.1s linear infinite; }`}</style>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 fsh-26 font-extrabold tracking-tight text-slate-900 md:fsh-30">
              {tr('Jejak Uang')} <Footprints size={24} className="text-emerald-500" />
            </h1>
            <p className="fs-14 text-slate-500">{tr('Dari mana uangmu datang, dan ke mana saja perginya.')}</p>
          </div>
          <HeaderSlot className="md:hidden" />
        </div>
        <div className="flex items-center gap-2">
          <LayoutGroup id="jejak-mode">
            <div className="flex gap-1 rounded-full bg-slate-100 p-1">
              {(['bulanan', 'tahunan'] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m);
                    setFocus(null);
                  }}
                  aria-pressed={mode === m}
                  className={cn(
                    'relative rounded-full px-4 py-1.5 fs-13 font-semibold capitalize',
                    mode === m ? 'text-slate-900' : 'text-slate-500',
                  )}
                >
                  {mode === m && (
                    <motion.span
                      layoutId={reduce ? undefined : 'jejak-mode-pill'}
                      className="absolute inset-0 rounded-full bg-white shadow-sm"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">{tr(m)}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
          <div className="flex items-center rounded-full bg-white ring-1 ring-slate-200">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={tr('Periode sebelumnya')}
              className="rounded-full p-2 text-slate-500 hover:bg-slate-50"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="min-w-[72px] text-center fs-13 font-bold text-slate-900">{periodLabel}</span>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={atLatest}
              aria-label={tr('Periode berikutnya')}
              className="rounded-full p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <HeaderSlot className="hidden md:flex" />
        </div>
      </div>

      {/* Kartu utama: ringkasan dalam satu kalimat + bar alokasi */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-500 p-5 text-white shadow-[0_18px_40px_-18px_var(--color-indigo-600)] md:p-7">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-fuchsia-300/20 blur-3xl" />
        <div className="relative grid gap-5 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div className="min-w-0">
            <p className="fs-12 font-semibold uppercase tracking-[0.14em] text-white/70">{periodLong}</p>
            {loading ? (
              <div className="mt-3 h-16 w-3/4 animate-pulse rounded-2xl bg-white/15" />
            ) : totalIn <= 0 && totalOut <= 0 ? (
              <p className="mt-2 fsh-22 font-bold leading-snug md:fsh-26">{tr('Belum ada uang masuk atau keluar yang tercatat.')}</p>
            ) : totalIn > 0 ? (
              <p className="mt-2 fsh-22 font-bold leading-snug md:fsh-28">
                {tr('{a} masuk, {b} sudah keluar.', { a: short(totalIn), b: short(totalOut) })}{' '}
                {net >= 0 ? (
                  <span style={{ color: '#bbf7d0' }}>{tr('Masih sisa {p}%.', { p: saveRate })}</span>
                ) : (
                  <span style={{ color: '#fecdd3' }}>{tr('Tekor {a}.', { a: short(-net) })}</span>
                )}
              </p>
            ) : (
              <p className="mt-2 fsh-22 font-bold leading-snug md:fsh-28">
                {tr('{a} keluar,', { a: short(totalOut) })}{' '}
                <span style={{ color: '#fecdd3' }}>{tr('belum ada pemasukan tercatat.')}</span>
              </p>
            )}
          </div>
          <dl className="grid grid-cols-3 gap-2">
            {[
              { k: tr('Masuk'), v: short(totalIn) },
              { k: tr('Keluar'), v: short(totalOut) },
              { k: net >= 0 ? tr('Sisa') : tr('Tekor'), v: short(Math.abs(net)) },
            ].map((x) => (
              <div key={x.k} className="min-w-0 rounded-2xl bg-white/12 px-3 py-2.5 ring-1 ring-white/15 backdrop-blur">
                <dt className="fs-11 font-semibold uppercase tracking-wide text-white/70">{x.k}</dt>
                <dd className="truncate fs-15 font-extrabold tabular-nums md:fsh-18">{x.v}</dd>
              </div>
            ))}
          </dl>
        </div>
        {!loading && allocBase > 0 && (
          <div className="relative mt-5">
            <div className="flex h-4 w-full overflow-hidden rounded-full p-[3px]" style={{ background: 'rgba(255,255,255,0.92)' }}>
              {alloc.map((a, i) => (
                <motion.button
                  key={a.key}
                  type="button"
                  aria-label={a.key === '__sisa' ? tr('Sisa') : kat(a.key)}
                  onClick={() => a.key !== '__sisa' && setFocus((f) => (f === a.key ? null : a.key))}
                  // Celah putih tipis antar-kategori supaya warna yang mirip tetap terpisah.
                  className="ml-[2px] h-full first:ml-0 first:rounded-l-full last:rounded-r-full"
                  style={{ background: a.color, opacity: active && a.key !== active ? 0.35 : 1 }}
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${(a.value / allocBase) * 100}%` }}
                  transition={{ duration: 0.8, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                />
              ))}
            </div>
            <p className="mt-2 fs-12 text-white/75">{tr('Tiap warna = satu kategori. Hijau = yang masih tersisa.')}</p>
          </div>
        )}
      </section>

      <section className="relative overflow-hidden rounded-[28px] bg-white p-3 ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:p-6">
        <div className="mb-1 px-2 pt-1 md:px-0 md:pt-0">
          <h2 className="fs-15 font-bold text-slate-900">{tr('Aliran uang')}</h2>
        </div>
        {loading ? (
          <div className="h-[380px] animate-pulse rounded-2xl bg-slate-50" />
        ) : !layout ? (
          <div className="py-16 text-center">
            <Footprints className="mx-auto text-slate-300" size={32} />
            <p className="mt-2 fs-15 font-semibold text-slate-800">{tr('Belum ada jejak di {m}', { m: periodLabel })}</p>
            <p className="fs-13 text-slate-500">{tr('Catat pemasukan & pengeluaran, nanti alirannya muncul di sini.')}</p>
          </div>
        ) : (
          <>
            <svg
              key={animKey}
              viewBox={`0 0 ${W} ${layout.H}`}
              className="h-auto w-full"
              role="img"
              aria-label={tr('Aliran uang {m}: masuk {a}, keluar {b}', { m: periodLabel, a: short(totalIn), b: short(totalOut) })}
            >
              <defs>
                <clipPath id="jejak-reveal">
                  <motion.rect
                    x="0"
                    y="0"
                    height={layout.H}
                    initial={{ width: reduce ? W : 0 }}
                    animate={{ width: W }}
                    transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
                  />
                </clipPath>
                {layout.links.map((l, i) => (
                  <linearGradient
                    key={i}
                    id={`jg-${i}`}
                    gradientUnits="userSpaceOnUse"
                    x1={XS[nodeCol(layout.nodes, l.from)] + NW}
                    x2={XS[nodeCol(layout.nodes, l.to)]}
                    y1="0"
                    y2="0"
                  >
                    <stop offset="0%" style={{ stopColor: l.color, stopOpacity: 0.34 }} />
                    <stop offset="100%" style={{ stopColor: l.toColor, stopOpacity: 0.34 }} />
                  </linearGradient>
                ))}
              </defs>
              <g clipPath="url(#jejak-reveal)">
                {layout.links.map((l, i) => {
                  const x0 = XS[nodeCol(layout.nodes, l.from)] + NW;
                  const x1 = XS[nodeCol(layout.nodes, l.to)];
                  const isDim = dim(l.cat) && l.cat !== undefined ? true : Boolean(active) && l.cat === undefined;
                  return (
                    <g
                      key={i}
                      style={{ opacity: isDim ? 0.12 : 1, transition: 'opacity 250ms' }}
                      onMouseEnter={() => l.cat && setHover(l.cat)}
                      onMouseLeave={() => setHover(null)}
                      onClick={() => l.cat && setFocus((f) => (f === l.cat ? null : l.cat!))}
                      className={l.cat ? 'cursor-pointer' : undefined}
                    >
                      <path d={ribbon(x0, l.sy, x1, l.ty, l.h0, l.h1)} fill={`url(#jg-${i})`} />
                      {!reduce && Math.min(l.h0, l.h1) >= 3 && (
                        <path
                          d={centerLine(x0, l.sy + l.h0 / 2, x1, l.ty + l.h1 / 2)}
                          fill="none"
                          stroke="white"
                          strokeOpacity={0.75}
                          strokeWidth={Math.min(3, Math.min(l.h0, l.h1) * 0.22)}
                          strokeLinecap="round"
                          strokeDasharray="0.5 21.5"
                          className="jejak-flow"
                          style={{ animationDelay: `${(i % 7) * -0.16}s` }}
                        />
                      )}
                    </g>
                  );
                })}
              </g>
              {layout.nodes.map((n, i) => {
                const x = XS[n.col];
                const isDim = active ? (n.cat ? n.cat !== active : n.kind !== 'mid') : false;
                const clickable = n.kind === 'cat' || n.kind === 'place';
                const labelLeft = n.col === 0;
                const tx = labelLeft ? x - 10 : n.kind === 'mid' ? x + NW / 2 : x + NW + 10;
                const ty = n.kind === 'mid' ? n.y - 22 : n.y + n.h / 2 - 6;
                const anchor = labelLeft ? 'end' : n.kind === 'mid' ? 'middle' : 'start';
                const maxChars = narrow ? 12 : n.col === 3 ? 22 : 18;
                // Label di kolom tengah menimpa pita warna → beri latar putih lembut supaya tetap terbaca.
                const fs1 = narrow ? 15 : 13;
                const fs2 = narrow ? 13 : 12;
                const pill = n.kind !== 'mid' && !labelLeft && layout.nodes.some((m) => m.col > n.col);
                const pillW = Math.max(clip(n.label, maxChars).length * fs1 * 0.58, short(n.value).length * fs2 * 0.58) + 14;
                return (
                  <g
                    key={n.id}
                    style={{ opacity: isDim ? 0.25 : 1, transition: 'opacity 250ms' }}
                    className={clickable ? 'cursor-pointer' : undefined}
                    onMouseEnter={() => n.cat && setHover(n.cat)}
                    onMouseLeave={() => setHover(null)}
                    onClick={() => n.cat && setFocus((f) => (f === n.cat ? null : n.cat!))}
                  >
                    <motion.rect
                      x={x}
                      y={n.y}
                      width={NW}
                      height={n.h}
                      rx={NW / 2}
                      initial={reduce ? false : { scaleY: 0, opacity: 0 }}
                      animate={{ scaleY: 1, opacity: 1 }}
                      transition={{ delay: 0.15 + n.col * 0.25 + (i % 8) * 0.02, duration: 0.45 }}
                      style={{ fill: n.color, transformOrigin: `${x + NW / 2}px ${n.y + n.h / 2}px`, transformBox: 'view-box' }}
                    />
                    {pill && (
                      <motion.rect
                        initial={reduce ? false : { opacity: 0 }}
                        animate={{ opacity: 0.92 }}
                        transition={{ delay: 0.35 + n.col * 0.25 }}
                        x={tx - 6}
                        y={ty - fs1 - 3}
                        width={pillW}
                        height={fs1 + fs2 + (narrow ? 13 : 15)}
                        rx={8}
                        // var(--web-surface) hanya ada di mode gelap web (.web-dark); selain itu putih.
                        style={{ fill: 'var(--web-surface, #fff)', filter: 'drop-shadow(0 1px 2px rgba(15,23,42,0.08))' }}
                      />
                    )}
                    <motion.text
                      initial={reduce ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.35 + n.col * 0.25 }}
                      x={tx}
                      y={ty}
                      textAnchor={anchor}
                      className="fill-slate-900 font-semibold"
                      style={{
                        fontSize: fs1,
                        paintOrder: 'stroke',
                        stroke: 'var(--web-surface, #fff)',
                        strokeWidth: 4,
                        strokeLinejoin: 'round',
                      }}
                    >
                      {n.kind === 'mid' && (
                        <tspan
                          x={tx}
                          dy="-14"
                          className="fill-slate-400"
                          style={{ fontSize: narrow ? 10 : 11, letterSpacing: 1 }}
                        >
                          {n.label.toUpperCase()}
                        </tspan>
                      )}
                      <tspan x={tx} dy={n.kind === 'mid' ? 15 : 0}>
                        {n.kind === 'mid' ? short(n.value) : clip(n.label, maxChars)}
                      </tspan>
                      {n.kind !== 'mid' && (
                        <tspan
                          x={tx}
                          dy={narrow ? 13 : 15}
                          className={n.kind === 'deficit' ? 'fill-rose-500' : 'fill-slate-400'}
                          style={{ fontSize: fs2, fontWeight: 500 }}
                        >
                          {short(n.value)}
                        </tspan>
                      )}
                    </motion.text>
                  </g>
                );
              })}
            </svg>
            <p className="mt-1 text-center fs-12 text-slate-400">
              {focus ? tr('Ketuk lagi untuk kembali') : tr('Ketuk kategori untuk mengikuti uangnya')}
              {totalOut > totalIn ? ` · ${tr('"Dari simpanan" = kekurangan yang ditutup dari saldo/tabungan')}` : ''}
            </p>
          </>
        )}
      </section>

      {!loading && layout && (
        <div className="grid gap-4 md:grid-cols-[1.5fr_1fr] md:gap-5">
          {/* Ke mana perginya: daftar kategori, ketuk untuk lihat tempatnya */}
          <section className="rounded-[28px] bg-white p-4 ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="fs-15 font-bold text-slate-900">{tr('Ke mana perginya')}</h2>
              {prevSpend.has && <span className="fs-12 text-slate-400">vs {prevLabel}</span>}
            </div>
            {spendCats.length === 0 ? (
              <p className="mt-3 fs-13 text-slate-500">{tr('Belum ada pengeluaran di periode ini.')}</p>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {spendCats.map((c, i) => {
                  const open = focus === c.name;
                  const prev = c.members.reduce((s, m) => s + (prevSpend.byCat.get(m) ?? 0), 0);
                  const delta = prev > 0 ? Math.round(((c.value - prev) / prev) * 100) : null;
                  const named = c.places.filter((p) => p.name !== '—');
                  return (
                    <li key={c.name}>
                      <button
                        type="button"
                        onClick={() => setFocus((f) => (f === c.name ? null : c.name))}
                        onMouseEnter={() => setHover(c.name)}
                        onMouseLeave={() => setHover(null)}
                        aria-expanded={open}
                        className={cn(
                          'relative w-full overflow-hidden rounded-2xl px-3.5 py-3 text-left transition-colors',
                          open ? 'bg-slate-100' : 'bg-slate-50 hover:bg-slate-100',
                        )}
                      >
                        <motion.span
                          aria-hidden
                          className="absolute inset-y-0 left-0"
                          style={{ background: `${c.color}1f` }}
                          initial={reduce ? false : { width: 0 }}
                          animate={{ width: `${pct(c.value, totalOut)}%` }}
                          transition={{ duration: 0.7, delay: 0.1 + Math.min(i, 8) * 0.04 }}
                        />
                        <span className="relative flex items-center gap-3">
                          <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: c.color }} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate fs-14 font-bold text-slate-900">{kat(c.name)}</span>
                            <span className="block fs-12 text-slate-500">
                              {pct(c.value, totalOut)}% · {tr('{n} transaksi', { n: c.n })}
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block fs-14 font-extrabold tabular-nums text-slate-900">{short(c.value)}</span>
                            {delta !== null && delta !== 0 && (
                              <span
                                className={cn(
                                  'inline-flex items-center gap-0.5 fs-11 font-bold',
                                  delta > 0 ? 'text-rose-500' : 'text-emerald-600',
                                )}
                              >
                                {delta > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                                {Math.abs(delta) > 999 ? '>999' : Math.abs(delta)}%
                              </span>
                            )}
                          </span>
                          <ChevronDown
                            size={16}
                            className={cn('shrink-0 text-slate-400 transition-transform', open && 'rotate-180')}
                          />
                        </span>
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.ul
                            initial={reduce ? false : { height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden pl-6"
                          >
                            {(named.length ? c.places : []).map((p) => (
                              <li key={p.name} className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 pr-2 fs-13 last:border-0">
                                <span className="min-w-0 truncate text-slate-700">
                                  {p.name === '—' ? tr('Tanpa keterangan') : p.name}{' '}
                                  <span className="text-slate-400">· {p.n}×</span>
                                </span>
                                <span className="shrink-0 font-semibold tabular-nums text-slate-900">{short(p.value)}</span>
                              </li>
                            ))}
                            {!named.length && (
                              <li className="py-2.5 pr-2 fs-12 text-slate-500">
                                {tr('Transaksi {x} belum diberi keterangan. Isi kolom catatan (mis. “Warteg Bu Sri”) supaya kelihatan uangnya habis di mana.', { x: kat(c.name) })}
                              </li>
                            )}
                            {c.members.length > 1 && (
                              <li className="py-2 pr-2 fs-12 text-slate-400">{tr('Gabungan: {x}', { x: c.members.map(kat).join(', ') })}</li>
                            )}
                          </motion.ul>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="space-y-4 md:space-y-5">
            {/* Dari mana datangnya */}
            <section className="rounded-[28px] bg-white p-4 ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:p-5">
              <h2 className="fs-15 font-bold text-slate-900">{tr('Dari mana datangnya')}</h2>
              {incomeCats.length === 0 ? (
                <p className="mt-3 fs-13 text-slate-500">{tr('Belum ada pemasukan tercatat di periode ini.')}</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {incomeCats.map((c) => (
                    <li key={c.name}>
                      <div className="flex items-center justify-between gap-3 fs-13">
                        <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-800">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
                          <span className="truncate">{kat(c.name)}</span>
                        </span>
                        <span className="shrink-0 font-bold tabular-nums text-slate-900">
                          {short(c.value)} <span className="font-medium text-slate-400">· {pct(c.value, totalIn)}%</span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: c.color }}
                          initial={reduce ? false : { width: 0 }}
                          animate={{ width: `${pct(c.value, totalIn)}%` }}
                          transition={{ duration: 0.7 }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {tips.length > 0 && (
              <section className="rounded-[28px] bg-amber-50/70 p-4 ring-1 ring-amber-100 md:p-5">
                <h2 className="flex items-center gap-2 fs-15 font-bold text-slate-900">
                  <Lightbulb size={16} className="text-amber-500" /> {tr('Yang kelihatan dari jejakmu')}
                </h2>
                <ul className="mt-2.5 space-y-2">
                  {tips.map((t) => (
                    <li key={t} className="flex gap-2 fs-13 leading-relaxed text-slate-700">
                      <Sparkles size={13} className="mt-1 shrink-0 text-amber-500" /> {t}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {fresh && (
              <p className="px-1 fs-12 leading-relaxed text-slate-400">
                {tr('Tips: isi catatan saat mencatat transaksi (nama warung, toko, aplikasi). Nanti Jejak Uang bisa menunjukkan tempat-tempat yang paling sering kamu datangi.')}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function nodeCol(nodes: N[], id: string) {
  return nodes.find((n) => n.id === id)?.col ?? 0;
}

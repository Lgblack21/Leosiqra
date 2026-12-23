'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { Check, Loader2, RefreshCw, Search, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { NumberInput } from '@/components/ui/NumberInput';
import { LogoImage } from '@/components/ui/LogoImage';
import { useFeedback } from '@/components/ui/Feedback';
import { investmentService, loadMarket, type MarketBond, type MarketFund } from '@/lib/services/investmentService';
import { accountService, type Account } from '@/lib/services/accountService';
import { isCreditAccountType } from '@/lib/creditCard';
import { loadPopularCoins, searchCoins } from '@/lib/coingecko';
import { cn, formatMoney, toLocalDateString } from '@/lib/utils';
import { BI_RATE, kuponBerlaku, sbnBerjalan, type SeriSbn } from '@/lib/sbnRitel';
import { TeksBebas, useTeks, type Teks } from '@/lib/bahasa/teks';

// Simpan TETAP lewat investmentService.entry: satu batch atomik di server yang memotong saldo rekening
// sumber & mencatat transaksi tertaut. Worker belum mengonversi mata uang posisi ↔ rekening, jadi
// saham berharga USD hanya boleh dibayar dari rekening USD.

export type InvestKind = 'idx' | 'us' | 'crypto' | 'emas' | 'reksadana' | 'obligasi' | 'lainnya' | 'deposito';
type Kind = InvestKind;
type Pick = { symbol: string; name: string; logoUrl?: string; exchangeCode?: string; coinId?: string; fund?: MarketFund; bond?: MarketBond };
const FREQ: Record<string, Teks> = { M: 'bulanan', Q: 'per 3 bulan', S: 'per 6 bulan', A: 'tahunan' };
const persen = (r: number | null) => (r == null ? '—' : `${(r * 100).toLocaleString('id-ID', { maximumFractionDigits: 3 })}%`);
// Pencarian sederhana: semua kata yang diketik harus ada di nama/kode.
const cocok = (teks: string, term: string) => {
  const t = teks.toLowerCase();
  return term.toLowerCase().split(/\s+/).filter(Boolean).every((w) => t.includes(w));
};
type Live = { price: number; currency: string };

const KINDS: { id: Kind; label: Teks; emoji: string; auto?: boolean }[] = [
  { id: 'idx', label: 'Saham Indonesia', emoji: '📈', auto: true },
  { id: 'crypto', label: 'Kripto', emoji: '🪙', auto: true },
  { id: 'us', label: 'Saham AS & ETF', emoji: '🗽', auto: true },
  { id: 'emas', label: 'Emas', emoji: '🥇' },
  { id: 'reksadana', label: 'Reksa dana', emoji: '🧺', auto: true },
  { id: 'obligasi', label: 'Obligasi / SBN', emoji: '📜', auto: true },
  { id: 'deposito', label: 'Deposito', emoji: '🏦' },
  { id: 'lainnya', label: 'Lainnya', emoji: '✨' },
];
const UNIT: Record<Exclude<Kind, 'deposito'>, Teks> = {
  idx: 'lembar',
  us: 'lembar',
  crypto: 'koin',
  emas: 'gram',
  reksadana: 'unit',
  obligasi: 'rupiah nominal',
  lainnya: 'unit',
};
const CATEGORY: Partial<Record<Kind, string>> = {
  crypto: 'Kripto',
  emas: 'Emas',
  reksadana: 'Reksa Dana',
  obligasi: 'Obligasi',
  lainnya: 'Lainnya',
};
const PLATFORMS: Partial<Record<Kind, string[]>> = {
  idx: ['Stockbit', 'Ajaib', 'IPOT', 'Bibit', 'Pluang', 'Mirae'],
  us: ['Gotrade', 'Pluang', 'Stockbit', 'Ajaib', 'Interactive Brokers'],
  crypto: ['Indodax', 'Tokocrypto', 'Pintu', 'Binance', 'Pluang', 'Reku'],
  emas: ['Pegadaian', 'Logam Mulia', 'Tring', 'Pluang', 'Bibit', 'Fisik'],
  reksadana: ['Bibit', 'Bareksa', 'Ajaib', 'Stockbit', 'Bank'],
  obligasi: ['Bibit', 'Bareksa', 'Bank', 'Sekuritas'],
};
const NAME_HINT: Partial<Record<Kind, Teks>> = {
  emas: 'mis. Emas Antam',
  reksadana: 'mis. Sucorinvest Money Market Fund',
  obligasi: 'mis. ORI027T3',
  lainnya: 'mis. P2P, kebun, koleksi',
};

export function AddInvestmentModal({
  isOpen,
  onClose,
  onDeposito,
  initialKind = 'idx',
}: {
  isOpen: boolean;
  onClose: () => void;
  onDeposito: () => void;
  /** Jenis yang langsung terpilih saat dibuka (mis. dari tombol "+ Saham" / "+ Lainnya"). */
  initialKind?: Exclude<InvestKind, 'deposito'>;
}) {
  const reduce = useReducedMotion();
  const { toast } = useFeedback();
  const { b, tr, trBebas, kat, tgl } = useTeks();
  const tglPendek = useCallback(
    (d: string) => tgl(new Date(`${d}T00:00:00`), { day: 'numeric', month: 'short', year: 'numeric' }),
    [tgl],
  );
  const [kind, setKind] = useState<Kind>('idx');
  const [auto, setAuto] = useState(true);
  // Obligasi › SBR/ST (tidak diperdagangkan): seri, kupon & jatuh tempo dari bukti beli; nilai = nominal.
  const [sbn, setSbn] = useState(false);
  const [sbnSeri, setSbnSeri] = useState<SeriSbn | null>(null);
  const [sbnKode, setSbnKode] = useState('');
  const [sbnKupon, setSbnKupon] = useState('');
  const [sbnJt, setSbnJt] = useState('');
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Pick[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [live, setLive] = useState<Live | null>(null);
  const [priceState, setPriceState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [lot, setLot] = useState(true);
  const [avg, setAvg] = useState('');
  const [cur, setCur] = useState('');
  const [platform, setPlatform] = useState('');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState('');
  const [date, setDate] = useState(toLocalDateString());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const seq = useRef(0);
  // Harga emas per gram yang dipakai menghitung nilai emas (buyback Antam yang diisi user, atau harga dunia).
  const [goldRef, setGoldRef] = useState<{ perGram: number; source: 'buyback' | 'dunia' } | null>(null);

  const meta = KINDS.find((k) => k.id === kind)!;
  const isAuto = Boolean(meta.auto) && auto && !sbn;
  const sbnList = useMemo(() => sbnBerjalan(toLocalDateString()), []);
  const isStock = kind === 'idx' || kind === 'us';

  const reset = (k: Kind = 'idx') => {
    setKind(k);
    setAuto(true);
    setSbn(false);
    setSbnSeri(null);
    setSbnKode('');
    setSbnKupon('');
    setSbnJt('');
    setQ('');
    setResults(null);
    setPicked(null);
    setLive(null);
    setPriceState('idle');
    setName('');
    setQty('');
    setLot(true);
    setAvg('');
    setCur('');
    setPlatform('');
    setError('');
    setDate(toLocalDateString());
  };

  useEffect(() => {
    if (isOpen) reset(initialKind);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya saat form dibuka
  }, [isOpen]);
  useEffect(() => {
    if (!isOpen || kind !== 'emas' || goldRef) return;
    let alive = true;
    investmentService
      .refreshPrices()
      .then((r) => alive && r.gold.perGram && setGoldRef({ perGram: r.gold.perGram, source: r.gold.source }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [isOpen, kind, goldRef]);

  useEffect(() => {
    if (!isOpen) return;
    accountService
      .getUserAccounts('session')
      .then((a) => {
        const list = a.filter((x) => !isCreditAccountType(x.type));
        setAccounts(list);
        // Rekening terpilih otomatis (yang saldonya terbesar) — sebelumnya tombol simpan mati tanpa penjelasan
        // sampai rekening diketuk.
        setAccountId((cur) => (cur && list.some((x) => x.id === cur) ? cur : ([...list].sort((x, y) => (Number(y.balance) || 0) - (Number(x.balance) || 0))[0]?.id ?? '')));
      })
      .catch(() => setAccounts([]));
  }, [isOpen]);

  // Cari ticker / koin (debounce), hasil basi dibuang.
  useEffect(() => {
    if (!isOpen || !isAuto || picked) return;
    const id = ++seq.current;
    const term = q.trim();
    if ((isStock || kind === 'reksadana') && term.length < 2) {
      setResults(null);
      return;
    }
    setSearching(true);
    const t = setTimeout(
      async () => {
        try {
          let list: Pick[] = [];
          if (kind === 'reksadana') {
            const funds = await loadMarket('funds');
            list = funds
              .filter((f) => cocok(`${f.n} ${f.m}`, term))
              .slice(0, 15)
              .map((f) => ({ symbol: f.n, name: [f.t, f.m, f.c === 'USD' ? 'USD' : '', f.s ? tr('Syariah') : ''].filter(Boolean).join(' · '), fund: f }));
          } else if (kind === 'obligasi') {
            const bonds = await loadMarket('bonds');
            // Tanpa kata kunci: SBN ritel (ORI/SR) terbaru dulu.
            const base = term ? bonds.filter((b) => cocok(`${b.c} ${b.n}`, term)) : bonds.filter((b) => /^(ORI|SR)\d/.test(b.c)).sort((a, z) => z.m.localeCompare(a.m));
            list = base.slice(0, 15).map((b) => ({ symbol: b.c, name: tr('Kupon {a} · jatuh tempo {t}', { a: persen(b.r), t: tglPendek(b.m) }), bond: b }));
          } else if (kind === 'crypto') {
            const coins = term ? await searchCoins(term) : await loadPopularCoins();
            list = coins
              .slice(0, 12)
              .map((c) => ({ symbol: c.symbol, name: c.name, logoUrl: c.logoUrl, coinId: c.id }));
          } else {
            const items = await investmentService.searchStocks(term);
            list = items
              .filter((s) => (kind === 'idx' ? s.exchangeCode === 'IDX' : s.exchangeCode !== 'IDX'))
              .slice(0, 12)
              .map((s) => ({ symbol: s.symbol, name: s.name, logoUrl: s.logoUrl, exchangeCode: s.exchangeCode }));
          }
          if (seq.current === id) setResults(list);
        } catch {
          if (seq.current === id) setResults([]);
        } finally {
          if (seq.current === id) setSearching(false);
        }
      },
      term ? 350 : 0,
    );
    return () => clearTimeout(t);
  }, [q, kind, isAuto, isStock, picked, isOpen, tr, tglPendek]);

  const fetchPrice = async (p: Pick, fillAvg: boolean) => {
    setPriceState('loading');
    try {
      let res: Live;
      if (p.fund) {
        setLive({ price: p.fund.v, currency: p.fund.c });
        setPriceState('idle');
        if (fillAvg) setAvg((v) => v || String(p.fund!.v));
        return;
      }
      if (p.bond) {
        // Harga obligasi = % dari nominal. Belum pernah ditransaksikan (mis. baru terbit) → 100%.
        setLive({ price: (p.bond.p ?? 100) / 100, currency: p.bond.cur || 'IDR' });
        setPriceState('idle');
        if (fillAvg) setAvg((v) => v || '100');
        return;
      }
      if (p.coinId) {
        const r = await fetch(
          `/api/market/coingecko/simple/price?ids=${encodeURIComponent(p.coinId)}&vs_currencies=idr`,
        );
        if (!r.ok) throw new Error('harga');
        const d = (await r.json()) as Record<string, { idr?: number }>;
        const price = d[p.coinId]?.idr;
        if (typeof price !== 'number' || !(price > 0)) throw new Error('harga');
        res = { price, currency: 'IDR' };
      } else {
        const d = await investmentService.getStockPrice(p.symbol, p.exchangeCode || 'IDX');
        if (!(d.price > 0)) throw new Error('harga');
        res = { price: d.price, currency: d.currency || (p.exchangeCode === 'IDX' ? 'IDR' : 'USD') };
      }
      setLive(res);
      setPriceState('idle');
      if (fillAvg) setAvg((v) => v || String(Math.round(res.price * 100) / 100));
    } catch {
      setLive(null);
      setPriceState('error');
    }
  };
  const choose = (p: Pick) => {
    setPicked(p);
    setResults(null);
    setQ('');
    void fetchPrice(p, true);
  };

  // Hitungan ringkasan (mata uang posisi).
  const currency = kind === 'us' ? live?.currency || 'USD' : isAuto && picked?.fund ? picked.fund.c : 'IDR';
  // Obligasi: jumlah = nominal (Rp), harga diisi dalam % dari nominal (disimpan sebagai pecahan, 100% = 1).
  const pct = kind === 'obligasi' ? 100 : 1;
  const qtyNum = parseFloat(qty) || 0;
  // Reksa dana diisi UANG (total dibeli), bukan unit: otomatis → unit = uang ÷ NAB saat beli; manual → disimpan per rupiah.
  const rdUang = kind === 'reksadana';
  const rdAuto = rdUang && isAuto;
  const avgNum = sbn || (rdUang && !isAuto) ? 1 : (parseFloat(avg) || 0) / pct;
  const units =
    kind === 'idx' && lot ? qtyNum * 100 : rdAuto ? (avgNum > 0 ? Math.round((qtyNum / avgNum) * 1e6) / 1e6 : 0) : qtyNum;
  // Emas: nilai sekarang langsung pakai harga emas hari ini (sama dengan yang dipakai pembaruan otomatis).
  const curNum = sbn
    ? 1
    : isAuto
      ? (live?.price ?? 0)
      : kind === 'emas'
        ? (goldRef?.perGram ?? 0)
        : rdUang
          ? qtyNum > 0 && parseFloat(cur) > 0 ? parseFloat(cur) / qtyNum : 0
          : (parseFloat(cur) || 0) / pct;
  const cost = rdUang ? qtyNum : units * avgNum;
  const value = curNum > 0 ? units * curNum : 0;
  const gain = value > 0 ? value - cost : 0;
  const account = accounts.find((a) => a.id === accountId);
  const currencyMismatch = account && (account.currency || 'IDR') !== currency;
  const lowBalance = account && !currencyMismatch && cost > (Number(account.balance) || 0);
  const kuponNum = (parseFloat(sbnKupon.replace(',', '.')) || 0) / 100;
  const label = sbn ? sbnKode.trim().toUpperCase() : isAuto ? picked?.symbol : name.trim();
  const canSave = Boolean(label) && units > 0 && avgNum > 0 && accountId && !currencyMismatch && !saving && (!sbn || (kuponNum > 0 && kuponNum < 0.5));
  const unitWord = tr(kind === 'idx' ? (lot ? 'lot' : 'lembar') : kind === 'deposito' ? 'unit' : UNIT[kind]);
  // Satuan harga: selalu per lembar untuk saham, walau jumlahnya diisi per lot.
  const unitHarga = isStock ? tr('lembar') : unitWord;
  // Kenapa tombol simpan belum aktif — dikatakan terus terang di dekat tombolnya.
  const missing = [
    sbn && !(kuponNum > 0) && tr('isi kupon'),
    !label && tr(sbn ? 'pilih/isi seri' : isAuto ? (isStock ? 'pilih kode saham' : kind === 'reksadana' ? 'pilih reksa dana' : kind === 'obligasi' ? 'pilih seri' : 'pilih koin') : isStock ? 'isi kode saham' : 'isi nama'),
    !(units > 0) && rdUang ? tr('isi total dibeli') : !(units > 0) && tr('isi jumlah {a}', { a: unitWord }),
    !(avgNum > 0) && tr('isi harga beli'),
    !accountId && tr('pilih rekening'),
  ].filter(Boolean) as string[];

  const save = async () => {
    if (!canSave || !label) return;
    setSaving(true);
    setError('');
    try {
      const common = {
        currency,
        platform: platform || undefined,
        accountId,
        dateInvested: date,
        currentValue: value > 0 ? Math.round(value * 100) / 100 : undefined,
        logoUrl: picked?.logoUrl || undefined,
      };
      if (isStock) {
        const code = (isAuto ? picked!.symbol : name).trim().toUpperCase();
        await investmentService.entry({
          ...common,
          type: 'Saham',
          transactionType: 'Beli',
          name: code,
          stockCode: code,
          exchangeCode: isAuto
            ? picked!.exchangeCode || (kind === 'idx' ? 'IDX' : 'NASDAQ')
            : kind === 'idx'
              ? 'IDX'
              : 'NASDAQ',
          sharesCount: units,
          pricePerShare: avgNum,
          category: 'Saham',
        });
      } else {
        await investmentService.entry({
          ...common,
          type: 'Lainnya',
          transactionType: 'Pembelian',
          name: kind === 'crypto' && isAuto ? `${picked!.name} (${picked!.symbol})` : isAuto || sbn ? label : name.trim(),
          ...(isAuto && picked?.fund ? { stockCode: picked.fund.i, exchangeCode: 'RD' } : {}),
          ...(isAuto && picked?.bond ? { stockCode: picked.bond.c, exchangeCode: 'OBL' } : {}),
          ...(sbn ? { stockCode: label, exchangeCode: 'SBN', sbn: { kupon: kuponNum, jatuhTempo: sbnJt || undefined, mengambang: Boolean(sbnSeri) } } : {}),
          quantity: units,
          unit: kind === 'obligasi' ? 'Nominal' : rdUang && !isAuto ? 'Rupiah' : kind === 'crypto' ? 'Koin' : kind === 'emas' ? 'Gram' : 'Unit',
          // Reksa dana otomatis: harga per unit = uang ÷ unit (modal tercatat pas sebesar uang yang dibeli).
          pricePerUnit: rdAuto && units > 0 ? qtyNum / units : avgNum,
          category: CATEGORY[kind],
        });
      }
      toast.success(tr('{a} tersimpan di portofolio.', { a: label }));
      reset();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? trBebas(e.message) : tr('Gagal menyimpan investasi. Coba lagi.'));
    } finally {
      setSaving(false);
    }
  };

  const selectKind = (k: Kind) => {
    // Deposito pakai form-nya sendiri — dibuka DI ATAS popup ini (popup Tambah
    // investasi tetap terbuka di belakang, tidak hilang).
    if (k === 'deposito') {
      onDeposito();
      return;
    }
    reset(k);
  };
  const field =
    'w-full rounded-2xl border-none bg-slate-50 px-4 py-3 fs-15 font-semibold text-slate-800 ring-1 ring-transparent placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:ring-slate-300';
  const lbl = 'pl-1 fs-12 font-semibold text-slate-500';
  const platforms = useMemo(() => PLATFORMS[kind] ?? [], [kind]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        reset();
        onClose();
      }}
      title={tr('Tambah investasi')}
      maxWidth="max-w-xl"
    >
      <div className="space-y-5">
        {error && (
          <div className="rounded-2xl border border-rose-100 bg-rose-50 p-3.5 text-sm font-medium text-rose-600">
            <TeksBebas isi={error} />
          </div>
        )}

        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar sm:grid sm:grid-cols-4 sm:overflow-visible">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => selectKind(k.id)}
              aria-pressed={kind === k.id}
              className={cn(
                'flex w-[92px] shrink-0 flex-col items-center gap-1 rounded-2xl px-2 py-2.5 text-center transition-all sm:w-auto',
                kind === k.id ? 'bg-slate-900 text-white shadow-md' : 'bg-slate-50 text-slate-700 hover:bg-slate-100',
              )}
            >
              <span aria-hidden className="fsh-20 leading-none">
                {k.emoji}
              </span>
              <span className="line-clamp-2 fs-11 font-semibold leading-tight">{k.id === 'lainnya' ? kat('Lainnya') : tr(k.label)}</span>
            </button>
          ))}
        </div>

        {meta.auto ? (
          <LayoutGroup id="inv-mode">
            <div className="flex w-fit gap-1 rounded-full bg-slate-100 p-1">
              {[
                { v: 'auto', t: tr('Harga otomatis') },
                ...(kind === 'obligasi' ? [{ v: 'sbn', t: 'SBR / ST' }] : []),
                { v: 'manual', t: tr('Manual') },
              ].map((m) => (
                <button
                  key={m.t}
                  type="button"
                  onClick={() => {
                    setAuto(m.v === 'auto');
                    setSbn(m.v === 'sbn');
                    if (m.v === 'sbn') setAvg('100');
                    setPicked(null);
                    setLive(null);
                    setPriceState('idle');
                  }}
                  aria-pressed={(sbn ? 'sbn' : auto ? 'auto' : 'manual') === m.v}
                  className={cn(
                    'relative rounded-full px-4 py-1.5 fs-13 font-semibold',
                    (sbn ? 'sbn' : auto ? 'auto' : 'manual') === m.v ? 'text-slate-900' : 'text-slate-500',
                  )}
                >
                  {(sbn ? 'sbn' : auto ? 'auto' : 'manual') === m.v && (
                    <motion.span
                      layoutId={reduce ? undefined : 'inv-mode-pill'}
                      className="absolute inset-0 rounded-full bg-white shadow-sm"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">{m.t}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
        ) : (
          kind === 'emas' ? (
            <div className="space-y-2 rounded-2xl bg-amber-50 px-3.5 py-3 fs-12 text-amber-900">
              <p>
                {tr('Cukup isi berapa gram dan harga belimu.')} <b>{tr('Nilainya ikut harga emas otomatis setiap hari')}</b>{' '}
                {tr(goldRef?.source === 'buyback' ? '(pakai harga buyback Antam yang kamu isi di Investasiku).' : '(harga emas dunia, perkiraan — bisa diganti harga buyback Antam di Investasiku).')}
              </p>
              {goldRef && (
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    {tr('Hari ini ≈')} <b>{tr('{a}/gram', { a: formatMoney(goldRef.perGram, 'IDR') })}</b>
                  </span>
                  {!avg && (
                    <button
                      type="button"
                      onClick={() => setAvg(String(goldRef.perGram))}
                      className="rounded-full bg-white px-3 py-1 font-bold text-amber-800 ring-1 ring-amber-200"
                    >
                      {tr('Pakai sebagai harga beli')}
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="rounded-2xl bg-slate-50 px-3.5 py-2.5 fs-12 text-slate-600">
              {tr('Nilainya kamu isi sendiri — belum ada sumber harga otomatis. Isi “harga sekarang” kalau tahu, atau biarkan kosong.')}
            </p>
          )
        )}
        {meta.auto && auto && !sbn && (kind === 'reksadana' || kind === 'obligasi') && !picked && (
          kind === 'reksadana' ? (
            <p className="rounded-2xl bg-emerald-50 px-3.5 py-2.5 fs-12 text-emerald-900">
              {tr('Cari nama reksa danamu (mis. “sucor money”).')} <b>{tr('Nilainya ikut NAB terbaru setiap hari kerja.')}</b>
            </p>
          ) : (
            <p className="rounded-2xl bg-emerald-50 px-3.5 py-2.5 fs-12 text-emerald-900">
              {tr('Pilih seri (ORI, SR, FR, PBS, obligasi korporasi).')} <b>{tr('Nilainya ikut harga pasar terakhir')}</b>
              {tr('; kupon & jatuh tempo ikut tampil. SBR/ST tidak diperdagangkan — pakai')} <b>{tr('Manual')}</b>
              {tr(', nilainya = nominal.')}
            </p>
          )
        )}

        {isAuto ? (
          picked ? (
            <div className="web-keep flex items-center gap-3 rounded-[22px] bg-gradient-to-br from-slate-900 to-indigo-950 p-4 text-white">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#fff]">
                <LogoImage
                  src={picked.logoUrl}
                  alt={picked.symbol}
                  fallbackText={picked.symbol.slice(0, 4)}
                  className="h-full w-full object-contain p-1"
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn('font-extrabold', picked.fund ? 'line-clamp-2 fs-14' : 'fs-17')}>{picked.symbol}</p>
                <p className="truncate fs-12 text-white/60">
                  {picked.name}
                  {picked.exchangeCode ? ` · ${picked.exchangeCode}` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className="fs-11 text-white/50">{picked.fund ? tr('NAB {a}', { a: tglPendek(picked.fund.d) }) : picked.bond ? (picked.bond.p ? tr('Harga {a}', { a: picked.bond.d ? tglPendek(picked.bond.d) : '' }) : tr('Harga (nominal)')) : tr('Harga terbaru')}</p>
                {priceState === 'loading' ? (
                  <Loader2 size={16} className="ml-auto animate-spin" />
                ) : live && picked.bond ? (
                  <p className="fs-16 font-extrabold tabular-nums">{(live.price * 100).toLocaleString('id-ID', { maximumFractionDigits: 3 })}%</p>
                ) : live ? (
                  <p className="fs-16 font-extrabold tabular-nums">{formatMoney(live.price, live.currency)}</p>
                ) : (
                  <p className="fs-12 text-amber-300">{tr('Gagal dimuat')}</p>
                )}
                <button
                  type="button"
                  onClick={() => fetchPrice(picked, false)}
                  hidden={Boolean(picked.fund || picked.bond)}
                  className="mt-0.5 inline-flex items-center gap-1 fs-11 text-white/60 hover:text-white"
                >
                  <RefreshCw size={11} /> {tr('Muat ulang')}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPicked(null);
                  setLive(null);
                  setAvg('');
                }}
                aria-label={tr('Ganti aset')}
                className="ml-1 rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={
                    kind === 'reksadana'
                      ? tr('Cari reksa dana, mis. sucor money market')
                      : kind === 'obligasi'
                        ? tr('Cari seri, mis. ORI026 atau FR0100')
                        : kind === 'crypto'
                      ? tr('Cari koin, mis. BTC atau Solana')
                      : kind === 'idx'
                        ? tr('Cari kode saham, mis. BBCA')
                        : tr('Cari ticker, mis. AAPL atau VOO')
                  }
                  aria-label={tr('Cari ticker')}
                  className={cn(field, 'rounded-full pl-11')}
                />
                {searching && (
                  <Loader2
                    size={16}
                    className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-slate-400"
                  />
                )}
              </div>
              <AnimatePresence initial={false}>
                {results && (
                  <motion.ul
                    initial={reduce ? false : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-2xl bg-white ring-1 ring-slate-200"
                  >
                    {results.length === 0 ? (
                      <li className="px-4 py-4 text-center fs-13 text-slate-500">
                        {tr('Tidak ketemu. Coba kode lain atau pakai')}{' '}
                        <button
                          type="button"
                          onClick={() => setAuto(false)}
                          className="font-semibold text-slate-900 underline"
                        >
                          {tr('Manual')}
                        </button>
                        .
                      </li>
                    ) : (
                      results.map((r) => (
                        <li key={`${r.symbol}-${r.exchangeCode ?? r.coinId}`}>
                          <button
                            type="button"
                            onClick={() => choose(r)}
                            className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-slate-50"
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-50 ring-1 ring-slate-100">
                              <LogoImage
                                src={r.logoUrl}
                                alt={r.symbol}
                                fallbackText={r.symbol.slice(0, 3)}
                                className="h-full w-full object-contain p-0.5"
                              />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block fs-14 font-bold text-slate-900">{r.symbol}</span>
                              <span className="block truncate fs-12 text-slate-500">{r.name}</span>
                            </span>
                            {r.exchangeCode && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 fs-10 font-bold text-slate-500">
                                {r.exchangeCode}
                              </span>
                            )}
                          </button>
                        </li>
                      ))
                    )}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          )
        ) : sbn ? (
          <div className="space-y-3 rounded-[22px] bg-indigo-50/60 p-4 ring-1 ring-indigo-100">
            <p className="fs-12 text-indigo-900">
              {tr('SBR & ST tidak diperjualbelikan, jadi')} <b>{tr('nilainya selalu sebesar nominal')}</b>{' '}
              {tr('sampai jatuh tempo. Untungnya dari kupon bulanan.')}
            </p>
            {sbnList.length > 0 && (
              <div className="space-y-1.5">
                <p className={lbl}>{tr('Pilih seri')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {sbnList.map((x) => (
                    <button
                      key={x.c}
                      type="button"
                      onClick={() => {
                        setSbnSeri(x);
                        setSbnKode(x.c);
                        setSbnKupon(String(Math.round(kuponBerlaku(x) * 10000) / 100).replace('.', ','));
                        setSbnJt(x.m);
                      }}
                      aria-pressed={sbnSeri?.c === x.c}
                      className={cn(
                        'rounded-full px-3 py-1.5 fs-12 font-bold ring-1',
                        sbnSeri?.c === x.c ? 'bg-indigo-600 text-white ring-indigo-600' : 'bg-white text-slate-700 ring-slate-200 hover:ring-slate-300',
                      )}
                    >
                      {x.c} · {persen(kuponBerlaku(x))}
                      {x.terbit > toLocalDateString() ? ` · ${tr('terbit {t}', { t: tglPendek(x.terbit) })}` : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-3 block space-y-1 sm:col-span-1">
                <span className={lbl}>{tr('Kode seri')}</span>
                <input
                  value={sbnKode}
                  onChange={(e) => {
                    setSbnKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12));
                    setSbnSeri(null);
                  }}
                  placeholder={tr('mis. ST015T2')}
                  className={field}
                />
              </label>
              <label className="block space-y-1">
                <span className={lbl}>{tr('Kupon % / tahun')}</span>
                <input value={sbnKupon} onChange={(e) => setSbnKupon(e.target.value.replace(/[^0-9.,]/g, '').slice(0, 6))} inputMode="decimal" placeholder={tr('mis. 5,45')} className={field} />
              </label>
              <label className="block space-y-1">
                <span className={lbl}>{tr('Jatuh tempo')}</span>
                <input type="date" value={sbnJt} onChange={(e) => setSbnJt(e.target.value)} className={field} />
              </label>
            </div>
            {sbnSeri && (
              <p className="fs-11 text-indigo-800/80">
                {tr('Kupon mengambang: BI Rate {r} = {k} sekarang, tidak pernah di bawah {m}. Jatuh tempo {t}. Kalau angka di bukti belimu beda, ganti saja.', {
                  r: `${persen(BI_RATE.r)}${sbnSeri.spread ? ` + ${(sbnSeri.spread / 100).toLocaleString('id-ID')}%` : ''}`,
                  k: persen(kuponBerlaku(sbnSeri)),
                  m: persen(sbnSeri.r),
                  t: tglPendek(sbnSeri.m),
                })}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <label htmlFor="inv-name" className={lbl}>
              {isStock ? tr('Kode saham') : tr('Nama')}
            </label>
            <input
              id="inv-name"
              value={name}
              onChange={(e) => setName(isStock ? e.target.value.toUpperCase() : e.target.value)}
              placeholder={
                isStock ? (kind === 'idx' ? tr('mis. BBCA') : tr('mis. AAPL')) : tr(NAME_HINT[kind] ?? 'Nama investasi')
              }
              className={field}
            />
          </div>
        )}

        {(!isAuto || picked) && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className={lbl}>{kind === 'obligasi' ? tr('Nominal (Rp)') : rdUang ? tr('Total dibeli (Rp)') : tr('Jumlah ({a})', { a: unitWord })}</label>
                  {kind === 'idx' && (
                    <button
                      type="button"
                      onClick={() => setLot((l) => !l)}
                      className="rounded-full bg-slate-100 px-2 py-0.5 fs-11 font-semibold text-slate-600 hover:bg-slate-200"
                    >
                      {lot ? tr('pakai lembar') : tr('pakai lot')}
                    </button>
                  )}
                </div>
                <NumberInput value={qty} onChange={setQty} placeholder={kind === 'obligasi' || rdUang ? tr('mis. 1.000.000') : '0'} className={field} />
                {rdAuto && units > 0 && (
                  <p className="pl-1 fs-11 text-slate-400">≈ {tr('{n} unit', { n: units.toLocaleString('id-ID', { maximumFractionDigits: 4 }) })}</p>
                )}
                {kind === 'idx' && lot && qtyNum > 0 && (
                  <p className="pl-1 fs-11 text-slate-400">= {tr('{n} lembar', { n: (qtyNum * 100).toLocaleString('id-ID') })}</p>
                )}
              </div>
              <div className={cn('space-y-2', (sbn || (rdUang && !isAuto)) && 'hidden')}>
                <label className={lbl}>
                  {kind === 'obligasi'
                    ? tr('Harga beli (% nominal)')
                    : kind === 'reksadana'
                      ? tr('NAB saat beli / unit')
                      : tr('Harga beli rata-rata / {a}', { a: unitHarga })}
                </label>
                <NumberInput value={avg} onChange={setAvg} placeholder={kind === 'obligasi' ? '100' : '0'} className={field} />
              </div>
              {!isAuto && !sbn && kind !== 'emas' && (
                <div className="col-span-2 space-y-2">
                  <label className={lbl}>
                    {kind === 'obligasi' ? tr('Harga sekarang (% nominal)') : rdUang ? tr('Nilai sekarang (Rp)') : tr('Harga sekarang / {a}', { a: unitHarga })}{' '}
                    <span className="font-normal text-slate-400">{tr('· opsional')}</span>
                  </label>
                  <NumberInput
                    value={cur}
                    onChange={setCur}
                    placeholder={tr('Kosongkan = sama dengan harga beli')}
                    className={field}
                  />
                </div>
              )}
            </div>

            {cost > 0 && (
              <div className="grid grid-cols-3 gap-2 rounded-[22px] bg-slate-50 p-3 text-center">
                <div>
                  <p className="fs-11 text-slate-500">{tr('Modal')}</p>
                  <p className="fs-14 font-extrabold tabular-nums text-slate-900">{formatMoney(cost, currency)}</p>
                </div>
                <div>
                  <p className="fs-11 text-slate-500">{tr('Nilai sekarang')}</p>
                  <p className="fs-14 font-extrabold tabular-nums text-slate-900">
                    {value > 0 ? formatMoney(value, currency) : '—'}
                  </p>
                </div>
                <div>
                  <p className="fs-11 text-slate-500">{tr('Untung/rugi')}</p>
                  <p
                    className={cn(
                      'fs-14 font-extrabold tabular-nums',
                      value <= 0 ? 'text-slate-400' : gain >= 0 ? 'text-emerald-600' : 'text-rose-600',
                    )}
                  >
                    {value > 0 ? `${gain >= 0 ? '+' : '−'}${formatMoney(Math.abs(gain), currency)}` : '—'}
                  </p>
                </div>
              </div>
            )}

            {kind === 'obligasi' && isAuto && picked?.bond && (
              <div className="rounded-2xl bg-indigo-50 px-3.5 py-3 fs-12 text-indigo-900">
                <p>
                  <b>{picked.bond.c}</b> · {tr('kupon {a}', { a: persen(picked.bond.r) })}
                  {picked.bond.k && picked.bond.k !== 'FIXED' ? ` (${picked.bond.k.toLowerCase()})` : ''} · {tr('dibayar {a}', { a: FREQ[picked.bond.f] ? tr(FREQ[picked.bond.f]) : picked.bond.f })} ·{' '}
                  {tr('jatuh tempo {a}', { a: tglPendek(picked.bond.m) })}
                  {picked.bond.s ? ` · ${tr('syariah')}` : ''}
                </p>
                {units > 0 && picked.bond.r ? (
                  <p className="mt-1">
                    {tr('Perkiraan kupon bersih (setelah pajak 10%):')}{' '}
                    <b>
                      {formatMoney(Math.round(((units * picked.bond.r) / ({ M: 12, Q: 4, S: 2, A: 1 }[picked.bond.f] ?? 12)) * 0.9), 'IDR')}
                    </b>{' '}
                    {FREQ[picked.bond.f] ? tr(FREQ[picked.bond.f]) : ''}
                  </p>
                ) : null}
              </div>
            )}
            {sbn && units > 0 && kuponNum > 0 && (
              <p className="rounded-2xl bg-indigo-50 px-3.5 py-2.5 fs-12 text-indigo-900">
                {tr('Perkiraan kupon bersih (setelah pajak 10%):')} <b>{formatMoney(Math.round(((units * kuponNum) / 12) * 0.9), 'IDR')}</b> {tr('per bulan')}
                {sbnJt ? ` · ${tr('nominal kembali {t}', { t: tglPendek(sbnJt) })}` : ''}.
              </p>
            )}
            {kind === 'reksadana' && isAuto && picked?.fund?.c === 'IDR' && (
              <p className="rounded-2xl bg-emerald-50 px-3.5 py-2.5 fs-12 text-emerald-900">
                {tr('Cukup isi uang yang kamu belikan. NAB saat beli sudah terisi NAB terbaru ({a}) — ganti kalau belinya di tanggal lain. Jumlah unit dihitung otomatis, lalu nilainya ikut NAB tiap hari.', {
                  a: formatMoney(picked.fund.v, picked.fund.c),
                })}
              </p>
            )}

            <div className="space-y-2">
              <p className={lbl}>{tr('Bayar dari rekening')}</p>
              {accounts.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 px-3.5 py-3 fs-13 text-slate-500">
                  {tr('Belum ada rekening. Tambah akun dulu dari menu Tambah → Akun.')}
                </p>
              ) : (
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
                  {accounts.map((a) => {
                    const on = accountId === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setAccountId(a.id!)}
                        aria-pressed={on}
                        className={cn(
                          'flex shrink-0 items-center gap-2 rounded-2xl py-2 pl-2 pr-3 text-left ring-1 transition-colors',
                          on
                            ? 'bg-slate-900 text-white ring-slate-900'
                            : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50',
                        )}
                      >
                        <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl bg-white">
                          <LogoImage
                            src={a.logoUrl}
                            alt={a.name}
                            fallbackText={a.name.slice(0, 3).toUpperCase()}
                            className="h-full w-full object-contain"
                          />
                        </span>
                        <span>
                          <span className="block fs-13 font-bold">{a.name}</span>
                          <span className={cn('block fs-11 tabular-nums', on ? 'text-white/60' : 'text-slate-400')}>
                            {formatMoney(Number(a.balance) || 0, a.currency || 'IDR')}
                          </span>
                        </span>
                        {on && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              )}
              {currencyMismatch && (
                <p className="pl-1 fs-12 font-medium text-rose-600">
                  {tr('Harga {a} dalam {u}, rekening {r} dalam {v}. Pilih rekening {u} — konversi otomatis belum didukung.', {
                    a: label || tr('aset ini'),
                    u: currency,
                    r: account?.name ?? '',
                    v: account?.currency || 'IDR',
                  })}
                </p>
              )}
              {lowBalance && (
                <p className="pl-1 fs-12 font-medium text-amber-700">
                  {tr('Saldo {a} kurang dari modal — saldonya akan jadi minus.', { a: account?.name ?? '' })}
                </p>
              )}
              {!currencyMismatch && account && cost > 0 && (
                <p className="pl-1 fs-12 text-slate-400">
                  {tr('Saldo {a} berkurang {n} dan tercatat sebagai pembelian investasi — tidak dihitung sebagai belanja di laporan.', {
                    a: account.name,
                    n: formatMoney(cost, currency),
                  })}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label htmlFor="inv-date" className={lbl}>
                  {tr('Tanggal beli')}
                </label>
                <input
                  id="inv-date"
                  type="date"
                  value={date}
                  max={toLocalDateString()}
                  onChange={(e) => setDate(e.target.value)}
                  className={field}
                />
              </div>
              {platforms.length > 0 && (
                <div className="space-y-2">
                  <p className={lbl}>
                    {tr('Platform')} <span className="font-normal text-slate-400">{tr('· opsional')}</span>
                  </p>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    aria-label={tr('Platform')}
                    className={field}
                  >
                    <option value="">—</option>
                    {platforms.map((p) => (
                      <option key={p} value={p}>
                        {trBebas(p)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {!saving && missing.length > 0 && (
          <p className="text-center fs-12 text-slate-500">{tr('Tinggal {a}.', { a: missing.join(b === 'zh' ? '、' : ', ') })}</p>
        )}
        <button
          type="button"
          onClick={save}
          disabled={!canSave}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-6 py-4 fs-15 font-bold text-white transition-all hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400"
        >
          {saving && <Loader2 size={16} className="animate-spin" />}
          {saving ? tr('Menyimpan…') : cost > 0 ? `${tr('Tambah investasi')} · ${formatMoney(cost, currency)}` : tr('Tambah investasi')}
        </button>
      </div>
    </Modal>
  );
}

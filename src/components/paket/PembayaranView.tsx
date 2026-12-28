'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  Coins,
  Copy,
  Crown,
  ImageIcon,
  Loader2,
  MessageCircle,
  QrCode,
  X,
  XCircle,
} from 'lucide-react';
import { getMemberPaymentInfo, type AppSettings, type ProPackage } from '@/lib/services/adminService';
import { unggahBuktiBayar } from '@/lib/cloudinary';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { cn } from '@/lib/utils';
import { hideDigitalPurchases } from '@/lib/storeBuild';
import { TIER_LABEL, packageTier, tierOfUser } from '@/lib/paket';
import { PaketPicker, PindahPaketNote } from './PaketPicker';
import { TeksBebas, useTeks } from '@/lib/bahasa/teks';
import { EMAIL_RESMI } from '@/lib/kontak';

// Pembayaran: langganan (Basic/PRO/MAX) & top up LSQ, dipakai /pembayaran (web) dan /app/paket (HP). Paket & harga dari server
// (/api/member/payment-info: paket langganan pengaturan admin + paket koin "koin-N").
// Bayar manual (transfer / QRIS) → kirim bukti → admin memverifikasi.
// ?package=koin-10 / ?tab=koin membuka tab & paket itu langsung.
type Tab = 'pro' | 'koin';
type MyPayment = {
  id: string;
  amount: number;
  package_json: string | null;
  status: 'MENUNGGU' | 'DISETUJUI' | 'DITOLAK' | 'GAGAL' | 'DIBATALKAN';
  created_at: string;
  approved_at: string | null;
};
const rp = (n: number) => `Rp${Math.round(n).toLocaleString('id-ID')}`;
const nf = (n: number) => Math.round(n).toLocaleString('id-ID');
const isCoin = (p: { id: string }) => String(p.id).startsWith('koin-');
const noopSubscribe = () => () => undefined;

export function PembayaranView({ sempit = false }: { sempit?: boolean }) {
  const { tr, trBebas, tgl } = useTeks();
  // Build Play Store / App Store tidak boleh menjual barang digital di luar billing toko.
  const noPurchase = useSyncExternalStore(noopSubscribe, hideDigitalPurchases, () => false);
  const reduce = useReducedMotion();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('pro');
  const [pkgId, setPkgId] = useState('');
  const [method, setMethod] = useState<'transfer' | 'qris'>('transfer');
  const [ref, setRef] = useState('');
  const [note, setNote] = useState('');
  const [proofId, setProofId] = useState<string | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const [copied, setCopied] = useState('');
  const [me, setMe] = useState<{
    name?: string;
    email?: string;
    plan?: string;
    tier?: string;
    expiredAt?: string | null;
  } | null>(null);
  const [redeem, setRedeem] = useState<{ tier: string; label: string; price: number }[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  // Top up LSQ: rekening asal bayar → dicatat otomatis sebagai pengeluaran saat admin menyetujui.
  // '' = tidak dicatat. Hanya rekening IDR (harga paket dalam rupiah).
  const [accounts, setAccounts] = useState<{ id: string; name: string; type: string }[]>([]);
  const [payFrom, setPayFrom] = useState('');
  const [history, setHistory] = useState<MyPayment[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadHistory = () =>
    cloudflareApi<{ items: MyPayment[] }>('/api/member/payments', { cache: 'no-store' })
      .then((r) => setHistory(r.items ?? []))
      .catch(() => undefined);
  useEffect(() => {
    getMemberPaymentInfo()
      .then(setSettings)
      .catch(() => setSettings(null))
      .finally(() => setLoading(false));
    cloudflareApi<{
      user?: { name?: string; email?: string; plan?: string; tier?: string; expiredAt?: string | null };
    }>('/api/auth/me')
      .then((r) => setMe(r.user ?? null))
      .catch(() => undefined);
    cloudflareApi<{ balance?: number; redeem?: { tier: string; label: string; price: number }[] }>('/api/member/coins')
      .then((r) => {
        setBalance(r.balance ?? 0);
        setRedeem(r.redeem ?? []);
      })
      .catch(() => undefined);
    cloudflareApi<{ items?: { id?: unknown; name?: unknown; type?: unknown; currency?: unknown }[] }>(
      '/api/member/accounts',
    )
      .then((r) => {
        const idr = (r.items ?? [])
          .filter((a) => !a.currency || a.currency === 'IDR')
          .map((a) => ({ id: String(a.id ?? ''), name: String(a.name ?? ''), type: String(a.type ?? '') }))
          .filter((a) => a.id);
        setAccounts(idr);
        setPayFrom((idr.find((a) => a.type === 'Bank') ?? idr[0])?.id ?? '');
      })
      .catch(() => undefined);
    void loadHistory();
  }, []);

  const all = useMemo(() => (settings?.proPackages ?? []) as (ProPackage & { coins?: number })[], [settings]);
  const proPkgs = all.filter((p) => !isCoin(p));
  const coinPkgs = all.filter(isCoin);
  const list = tab === 'pro' ? proPkgs : coinPkgs;

  // Paket awal: ?package= / ?tier= / ?tab=, lalu paket populer dengan durasi terpendek.
  const defaultPro = (tier?: string | null) => {
    const shortest = [...proPkgs].sort((a, b) => a.durationMonths - b.durationMonths || a.price - b.price);
    const popular = proPkgs.find((p) => p.isPopular);
    const want = tier ?? (popular ? packageTier(popular) : 'PRO');
    return (shortest.find((p) => packageTier(p) === want) ?? shortest[0])?.id ?? '';
  };
  const [queryDone, setQueryDone] = useState(false);
  useEffect(() => {
    if (!all.length || queryDone) return;
    const qs = new URLSearchParams(window.location.search);
    const wanted = all.find((p) => p.id === qs.get('package'));
    const t: Tab = wanted ? (isCoin(wanted) ? 'koin' : 'pro') : qs.get('tab') === 'koin' ? 'koin' : 'pro';

    setQueryDone(true);
    setTab(t);
    setPkgId(wanted?.id ?? (t === 'koin' ? (coinPkgs[0]?.id ?? '') : defaultPro(qs.get('tier'))));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sekali saat paket pertama kali termuat
  }, [all, queryDone]);
  const switchTab = (t: Tab) => {
    setTab(t);
    setPkgId(t === 'pro' ? defaultPro() : (coinPkgs[0]?.id ?? ''));
  };
  const pkg = all.find((p) => p.id === pkgId) ?? null;
  // Naik paket: yang dibayar = harga dikurangi sisa langganan (dihitung server, dicek ulang saat dikirim).
  const total = pkg ? (pkg.upgrade?.bayar ?? pkg.price) : 0;
  const lunas = Boolean(pkg?.upgrade) && total === 0;
  const hasBank = Boolean(settings?.bankNumber);
  const hasQris = Boolean(settings?.qrisURL);
  const wa = useMemo(() => {
    let d = (settings?.whatsapp ?? '').replace(/\D/g, '');
    if (!d) return null;
    if (d.startsWith('0')) d = `62${d.slice(1)}`;
    else if (!d.startsWith('62')) d = `62${d}`;
    return d;
  }, [settings?.whatsapp]);
  const tier = tierOfUser(me);
  const isPaid = tier !== 'FREE';

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(''), 1600);
    } catch {
      /* tidak didukung */
    }
  };
  const onProof = async (f: File | undefined) => {
    if (!f) return;
    setError('');
    setProofPreview(URL.createObjectURL(f));
    setUploading(true);
    try {
      setProofId(await unggahBuktiBayar(f));
    } catch (e) {
      setProofPreview(null);
      setProofId(null);
      setError(e instanceof Error ? trBebas(e.message) : tr('Gagal mengunggah bukti.'));
    } finally {
      setUploading(false);
    }
  };
  const submit = async () => {
    if (!pkg) return;
    if (!lunas && !proofId && !ref.trim()) {
      setError(tr('Unggah bukti transfer atau isi nomor referensinya.'));
      return;
    }
    setSending(true);
    setError('');
    try {
      await cloudflareApi('/api/member/payments', {
        method: 'POST',
        json: {
          package: { id: pkg.id },
          amount: total,
          ...(pkg.upgrade ? { potongan: true } : {}),
          method: lunas
            ? 'Potongan sisa paket'
            : method === 'qris'
              ? 'QRIS'
              : `Transfer ${settings?.bankName ?? 'Bank'}`,
          ref: ref.trim() || null,
          note: note.trim() || null,
          proof_id: proofId,
          ...(isCoin(pkg) && payFrom ? { account_id: payFrom } : {}),
        },
      });
      setDone(pkg.name);
      setRef('');
      setNote('');
      setProofId(null);
      setProofPreview(null);
      void loadHistory();
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Gagal mengirim konfirmasi.'));
    } finally {
      setSending(false);
    }
  };

  const card = 'rounded-[28px] bg-white ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800';
  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="fsh-26 font-extrabold tracking-tight text-slate-900 dark:text-white md:fsh-30">
            {noPurchase ? tr('Paket langganan') : tr('Paket & Top up')}
          </h1>
          <p className="fs-14 text-slate-500">
            {noPurchase
              ? tr('Status paket dan saldo Leosiqra Coin (LSQ) kamu.')
              : tr(
                  'Pilih paket langganan atau top up Leosiqra Coin (LSQ). Bayar lewat transfer atau QRIS, admin memverifikasi maks. 1×24 jam.',
                )}
          </p>
        </div>
        <div className="flex gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 fs-13 font-bold',
              isPaid
                ? 'bg-amber-300 text-[#451a03]'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
            )}
          >
            <Crown size={15} />{' '}
            {isPaid
              ? tr('{a} s.d. {t}', {
                  a: trBebas(TIER_LABEL[tier]),
                  t: me?.expiredAt
                    ? tgl(new Date(me.expiredAt), { day: 'numeric', month: 'short', year: 'numeric' })
                    : '—',
                })
              : tr('Belum langganan')}
          </span>
          {balance !== null && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-2 fs-13 font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
              <Coins size={15} /> {nf(balance)} LSQ
            </span>
          )}
        </div>
      </div>

      {done && (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-3 rounded-[24px] bg-emerald-50 p-4 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:ring-emerald-500/20"
        >
          <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-emerald-600" />
          <div className="min-w-0 flex-1">
            <p className="fs-15 font-bold text-emerald-900 dark:text-emerald-200">
              {tr('Konfirmasi {x} terkirim', { x: done })}
            </p>
            <p className="fs-13 text-emerald-800/80 dark:text-emerald-300/80">
              {tr('Admin memverifikasi maks. 1×24 jam. Status bisa dilihat di Riwayat di bawah.')}
            </p>
            {wa && (
              <a
                href={`https://wa.me/${wa}?text=${encodeURIComponent(`Halo admin Leosiqra, saya sudah kirim konfirmasi pembayaran ${done} (${me?.email ?? ''}).`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 fs-12 font-bold text-white"
              >
                <MessageCircle size={14} /> {tr('Kabari admin via WhatsApp')}
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={() => setDone(null)}
            aria-label={tr('Tutup')}
            className="rounded-full p-1 text-emerald-700/70 hover:bg-emerald-100"
          >
            <X size={16} />
          </button>
        </motion.div>
      )}

      {noPurchase ? (
        <p className={cn(card, 'p-5 fs-14 leading-snug text-slate-500')}>
          {tr(
            'Pembelian paket dan top up LSQ tidak tersedia di aplikasi ini. Paket dan saldo LSQ yang sudah kamu punya tetap bisa dipakai.',
          )}
        </p>
      ) : (
        <>
          <div className="mx-auto flex max-w-xl rounded-full bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                ['pro', 'Langganan', Crown],
                ['koin', 'Top up LSQ', Coins],
              ] as const
            ).map(([k, label, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => switchTab(k)}
                aria-pressed={tab === k}
                className={cn(
                  'flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 fs-14 font-bold transition-colors',
                  tab === k ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500',
                )}
              >
                <Icon size={16} /> {trBebas(label)}
              </button>
            ))}
          </div>

          {tab === 'pro' && !loading && proPkgs.length > 0 && (
            <PaketPicker packages={proPkgs} value={pkgId} onChange={setPkgId} current={tier} sempit={sempit} />
          )}

          <div className={cn('grid grid-cols-1 gap-5', !sempit && 'lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]')}>
            <section className="space-y-4">
              {loading ? (
                <div className="grid grid-cols-2 gap-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-32 animate-pulse rounded-[24px] bg-slate-100 dark:bg-slate-800" />
                  ))}
                </div>
              ) : !list.length ? (
                <p className={cn(card, 'p-6 text-center fs-14 text-slate-500')}>
                  {tab === 'pro' ? tr('Paket langganan belum diatur admin.') : tr('Paket LSQ belum tersedia.')}
                </p>
              ) : tab === 'pro' ? null : (
                <div className="grid grid-cols-2 gap-3">
                  {list.map((p) => {
                    const on = p.id === pkgId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPkgId(p.id)}
                        aria-pressed={on}
                        className={cn(
                          'relative flex flex-col items-start rounded-[24px] p-4 text-left transition-all',
                          on
                            ? 'bg-slate-900 text-white shadow-xl shadow-slate-900/20 ring-2 ring-slate-900 dark:bg-white dark:text-slate-900 dark:ring-white'
                            : 'bg-white ring-1 ring-slate-200 hover:ring-slate-300 dark:bg-slate-900 dark:ring-slate-700',
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-9 w-9 items-center justify-center rounded-xl',
                            on ? 'bg-white/15' : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15',
                          )}
                        >
                          <Coins size={18} />
                        </span>
                        <span className="mt-3 fs-15 font-bold leading-tight">{nf(p.coins ?? p.price)} LSQ</span>
                        <span className="mt-1 fsh-22 font-black tracking-tight">{rp(p.price)}</span>
                        <span className={cn('fs-12', on ? 'text-white/70 dark:text-slate-500' : 'text-slate-500')}>
                          1 LSQ = Rp1
                        </span>
                        {on && (
                          <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400 text-slate-900">
                            <Check size={14} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className={cn(card, 'p-4 md:p-5')}>
                {tab === 'pro' ? (
                  <>
                    <p className="fs-14 font-bold text-slate-900 dark:text-white">{tr('Yang perlu kamu tahu')}</p>
                    <ul className="mt-3 list-disc space-y-2 pl-4 fs-13 leading-snug text-slate-600 dark:text-slate-300">
                      <li>{tr('Catat transaksi, budget, laporan, kartu, investasi, dan pajak ada di semua paket.')}</li>
                      <li>
                        {tr('Bonus LSQ masuk otomatis begitu admin menyetujui pembayaranmu, tiap kali kamu langganan.')}
                      </li>
                      <li>
                        {tr(
                          'Naik paket: nilai sisa langgananmu memotong harga. Turun paket: sisanya jadi tambahan hari, tidak ada uang kembali.',
                        )}
                      </li>
                      <li>{tr('Tidak ada tagihan otomatis. Kalau mau lanjut, kamu bayar lagi sendiri.')}</li>
                      {redeem.length > 0 && (
                        <li>
                          {tr(
                            'Punya LSQ? Tukar jadi paket di halaman Leosiqra Coin: {x} LSQ per bulan. Tukar LSQ tidak dapat bonus.',
                            { x: redeem.map((x) => `${x.label} ${nf(x.price)}`).join(', ') },
                          )}
                        </li>
                      )}
                    </ul>
                  </>
                ) : (
                  <>
                    <p className="flex items-center gap-2 fs-14 font-bold text-slate-900 dark:text-white">
                      <Coins size={16} className="text-amber-500" /> {tr('LSQ dipakai untuk')}
                    </p>
                    <ul className="mt-3 space-y-2 fs-13 text-slate-600 dark:text-slate-300">
                      <li>{tr('✨ Ilustrasi AI Cerita Hari Ini — 1.000 LSQ / gambar')}</li>
                      {redeem.map((x) => (
                        <li key={x.tier}>
                          👑 {tr('Tukar paket {a} — {b} LSQ / bulan', { a: x.label, b: nf(x.price) })}
                        </li>
                      ))}
                      <li>{tr('🔌 Aktivasi aplikasi terhubung')}</li>
                    </ul>
                    <p className="mt-3 fs-12 text-slate-400">
                      {tr(
                        'Kurs tetap 1 LSQ = Rp1. LSQ tidak bisa dicairkan jadi uang & tidak bisa dipindah ke akun lain.',
                      )}
                    </p>
                  </>
                )}
              </div>
            </section>

            <section className={cn(card, 'h-fit space-y-4 p-4 md:p-5 ', !sempit && 'lg:sticky lg:top-6')}>
              <div className="flex items-center justify-between rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-4 text-white">
                <div className="min-w-0">
                  <p className="fs-12 text-white/70">{tr('Total bayar')}</p>
                  <p className="fsh-28 font-black leading-tight tracking-tight">{pkg ? rp(total) : '—'}</p>
                  <p className="truncate fs-12 text-white/80">
                    {pkg ? (isCoin(pkg) ? `${nf(pkg.coins ?? pkg.price)} LSQ` : pkg.name) : tr('Pilih paket')}
                  </p>
                </div>
                {pkg && (
                  <button
                    type="button"
                    onClick={() => copy(String(Math.round(total)), 'amount')}
                    className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 fs-12 font-bold hover:bg-white/25"
                  >
                    {copied === 'amount' ? <Check size={13} /> : <Copy size={13} />}{' '}
                    {copied === 'amount' ? tr('Disalin') : tr('Salin')}
                  </button>
                )}
              </div>

              {pkg && !isCoin(pkg) && Number(pkg.bonus) > 0 && (
                <p className="flex items-center gap-2 fs-13 font-semibold text-amber-700 dark:text-amber-300">
                  <Coins size={15} /> {tr('Dapat bonus {a} LSQ', { a: nf(Number(pkg.bonus)) })}
                </p>
              )}
              {pkg && !isCoin(pkg) && (
                <PindahPaketNote packages={proPkgs} selected={pkg} current={tier} expiredAt={me?.expiredAt} />
              )}

              {lunas && (
                <p className="fs-13 leading-snug text-slate-600 dark:text-slate-300">
                  {tr(
                    'Sisa langgananmu cukup untuk paket ini, jadi kamu tidak perlu transfer. Kirim saja, admin yang mengaktifkan.',
                  )}
                </p>
              )}
              <div className={lunas ? 'hidden' : undefined}>
                <p className="mb-2 fs-13 font-bold text-slate-800 dark:text-slate-100">{tr('1. Bayar ke')}</p>
                <div className="mb-2 flex rounded-full bg-slate-100 p-1 dark:bg-slate-800">
                  {(
                    [
                      ['transfer', 'Transfer bank', Building2],
                      ['qris', 'QRIS', QrCode],
                    ] as const
                  ).map(([k, label, Icon]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setMethod(k)}
                      className={cn(
                        'flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 fs-13 font-bold',
                        method === k
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                          : 'text-slate-500',
                      )}
                    >
                      <Icon size={15} /> {trBebas(label)}
                    </button>
                  ))}
                </div>
                {method === 'transfer' ? (
                  hasBank ? (
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm dark:bg-slate-900">
                        <Building2 size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="fs-12 font-semibold text-slate-500">{settings?.bankName}</p>
                        <p className="fs-18 font-black tabular-nums tracking-wide text-slate-900 dark:text-white">
                          {settings?.bankNumber}
                        </p>
                        <p className="truncate fs-12 text-slate-500">a.n. {settings?.bankAccountName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copy(settings!.bankNumber!, 'bank')}
                        className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 fs-12 font-bold text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-200"
                      >
                        {copied === 'bank' ? <Check size={13} /> : <Copy size={13} />}{' '}
                        {copied === 'bank' ? tr('Disalin') : tr('Salin')}
                      </button>
                    </div>
                  ) : (
                    <p className="rounded-2xl bg-amber-50 p-3 fs-13 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                      {tr('Rekening tujuan belum diatur admin. Pakai QRIS atau hubungi admin.')}
                    </p>
                  )
                ) : hasQris ? (
                  <div className="flex flex-col items-center gap-2 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <div className="relative h-52 w-52 overflow-hidden rounded-2xl bg-white p-2 shadow-sm">
                      <Image
                        src={settings!.qrisURL!}
                        alt="QRIS Leosiqra"
                        fill
                        sizes="208px"
                        className="object-contain"
                        unoptimized
                      />
                    </div>
                    <p className="text-center fs-12 text-slate-500">
                      {settings?.qrisText || tr('Scan dengan aplikasi bank / e-wallet, bayar sesuai total.')}
                    </p>
                  </div>
                ) : (
                  <p className="rounded-2xl bg-amber-50 p-3 fs-13 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                    {tr('QRIS belum diatur admin. Pakai transfer bank.')}
                  </p>
                )}
              </div>

              <div className={cn('space-y-2.5', lunas && 'hidden')}>
                <p className="fs-13 font-bold text-slate-800 dark:text-slate-100">{tr('2. Kirim bukti')}</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => onProof(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className={cn(
                    'relative flex w-full items-center gap-3 overflow-hidden rounded-2xl p-3 text-left ring-1 transition-colors',
                    proofPreview
                      ? 'bg-white ring-emerald-200 dark:bg-slate-900'
                      : 'border-2 border-dashed border-slate-200 bg-slate-50 ring-transparent hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800/60',
                  )}
                >
                  {proofPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element -- pratinjau file lokal (blob)
                    <img
                      src={proofPreview}
                      alt={tr('Bukti transfer')}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm dark:bg-slate-900">
                      <ImageIcon size={22} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block fs-14 font-bold text-slate-800 dark:text-slate-100">
                      {uploading
                        ? tr('Mengunggah…')
                        : proofId
                          ? tr('Bukti terunggah')
                          : tr('Unggah screenshot bukti bayar')}
                    </span>
                    <span className="block fs-12 text-slate-500">
                      {proofId ? tr('Ketuk untuk mengganti') : tr('JPG / PNG, maks. 5 MB')}
                    </span>
                  </span>
                  {uploading ? (
                    <Loader2 size={18} className="animate-spin text-indigo-500" />
                  ) : proofId ? (
                    <CheckCircle2 size={20} className="text-emerald-500" />
                  ) : null}
                </button>
                {tab === 'koin' && accounts.length > 0 && (
                  <label className="block space-y-1.5">
                    <span className="block px-1 fs-13 font-semibold text-slate-600 dark:text-slate-300">
                      {tr('Dibayar dari rekening')}
                    </span>
                    <select
                      value={payFrom}
                      onChange={(e) => setPayFrom(e.target.value)}
                      className="w-full rounded-2xl bg-slate-50 px-4 py-3 fs-14 outline-none ring-1 ring-slate-100 focus:bg-white focus:ring-indigo-200 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700"
                    >
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                      <option value="">{tr('Jangan catat ke transaksi')}</option>
                    </select>
                    <span className="block px-1 fs-12 text-slate-500">
                      {payFrom
                        ? tr(
                            'Setelah admin menyetujui, top up ini otomatis masuk transaksi harian sebagai pengeluaran (Hiburan › Langganan) dan saldo rekeningnya ikut berkurang.',
                          )
                        : tr('Top up ini tidak akan dicatat di transaksi harianmu.')}
                    </span>
                  </label>
                )}
                <input
                  value={ref}
                  onChange={(e) => setRef(e.target.value.slice(0, 80))}
                  placeholder={tr('No. referensi transaksi (opsional jika ada bukti)')}
                  className="w-full rounded-2xl bg-slate-50 px-4 py-3 fs-14 outline-none ring-1 ring-slate-100 placeholder:text-slate-400 focus:bg-white focus:ring-indigo-200 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700"
                />
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 300))}
                  placeholder={tr('Catatan untuk admin (opsional)')}
                  className="w-full rounded-2xl bg-slate-50 px-4 py-3 fs-14 outline-none ring-1 ring-slate-100 placeholder:text-slate-400 focus:bg-white focus:ring-indigo-200 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700"
                />
              </div>

              {error && (
                <p role="alert" className="fs-13 font-semibold text-rose-600">
                  <TeksBebas isi={error} />
                </p>
              )}
              <button
                type="button"
                onClick={submit}
                disabled={!pkg || sending || uploading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-4 fs-15 font-bold text-white shadow-lg shadow-slate-900/15 transition-transform active:scale-[0.98] disabled:opacity-50 dark:bg-white dark:text-slate-900"
              >
                {sending ? <Loader2 size={17} className="animate-spin" /> : <Check size={17} />}{' '}
                {lunas ? tr('Ajukan pindah paket') : tr('Kirim konfirmasi pembayaran')}
              </button>
              <p className="text-center fs-11 text-slate-400">
                {tr('Atas nama akun {x}', { x: me?.name || me?.email || tr('kamu') })}
                {me?.email && me?.name ? ` · ${me.email}` : ''}. {tr('Kendala? {a}', { a: EMAIL_RESMI.billing })}
              </p>
            </section>
          </div>
        </>
      )}

      {history.length > 0 && (
        <section className={cn(card, 'p-4 md:p-5')}>
          <p className="mb-2 fs-15 font-bold text-slate-900 dark:text-white">{tr('Riwayat pembayaranku')}</p>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((h) => {
              let info: { name?: string; kind?: string } = {};
              try {
                info = JSON.parse(h.package_json ?? '{}');
              } catch {
                info = {};
              }
              const st =
                h.status === 'DISETUJUI'
                  ? { label: 'Disetujui', cls: 'bg-emerald-50 text-emerald-700', Icon: CheckCircle2 }
                  : h.status === 'MENUNGGU'
                    ? { label: 'Menunggu', cls: 'bg-amber-50 text-amber-700', Icon: Clock3 }
                    : h.status === 'DIBATALKAN'
                      ? { label: 'Dibatalkan', cls: 'bg-rose-50 text-rose-700', Icon: XCircle }
                      : { label: 'Ditolak', cls: 'bg-rose-50 text-rose-700', Icon: XCircle };
              return (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                      info.kind === 'coin' ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600',
                    )}
                  >
                    {info.kind === 'coin' ? <Coins size={16} /> : <Crown size={16} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate fs-14 font-semibold text-slate-800 dark:text-slate-100">
                      {info.name ?? tr('Pembayaran')}
                    </span>
                    <span className="block fs-12 text-slate-400">
                      {tgl(new Date(h.created_at), {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      · {rp(h.amount)}
                    </span>
                  </span>
                  <span
                    className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 fs-12 font-bold', st.cls)}
                  >
                    <st.Icon size={13} /> {trBebas(st.label)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

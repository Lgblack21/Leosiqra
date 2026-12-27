'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';
import { findPkg, perks } from '@/components/paket/PaketPicker';
import { kartu, tombolBiru, tombolGaris } from '@/components/situs/gaya';
import { useTeks, type Teks } from '@/lib/bahasa/teks';
import {
  PAID_TIERS,
  STANDARD_PRICING,
  TIER_LABEL,
  TIER_LIMITS,
  TIER_TAGLINE,
  buildStandardPackages,
  packageSaving,
  packageTier,
} from '@/lib/paket';
import { getMemberPaymentInfo, type ProPackage } from '@/lib/services/adminService';
import { hideDigitalPurchases } from '@/lib/storeBuild';
import { cn } from '@/lib/utils';

const rp = (n: number) => `Rp${Math.round(n).toLocaleString('id-ID')}`;
const noopSubscribe = () => () => {};
// Daftar paket standar (lib/paket.ts), sama dengan yang diisi tombol "Isi daftar paket" di admin.
const PAKET_STANDAR = buildStandardPackages(STANDARD_PRICING);

const TAGIHAN: { judul: Teks; isi: Teks }[] = [
  {
    judul: 'Periode tagihan',
    isi: 'Bayar di muka untuk 1, 3, 6, atau 12 bulan. Tidak ada perpanjangan otomatis, jadi saldo Anda tidak terpotong diam-diam.',
  },
  {
    judul: 'Cara bayar',
    isi: 'Transfer bank atau QRIS, lalu unggah buktinya di halaman Paket & Top up. Tim kami memeriksanya paling lama 1×24 jam.',
  },
  {
    judul: 'Biaya tambahan',
    isi: 'Tidak ada biaya pendaftaran. Sebagian fitur AI ekstra, seperti program Olahragaku satuan, bisa dibeli dengan koin LSQ (1 LSQ = Rp1) dan sifatnya opsional.',
  },
];

export function HargaSection({ masuk }: { masuk: boolean }) {
  const teks = useTeks();
  const { tr, trBebas } = teks;
  const lama = (m: number) => (m === 12 ? tr('1 tahun') : tr('{n} bulan', { n: m }));
  // Build Play Store / App Store tidak boleh menampilkan penjualan barang digital di luar billing toko.
  const sembunyi = useSyncExternalStore(noopSubscribe, hideDigitalPurchases, () => false);
  const [paket, setPaket] = useState<ProPackage[]>(PAKET_STANDAR);
  const [bulan, setBulan] = useState(1);

  // Harga dari pengaturan admin hanya bisa dibaca member yang sudah masuk (/api/member/payment-info).
  useEffect(() => {
    if (!masuk) return;
    let hidup = true;
    getMemberPaymentInfo()
      .then((s) => {
        const p = (s?.proPackages ?? []).filter((x) => !String(x.id).startsWith('koin-') && x.price > 0);
        if (!hidup || !p.length) return;
        setPaket(p);
        setBulan((b) => (p.some((x) => x.durationMonths === b) ? b : p[0].durationMonths));
      })
      .catch(() => undefined);
    return () => {
      hidup = false;
    };
  }, [masuk]);

  const durasi = useMemo(() => [...new Set(paket.map((p) => p.durationMonths))].sort((a, b) => a - b), [paket]);
  const tiers = PAID_TIERS.filter((t) => paket.some((p) => packageTier(p) === t));
  const coba = TIER_LIMITS.FREE;
  if (sembunyi) return null;

  return (
    <section id="harga" className="scroll-mt-24 bg-brand-soft px-5 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] text-brand-navy text-balance sm:text-5xl">
            {tr('Coba 14 hari dulu, baru pilih paket')}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            {tr(
              'Catat transaksi, anggaran, laporan, kartu, investasi, dan pajak ada di semua paket. Bedanya di jatah AI, dompet bersama, dan akun tim.',
            )}
          </p>
        </Reveal>

        {durasi.length > 1 && (
          <div
            role="group"
            aria-label={tr('Lama langganan')}
            className="mx-auto mt-10 grid max-w-xl auto-cols-fr grid-flow-col gap-1 rounded-xl border border-slate-200 bg-white p-1"
          >
            {durasi.map((m) => {
              const aktif = m === bulan;
              const hemat = Math.max(
                0,
                ...paket.filter((p) => p.durationMonths === m).map((p) => packageSaving(p, paket)),
              );
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setBulan(m)}
                  className={cn(
                    'flex min-h-[52px] flex-col items-center justify-center rounded-lg px-1 fs-14 font-bold leading-tight transition-colors',
                    aktif ? 'bg-brand-navy text-white' : 'text-slate-600 hover:bg-brand-soft',
                  )}
                >
                  {lama(m)}
                  {hemat > 0 && (
                    <span className={cn('fs-12 font-semibold', aktif ? 'text-brand-sky' : 'text-brand-blue')}>
                      {tr('hemat {n}%', { n: hemat })}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {tiers.map((t, i) => {
            const p = findPkg(paket, t, bulan);
            const utama = t === 'PRO';
            return (
              <Reveal
                key={t}
                delay={i * 0.06}
                y={18}
                className={cn(kartu, 'flex flex-col p-7 sm:p-8', utama && 'border-brand-blue ring-1 ring-brand-blue')}
              >
                <h3 className="fs-20 font-extrabold text-brand-navy">{TIER_LABEL[t]}</h3>
                <p className="mt-1 fs-14 text-slate-600">{trBebas(TIER_TAGLINE[t])}</p>
                {p ? (
                  <>
                    <p className="mt-6 flex items-baseline gap-1.5 text-brand-navy">
                      <span className="text-4xl font-extrabold tabular-nums tracking-[-0.03em]">
                        {rp(p.price / bulan)}
                      </span>
                      <span className="fs-15 text-slate-600">{tr('/bulan')}</span>
                    </p>
                    <p className="mt-1.5 fs-14 text-slate-600">
                      {bulan === 1
                        ? tr('Dibayar per bulan')
                        : tr('{a} dibayar sekali untuk {b}', { a: rp(p.price), b: lama(bulan) })}
                    </p>
                  </>
                ) : (
                  <p className="mt-6 fs-15 text-slate-600">{tr('Belum tersedia untuk {a}.', { a: lama(bulan) })}</p>
                )}
                <ul className="mt-6 flex-1 space-y-3 border-t border-slate-100 pt-6">
                  {perks(t, teks).map((x) => (
                    <li key={x} className="flex items-start gap-2.5 fs-14 leading-snug text-slate-700">
                      <Check size={17} className="mt-px shrink-0 text-brand-blue" aria-hidden /> {x}
                    </li>
                  ))}
                </ul>
                <Link
                  href={masuk ? `/pembayaran${p ? `?package=${encodeURIComponent(p.id)}` : ''}` : '/auth/register'}
                  className={cn(utama ? tombolBiru : tombolGaris, 'mt-8 w-full')}
                >
                  {masuk ? tr('Pilih {a}', { a: TIER_LABEL[t] }) : tr('Daftar, lalu pilih {a}', { a: TIER_LABEL[t] })}
                </Link>
              </Reveal>
            );
          })}
        </div>

        <Reveal y={18} className={cn(kartu, 'mt-5 p-7 sm:p-8')}>
          <div className="flex flex-col gap-1 border-b border-slate-100 pb-6 sm:flex-row sm:items-baseline sm:gap-4">
            <h3 className="shrink-0 fs-18 font-extrabold text-brand-navy">{tr('Masa coba Rp0')}</h3>
            <p className="fs-14 leading-relaxed text-slate-600">
              {tr(
                '14 hari sejak mendaftar, tanpa kartu kredit. Jatah AI per hari: chat {a}×, scan struk {b}×, catat suara {c}×. Setelah itu pilih salah satu paket untuk lanjut.',
                { a: coba.chat, b: coba.scan, c: coba.voice },
              )}
            </p>
          </div>
          <dl className="grid grid-cols-1 gap-6 pt-6 md:grid-cols-3 md:gap-8">
            {TAGIHAN.map((x) => (
              <div key={x.judul}>
                <dt className="fs-15 font-bold text-brand-navy">{tr(x.judul)}</dt>
                <dd className="mt-1.5 fs-14 leading-relaxed text-slate-600">{tr(x.isi)}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <p className="mt-5 text-center fs-13 text-slate-600">
          {tr('Nominal yang berlaku selalu tampil di halaman Paket & Top up sebelum Anda membayar.')}
        </p>
      </div>
    </section>
  );
}

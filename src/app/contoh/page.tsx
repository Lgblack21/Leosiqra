'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Archive,
  ArrowRight,
  CreditCard,
  Gem,
  HandCoins,
  Inbox,
  LayoutDashboard,
  MonitorSmartphone,
  PiggyBank,
  Smartphone,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { LandingFooter } from '@/components/LandingFooter';
import { HeroVisual } from '@/components/landing/HeroVisual';
import { kartu, tombolBiru, tombolGaris } from '@/components/situs/gaya';
import { useTeks, type Teks } from '@/lib/bahasa/teks';
import { mulaiDemo } from '@/lib/demo/sesi';
import { FITUR, GOALS, type GoalId } from '@/lib/fiturCatalog';
import { cn } from '@/lib/utils';

// Pintu masuk demo. Aplikasinya sendiri yang asli (/dashboard, /app), dengan data rekaan yang hidup
// di tab ini saja. Lihat src/demo (server demo) dan lib/demo/sesi.ts.
type Tampilan = 'web' | 'hp';
type Menu = { key: string; label: string; sub: string; href: string; appHref?: string; icon: LucideIcon; goal: GoalId };

// Halaman yang tidak ada di katalog fitur (dibuka dari menu utama atau dari dalam fitur lain).
const TAMBAHAN: Menu[] = [
  { key: 'kartu', label: 'Kartu kredit', sub: 'Tagihan dan sisa limit', href: '/cards', appHref: '/app/cards', icon: CreditCard, goal: 'catat' },
  { key: 'hutang', label: 'Hutang & piutang', sub: 'Cicilan dan yang belum dibayar', href: '/transactions/debt', appHref: '/app/debts', icon: HandCoins, goal: 'catat' },
  { key: 'inbox', label: 'Kotak Masuk', sub: 'Saran transaksi dari email', href: '/kotak-masuk', appHref: '/app/inbox', icon: Inbox, goal: 'catat' },
  { key: 'tabungan', label: 'Tabungan', sub: 'Target dan setoran', href: '/tabungan', appHref: '/app/savings', icon: PiggyBank, goal: 'harta' },
  { key: 'barang', label: 'Barangku', sub: 'Nilai barang dan garansinya', href: '/kekayaan#barangku', appHref: '/app/barangku', icon: Archive, goal: 'harta' },
  { key: 'koleksi', label: 'Koleksiku', sub: 'Koleksi dan nilainya', href: '/kekayaan#koleksi', appHref: '/app/koleksi', icon: Gem, goal: 'harta' },
  { key: 'makan', label: 'Makan', sub: 'Menu, kalori, dan biayanya', href: '/makan', appHref: '/app/makan', icon: UtensilsCrossed, goal: 'hidup' },
] satisfies { label: Teks; sub: Teks }[] & Menu[];
const MENU: Menu[] = [...FITUR.filter((f) => f.goal !== 'bantuan'), ...TAMBAHAN];

const layarKecil = (cb: () => void) => {
  const m = matchMedia('(max-width: 767px)');
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

export default function ContohPage() {
  const { tr, trBebas } = useTeks();
  const kecil = useSyncExternalStore(layarKecil, () => matchMedia('(max-width: 767px)').matches, () => false);
  const [pilihan, setPilihan] = useState<Tampilan | null>(null);
  const tampilan = pilihan ?? (kecil ? 'hp' : 'web');
  const [membuka, setMembuka] = useState(false);

  const buka = (tujuan: string) => {
    setMembuka(true);
    mulaiDemo(tujuan);
  };
  const tombol: { ke: string; ikon: LucideIcon; teks: Teks; mode: Tampilan }[] = [
    { ke: '/dashboard', ikon: LayoutDashboard, teks: 'Buka demo versi web', mode: 'web' },
    { ke: '/app', ikon: Smartphone, teks: 'Buka demo versi HP', mode: 'hp' },
  ];
  if (tampilan === 'hp') tombol.reverse();

  return (
    <div className="situs min-h-screen overflow-x-clip bg-white">
      <Navbar />
      <main>
        <section className="relative overflow-hidden px-5 pb-14 pt-28 sm:px-6 sm:pb-20 sm:pt-36">
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,#eff4fc_0%,#ffffff_78%)]" />
          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
            <div className="text-center lg:text-left">
              <h1 className="text-[2.3rem] font-extrabold leading-[1.08] tracking-[-0.04em] text-brand-navy text-balance sm:text-5xl xl:text-6xl">
                {tr('Coba semua fiturnya, tanpa daftar')}
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg lg:mx-0">
                {tr(
                  'Ini aplikasi yang sama dengan yang Anda pakai nanti, sudah terisi catatan Dimas, tokoh rekaan kami. Tambah, ubah, atau hapus apa saja.',
                )}
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                {tombol.map((t, i) => (
                  <button key={t.ke} type="button" disabled={membuka} onClick={() => buka(t.ke)} className={cn(i ? tombolGaris : tombolBiru, 'disabled:opacity-60')}>
                    <t.ikon size={18} aria-hidden />
                    {tr(t.teks)}
                  </button>
                ))}
              </div>
              <p className="mt-4 fs-14 text-slate-600" aria-live="polite">
                {membuka ? tr('Membuka demo…') : tr('Begitu Anda keluar dari demo, semua perubahan terhapus.')}
              </p>
            </div>
            <HeroVisual />
          </div>
        </section>

        <section className="px-5 sm:px-6">
          <dl className={cn(kartu, 'mx-auto grid max-w-7xl grid-cols-1 divide-y divide-slate-100 px-6 sm:px-8 lg:grid-cols-3 lg:divide-x lg:divide-y-0 lg:px-0')}>
            {(
              [
                ['Terisi enam bulan catatan', 'Rekening, anggaran, investasi, hutang, sampai kasir sebuah kedai kopi.'],
                ['Bertambah tiap hari', 'Selalu ada satu atau dua transaksi baru di tanggal hari ini.'],
                ['Tidak dikirim ke mana pun', 'Isi demo diproses di browser Anda dan terpisah dari akun asli.'],
              ] satisfies [Teks, Teks][]
            ).map(([judul, isi]) => (
              <div key={judul} className="py-5 lg:px-8 lg:py-7">
                <dt className="fs-16 font-bold text-brand-navy">{tr(judul)}</dt>
                <dd className="mt-1 fs-14 leading-relaxed text-slate-600">{tr(isi)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="px-5 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="max-w-xl text-3xl font-extrabold leading-[1.1] tracking-[-0.03em] text-brand-navy text-balance sm:text-4xl">
                {tr('Atau langsung ke fitur yang ingin Anda lihat')}
              </h2>
              <div role="group" aria-label={tr('Tampilan demo')} className="inline-flex self-start rounded-xl bg-brand-soft p-1 sm:self-auto">
                {(
                  [
                    ['web', 'Versi web', MonitorSmartphone],
                    ['hp', 'Versi HP', Smartphone],
                  ] satisfies [Tampilan, Teks, LucideIcon][]
                ).map(([id, label, Ikon]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={tampilan === id}
                    onClick={() => setPilihan(id)}
                    className={cn(
                      'inline-flex min-h-11 items-center gap-2 rounded-lg px-4 fs-14 font-bold transition-colors',
                      tampilan === id ? 'bg-white text-brand-blue shadow-sm' : 'text-slate-600 hover:text-brand-navy',
                    )}
                  >
                    <Ikon size={16} aria-hidden /> {tr(label)}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 space-y-10">
              {GOALS.filter((g) => g.id !== 'bantuan').map((g) => (
                <div key={g.id} className="grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
                  <div>
                    <h3 className="text-lg font-bold text-brand-navy">{trBebas(g.label)}</h3>
                    <p className="mt-0.5 fs-14 text-slate-600">{trBebas(g.sub)}</p>
                  </div>
                  <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                    {MENU.filter((m) => m.goal === g.id).map((m) => (
                      <li key={m.key}>
                        <button
                          type="button"
                          disabled={membuka}
                          onClick={() => buka(tampilan === 'hp' ? (m.appHref ?? m.href) : m.href)}
                          className="group flex min-h-16 w-full items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-left transition-colors hover:border-indigo-300 hover:bg-brand-soft disabled:opacity-60"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-blue transition-colors group-hover:bg-brand-blue group-hover:text-white">
                            <m.icon size={19} aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block fs-15 font-bold text-brand-navy">{trBebas(m.label)}</span>
                            <span className="block truncate fs-13 text-slate-600">{trBebas(m.sub)}</span>
                          </span>
                          <ArrowRight size={16} aria-hidden className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-blue" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-6 sm:pb-28">
          <div className="mx-auto grid max-w-7xl gap-8 rounded-[28px] bg-brand-soft p-7 sm:p-10 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-2xl font-extrabold tracking-[-0.02em] text-brand-navy sm:text-3xl">{tr('Yang berbeda dari akun asli')}</h2>
              <p className="mt-3 max-w-lg leading-relaxed text-slate-600">
                {tr(
                  'Jawaban AI, harga saham, dan berita di demo hanya contoh. Input suara, notifikasi, dan sambungan ke aplikasi lain baru aktif setelah Anda punya akun.',
                )}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <Link href="/auth/register" className={tombolBiru}>
                {tr('Daftar Gratis')}
                <ArrowRight size={17} aria-hidden className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}

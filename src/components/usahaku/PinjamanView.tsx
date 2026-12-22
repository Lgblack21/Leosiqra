'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Gift,
  HandCoins,
  IdCard,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { liburPada, liburStore, parseYmd } from '@/lib/hariLibur';
import { muatHariLibur } from '@/lib/hariLiburApi';
import type { Shop } from '@/lib/services/shopService';
import { shopBookService, type ShopBook } from '@/lib/services/shopBookService';
import { DENDA_MATI, shopLoanService, type Borrower, type DendaSetting, type LoanDenda, type Frekuensi, type Loan, type LoanBook, type PeruntukanSimpanan } from '@/lib/services/shopLoanService';
import {
  buatJadwal,
  isLiburTagih,
  jasaDiakui,
  kelompokTelat,
  modalDiLuar,
  pendapatan,
  statusPinjaman,
  tahunTanpaData,
  poinAnggota,
  LEVELS,
  type PoinAnggota,
  type StatusPinjaman,
  angsuranDariTotal,
  hitungDenda,
} from '@/lib/usaha/pinjaman';
import { usePlan } from '@/lib/usePlan';
import { cn, formatIDR } from '@/lib/utils';
import { fieldCls, labelCls } from '@/components/ladang/UsahaView';
import { UsahaSheet } from './UsahaSheet';
import { AnggotaWizard, FotoAnggota, KartuAnggota } from './AnggotaView';
import { JaminanInput, JaminanSection, jaminanKosong } from './JaminanView';
import { usePetugas } from './petugas';
import { KartuPinjaman } from './KartuPinjaman';
import { DendaIsian } from './Denda';
import { IngatkanUrut } from './IngatkanUrut';
import { BarisTagihan, BatangLancar, CariSaring, cocok, KartuPegang, ChipStatus, DeretAngka, KepalaTagihan, Kosong, KotakAngsuran, PanelUtama, panelCls } from './PinjamanUi';

// Usahaku › jenis Pinjaman: Ringkasan · Tagihan hari ini · Pinjaman · Peminjam (Kas pakai BerandaUsaha view kas).
// Rancangan & ACC Bos: docs/rancangan/usahaku-pinjaman.md.
export type PinjamanTab = 'ringkasan' | 'tagihan' | 'pinjaman' | 'peminjam';

const money = (v: string) => Number(v.replace(/\D/g, '').slice(0, 11) || '0');
const moneyText = (n: number) => (n ? n.toLocaleString('id-ID') : '');
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const tgl = (s: string, hari = false) => {
  if (!s) return '—';
  const d = parseYmd(s);
  return `${hari ? `${HARI[d.getDay()]}, ` : ''}${d.getDate()} ${BULAN[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : ''}`;
};
/** Tanggal yang sama bulan depan (tgl 29–31 → akhir bulan kalau bulannya lebih pendek). */
const addMonths = (s: string, n: number) => {
  const d = parseYmd(s);
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  const x = new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const addDays = (s: string, n: number) => {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const waLink = (wa: string | null, text: string) => {
  const n = (wa ?? '').replace(/\D/g, '').replace(/^0/, '62');
  return `https://wa.me/${n.length >= 9 ? n : ''}?text=${encodeURIComponent(text)}`;
};
const ingatkanText = (nama: string, st: StatusPinjaman) =>
  `Halo ${nama}, mengingatkan angsuran hari ini ${formatIDR(st.tagihan)}${st.nunggakKali ? ` (termasuk ${st.nunggakKali}× yang belum terbayar)` : ''}. Terima kasih 🙏`;

type Form =
  | { k: 'loan'; borrowerId?: string }
  | { k: 'pay'; loan: Loan; st: StatusPinjaman }
  | { k: 'detail'; loanId: string }
  | { k: 'ingatkan' }
  | { k: 'geser'; loanId: string }
  | { k: 'daftar'; b?: Borrower }
  | { k: 'kartu'; id: string }
  | { k: 'borrower'; b?: Borrower }
  | { k: 'tarik'; b: Borrower }
  | { k: 'hadiah'; b: Borrower };

export function PinjamanView({
  shop,
  book,
  variant,
  view,
  onNav,
  onToast,
}: {
  shop: Shop;
  book: ShopBook;
  variant: 'web' | 'app';
  view: PinjamanTab;
  onNav: (v: PinjamanTab | 'kas') => void;
  onToast: (m: string) => void;
}) {
  const [data, setData] = useState<LoanBook | null>(null);
  const [error, setError] = useState('');
  const [notReady, setNotReady] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [semuaLevel, setSemuaLevel] = useState(false);
  // Di HP & tablet panel level terlipat dulu supaya daftar anggota langsung terlihat.
  const [levelTerbuka] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches);
  // Cari & saring, terpisah per menu (tidak ikut terbawa saat pindah menu).
  const [cari, setCari] = useState<Record<string, string>>({});
  const [saring, setSaring] = useState<Record<string, string>>({});
  const q = cari[view] ?? '';
  const f = saring[view] ?? 'semua';
  const cariBar = (pilihan: [string, string, number][]) => (
    <CariSaring q={q} onQ={(v) => setCari((c) => ({ ...c, [view]: v }))} pilihan={pilihan} nilai={f} onPilih={(v) => setSaring((c) => ({ ...c, [view]: v }))} />
  );
  const petugas = usePetugas();
  const plan = usePlan(Boolean(petugas));
  // Petugas: paket PRO pemilik dicek di server; sejak 2026-11-28 Petugas juga boleh mencairkan pinjaman baru.
  const isPro = petugas ? true : plan;
  useSyncExternalStore(liburStore.subscribe, liburStore.versi, liburStore.versi);
  useEffect(() => {
    void muatHariLibur();
  }, []);

  const load = useCallback(async () => {
    try {
      setData(await shopLoanService.get(shop.id));
      setError('');
      setNotReady(false);
    } catch (e) {
      const m = e instanceof Error ? e.message : 'Gagal memuat data pinjaman.';
      if (/belum aktif|pembaruan database/i.test(m)) setNotReady(true);
      setError(m);
      setData((p) => p ?? { today: '', memberReady: false, collateralReady: false, loadedAt: 0, borrowers: [], loans: [], payments: [], bunga: [], hadiah: [], denda: DENDA_MATI, dendas: [], pegang: null });
    }
  }, [shop.id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat data pinjaman saat toko dibuka
    void load();
    return subscribeToCollectionChanges('shop_book', load);
  }, [load]);

  const today = data?.today || book.range.to;
  const borrowerById = useMemo(() => new Map((data?.borrowers ?? []).map((b) => [b.id, b])), [data]);
  const aktif = useMemo(() => (data?.loans ?? []).filter((l) => l.status === 'aktif'), [data]);
  // Level & poin anggota (dari riwayat bayar) — dipakai di menu Anggota & Hadiah.
  const poin = useMemo(() => (data ? poinAnggota(data.loans, data.payments, data.bunga, data.today || book.range.to) : new Map<string, PoinAnggota>()), [data, book.range.to]);
  const rows = useMemo(
    () =>
      aktif
        .map((l) => ({ l, b: borrowerById.get(l.borrowerId), st: statusPinjaman(l, today) }))
        .sort((a, z) => z.st.telat - a.st.telat || (a.b?.name ?? '').localeCompare(z.b?.name ?? '')),
    [aktif, borrowerById, today],
  );
  const kas = book.accounts.filter((a) => !a.archived);
  const close = (m?: string) => {
    setForm(null);
    if (m) onToast(m);
  };

  if (!data) return <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />;
  if (notReady)
    return (
      <p className="rounded-[26px] bg-amber-50 p-5 fs-14 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
        Fitur pinjaman sedang disiapkan di server (menunggu pembaruan database). Coba lagi sebentar lagi.
      </p>
    );

  const tagihanRows = rows.filter((r) => r.st.tagihan > 0);
  const totalTagihan = tagihanRows.reduce((a, r) => a + r.st.tagihan, 0);
  const diterimaHariIni = data.payments.filter((p) => p.date === today).reduce((a, p) => a + p.amount, 0);
  const libur = isLiburTagih(parseYmd(today), { minggu: true, cuti: true });
  const namaLibur = liburPada(today)[0]?.nama ?? (parseYmd(today).getDay() === 0 ? 'Hari Minggu' : '');
  const proGate = isPro === false && (
    <p className="rounded-2xl bg-violet-50 px-4 py-3 fs-13 text-violet-800 dark:bg-violet-500/10 dark:text-violet-200">
      Membuat pinjaman baru khusus <b>PRO</b>. Pinjaman yang sudah berjalan tetap bisa ditagih.
    </p>
  );
  // Petugas juga boleh mencairkan pinjaman (kas & tanggal dikunci server ke kas Petugas, hari ini).
  const newLoanBtn = (gelap = false) => (
    <button
      type="button"
      onClick={() => setForm({ k: 'loan' })}
      disabled={isPro === false}
      className={cn(
        'flex h-11 items-center justify-center gap-1.5 rounded-xl px-4 fs-13 font-bold disabled:opacity-40',
        gelap ? 'bg-white/15 text-white ring-1 ring-white/20 hover:bg-white/25' : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900',
      )}
    >
      <Plus size={16} /> Pinjaman baru
    </button>
  );
  const terimaBtn = (l: Loan, st: StatusPinjaman) => (
    <button
      type="button"
      onClick={() => setForm({ k: 'pay', loan: l, st })}
      className="h-10 shrink-0 rounded-xl bg-slate-100 px-3.5 fs-13 font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
    >
      Terima
    </button>
  );

  // ── Uang dipisah: admin (pendapatan), cicilan (pokok kembali + jasa), simpanan (milik peminjam) ──
  const uangTerpisah = () => {
    const month = `${today.slice(0, 8)}01`;
    const inMonth = (d: string) => d >= month && d <= today;
    const adminTotal = data.loans.reduce((a, l) => a + l.adminFee, 0) + data.bunga.reduce((a, b) => a + b.admin, 0);
    const bungaBulan = data.bunga.filter((b) => inMonth(b.date)).reduce((a, b) => a + b.amount, 0);
    const bungaTotal = data.bunga.reduce((a, b) => a + b.amount, 0);
    // Cicilan bulan ini dipecah pokok/jasa secara proporsional (sama dengan hitungan pendapatan jasa).
    const pend = pendapatan(data.loans, data.payments, month, today, data.bunga, data.dendas);
    const adminBulan = pend.admin;
    const bayarBulan = data.payments.filter((p) => inMonth(p.date));
    const cicilanBulan = bayarBulan.reduce((a, p) => a + p.amount, 0);
    const dariSimpananBulan = bayarBulan.filter((p) => p.fromSavings).reduce((a, p) => a + p.amount, 0);
    const cicilanTotal = data.loans.reduce((a, l) => a + l.paid, 0);
    const jasaTotal = data.loans.reduce((a, l) => a + jasaDiakui(l, l.paid), 0) + bungaTotal;
    const simpananMasuk = data.loans.reduce((a, l) => a + l.savings, 0);
    const simpananDipakai = data.loans.reduce((a, l) => a + l.savingsUsed, 0);
    const simpananSaldo = data.borrowers.reduce((a, b) => a + b.savings, 0);
    const simpananDiambil = Math.max(0, simpananMasuk - simpananDipakai - simpananSaldo);
    const bulan = `Bulan ${BULAN[parseYmd(today).getMonth()]}`;
    const kolom = (judul: string, sub: string, titik: string, utama: string, utamaLabel: string, rinci: [string, string][]) => (
      <div className="min-w-0 py-4 first:pt-0 last:pb-0 lg:px-5 lg:py-0 lg:first:pl-0 lg:last:pr-0">
        <p className="flex items-center gap-2 fs-14 font-extrabold text-slate-900 dark:text-white">
          <span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-full', titik)} /> {judul}
          <span className="truncate fs-12 font-medium text-slate-500 dark:text-slate-400">{sub}</span>
        </p>
        <div className="mt-1.5 flex items-baseline justify-between gap-3 lg:block">
          <p className="fs-12 text-slate-500 dark:text-slate-400">{utamaLabel}</p>
          <p className="fsh-20 font-extrabold tabular-nums tracking-tight text-slate-900 dark:text-white">{utama}</p>
        </div>
        <ul className="mt-2 space-y-1">
          {rinci.map(([k, v]) => (
            <li key={k} className="flex justify-between gap-2 fs-12">
              <span className="text-slate-500 dark:text-slate-400">{k}</span>
              <b className="tabular-nums text-slate-800 dark:text-slate-100">{v}</b>
            </li>
          ))}
        </ul>
      </div>
    );
    return (
      <section className={cn(panelCls, 'p-4 md:p-5')}>
        <div className="flex flex-col gap-1 border-b border-slate-100 pb-4 md:flex-row md:items-end md:justify-between md:gap-6 dark:border-slate-800">
          <div>
            <h2 className="fs-15 font-extrabold text-slate-900 dark:text-white">Uang kas kita bulan {BULAN[parseYmd(today).getMonth()]}</h2>
            <p className="fsh-26 font-extrabold tabular-nums tracking-tight text-emerald-700 dark:text-emerald-300">{formatIDR(adminBulan + cicilanBulan + bungaBulan + pend.denda)}</p>
            <p className="fs-12 text-slate-500 dark:text-slate-400">Admin + cicilan{bungaBulan > 0 ? ' + bunga' : ''}{pend.denda > 0 ? ' + denda' : ''}</p>
          </div>
          <p className="max-w-sm fs-12 leading-snug text-slate-500 md:text-right dark:text-slate-400">
            Simpanan peminjam {formatIDR(simpananSaldo)} dicatat terpisah karena bukan uang kita. Uangnya tetap di kas yang sama, riwayatnya ada di menu Kas.
          </p>
        </div>
        <div className="divide-y divide-slate-100 pt-4 lg:grid lg:grid-cols-3 lg:divide-x lg:divide-y-0 dark:divide-slate-800">
          {kolom('Admin', 'pendapatan kamu', 'bg-emerald-500', formatIDR(adminBulan), bulan, [['Total semua', formatIDR(adminTotal)], ...(pend.denda > 0 ? ([['Denda telat', formatIDR(pend.denda)]] as [string, string][]) : [])])}
          {kolom(bungaTotal > 0 ? 'Cicilan & bunga' : 'Cicilan', 'angsuran masuk', 'bg-teal-500', formatIDR(cicilanBulan + bungaBulan), bulan, [
            ['Pokok kembali', formatIDR(Math.max(0, cicilanBulan - (pend.jasa - bungaBulan)))],
            ['Jasa (untung)', formatIDR(pend.jasa - bungaBulan)],
            ...(bungaBulan > 0 ? ([['Bayar bunga saja', formatIDR(bungaBulan)]] as [string, string][]) : []),
            ...(dariSimpananBulan > 0 ? ([['Dibayar dari simpanan', formatIDR(dariSimpananBulan)]] as [string, string][]) : []),
            ['Semua angsuran', formatIDR(cicilanTotal)],
            ['Semua jasa', formatIDR(jasaTotal)],
          ])}
          {kolom('Simpanan', 'milik peminjam', 'bg-sky-500', formatIDR(simpananSaldo), 'Dipegang sekarang', [
            ['Dipotong saat cair', formatIDR(simpananMasuk)],
            ['Dipakai bayar cicilan', formatIDR(simpananDipakai)],
            ['Sudah diambil', formatIDR(simpananDiambil)],
          ])}
        </div>
      </section>
    );
  };

  // ── Ringkasan ──
  const ringkasan = () => {
    const month = `${today.slice(0, 8)}01`;
    const pend = pendapatan(data.loans, data.payments, month, today, data.bunga, data.dendas);
    const beredar = aktif.reduce((a, l) => a + Math.max(0, l.total - l.paid), 0);
    const modal = aktif.reduce((a, l) => a + modalDiLuar(l), 0);
    const groups = ['1–7 hari', '8–30 hari', 'lebih dari 30 hari'].map((g) => ({
      g,
      list: rows.filter((r) => kelompokTelat(r.st.telat) === g),
    }));
    const mendesak = rows.filter((r) => r.st.telat > 0).slice(0, 3);
    const simpanan = data.borrowers.reduce((a, b) => a + b.savings, 0);
    return (
      <div className="space-y-4">
        {proGate}
        <PanelUtama>
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
            <div className="p-5 md:p-6">
              <p className="fs-13 font-semibold text-white/75">Tagihan hari ini, {tgl(today, true)}</p>
              <p className="mt-1 fsh-32 font-extrabold leading-none tracking-tight tabular-nums md:fsh-38">{formatIDR(totalTagihan)}</p>
              <p className="mt-2 fs-13 text-white/80">
                {tagihanRows.length} peminjam · sudah diterima <b className="text-emerald-300">{formatIDR(diterimaHariIni)}</b>
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNav('tagihan')}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#fff] px-4 fs-13 font-bold text-[#0f2a5c] hover:bg-white/90"
                >
                  <HandCoins size={16} /> Buka tagihan
                </button>
                {newLoanBtn(true)}
              </div>
            </div>
            <div className="border-t border-white/10 px-5 pb-6 pt-4 md:px-6 lg:border-l lg:border-t-0 lg:pt-6">
              <p className="fs-13 font-bold text-white">Dahulukan</p>
              {mendesak.length === 0 ? (
                <p className="mt-1 fs-13 text-white/75">{rows.length ? 'Tidak ada yang telat bayar.' : 'Belum ada pinjaman yang berjalan.'}</p>
              ) : (
                <ul className="mt-1 divide-y divide-white/10">
                  {mendesak.map(({ l, b, st }) => (
                    <li key={l.id}>
                      <button type="button" onClick={() => setForm({ k: 'detail', loanId: l.id })} className="flex w-full items-center gap-3 py-2.5 text-left hover:text-white/90">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate fs-14 font-bold">{b?.name ?? 'Peminjam'}</span>
                          <span className={cn('block fs-12', st.telat > 30 ? 'text-rose-300' : 'text-amber-300')}>telat {st.telat} hari</span>
                        </span>
                        <span className="shrink-0 fs-14 font-extrabold tabular-nums">{formatIDR(st.tagihan)}</span>
                        <ChevronRight size={16} className="shrink-0 text-white/50" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </PanelUtama>
        <DeretAngka
          items={[
            { label: 'Uang beredar', nilai: formatIDR(beredar), ket: `sisa tagihan ${aktif.length} pinjaman` },
            { label: 'Modal masih di luar', nilai: formatIDR(modal), ket: 'pokok yang belum kembali' },
            {
              label: `Pendapatan ${BULAN[parseYmd(today).getMonth()]}`,
              nilai: formatIDR(pend.total),
              ket: `admin ${formatIDR(pend.admin)} · jasa ${formatIDR(pend.jasa)}${pend.denda > 0 ? ` · denda ${formatIDR(pend.denda)}` : ''}`,
              tone: 'text-emerald-700 dark:text-emerald-300',
            },
            { label: 'Peminjam aktif', nilai: String(aktif.length), ket: `${rows.filter((r) => r.st.telat > 0).length} nunggak` },
            ...(data.borrowers.some((b) => b.savings > 0) ? [{ label: 'Simpanan anggota', nilai: formatIDR(simpanan), ket: 'dipegang di kas, milik peminjam' }] : []),
          ]}
        />
        <section className={cn(panelCls, 'p-4 md:p-5')}>
          <h2 className="mb-3 fs-15 font-extrabold text-slate-900 dark:text-white">Kelancaran bayar</h2>
          {rows.length === 0 ? (
            <p className="fs-13 text-slate-500 dark:text-slate-400">Belum ada pinjaman aktif. Tambah peminjam, lalu buat pinjaman baru.</p>
          ) : (
            <BatangLancar
              items={[
                { key: 'lancar', label: 'Lancar', n: rows.filter((r) => r.st.telat === 0).length },
                ...groups.map(({ g, list }) => ({
                  key: g,
                  label: `Telat ${g}`,
                  n: list.length,
                  ket: list.length ? formatIDR(list.reduce((a, r) => a + r.st.tagihan, 0)) : undefined,
                  onClick: () => onNav('tagihan'),
                })),
              ]}
            />
          )}
        </section>
        {uangTerpisah()}
      </div>
    );
  };

  // ── Tagihan hari ini ──
  const telatRows = tagihanRows.filter((r) => r.st.telat > 0);
  const tagihan = () => {
    const tampil = tagihanRows.filter((r) => cocok(q, r.b?.name, r.b?.memberNo, r.b?.wa) && (f === 'semua' || (f === 'telat') === r.st.telat > 0));
    const beres = rows.filter((r) => r.st.tagihan === 0 && f === 'semua' && cocok(q, r.b?.name, r.b?.memberNo, r.b?.wa));
    return (
    <div className="space-y-4">
      {data.pegang && <KartuPegang p={data.pegang} />}
      <KepalaTagihan
        kiri={{ label: 'Harus ditagih hari ini', nilai: formatIDR(totalTagihan), ket: `${tagihanRows.length} peminjam` }}
        kanan={{ label: 'Sudah diterima hari ini', nilai: formatIDR(diterimaHariIni), ket: `${data.payments.filter((p) => p.date === today).length} angsuran` }}
      />
      {libur && (
        <p className="flex items-center gap-2 rounded-2xl bg-sky-50 px-4 py-3 fs-13 text-sky-800 dark:bg-sky-500/10 dark:text-sky-200">
          <CalendarDays size={16} className="shrink-0" /> Hari ini libur{namaLibur ? ` (${namaLibur})` : ''}, tidak ada tagihan
          baru. Tunggakan tetap tampil di bawah.
        </p>
      )}
      {rows.length > 0 && cariBar([['semua', 'Semua', tagihanRows.length], ['telat', 'Telat', telatRows.length], ['hari', 'Jadwal hari ini', tagihanRows.length - telatRows.length]])}
      {telatRows.length > 1 && (
        <button type="button" onClick={() => setForm({ k: 'ingatkan' })} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white fs-13 font-bold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50 md:w-auto md:px-4 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700">
          <MessageCircle size={16} /> Ingatkan semua yang telat ({telatRows.length})
        </button>
      )}
      {tagihanRows.length > 0 && tampil.length === 0 && beres.length === 0 && <Kosong>Tidak ada yang cocok dengan pencarian ini.</Kosong>}
      {tagihanRows.length === 0 ? (
        <Kosong>{aktif.length ? 'Semua beres. Tidak ada tagihan yang belum dibayar hari ini.' : 'Belum ada pinjaman aktif.'}</Kosong>
      ) : (
        [
          { judul: 'Telat, dahulukan', list: tampil.filter((r) => r.st.telat > 0) },
          { judul: 'Jadwal hari ini', list: tampil.filter((r) => r.st.telat === 0) },
        ]
          .filter((g) => g.list.length > 0)
          .map(({ judul, list }) => (
            <section key={judul} className={cn(panelCls, 'overflow-hidden')}>
              <h2 className="flex items-baseline justify-between gap-3 px-4 pt-4 fs-15 font-extrabold text-slate-900 md:px-5 dark:text-white">
                {judul} <span className="fs-12 font-semibold text-slate-500 dark:text-slate-400">{list.length} orang</span>
              </h2>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {list.map(({ l, b, st }) => (
                  <BarisTagihan
                    key={l.id}
                    avatar={b ? <FotoAnggota shopId={shop.id} b={b} className="h-11 w-11" /> : null}
                    nama={b?.name ?? 'Peminjam'}
                    ket={`ke-${st.ke} dari ${l.count} · ${l.frequency}`}
                    st={st}
                    hariIni={st.jadwalHariIni ? Math.min(l.installment, st.tagihan) : 0}
                    wa={waLink(b?.wa ?? null, ingatkanText(b?.name ?? '', st))}
                    onBuka={() => setForm({ k: 'detail', loanId: l.id })}
                    onTerima={() => setForm({ k: 'pay', loan: l, st })}
                  />
                ))}
              </ul>
            </section>
          ))
      )}
      {beres.length > 0 && (
        <section className={cn(panelCls, 'px-4 pb-2 pt-4 md:px-5')}>
          <h2 className="fs-15 font-extrabold text-slate-900 dark:text-white">Sudah beres hari ini</h2>
          <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
            {beres.map(({ l, b, st }) => (
                <li key={l.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <Check size={15} strokeWidth={2.6} />
                  </span>
                  <span className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-3">
                    <span className="block truncate fs-14 font-bold text-slate-800 dark:text-slate-100">{b?.name}</span>
                    <span className="block shrink-0 fs-12 tabular-nums text-slate-500 dark:text-slate-400">
                      {st.diMuka > 0 ? `bayar di muka ${formatIDR(st.diMuka)}` : `sisa ${formatIDR(st.sisa)}`}
                    </span>
                  </span>
                  {terimaBtn(l, st)}
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
    );
  };

  // ── Pinjaman ──
  const pinjaman = () => {
    const cari1 = (l: Loan) => {
      const b = borrowerById.get(l.borrowerId);
      return cocok(q, b?.name, b?.memberNo, b?.wa);
    };
    const lunas = data.loans.filter((l) => l.status === 'lunas' && f === 'semua' && cari1(l));
    const nTelat = rows.filter((r) => r.st.telat > 0).length;
    const jaminan = (l: Loan) => Boolean(l.collateral && !l.collateral.returnedAt);
    const nJaminan = aktif.filter(jaminan).length;
    const tampil = rows.filter((r) => cari1(r.l) && (f === 'semua' || (f === 'telat' ? r.st.telat > 0 : f === 'lancar' ? r.st.telat === 0 : jaminan(r.l))));
    const card = (l: Loan) => {
      const b = borrowerById.get(l.borrowerId);
      const st = statusPinjaman(l, today);
      const pct = Math.min(100, Math.round((l.paid / Math.max(1, l.total)) * 100));
      const next = l.dueDates.find((d) => d > today);
      return (
        <li key={l.id}>
          <button
            type="button"
            onClick={() => setForm({ k: 'detail', loanId: l.id })}
            className={cn(panelCls, 'flex h-full w-full flex-col gap-3 p-4 text-left transition-shadow hover:shadow-md hover:shadow-slate-200/70 hover:ring-slate-200 dark:hover:shadow-none dark:hover:ring-slate-700')}
          >
            <span className="flex w-full items-start gap-3">
              {b && <FotoAnggota shopId={shop.id} b={b} className="h-10 w-10" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate fs-15 font-extrabold text-slate-900 dark:text-white">{b?.name ?? 'Peminjam'}</span>
                <span className="block fs-12 text-slate-500 dark:text-slate-400">cair {tgl(l.disbursedOn)}</span>
              </span>
              <span className="flex shrink-0 flex-wrap justify-end gap-1">
                {l.collateral && !l.collateral.returnedAt && (
                  <span title="Ada jaminan yang masih dipegang" className="rounded-md bg-sky-50 px-1.5 py-0.5 fs-11 font-bold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                    Jaminan
                  </span>
                )}
                <ChipStatus lunas={l.status === 'lunas'} telat={st.telat} />
              </span>
            </span>
            <span className="flex w-full items-end justify-between gap-3">
              <span>
                <span className="block fs-12 text-slate-500 dark:text-slate-400">Pinjaman</span>
                <span className="block fsh-20 font-extrabold leading-tight tabular-nums tracking-tight text-slate-900 dark:text-white">{formatIDR(l.principal)}</span>
              </span>
              <span className="text-right fs-12 tabular-nums text-slate-600 dark:text-slate-300">
                {l.count}× {formatIDR(l.installment)}
                <span className="block text-slate-500 dark:text-slate-400">{l.frequency}</span>
              </span>
            </span>
            <span className="mt-auto block w-full">
              <KotakAngsuran
                count={l.count}
                tertutup={l.status === 'lunas' ? l.count : Math.floor(l.paid / Math.max(1, l.installment))}
                lewat={l.dueDates.filter((d) => d < today).length}
                pct={pct}
              />
              <span className="mt-2 flex flex-wrap justify-between gap-x-3 fs-12 tabular-nums text-slate-500 dark:text-slate-400">
                <span>
                  dibayar <b className="text-slate-800 dark:text-slate-100">{formatIDR(l.paid)}</b> dari {formatIDR(l.total)}
                </span>
                <span>{l.status === 'lunas' ? `lunas ${tgl((l.closedAt ?? '').slice(0, 10))}` : next ? `berikutnya ${tgl(next)}` : `jadwal terakhir ${tgl(l.dueDates[l.dueDates.length - 1] ?? '')}`}</span>
              </span>
            </span>
          </button>
        </li>
      );
    };
    return (
      <div className="space-y-4">
        {proGate}
        <div className="flex items-center justify-between gap-3">
          <p className="fs-14 font-semibold text-slate-600 dark:text-slate-300">{aktif.length} pinjaman aktif</p>
          {newLoanBtn()}
        </div>
        {data.loans.length > 0 &&
          cariBar([['semua', 'Semua', aktif.length], ['telat', 'Telat', nTelat], ['lancar', 'Lancar', aktif.length - nTelat], ...(nJaminan ? ([['jaminan', 'Ada jaminan', nJaminan]] as [string, string, number][]) : [])])}
        {aktif.length === 0 ? (
          <Kosong>Belum ada pinjaman aktif.</Kosong>
        ) : tampil.length === 0 ? (
          lunas.length === 0 && <Kosong>Tidak ada yang cocok dengan pencarian ini.</Kosong>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{tampil.map((r) => card(r.l))}</ul>
        )}
        {lunas.length > 0 && (
          <details className="group" open={q.trim() ? true : undefined}>
            <summary className={cn(panelCls, 'flex cursor-pointer list-none items-center justify-between px-4 py-3.5 fs-14 font-extrabold text-slate-900 dark:text-white')}>
              Sudah lunas ({lunas.length})
              <ChevronDown size={18} className="text-slate-400 transition group-open:rotate-180" />
            </summary>
            <ul className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{lunas.map(card)}</ul>
          </details>
        )}
      </div>
    );
  };

  // ── Peminjam ──
  // ── Level & hadiah: anggota paling lancar di atas, hadiah/THR terakhir, tombol beri hadiah (pemilik) ──
  const levelHadiah = (list: Borrower[]) => {
    const peringkat = list
      .map((b) => ({ b, p: poin.get(b.id) }))
      .filter((x): x is { b: Borrower; p: PoinAnggota } => Boolean(x.p && x.p.poin > 0))
      .sort((a, z) => z.p.poin - a.p.poin || a.b.name.localeCompare(z.b.name));
    if (!peringkat.length && !data.hadiah.length) return null;
    const hadiahTerakhir = (id: string) => data.hadiah.find((h) => h.borrowerId === id);
    return (
      <details className={cn(panelCls, 'group p-4 md:p-5')} open={levelTerbuka}>
        <summary className="flex cursor-pointer list-none items-start justify-between gap-2">
          <span>
            <span className="block fs-15 font-extrabold text-slate-900 dark:text-white">Level & hadiah anggota</span>
            <span className="block fs-12 leading-snug text-slate-500 dark:text-slate-400">Makin lancar bayar, makin tinggi levelnya. Bisa dapat hadiah atau THR.</span>
          </span>
          <ChevronDown size={18} className="mt-0.5 shrink-0 text-slate-400 transition group-open:rotate-180" />
        </summary>
        {peringkat.length === 0 ? (
          <p className="mt-3 fs-13 text-slate-500 dark:text-slate-400">Belum ada anggota yang dapat poin.</p>
        ) : (
          <ol className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {peringkat.slice(0, semuaLevel ? 200 : 3).map(({ b, p }) => {
              const h = hadiahTerakhir(b.id);
              return (
                <li key={b.id} className="flex items-center gap-3 py-3">
                  <span aria-hidden className="shrink-0 fsh-24 leading-none">{p.level.ikon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate fs-14 font-bold text-slate-900 dark:text-white">{b.name}</span>
                    <span className="block fs-12 leading-snug text-slate-600 dark:text-slate-300">
                      {p.level.nama} · <b className="tabular-nums">{p.poin} poin</b>
                      {p.berikut && `, ${p.berikut.kurang} lagi ke ${p.berikut.nama}`}
                    </span>
                    <span className="block fs-11 leading-snug text-slate-500 dark:text-slate-400">
                      {p.tepat}× tepat waktu{p.telat ? ` · ${p.telat}× telat` : ''}
                      {p.lunasBersih ? ` · ${p.lunasBersih} pinjaman lunas bersih` : ''}
                      {h ? ` · ${h.jenis} terakhir ${tgl(h.date)} (${formatIDR(h.amount)})` : ''}
                    </span>
                  </span>
                  {!petugas && (
                    <button
                      type="button"
                      onClick={() => setForm({ k: 'hadiah', b })}
                      aria-label={`Beri hadiah ke ${b.name}`}
                      className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-amber-100 px-3 fs-12 font-bold text-amber-900 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-100"
                    >
                      <Gift size={15} /> Hadiah
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {peringkat.length > 3 && (
          <button type="button" onClick={() => setSemuaLevel((v) => !v)} className="py-1.5 fs-13 font-bold text-emerald-700 dark:text-emerald-300">
            {semuaLevel ? 'Tampilkan 3 teratas' : `Lihat semua (${peringkat.length})`}
          </button>
        )}
        <div className="mt-2 border-t border-slate-100 pt-3 fs-12 leading-snug text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <p>+10 poin tiap angsuran/bunga dibayar tepat waktu, +50 tiap pinjaman lunas tanpa telat.</p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {LEVELS.map((lv) => (
              <li key={lv.nama}>
                {lv.ikon} {lv.nama}
                {lv.min ? ` ${lv.min}` : ''}
              </li>
            ))}
          </ul>
        </div>
      </details>
    );
  };

  const peminjam = () => {
    const list = data.borrowers.filter((b) => !b.archived);
    const loanOf = (id: string) => aktif.find((l) => l.borrowerId === id);
    const anggota = data.memberReady;
    const belum = anggota ? list.filter((b) => !b.registered).length : 0;
    const level = levelHadiah(list);
    const nPinjam = list.filter((b) => loanOf(b.id)).length;
    const tampil = list.filter(
      (b) => cocok(q, b.name, b.memberNo, b.wa) && (f === 'semua' || (f === 'pinjam' ? Boolean(loanOf(b.id)) : f === 'bebas' ? !loanOf(b.id) : f === 'simpanan' ? b.savings > 0 : anggota && !b.registered)),
    );
    const aksiCls = 'flex h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 fs-13 font-bold disabled:opacity-40';
    const aksiAbu = 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700';
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="fs-14 font-semibold text-slate-600 dark:text-slate-300">
            {list.length} {anggota ? 'anggota' : 'peminjam'}
            {belum > 0 && <span className="text-amber-700 dark:text-amber-300"> · {belum} belum lengkap</span>}
          </p>
          <button
            type="button"
            onClick={() => setForm(anggota ? { k: 'daftar' } : { k: 'borrower' })}
            disabled={isPro === false}
            className="flex h-11 items-center gap-1.5 rounded-xl bg-slate-900 px-4 fs-13 font-bold text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-white dark:text-slate-900"
          >
            <UserPlus size={16} /> {anggota ? 'Daftar anggota baru' : 'Tambah peminjam'}
          </button>
        </div>
        {belum > 0 && (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 fs-13 text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
            Yang bertanda <b>Belum lengkap</b> perlu dilengkapi (alamat, foto diri, foto KTP) sebelum bisa diberi pinjaman
            berikutnya. Pinjaman yang sedang berjalan tetap jalan.
          </p>
        )}
        {list.length > 0 &&
          cariBar([
            ['semua', 'Semua', list.length],
            ['pinjam', 'Punya pinjaman', nPinjam],
            ['bebas', 'Tanpa pinjaman', list.length - nPinjam],
            ...(list.some((b) => b.savings > 0) ? ([['simpanan', 'Punya simpanan', list.filter((b) => b.savings > 0).length]] as [string, string, number][]) : []),
            ...(belum ? ([['belum', 'Belum lengkap', belum]] as [string, string, number][]) : []),
          ])}
        <div className={cn(level && 'grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]')}>
          {level && <div className={cn('min-w-0 xl:order-2', (q.trim() || f !== 'semua') && 'hidden xl:block')}>{level}</div>}
          {list.length === 0 ? (
            <Kosong>
              {anggota
                ? 'Belum ada anggota. Daftarkan dulu (data diri, foto, KTP), setelah itu baru bisa diberi pinjaman.'
                : 'Belum ada peminjam. Tambah dulu. Nomor WA opsional, dipakai tombol Ingatkan.'}
            </Kosong>
          ) : tampil.length === 0 ? (
            <Kosong>Tidak ada yang cocok dengan pencarian ini.</Kosong>
          ) : (
            <ul className={cn(panelCls, 'min-w-0 divide-y divide-slate-100 px-4 md:px-5 dark:divide-slate-800')}>
              {tampil.map((b) => {
                const l = loanOf(b.id);
                const st = l ? statusPinjaman(l, today) : null;
                const boleh = !anggota || b.registered;
                const p = poin.get(b.id);
                return (
                  <li key={b.id} className="py-4 sm:flex sm:items-center sm:gap-4">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <FotoAnggota shopId={shop.id} b={b} className="h-12 w-12" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate fs-15 font-extrabold text-slate-900 dark:text-white">{b.name}</p>
                        <p className="fs-12 text-slate-500 dark:text-slate-400">
                          {anggota &&
                            (b.registered ? (
                              <span className="font-semibold tabular-nums">{b.memberNo}</span>
                            ) : (
                              <span className="rounded-md bg-amber-100 px-1.5 py-0.5 fs-11 font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">Belum lengkap</span>
                            ))}
                          {anggota && b.wa ? ' · ' : ''}
                          {b.wa ?? ''}
                          {p && (
                            <span className="whitespace-nowrap">
                              {anggota || b.wa ? ' · ' : ''}
                              {p.level.ikon} {p.level.nama}, {p.poin} poin
                            </span>
                          )}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 fs-13 text-slate-600 dark:text-slate-300">
                          {l && st ? (
                            <>
                              <span>
                                Sisa <b className="tabular-nums text-slate-900 dark:text-white">{formatIDR(st.sisa)}</b>
                              </span>
                              <ChipStatus telat={st.telat} />
                            </>
                          ) : (
                            <span className="text-slate-500 dark:text-slate-400">Tidak ada pinjaman aktif</span>
                          )}
                        </p>
                        {b.savings > 0 && (
                          <p className="mt-0.5 fs-12 text-sky-700 dark:text-sky-300">
                            Simpanan <b className="tabular-nums">{formatIDR(b.savings)}</b>
                            {b.savingsLocked > 0 ? `, ${formatIDR(Math.min(b.savings, b.savingsLocked))} dikunci sampai lunas` : ''}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setForm(anggota && b.registered ? { k: 'daftar', b } : { k: 'borrower', b })}
                        aria-label={`Ubah ${b.name}`}
                        className="-mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 sm:order-last sm:mt-0 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <Pencil size={16} />
                      </button>
                    </div>
                    <div className="mt-3 flex gap-2 pl-[60px] *:flex-1 sm:mt-0 sm:shrink-0 sm:pl-0 sm:*:flex-none">
                      {b.savings - b.savingsLocked > 0 && !petugas && (
                        <button type="button" onClick={() => setForm({ k: 'tarik', b })} className={cn(aksiCls, 'bg-sky-50 text-sky-700 hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-300')}>
                          Tarik
                        </button>
                      )}
                      {anggota && b.registered && (
                        <button type="button" onClick={() => setForm({ k: 'kartu', id: b.id })} className={cn(aksiCls, aksiAbu)}>
                          <IdCard size={15} /> Kartu
                        </button>
                      )}
                      {anggota && !b.registered && (
                        <button type="button" onClick={() => setForm({ k: 'daftar', b })} disabled={isPro === false} className={cn(aksiCls, 'bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-100')}>
                          Lengkapi
                        </button>
                      )}
                      {l ? (
                        <button type="button" onClick={() => setForm({ k: 'detail', loanId: l.id })} className={cn(aksiCls, aksiAbu)}>
                          Lihat
                        </button>
                      ) : (
                        boleh && (
                          <button
                            type="button"
                            onClick={() => setForm({ k: 'loan', borrowerId: b.id })}
                            disabled={isPro === false}
                            className={cn(aksiCls, 'bg-emerald-600 text-white hover:bg-emerald-700')}
                          >
                            Pinjamkan
                          </button>
                        )
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    );
  };

  const detailLoan = form?.k === 'detail' ? data.loans.find((l) => l.id === form.loanId) : undefined;
  const title =
    form?.k === 'ingatkan'
      ? 'Ingatkan yang telat'
      : form?.k === 'loan'
      ? 'Pinjaman baru'
      : form?.k === 'pay'
        ? `Terima angsuran · ${borrowerById.get(form.loan.borrowerId)?.name ?? ''}`
        : form?.k === 'geser'
          ? 'Geser jadwal'
          : form?.k === 'daftar'
            ? form.b
              ? form.b.registered
                ? `Ubah data ${form.b.name}`
                : `Lengkapi data ${form.b.name}`
              : 'Daftar anggota baru'
            : form?.k === 'kartu'
              ? 'Kartu anggota'
          : form?.k === 'hadiah'
            ? `Hadiah untuk ${form.b.name}`
            : form?.k === 'tarik'
          ? `Ambil simpanan · ${form.b.name}`
          : form?.k === 'borrower'
          ? form.b
            ? 'Ubah peminjam'
            : 'Tambah peminjam'
          : detailLoan
            ? `Pinjaman ${borrowerById.get(detailLoan.borrowerId)?.name ?? ''}`
            : '';

  return (
    <div className="space-y-4">
      {error && !notReady && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">
          {error}
        </p>
      )}
      {view === 'ringkasan' && ringkasan()}
      {view === 'tagihan' && tagihan()}
      {view === 'pinjaman' && pinjaman()}
      {view === 'peminjam' && peminjam()}

      <UsahaSheet variant={variant} open={form !== null} onClose={() => setForm(null)} title={title} wide={form?.k === 'loan' || form?.k === 'detail' || form?.k === 'kartu'}>
        {form?.k === 'loan' && (
          <LoanForm shop={shop} data={data} kas={kas} today={today} initialBorrower={form.borrowerId} onDone={close} />
        )}
        {form?.k === 'ingatkan' && (
          <IngatkanUrut
            kunci={`${shop.id}:${today}`}
            list={telatRows.map(({ l, b, st }) => ({ id: l.id, nama: b?.name ?? 'Peminjam', wa: b?.wa ?? null, ket: `telat ${st.telat} hari`, tagihan: st.tagihan, pesan: ingatkanText(b?.name ?? '', st) }))}
            onDone={() => close()}
          />
        )}
        {form?.k === 'pay' && (
          <PayForm denda={data.denda} dendas={data.dendas} shop={shop} loan={form.loan} st={form.st} kas={kas} today={today} petugas={petugas} simpanan={borrowerById.get(form.loan.borrowerId)?.savings ?? 0} onDone={close} />
        )}
        {form?.k === 'borrower' && <BorrowerForm shop={shop} b={form.b} onDone={close} />}
        {form?.k === 'tarik' && <TarikForm shop={shop} b={form.b} kas={kas} onDone={close} />}
        {form?.k === 'hadiah' && <HadiahForm shop={shop} b={form.b} p={poin.get(form.b.id)} kas={kas} onDone={close} />}
        {form?.k === 'daftar' && (
          <AnggotaWizard
            key={form.b?.id ?? 'baru'}
            shop={shop}
            existing={form.b}
            onDone={(r) => {
              onToast(r.memberNo ? `${r.name} terdaftar · ${r.memberNo}` : `${r.name} tersimpan.`);
              setForm({ k: 'kartu', id: r.id });
            }}
          />
        )}
        {form?.k === 'kartu' &&
          (() => {
            const b = data.borrowers.find((x) => x.id === form.id);
            return b?.registered ? (
              <div className="space-y-3">
                <KartuAnggota shop={shop} b={b} />
                {!aktif.some((l) => l.borrowerId === b.id) && isPro !== false && (
                  <button type="button" onClick={() => setForm({ k: 'loan', borrowerId: b.id })} className="w-full rounded-full bg-emerald-600 py-3 fs-14 font-extrabold text-white hover:bg-emerald-700">
                    Beri pinjaman ke {b.name}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex h-40 items-center justify-center">
                <Loader2 className="animate-spin text-slate-400" />
              </div>
            );
          })()}
        {form?.k === 'geser' &&
          (() => {
            const l = data.loans.find((x) => x.id === form.loanId);
            return l ? <GeserForm shop={shop} loan={l} today={today} onDone={close} /> : null;
          })()}
        {form?.k === 'detail' && detailLoan && (
          <LoanDetail
            shop={shop}
            loan={detailLoan}
            borrower={borrowerById.get(detailLoan.borrowerId)}
            data={data}
            today={today}
            onPay={(st) => setForm({ k: 'pay', loan: detailLoan, st })}
            onGeser={petugas ? undefined : () => setForm({ k: 'geser', loanId: detailLoan.id })}
            petugas={Boolean(petugas)}
            onToast={onToast}
            onDone={close}
            onKas={
              petugas
                ? undefined
                : () => {
                    setForm(null);
                    onNav('kas');
                  }
            }
          />
        )}
      </UsahaSheet>
    </div>
  );
}

// ── Form: anggota mengambil tabungan (kas keluar) ─────────────────────────────────
function TarikForm({ shop, b, kas, onDone }: { shop: Shop; b: Borrower; kas: ShopBook['accounts']; onDone: (m?: string) => void }) {
  const bisa = Math.max(0, b.savings - b.savingsLocked);
  const [amount, setAmount] = useState(bisa);
  const [accountId, setAccountId] = useState(kas.find((a) => a.isDefault)?.id ?? kas[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  const save = async () => {
    if (!amount) return setError('Isi berapa yang diambil.');
    if (amount > bisa) return setError(`Simpanan ${b.name} yang bisa diambil sekarang ${formatIDR(bisa)}.`);
    setBusy(true);
    setError('');
    try {
      await shopLoanService.tarikTabungan(shop.id, b.id, { requestId, amount, accountId });
      onDone(`Simpanan ${formatIDR(amount)} diserahkan ke ${b.name}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-sky-50 p-3 fs-13 text-sky-800 dark:bg-sky-500/10 dark:text-sky-200">
        Simpanan <b>{formatIDR(b.savings)}</b> · bisa diambil sekarang <b>{formatIDR(bisa)}</b>
        {b.savingsLocked > 0 && <span className="block fs-12">Sisanya dikunci sampai pinjamannya lunas.</span>}
      </div>
      <label className="block">
        <span className={labelCls}>Diambil</span>
        <input value={moneyText(amount)} onChange={(e) => setAmount(money(e.target.value))} inputMode="numeric" className={cn(fieldCls, 'fsh-22 font-extrabold tabular-nums')} />
      </label>
      <label className="block">
        <span className={labelCls}>Uang keluar dari kas</span>
        <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={fieldCls}>
          {kas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} · {formatIDR(a.balance)}
            </option>
          ))}
        </select>
      </label>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">{error}</p>}
      <button type="button" onClick={save} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-sky-600 py-3.5 fs-15 font-extrabold text-white hover:bg-sky-700 disabled:opacity-50">
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Wallet size={18} />} Serahkan {amount > 0 ? formatIDR(amount) : 'simpanan'}
      </button>
    </div>
  );
}

// ── Hadiah / THR anggota: kas keluar, dicatat sebagai biaya "Hadiah anggota" ───────────
function HadiahForm({ shop, b, p, kas, onDone }: { shop: Shop; b: Borrower; p?: PoinAnggota; kas: ShopBook['accounts']; onDone: (m?: string) => void }) {
  const [jenis, setJenis] = useState<'hadiah' | 'thr'>('hadiah');
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState('');
  const [accountId, setAccountId] = useState(kas.find((a) => a.isDefault)?.id ?? kas[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  const save = async () => {
    if (!amount) return setError('Isi nominal hadiahnya.');
    if (!accountId) return setError('Pilih kas.');
    setBusy(true);
    setError('');
    try {
      await shopLoanService.beriHadiah(shop.id, b.id, { requestId, amount, accountId, jenis, note: note.trim(), level: p?.level.nama, poin: p?.poin });
      onDone(`${jenis === 'thr' ? 'THR' : 'Hadiah'} ${formatIDR(amount)} untuk ${b.name} tercatat. 🎁`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      {p && (
        <div className={cn('rounded-2xl p-3 fs-13', p.level.warna)}>
          {p.level.ikon} <b>{p.level.nama}</b> · {p.poin} poin · {p.tepat}× tepat waktu{p.lunasBersih ? ` · ${p.lunasBersih} lunas bersih` : ''}
        </div>
      )}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
        {(
          [
            ['hadiah', '🎁 Hadiah'],
            ['thr', '🌙 THR'],
          ] as const
        ).map(([v, l]) => (
          <button key={v} type="button" onClick={() => setJenis(v)} className={cn('rounded-xl py-2 fs-13 font-bold', jenis === v ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500')}>
            {l}
          </button>
        ))}
      </div>
      <label className="block">
        <span className={labelCls}>Nominal</span>
        <input value={moneyText(amount)} onChange={(e) => setAmount(money(e.target.value))} inputMode="numeric" placeholder="mis. 100.000" className={cn(fieldCls, 'fsh-22 font-extrabold tabular-nums')} />
      </label>
      <label className="block">
        <span className={labelCls}>Catatan (opsional)</span>
        <input value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} placeholder="mis. Lebaran 2027, sembako" className={fieldCls} />
      </label>
      <label className="block">
        <span className={labelCls}>Uang keluar dari kas</span>
        <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={fieldCls}>
          {kas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} · {formatIDR(a.balance)}
            </option>
          ))}
        </select>
      </label>
      <p className="fs-12 text-slate-500">Dicatat sebagai biaya &quot;Hadiah anggota&quot; — kas berkurang. Poin anggota tidak berkurang.</p>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">{error}</p>}
      <button type="button" onClick={save} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-amber-500 py-3.5 fs-15 font-extrabold text-white hover:bg-amber-600 disabled:opacity-50">
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} Berikan {amount > 0 ? formatIDR(amount) : jenis === 'thr' ? 'THR' : 'hadiah'}
      </button>
    </div>
  );
}

// ── Form: peminjam ─────────────────────────────────────────────────────────────
function BorrowerForm({ shop, b, onDone }: { shop: Shop; b?: Borrower; onDone: (m?: string) => void }) {
  const petugas = usePetugas();
  const [name, setName] = useState(b?.name ?? '');
  const [wa, setWa] = useState(b?.wa ?? '');
  const [note, setNote] = useState(b?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async () => {
    if (!name.trim()) return setError('Isi nama peminjam.');
    setBusy(true);
    setError('');
    try {
      const input = { name: name.trim(), wa: wa.trim() || undefined, note: note.trim() || undefined };
      if (b) await shopLoanService.updateBorrower(shop.id, b.id, input);
      else await shopLoanService.addBorrower(shop.id, input);
      onDone(b ? 'Peminjam diperbarui.' : `${name.trim()} ditambahkan.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!b || !window.confirm(`Hapus ${b.name} dari daftar peminjam? Riwayat pinjamannya tetap tersimpan.`)) return;
    setBusy(true);
    try {
      await shopLoanService.archiveBorrower(shop.id, b.id);
      onDone('Peminjam dihapus dari daftar.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus.');
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      {error && <p role="alert" className="fs-13 font-semibold text-rose-600">{error}</p>}
      <label className="block">
        <span className={labelCls}>Nama</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Mis. Bu Rina" className={fieldCls} />
      </label>
      <label className="block">
        <span className={labelCls}>Nomor WhatsApp (opsional)</span>
        <input value={wa} onChange={(e) => setWa(e.target.value)} inputMode="tel" placeholder="08…" className={fieldCls} />
      </label>
      <label className="block">
        <span className={labelCls}>Catatan (opsional)</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="Mis. alamat / patokan rumah" className={fieldCls} />
      </label>
      <button type="button" onClick={save} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3 fs-14 font-extrabold text-white disabled:opacity-50">
        {busy ? <Loader2 size={17} className="animate-spin" /> : <Check size={17} />} Simpan
      </button>
      {b && !petugas && (
        <button type="button" onClick={remove} disabled={busy} className="flex w-full items-center justify-center gap-1.5 py-2 fs-13 font-bold text-rose-600">
          <Trash2 size={14} /> Hapus dari daftar
        </button>
      )}
    </div>
  );
}

// ── Form: pinjaman baru (pratinjau jadwal) ─────────────────────────────────────
function LoanForm({
  shop,
  data,
  kas,
  today,
  initialBorrower,
  onDone,
}: {
  shop: Shop;
  data: LoanBook;
  kas: ShopBook['accounts'];
  today: string;
  initialBorrower?: string;
  onDone: (m?: string) => void;
}) {
  const petugas = usePetugas();
  const busyIds = new Set(data.loans.filter((l) => l.status === 'aktif').map((l) => l.borrowerId));
  // Fitur anggota aktif → hanya anggota terdaftar lengkap yang boleh diberi pinjaman (keputusan Bos 2026-11-16).
  const free = data.borrowers.filter((b) => !b.archived && !busyIds.has(b.id) && (!data.memberReady || b.registered));
  const belumLengkap = data.memberReady ? data.borrowers.filter((b) => !b.archived && !busyIds.has(b.id) && !b.registered).length : 0;
  const [borrowerId, setBorrowerId] = useState(initialBorrower ?? '');
  const [newName, setNewName] = useState('');
  const [newWa, setNewWa] = useState('');
  const [principal, setPrincipal] = useState(0);
  const [adminInput, setAdmin] = useState(0);
  // 'tanpa' = pinjaman tanpa biaya admin (disimpan sebagai admin 0, mode potong).
  const [adminMode, setAdminMode] = useState<'potong' | 'terpisah' | 'tanpa'>('potong');
  const admin = adminMode === 'tanpa' ? 0 : adminInput;
  const [frequency, setFrequency] = useState<Frekuensi>('harian');
  // Cara isi: angsuran per kali (lama), total kembali (mis. 1,1 jt), atau jasa % (bulanan: per bulan).
  const [cara, setCara] = useState<'angsuran' | 'total' | 'persen'>('angsuran');
  const [installmentIn, setInstallment] = useState(0);
  const [totalIn, setTotalIn] = useState(0);
  const [jasaPct, setJasaPct] = useState('');
  // Simpanan peminjam (opsional, seperti admin): dipotong saat cair, milik peminjam, dengan peruntukannya.
  const [adaSimpanan, setAdaSimpanan] = useState<'tanpa' | 'ada'>('tanpa');
  const [savingsIn, setSavings] = useState(0);
  const [savingsPolicy, setSavingsPolicy] = useState<PeruntukanSimpanan>('lunas');
  const savings = adaSimpanan === 'ada' ? savingsIn : 0;
  const [count, setCount] = useState(0);
  const [date, setDate] = useState(today);
  const [first, setFirst] = useState(addDays(today, 1));
  const [firstTouched, setFirstTouched] = useState(false);
  const [minggu, setMinggu] = useState(true);
  const [cuti, setCuti] = useState(true);
  const [accountId, setAccountId] = useState(kas.find((a) => a.isDefault)?.id ?? kas[0]?.id ?? '');
  const [showDates, setShowDates] = useState(false);
  const [jaminan, setJaminan] = useState(jaminanKosong);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  useSyncExternalStore(liburStore.subscribe, liburStore.versi, liburStore.versi);

  const firstDate = firstTouched ? first : frequency === 'bulanan' ? addMonths(date, 1) : addDays(date, frequency === 'harian' ? 1 : 7);
  const dates = useMemo(() => buatJadwal(firstDate, count, frequency, { minggu, cuti }), [firstDate, count, frequency, minggu, cuti]);
  const pct = Number(jasaPct.replace(',', '.')) || 0;
  const totalTarget =
    cara === 'total' ? totalIn : cara === 'persen' ? Math.round(principal * (1 + (pct / 100) * (frequency === 'bulanan' ? count : 1))) : 0;
  const installment = cara === 'angsuran' ? installmentIn : angsuranDariTotal(totalTarget, count);
  const total = cara === 'angsuran' ? installment * count : totalTarget;
  const last = total - installment * (count - 1);
  const handed = principal - (adminMode === 'potong' ? admin : 0) - savings;
  const untung = total - principal + admin;
  const per = frequency === 'harian' ? 'hari' : frequency === 'mingguan' ? 'minggu' : 'bulan';
  const skipped = useMemo(() => {
    if (!dates.length) return [] as string[];
    const out: string[] = [];
    for (let d = firstDate; d <= dates[dates.length - 1] && out.length < 60; d = addDays(d, 1)) {
      if (isLiburTagih(parseYmd(d), { minggu, cuti }) && (frequency === 'harian' || dates.some((x) => x > d && x <= addDays(d, 6)))) {
        const h = liburPada(d)[0];
        if (h || frequency === 'harian') out.push(h ? `${tgl(d)} (${h.nama})` : `${tgl(d)} (Minggu)`);
      }
    }
    return out;
  }, [dates, firstDate, minggu, cuti, frequency]);
  const noData = tahunTanpaData(dates);
  const bad =
    !principal
      ? 'Isi jumlah pinjaman.'
      : admin >= principal
        ? 'Admin harus lebih kecil dari pinjaman.'
        : handed < 1
          ? 'Admin + tabungan harus lebih kecil dari pinjaman.'
        : !installment || !count
          ? 'Isi angsuran per kali dan berapa kali.'
          : total < principal
            ? `Total angsuran (${formatIDR(total)}) lebih kecil dari pinjaman.`
            : count > 400
              ? 'Maksimal 400 kali angsuran.'
              : petugas
                ? !petugas.kasName
                  ? 'Pemilik usaha belum menyiapkan kas untukmu. Minta pemilik mengaturnya di menu Tim.'
                  : ''
                : !accountId
                  ? 'Pilih kas.'
                  : '';

  const save = async () => {
    if (bad) return setError(bad);
    if (!borrowerId && (data.memberReady || !newName.trim())) return setError(data.memberReady ? 'Pilih anggota.' : 'Pilih atau tambah peminjam.');
    if (jaminan.on && !jaminan.ket.trim() && !jaminan.nilai) return setError('Isi keterangan jaminan (atau matikan "Ada jaminan").');
    setBusy(true);
    setError('');
    try {
      const bid = borrowerId || (await shopLoanService.addBorrower(shop.id, { name: newName.trim(), wa: newWa.trim() || undefined }));
      if (!borrowerId) setBorrowerId(bid);
      const r = await shopLoanService.createLoan(shop.id, {
        requestId,
        borrowerId: bid,
        principal,
        adminFee: admin,
        adminMode: adminMode === 'tanpa' ? 'potong' : adminMode,
        installment,
        count,
        frequency,
        date,
        dueDates: dates,
        accountId,
        ...(cara !== 'angsuran' ? { total } : {}),
        ...(savings > 0 ? { savings, savingsPolicy } : {}),
        ...(jaminan.on ? { collateral: { jenis: jaminan.jenis, ket: jaminan.ket.trim(), nilai: jaminan.nilai || null } } : {}),
      });
      // Foto jaminan diunggah setelah pinjaman tercatat. Gagal → pinjaman tetap tercatat, foto bisa ditambah dari detail.
      let fotoGagal = '';
      if (jaminan.on) {
        for (let i = 0; i < jaminan.photos.length; i++) {
          try {
            await shopLoanService.uploadCollateralPhoto(shop.id, r.id, i, jaminan.photos[i]);
          } catch (e) {
            fotoGagal = e instanceof Error ? e.message : 'gagal';
            break;
          }
        }
      }
      onDone(
        fotoGagal
          ? `Pinjaman tercatat, tapi foto jaminan gagal diunggah (${fotoGagal}). Tambahkan lagi dari detail pinjaman.`
          : `Pinjaman tercatat. Uang diserahkan ${formatIDR(r.handed)}.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };

  const seg = <T extends string>(value: T, set: (v: T) => void, opts: [T, string][]) => (
    <div className={cn('grid gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800', opts.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
      {opts.map(([v, l]) => (
        <button
          key={v}
          type="button"
          onClick={() => set(v)}
          className={cn('rounded-xl py-2 fs-13 font-bold', value === v ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500')}
        >
          {l}
        </button>
      ))}
    </div>
  );
  const kartu = (judul: string, sub: string, tone: string, isi: React.ReactNode) => (
    <section className="space-y-3 rounded-[22px] bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
      <div className="flex items-center gap-2">
        <span className={cn('rounded-lg px-2 py-0.5 fs-12 font-extrabold', tone)}>{judul}</span>
        <span className="fs-12 text-slate-500">{sub}</span>
      </div>
      {isi}
    </section>
  );
  const rupiah = (v: number, set: (n: number) => void, ph: string, label: string) => (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <input value={moneyText(v)} onChange={(e) => set(money(e.target.value))} inputMode="numeric" placeholder={ph} className={cn(fieldCls, 'tabular-nums')} />
    </label>
  );

  return (
    <div className="space-y-4">
      <label className="block">
        <span className={labelCls}>Peminjam</span>
        <select value={borrowerId} onChange={(e) => setBorrowerId(e.target.value)} className={fieldCls}>
          <option value="">{data.memberReady ? '— Pilih anggota —' : '+ Peminjam baru'}</option>
          {free.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        {busyIds.size > 0 && <span className="mt-1 block fs-11 text-slate-400">Yang masih punya pinjaman aktif tidak muncul di sini.</span>}
        {data.memberReady && (free.length === 0 || belumLengkap > 0) && (
          <span className="mt-1 block fs-12 text-amber-700">
            {free.length === 0 ? 'Belum ada anggota yang bisa diberi pinjaman. ' : ''}
            {belumLengkap > 0 ? `${belumLengkap} peminjam belum lengkap datanya. ` : ''}Daftarkan / lengkapi dulu di menu <b>Anggota</b>.
          </span>
        )}
      </label>
      {!borrowerId && !data.memberReady && (
        <div className="grid grid-cols-2 gap-2">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={60} placeholder="Nama peminjam" aria-label="Nama peminjam baru" className={fieldCls} />
          <input value={newWa} onChange={(e) => setNewWa(e.target.value)} inputMode="tel" placeholder="WA (opsional)" aria-label="WA peminjam baru" className={fieldCls} />
        </div>
      )}
      {rupiah(principal, setPrincipal, 'Mis. 1.000.000', 'Jumlah pinjaman')}

      {kartu(
        'Admin',
        'Untuk kamu — masuk pendapatan',
        'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
        <>
          {seg(adminMode, setAdminMode, [
            ['potong', 'Dipotong'],
            ['terpisah', 'Dibayar terpisah'],
            ['tanpa', 'Tanpa admin'],
          ])}
          {adminMode !== 'tanpa' && rupiah(adminInput, setAdmin, 'Mis. 50.000', 'Besar admin')}
          <p className="fs-12 text-slate-500">
            {adminMode === 'potong'
              ? 'Dipotong dari uang yang diserahkan.'
              : adminMode === 'terpisah'
                ? 'Peminjam membayar admin sendiri; uang pinjaman diserahkan utuh.'
                : 'Tidak ada biaya admin.'}
          </p>
        </>,
      )}

      {kartu(
        'Simpanan',
        'Milik peminjam — bukan untung',
        'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
        <>
          {seg(adaSimpanan, setAdaSimpanan, [
            ['tanpa', 'Tanpa simpanan'],
            ['ada', 'Ada simpanan'],
          ])}
          {adaSimpanan === 'ada' && (
            <>
              {rupiah(savingsIn, setSavings, 'Mis. 50.000', 'Besar simpanan (dipotong saat uang diserahkan)')}
              <div className="space-y-2" role="radiogroup" aria-label="Peruntukan simpanan">
                <span className={labelCls}>Nanti simpanannya untuk</span>
                {(
                  [
                    ['lunas', 'Dikembalikan setelah lunas', 'Dikunci selama cicilan berjalan, lalu bisa diambil peminjam.'],
                    ['akhir', 'Bayar cicilan terakhir', 'Dipakai melunasi angsuran terakhir — tinggal ketuk "Pakai simpanan".'],
                    ['bebas', 'Jadi tabungan', 'Bisa diambil peminjam kapan saja.'],
                  ] as const
                ).map(([v, t, d]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={savingsPolicy === v}
                    onClick={() => setSavingsPolicy(v)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-2xl p-3 text-left ring-1 transition',
                      savingsPolicy === v ? 'bg-sky-50 ring-2 ring-sky-500 dark:bg-sky-500/10' : 'bg-white ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:ring-slate-700',
                    )}
                  >
                    <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ring-2', savingsPolicy === v ? 'bg-sky-500 ring-sky-500' : 'ring-slate-300')}>
                      {savingsPolicy === v && <Check size={12} className="text-white" />}
                    </span>
                    <span>
                      <span className="block fs-13 font-bold text-slate-900 dark:text-white">{t}</span>
                      <span className="block fs-12 text-slate-500">{d}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </>,
      )}

      {kartu(
        'Cicilan',
        'Cara peminjam mengembalikan',
        'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
        <>
      {seg(frequency, setFrequency, [
        ['harian', 'Harian'],
        ['mingguan', 'Mingguan'],
        ['bulanan', 'Bulanan'],
      ])}
      <div>
        <span className={labelCls}>Hitungan pengembalian</span>
        {seg(cara, setCara, [
          ['angsuran', `Angsuran per ${per}`],
          ['total', 'Total kembali'],
          ['persen', frequency === 'bulanan' ? 'Jasa %/bulan' : 'Jasa %'],
        ])}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {cara === 'angsuran' ? (
          rupiah(installmentIn, setInstallment, 'Mis. 100.000', `Angsuran per ${per}`)
        ) : cara === 'total' ? (
          rupiah(totalIn, setTotalIn, 'Mis. 1.100.000', 'Total yang dibayar balik')
        ) : (
          <label className="block">
            <span className={labelCls}>{frequency === 'bulanan' ? 'Jasa per bulan (%)' : 'Jasa (%) dari pinjaman'}</span>
            <input value={jasaPct} onChange={(e) => setJasaPct(e.target.value.replace(/[^\d.,]/g, '').slice(0, 6))} inputMode="decimal" placeholder="Mis. 10" className={cn(fieldCls, 'tabular-nums')} />
          </label>
        )}
        <label className="block">
          <span className={labelCls}>{frequency === 'bulanan' ? 'Berapa bulan' : 'Berapa kali'}</span>
          <input
            value={count || ''}
            onChange={(e) => setCount(Math.min(400, Number(e.target.value.replace(/\D/g, '').slice(0, 3)) || 0))}
            inputMode="numeric"
            placeholder="Mis. 12"
            className={cn(fieldCls, 'tabular-nums')}
          />
        </label>
      </div>
      {cara !== 'angsuran' && installment > 0 && count > 0 && (
        <p className="fs-12 text-slate-500">
          Angsuran {formatIDR(installment)} per {per}
          {last !== installment ? ` (yang terakhir ${formatIDR(last)})` : ''} · total {formatIDR(total)}
        </p>
      )}
        </>,
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={labelCls}>Tanggal uang diserahkan</span>
          <input type="date" value={date} max={today} disabled={Boolean(petugas)} onChange={(e) => setDate(e.target.value || today)} className={cn(fieldCls, petugas && 'opacity-60')} />
        </label>
        <label className="block">
          <span className={labelCls}>Angsuran pertama</span>
          <input
            type="date"
            value={firstDate}
            min={date}
            onChange={(e) => {
              setFirst(e.target.value);
              setFirstTouched(Boolean(e.target.value));
            }}
            className={fieldCls}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <label className="flex items-center gap-2 fs-13 font-semibold text-slate-700 dark:text-slate-200">
          <input type="checkbox" checked={minggu} onChange={(e) => setMinggu(e.target.checked)} className="h-4 w-4 accent-emerald-600" /> Minggu libur
        </label>
        <label className="flex items-center gap-2 fs-13 font-semibold text-slate-700 dark:text-slate-200">
          <input type="checkbox" checked={cuti} onChange={(e) => setCuti(e.target.checked)} className="h-4 w-4 accent-emerald-600" /> Cuti bersama libur
        </label>
        <span className="fs-12 text-slate-400">Tanggal merah selalu libur.</span>
      </div>
      {data.collateralReady && <JaminanInput value={jaminan} onChange={setJaminan} />}
      {petugas ? (
        <p className="rounded-2xl bg-sky-50 px-4 py-3 fs-13 text-sky-900 dark:bg-sky-500/10 dark:text-sky-200">
          Uang diambil dari <b>{petugas.kasName ?? 'kas usaha'}</b> · tanggal hari ini · tercatat atas namamu.
        </p>
      ) : (
        <label className="block">
          <span className={labelCls}>Uang diambil dari kas</span>
          <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={fieldCls}>
            {kas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {formatIDR(a.balance)}
              </option>
            ))}
          </select>
        </label>
      )}

      {principal > 0 && installment > 0 && count > 0 && (
        <section className="space-y-2 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
          {[
            ['Uang diserahkan ke peminjam', formatIDR(Math.max(0, handed)), ''],
            ...(savings > 0
              ? [[`Simpanan peminjam (${savingsPolicy === 'lunas' ? 'kembali setelah lunas' : savingsPolicy === 'akhir' ? 'bayar cicilan terakhir' : 'tabungan'})`, formatIDR(savings), '']]
              : []),
            ['Total yang dibayar balik', last !== installment ? `${formatIDR(total)} (${count - 1}× ${formatIDR(installment)} + ${formatIDR(last)})` : `${formatIDR(total)} (${count}× ${formatIDR(installment)})`, ''],
            ['Untung', admin ? `${formatIDR(untung)} (admin ${formatIDR(admin)} + jasa ${formatIDR(total - principal)})` : `${formatIDR(untung)} (jasa saja, tanpa admin)`, untung < 0 ? 'text-rose-600' : 'text-emerald-700 dark:text-emerald-300'],
            ['Selesai', dates.length ? tgl(dates[dates.length - 1], true) : '—', ''],
          ].map(([k, v, c]) => (
            <p key={k} className="flex justify-between gap-3 fs-13">
              <span className="text-slate-500">{k}</span>
              <b className={cn('text-right tabular-nums text-slate-900 dark:text-white', c)}>{v}</b>
            </p>
          ))}
          {skipped.length > 0 && (
            <p className="fs-12 text-slate-500">
              Melewati {skipped.length} hari libur: {skipped.slice(0, 6).join(', ')}
              {skipped.length > 6 ? `, +${skipped.length - 6} lagi` : ''}.
            </p>
          )}
          {noData.length > 0 && (
            <p className="flex items-start gap-1.5 fs-12 text-amber-700">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" /> Tanggal merah {noData.join(', ')} belum tersedia — hanya Minggu yang
              dilewati untuk tahun itu.
            </p>
          )}
          <button type="button" onClick={() => setShowDates((v) => !v)} className="fs-12 font-bold text-violet-600 dark:text-violet-300">
            {showDates ? 'Sembunyikan jadwal' : `Lihat ${dates.length} tanggal tagihan`}
          </button>
          {showDates && (
            <ol className="grid max-h-56 grid-cols-2 gap-x-4 gap-y-1 overflow-y-auto fs-12 text-slate-600 sm:grid-cols-3 dark:text-slate-300">
              {dates.map((d, i) => (
                <li key={d} className="tabular-nums">
                  {i + 1}. {tgl(d, true)}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">{error}</p>}
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 fs-15 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Wallet size={18} />} Serahkan {handed > 0 ? formatIDR(handed) : 'pinjaman'}
      </button>
    </div>
  );
}

// ── Form: terima angsuran ───────────────────────────────────────────────────────
function PayForm({
  shop,
  loan,
  st,
  kas,
  today,
  petugas,
  simpanan = 0,
  denda,
  dendas,
  onDone,
}: {
  denda: DendaSetting;
  dendas: LoanDenda[];
  shop: Shop;
  loan: Loan;
  st: StatusPinjaman;
  kas: ShopBook['accounts'];
  today: string;
  /** Akun Petugas: kas & tanggal ditentukan server (kas pilihan pemilik, hari ini). */
  petugas?: { kasName: string | null } | null;
  /** Saldo simpanan peminjam — bisa dipakai bayar angsuran (khusus pemilik). */
  simpanan?: number;
  onDone: (m?: string) => void;
}) {
  const [amountIn, setAmount] = useState(st.tagihan || Math.min(loan.installment, st.sisa));
  // Bayar lunas: bayar seluruh sisa sekaligus, boleh dengan potongan (khusus pemilik, maks sebesar jasa).
  const bisaSimpanan = !petugas && simpanan > 0;
  const [mode, setMode] = useState<'biasa' | 'lunas' | 'simpanan' | 'bunga'>(
    bisaSimpanan && loan.savingsPolicy === 'akhir' && st.sisa <= simpanan ? 'simpanan' : 'biasa',
  );
  // Bayar bunga saja (bulanan): sisa tetap, jadwal yang belum dibayar mundur 1 bulan — seperti pinjam ulang.
  const bisaBunga = loan.frequency === 'bulanan' && loan.status === 'aktif';
  const bungaPerBulan = Math.max(0, Math.round((loan.total - loan.principal) / Math.max(1, loan.count)));
  const [bungaIn, setBungaIn] = useState(bungaPerBulan);
  const [adminPj, setAdminPj] = useState(0);
  const [bungaDariSimpanan, setBungaDariSimpanan] = useState(false);
  const tertutup = Math.floor(loan.paid / Math.max(1, loan.installment));
  const jatuhBerikut = loan.dueDates[tertutup] ?? null;
  const lunas = mode === 'lunas';
  const [potongan, setPotongan] = useState(0);
  const maxPotongan = Math.max(0, loan.total - loan.principal);
  const maxSimpanan = Math.min(simpanan, st.sisa);
  const [dariSimpanan, setDariSimpanan] = useState(Math.min(simpanan, st.sisa));
  const amount = lunas ? Math.max(0, st.sisa - potongan) : mode === 'simpanan' ? Math.min(dariSimpanan, maxSimpanan) : mode === 'bunga' ? bungaIn : amountIn;
  const [accountId, setAccountId] = useState(loan.accountId && kas.some((a) => a.id === loan.accountId) ? loan.accountId : (kas.find((a) => a.isDefault)?.id ?? kas[0]?.id ?? ''));
  const [date, setDate] = useState(today);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [requestId] = useState(() => crypto.randomUUID());
  // Denda telat (kalau dinyalakan): di luar angsuran, hanya untuk uang yang benar-benar diterima di kas.
  const saranDenda = hitungDenda(loan, denda, dendas, date);
  const [dendaIn, setDendaIn] = useState<number | null>(null);
  const dendaBayar = saranDenda.nominal > 0 && (mode === 'biasa' || mode === 'lunas') ? (dendaIn ?? saranDenda.nominal) : 0;
  const save = async () => {
    if (lunas && potongan > maxPotongan) return setError(`Potongan maksimal sebesar jasanya, ${formatIDR(maxPotongan)}.`);
    if (!amount) return setError('Isi nominal yang dibayar.');
    if (mode !== 'bunga' && amount > st.sisa) return setError(`Melebihi sisa pinjaman (${formatIDR(st.sisa)}).`);
    if (mode === 'bunga' && bungaDariSimpanan && amount > simpanan) return setError(`Simpanan peminjam cuma ${formatIDR(simpanan)}.`);
    if (petugas && !petugas.kasName) return setError('Pemilik usaha belum menyiapkan kas usaha untuk angsuran.');
    setBusy(true);
    setError('');
    if (mode === 'bunga') {
      try {
        const r = await shopLoanService.payBunga(shop.id, loan.id, { requestId, amount, admin: adminPj, accountId, date, fromSavings: bungaDariSimpanan });
        onDone(`Bunga ${formatIDR(amount)} diterima. Tagihan berikutnya ${tgl(r.nextDue)}, sisa tetap ${formatIDR(st.sisa)}.`);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
        setBusy(false);
      }
      return;
    }
    try {
      const r = await shopLoanService.pay(shop.id, loan.id, {
        requestId,
        amount,
        accountId,
        date,
        ...(lunas ? { settle: { discount: potongan } } : {}),
        ...(mode === 'simpanan' ? { fromSavings: true } : {}),
        ...(dendaBayar > 0 ? { denda: dendaBayar } : {}),
      });
      onDone(
        mode === 'simpanan'
          ? r.lunas
            ? `Lunas dibayar dari simpanan ${formatIDR(amount)}. 🎉`
            : `Angsuran ${formatIDR(amount)} dibayar dari simpanan.`
          : r.lunas
          ? lunas && potongan > 0
            ? `Lunas dengan potongan ${formatIDR(potongan)}. 🎉`
            : 'Angsuran diterima — pinjaman LUNAS. 🎉'
          : `Angsuran ${formatIDR(amount)}${dendaBayar > 0 ? ` + denda ${formatIDR(dendaBayar)}` : ''} diterima.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };
  const chips = [...new Set([st.tagihan, loan.installment, st.sisa].filter((n) => n > 0 && n <= st.sisa))];
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-slate-50 p-3 fs-13 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
        Tagihan hari ini <b className="text-slate-900 dark:text-white">{formatIDR(st.tagihan)}</b>
        {st.nunggakKali > 0 ? ` (termasuk nunggak ${st.nunggakKali}×)` : ''} · sisa pinjaman {formatIDR(st.sisa)}
      </div>
      <div className={cn('grid gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800', bisaSimpanan && !bisaBunga ? 'grid-cols-3' : 'grid-cols-2')}>
        {(
          [
            ['biasa', 'Angsuran'],
            ['lunas', 'Bayar lunas'],
            ...(bisaBunga ? ([['bunga', 'Bunga saja']] as const) : []),
            ...(bisaSimpanan ? ([['simpanan', 'Pakai simpanan']] as const) : []),
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            onClick={() => {
              setMode(v);
              setPotongan(0);
            }}
            className={cn('rounded-xl py-2 fs-13 font-bold', mode === v ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500')}
          >
            {l}
          </button>
        ))}
      </div>
      {mode === 'bunga' ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-amber-50 p-3 fs-13 text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
            Peminjam cuma bayar bunganya. <b>Sisa pinjaman tetap {formatIDR(st.sisa)}</b>
            {jatuhBerikut ? (
              <>
                {' '}dan tagihan <b>{tgl(jatuhBerikut)}</b> mundur ke <b>{tgl(addMonths(jatuhBerikut, 1))}</b>
                {loan.count - tertutup > 1 ? ` (jadwal sesudahnya ikut mundur 1 bulan)` : ''}.
              </>
            ) : (
              '.'
            )}
          </div>
          <label className="block">
            <span className={labelCls}>Bunga yang dibayar{bungaPerBulan > 0 ? ` (bunga per bulan ${formatIDR(bungaPerBulan)})` : ''}</span>
            <input value={moneyText(bungaIn)} onChange={(e) => setBungaIn(money(e.target.value))} inputMode="numeric" className={cn(fieldCls, 'fsh-22 font-extrabold tabular-nums')} />
          </label>
          {bungaIn > 0 && bungaIn < bungaPerBulan && (
            <p className="fs-12 font-semibold text-amber-700 dark:text-amber-300">Potongan bunga {formatIDR(bungaPerBulan - bungaIn)}.</p>
          )}
          <label className="block">
            <span className={labelCls}>Admin perpanjangan (opsional)</span>
            <input value={moneyText(adminPj)} onChange={(e) => setAdminPj(money(e.target.value))} inputMode="numeric" placeholder="Kosongkan kalau tanpa admin" className={cn(fieldCls, 'tabular-nums')} />
          </label>
          {bisaSimpanan && (
            <label className="flex items-start gap-2 rounded-2xl bg-sky-50 p-3 fs-13 text-sky-900 dark:bg-sky-500/10 dark:text-sky-100">
              <input type="checkbox" checked={bungaDariSimpanan} onChange={(e) => setBungaDariSimpanan(e.target.checked)} className="mt-0.5 h-4 w-4 accent-sky-600" />
              <span>
                Bunga dibayar pakai simpanan peminjam ({formatIDR(simpanan)}). Uangnya sudah di kas, jadi kas tidak bertambah
                {adminPj > 0 ? ' — admin perpanjangan tetap diterima tunai' : ''}.
              </span>
            </label>
          )}
        </div>
      ) : mode === 'simpanan' ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-sky-50 p-3 fs-13 text-sky-800 dark:bg-sky-500/10 dark:text-sky-200">
            Simpanan peminjam <b>{formatIDR(simpanan)}</b>
            {loan.savingsPolicy === 'akhir' ? ' — memang disiapkan untuk cicilan terakhir.' : '.'} Uangnya sudah di kas, jadi saldo kas tidak berubah.
          </div>
          <label className="block">
            <span className={labelCls}>Dipakai dari simpanan (maks {formatIDR(maxSimpanan)})</span>
            <input value={moneyText(dariSimpanan)} onChange={(e) => setDariSimpanan(Math.min(maxSimpanan, money(e.target.value)))} inputMode="numeric" className={cn(fieldCls, 'fsh-22 font-extrabold tabular-nums')} />
          </label>
          {amount >= st.sisa && <p className="fs-12 font-semibold text-emerald-700 dark:text-emerald-300">Cukup untuk melunasi — pinjaman langsung lunas.</p>}
        </div>
      ) : lunas ? (
        <div className="space-y-3">
          {!petugas && maxPotongan > 0 && (
            <label className="block">
              <span className={labelCls}>Potongan pelunasan (opsional, maks {formatIDR(maxPotongan)})</span>
              <input value={moneyText(potongan)} onChange={(e) => setPotongan(Math.min(maxPotongan, money(e.target.value)))} inputMode="numeric" placeholder="Kosongkan kalau tanpa potongan" className={cn(fieldCls, 'tabular-nums')} />
            </label>
          )}
          <div className="rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
            <p className="fs-12 text-emerald-800 dark:text-emerald-200">Yang dibayar untuk melunasi</p>
            <p className="fsh-22 font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">{formatIDR(amount)}</p>
            <p className="fs-12 text-emerald-800/80 dark:text-emerald-200/80">
              Sisa {formatIDR(st.sisa)}
              {potongan > 0 ? ` − potongan ${formatIDR(potongan)} (jasa berkurang)` : ''} · pinjaman langsung lunas.
            </p>
          </div>
        </div>
      ) : (
      <>
      <label className="block">
        <span className={labelCls}>Dibayar</span>
        <input value={moneyText(amountIn)} onChange={(e) => setAmount(money(e.target.value))} inputMode="numeric" className={cn(fieldCls, 'fsh-22 font-extrabold tabular-nums')} />
      </label>
      <div className="flex flex-wrap gap-2">
        {chips.map((n) => (
          <button key={n} type="button" onClick={() => setAmount(n)} className="rounded-full bg-slate-100 px-3 py-1.5 fs-12 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {n === st.sisa ? `Lunasi ${formatIDR(n)}` : n === st.tagihan ? `Tagihan ${formatIDR(n)}` : `1× ${formatIDR(n)}`}
          </button>
        ))}
      </div>
      </>
      )}
      {mode === 'simpanan' || (mode === 'bunga' && bungaDariSimpanan && adminPj === 0) ? null : petugas ? (
        <p className="rounded-2xl bg-slate-50 px-3 py-2.5 fs-12 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
          Masuk ke <b>{petugas.kasName ?? 'kas usaha'}</b> · tanggal hari ini · tercatat atas namamu.
        </p>
      ) : (
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className={labelCls}>Masuk ke kas</span>
          <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={fieldCls}>
            {kas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Tanggal</span>
          <input type="date" value={date} min={loan.disbursedOn} max={today} onChange={(e) => setDate(e.target.value || today)} className={fieldCls} />
        </label>
      </div>
      )}
      {saranDenda.nominal > 0 && (mode === 'biasa' || mode === 'lunas') && <DendaIsian saran={saranDenda} nilai={dendaBayar} onUbah={setDendaIn} />}
      {mode === 'biasa' && amount > st.tagihan && st.tagihan >= 0 && amount <= st.sisa && (
        <p className="fs-12 text-slate-500">Lebihnya {formatIDR(amount - st.tagihan)} dihitung bayar di muka untuk tagihan berikutnya.</p>
      )}
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">{error}</p>}
      <button type="button" onClick={save} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 fs-15 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50">
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} {mode === 'bunga' ? `Terima bunga ${formatIDR(amount + adminPj)}` : `Terima ${formatIDR(amount + dendaBayar)}`}
      </button>
    </div>
  );
}

// ── Detail pinjaman: jadwal, angsuran, hapus ─────────────────────────────────────
function LoanDetail({
  shop,
  loan,
  borrower,
  data,
  today,
  onPay,
  onGeser,
  petugas,
  onToast,
  onDone,
  onKas,
}: {
  shop: Shop;
  loan: Loan;
  borrower?: Borrower;
  data: LoanBook;
  today: string;
  onPay: (st: StatusPinjaman) => void;
  /** Tidak ada untuk Petugas (khusus pemilik). */
  onGeser?: () => void;
  petugas?: boolean;
  onToast: (m: string) => void;
  onDone: (m?: string) => void;
  onKas?: () => void;
}) {
  const st = statusPinjaman(loan, today);
  const [tab, setTab] = useState<'kartu' | 'rincian'>('kartu');
  const pays = data.payments.filter((p) => p.loanId === loan.id).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const dendaOf = (payId: string) => data.dendas.find((d) => d.payId === payId)?.amount ?? 0;
  const bungas = data.bunga.filter((b) => b.loanId === loan.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const covered = Math.floor(loan.paid / Math.max(1, loan.installment));
  // Hapus bayar bunga: hanya yang terbaru; jadwal kembali seperti sebelum bayar bunga.
  const removeBunga = async (id: string, amount: number) => {
    if (!window.confirm(`Hapus bayar bunga ${formatIDR(amount)}? Kas dikurangi lagi dan jadwal kembali maju 1 bulan.`)) return;
    setBusy(true);
    setError('');
    try {
      await shopLoanService.deleteBunga(shop.id, loan.id, id);
      onToast('Bayar bunga dihapus, jadwal dikembalikan.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus.');
    }
    setBusy(false);
  };
  const removeLoan = async () => {
    if (!window.confirm(`Hapus pinjaman ${borrower?.name ?? ''}? Uang yang diserahkan kembali ke kas.`)) return;
    setBusy(true);
    try {
      await shopLoanService.removeLoan(shop.id, loan.id);
      onDone('Pinjaman dihapus, kas dikembalikan.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus.');
      setBusy(false);
    }
  };
  const removePay = async (id: string, amount: number) => {
    if (!window.confirm(`Hapus angsuran ${formatIDR(amount)}? Kas ikut berkurang.`)) return;
    setBusy(true);
    try {
      await shopBookService.removeEntry(shop.id, id);
      onDone('Angsuran dihapus.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus.');
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">{error}</p>}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
        {(
          [
            ['kartu', 'Kartu pinjaman'],
            ['rincian', 'Rincian & riwayat'],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            onClick={() => setTab(v)}
            className={cn('rounded-xl py-2 fs-13 font-bold', tab === v ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500')}
          >
            {l}
          </button>
        ))}
      </div>
      {loan.status === 'aktif' && tab === 'kartu' && (
        <button type="button" onClick={() => onPay(st)} className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3 fs-14 font-extrabold text-white hover:bg-emerald-700">
          <HandCoins size={17} /> Terima angsuran{st.tagihan ? ` · tagihan ${formatIDR(st.tagihan)}` : ''}
        </button>
      )}
      {tab === 'kartu' && <KartuPinjaman shop={shop} loan={loan} borrower={borrower} payments={data.payments} today={today} />}
      {tab === 'rincian' && (
        <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ['Pinjaman', formatIDR(loan.principal)],
          ['Admin', loan.adminFee ? `${formatIDR(loan.adminFee)}${loan.adminMode === 'potong' ? ' (dipotong)' : ''}` : 'Tanpa admin'],
          ['Dibayar', `${formatIDR(loan.paid)} / ${formatIDR(loan.total)}`],
          ['Sisa', formatIDR(st.sisa)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/50">
            <p className="fs-11 text-slate-500">{k}</p>
            <p className="fs-14 font-extrabold tabular-nums text-slate-900 dark:text-white">{v}</p>
          </div>
        ))}
      </div>
      <p className="fs-13 text-slate-600 dark:text-slate-300">
        {loan.count}× {formatIDR(loan.installment)} {loan.frequency} · cair {tgl(loan.disbursedOn)} ·{' '}
        {loan.status === 'lunas' ? <b className="text-emerald-700">lunas</b> : st.telat ? <b className="text-rose-600">telat {st.telat} hari</b> : 'lancar'}
        {borrower?.wa ? ` · WA ${borrower.wa}` : ''}
        {loan.savings > 0
          ? ` · simpanan ${formatIDR(loan.savings)} (${loan.savingsPolicy === 'lunas' ? 'kembali setelah lunas' : loan.savingsPolicy === 'akhir' ? 'untuk cicilan terakhir' : 'tabungan'}${loan.savingsUsed ? `, terpakai ${formatIDR(loan.savingsUsed)}` : ''})`
          : ''}
        {loan.discount > 0 ? ` · potongan pelunasan ${formatIDR(loan.discount)}` : ''}
      </p>
      {loan.status === 'aktif' && (
        <button type="button" onClick={() => onPay(st)} className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3 fs-14 font-extrabold text-white hover:bg-emerald-700">
          <HandCoins size={17} /> Terima angsuran{st.tagihan ? ` · tagihan ${formatIDR(st.tagihan)}` : ''}
        </button>
      )}
      {loan.status === 'aktif' && onGeser && (
        <button
          type="button"
          onClick={onGeser}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-100 py-2.5 fs-13 font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
        >
          <CalendarDays size={15} /> Geser jadwal (sakit, pulang kampung, dll.)
        </button>
      )}
      {data.collateralReady && <JaminanSection key={loan.id} shop={shop} loan={loan} v={data.loadedAt} onToast={onToast} readOnly={petugas} />}
      <details className="rounded-2xl bg-white ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800" open={loan.status === 'aktif'}>
        <summary className="cursor-pointer px-4 py-3 fs-14 font-extrabold text-slate-900 dark:text-white">Jadwal ({loan.dueDates.length} tanggal)</summary>
        <ol className="grid max-h-64 grid-cols-2 gap-x-4 gap-y-1 overflow-y-auto px-4 pb-4 fs-12 sm:grid-cols-3">
          {loan.dueDates.map((d, i) => {
            const done = i < covered;
            const late = !done && d < today;
            return (
              <li key={d} className={cn('flex items-center gap-1 tabular-nums', done ? 'text-emerald-700 dark:text-emerald-300' : late ? 'font-bold text-rose-600' : d === today ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-500')}>
                {done ? <Check size={12} /> : <span className="w-3" />} {i + 1}. {tgl(d, true)}
              </li>
            );
          })}
        </ol>
      </details>
      <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
        <p className="fs-14 font-extrabold text-slate-900 dark:text-white">Angsuran masuk ({pays.length})</p>
        {pays.length === 0 ? (
          <p className="mt-1 fs-13 text-slate-500">Belum ada.</p>
        ) : (
          <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
            {pays.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 fs-13 text-slate-600 dark:text-slate-300">
                  {tgl(p.date, true)}
                  {(p.byName || dendaOf(p.id) > 0) && (
                    <span className="block truncate fs-11 text-slate-500 dark:text-slate-400">
                      {[p.byName ? `oleh ${p.byName}` : '', dendaOf(p.id) > 0 ? `denda ${formatIDR(dendaOf(p.id))}` : ''].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </span>
                <span className="fs-13 font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">+{formatIDR(p.amount)}</span>
                {!petugas && (
                  <button type="button" onClick={() => removePay(p.id, p.amount)} disabled={busy} aria-label="Hapus angsuran" className="p-1 text-slate-300 hover:text-rose-500">
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {onKas && loan.paid > pays.reduce((a, p) => a + p.amount, 0) && (
          <button type="button" onClick={onKas} className="mt-1 fs-12 font-bold text-violet-600">
            Angsuran lebih lama ada di riwayat Kas →
          </button>
        )}
      </section>
      {bungas.length > 0 && (
        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-100 dark:bg-slate-900 dark:ring-slate-800">
          <p className="fs-14 font-extrabold text-slate-900 dark:text-white">Bayar bunga saja ({bungas.length})</p>
          <p className="fs-12 text-slate-500">Tidak mengurangi sisa pinjaman — tiap kali bayar, jadwal mundur 1 bulan.</p>
          <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
            {bungas.map((b, i) => (
              <li key={b.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 fs-13 text-slate-600 dark:text-slate-300">
                  {tgl(b.date, true)}
                  <span className="block truncate fs-11 text-slate-400">
                    {[b.due ? `untuk tagihan ${tgl(b.due)}` : '', b.admin > 0 ? `admin ${formatIDR(b.admin)}` : '', b.fromSavings ? 'dari simpanan' : '', b.byName ? `oleh ${b.byName}` : ''].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <span className="fs-13 font-extrabold tabular-nums text-amber-700 dark:text-amber-300">+{formatIDR(b.amount)}</span>
                {!petugas && i === 0 && (
                  <button type="button" onClick={() => removeBunga(b.id, b.amount)} disabled={busy} aria-label="Hapus bayar bunga" className="p-1 text-slate-300 hover:text-rose-500">
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!petugas && pays.length === 0 && bungas.length === 0 && loan.paid === 0 && (
        <button type="button" onClick={removeLoan} disabled={busy} className="flex w-full items-center justify-center gap-1.5 py-2 fs-13 font-bold text-rose-600">
          <Trash2 size={14} /> Hapus pinjaman (salah input)
        </button>
      )}
        </>
      )}
    </div>
  );
}

// ── Geser jadwal: yang sudah dibayar tetap, sisanya disusun ulang dari tanggal baru ────────
function GeserForm({ shop, loan, today, onDone }: { shop: Shop; loan: Loan; today: string; onDone: (m?: string) => void }) {
  const tertutup = Math.min(loan.dueDates.length, Math.floor(loan.paid / Math.max(1, loan.installment)));
  // Semua = koreksi salah input: susun ulang SELURUH jadwal (termasuk yang sudah dibayar). Uang tidak berubah.
  const [semua, setSemua] = useState(false);
  const covered = semua ? 0 : tertutup;
  const kept = loan.dueDates.slice(0, covered);
  const firstOld = loan.dueDates[covered] ?? today;
  const lastKept = kept[kept.length - 1] ?? null;
  // Boleh ke tanggal mana pun mulai tanggal pinjaman (hari yang sama boleh) & setelah angsuran terakhir yang tetap —
  // termasuk tanggal yang sudah lewat (mis. salah input 18 padahal 17). Tanggal yang sudah lewat langsung jadi tagihan.
  const minStart = [lastKept ? addDays(lastKept, 1) : loan.disbursedOn, loan.disbursedOn].sort().pop() as string;
  const [mode, setMode] = useState<'mundur' | 'maju' | 'mulai'>(firstOld < today ? 'mulai' : 'mundur');
  const [days, setDays] = useState(loan.frequency === 'harian' ? 3 : loan.frequency === 'bulanan' ? 30 : 7);
  const [start, setStart] = useState(addDays(today, 1) > minStart ? addDays(today, 1) : minStart);
  const [minggu, setMinggu] = useState(true);
  const [cuti, setCuti] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useSyncExternalStore(liburStore.subscribe, liburStore.versi, liburStore.versi);
  const rest = loan.count - covered;
  const from = mode === 'mundur' ? addDays(firstOld, Math.max(0, days)) : mode === 'maju' ? addDays(firstOld, -Math.max(0, days)) : start;
  const effFrom = from < minStart ? minStart : from;
  const baru = useMemo(() => buatJadwal(effFrom, rest, loan.frequency, { minggu, cuti }), [effFrom, rest, loan.frequency, minggu, cuti]);
  const dates = [...kept, ...baru];
  const oldEnd = loan.dueDates[loan.dueDates.length - 1] ?? '';
  const newEnd = dates[dates.length - 1] ?? '';
  const save = async () => {
    if (rest <= 0 || baru.length !== rest) return setError('Tidak ada jadwal yang bisa digeser.');
    setBusy(true);
    setError('');
    try {
      await shopLoanService.reschedule(shop.id, loan.id, { dueDates: dates, expectedPaid: loan.paid, all: semua });
      onDone(`Jadwal digeser. Selesai sekarang ${tgl(newEnd, true)}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <p className="rounded-2xl bg-slate-50 p-3 fs-13 text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
        {covered > 0 && `${covered} angsuran yang sudah dibayar tidak berubah. `}Yang digeser: <b>{rest} angsuran</b> mulai jadwal{' '}
        {tgl(firstOld, true)}.
        Angsuran yang belum dibayar (termasuk yang nunggak) pindah ke tanggal baru, jadi tidak ditagih sebelum tanggal itu.
        Total yang harus dibayar tetap sama.
      </p>
      {tertutup > 0 && (
        <label className="flex items-start gap-2 rounded-2xl bg-amber-50 p-3 fs-13 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          <input type="checkbox" checked={semua} onChange={(e) => setSemua(e.target.checked)} className="mt-0.5 h-4 w-4 accent-amber-600" />
          <span>
            <b>Ubah juga jadwal yang sudah dibayar</b> ({tertutup} angsuran) — untuk koreksi salah input tanggal. Uang dan angsuran
            yang sudah masuk tidak berubah, hanya tanggal tagihnya.
          </span>
        </label>
      )}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
        {(
          [
            ['mundur', 'Lebih lambat'],
            ['maju', 'Lebih cepat'],
            ['mulai', 'Pilih tanggal'],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            onClick={() => setMode(v)}
            className={cn('rounded-xl py-2 fs-13 font-bold', mode === v ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500')}
          >
            {l}
          </button>
        ))}
      </div>
      {mode !== 'mulai' ? (
        <label className="block">
          <span className={labelCls}>{mode === 'mundur' ? 'Diundur berapa hari' : 'Dimajukan berapa hari'}</span>
          <input
            value={days || ''}
            onChange={(e) => setDays(Math.min(365, Number(e.target.value.replace(/\D/g, '').slice(0, 3)) || 0))}
            inputMode="numeric"
            className={cn(fieldCls, 'tabular-nums')}
          />
        </label>
      ) : (
        <label className="block">
          <span className={labelCls}>Angsuran berikutnya mulai</span>
          <input type="date" value={start} min={minStart} onChange={(e) => setStart(e.target.value || minStart)} className={fieldCls} />
        </label>
      )}
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <label className="flex items-center gap-2 fs-13 font-semibold text-slate-700 dark:text-slate-200">
          <input type="checkbox" checked={minggu} onChange={(e) => setMinggu(e.target.checked)} className="h-4 w-4 accent-emerald-600" /> Minggu libur
        </label>
        <label className="flex items-center gap-2 fs-13 font-semibold text-slate-700 dark:text-slate-200">
          <input type="checkbox" checked={cuti} onChange={(e) => setCuti(e.target.checked)} className="h-4 w-4 accent-emerald-600" /> Cuti bersama libur
        </label>
      </div>
      <section className="space-y-1.5 rounded-2xl bg-slate-50 p-4 fs-13 dark:bg-slate-800/50">
        <p className="flex justify-between gap-3">
          <span className="text-slate-500">Angsuran berikutnya</span>
          <b className="tabular-nums text-slate-900 dark:text-white">
            {tgl(firstOld, true)} → {baru[0] ? tgl(baru[0], true) : '—'}
          </b>
        </p>
        <p className="flex justify-between gap-3">
          <span className="text-slate-500">Selesai</span>
          <b className="tabular-nums text-slate-900 dark:text-white">
            {tgl(oldEnd, true)} → {newEnd ? tgl(newEnd, true) : '—'}
          </b>
        </p>
        {from < minStart && <p className="fs-12 text-amber-700">Tanggal paling awal yang bisa dipilih {tgl(minStart, true)}.</p>}
        {baru[0] && baru[0] < today && (
          <p className="fs-12 text-amber-700">Tanggal yang sudah lewat langsung dihitung sebagai tagihan (bisa jadi tunggakan).</p>
        )}
      </section>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">{error}</p>}
      <button
        type="button"
        onClick={save}
        disabled={busy || rest <= 0}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 fs-15 font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? <Loader2 size={18} className="animate-spin" /> : <CalendarDays size={18} />} Simpan jadwal baru
      </button>
    </div>
  );
}

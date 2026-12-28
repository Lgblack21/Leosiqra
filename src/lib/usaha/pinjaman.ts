// Hitungan usaha Pinjaman (harian/mingguan/bulanan) — docs/rancangan/usahaku-pinjaman.md bagian 4.
// Semua rupiah bulat. Jadwal dibuat di sini (melompati tanggal merah/Minggu) lalu dikunci server saat disimpan.
import { liburPada, parseYmd, tahunTersedia, ymd } from '@/lib/hariLibur';
import type { DendaSetting, Loan, LoanBunga, LoanDenda, LoanPayment, LoanReport, LoanReportRow } from '@/lib/services/shopLoanService';

export type LiburOpsi = { minggu: boolean; cuti: boolean };

const plus = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
/** Hari ini tidak ditagih? (tanggal merah; cuti bersama & Minggu sesuai pilihan). */
export const isLiburTagih = (d: Date, o: LiburOpsi) =>
  (o.minggu && d.getDay() === 0) || liburPada(d).some((h) => h.jenis === 'libur' || (o.cuti && h.jenis === 'cuti'));

/**
 * Jadwal tagihan mulai `first` (tanggal angsuran pertama).
 * Harian: tiap hari yang bukan libur. Mingguan: tiap 7 hari dari tanggal pertama; kalau jatuh di hari libur,
 * digeser ke hari tagih berikutnya (minggu berikutnya tetap dihitung dari jadwal asal, tidak ikut bergeser).
 */
export function buatJadwal(first: string, count: number, frequency: 'harian' | 'mingguan' | 'bulanan', o: LiburOpsi): string[] {
  const out: string[] = [];
  if (!first || count < 1) return out;
  const start = parseYmd(first);
  if (frequency === 'bulanan') {
    // Tanggal yang sama tiap bulan (tgl 29–31 → akhir bulan kalau bulannya lebih pendek); hari libur → hari tagih berikutnya.
    const day = start.getDate();
    for (let i = 0; i < count; i++) {
      const y = start.getFullYear();
      const m = start.getMonth() + i;
      const last = new Date(y, m + 1, 0).getDate();
      let d = new Date(y, m, Math.min(day, last));
      for (let g = 0; g < 14 && isLiburTagih(d, o); g++) d = plus(d, 1);
      const s = ymd(d);
      out.push(out.length && s <= out[out.length - 1] ? ymd(plus(parseYmd(out[out.length - 1]), 1)) : s);
    }
    return out;
  }
  if (frequency === 'harian') {
    let d = start;
    for (let guard = 0; out.length < count && guard < count * 3 + 60; guard++, d = plus(d, 1)) {
      if (!isLiburTagih(d, o)) out.push(ymd(d));
    }
    return out;
  }
  for (let i = 0; i < count; i++) {
    let d = plus(start, i * 7);
    for (let g = 0; g < 14 && isLiburTagih(d, o); g++) d = plus(d, 1);
    const s = ymd(d);
    // Geser bisa menabrak jadwal minggu berikutnya (libur panjang) — tetap urut naik & unik.
    out.push(out.length && s <= out[out.length - 1] ? ymd(plus(parseYmd(out[out.length - 1]), 1)) : s);
  }
  return out;
}
/** Tahun di jadwal yang belum punya data tanggal merah (peringatan, jadwal tetap dibuat). */
export const tahunTanpaData = (dates: string[]) => {
  const ada = new Set(tahunTersedia());
  return [...new Set(dates.map((d) => Number(d.slice(0, 4))))].filter((y) => !ada.has(y));
};

const hariAntara = (a: string, b: string) => Math.round((parseYmd(b).getTime() - parseYmd(a).getTime()) / 86400e3);

export type StatusPinjaman = {
  /** Jumlah tanggal tagihan s.d. hari ini. */
  jatuh: number;
  /** Seharusnya sudah dibayar s.d. hari ini. */
  seharusnya: number;
  /** Yang perlu dibayar hari ini (termasuk tunggakan). */
  tagihan: number;
  /** Berapa kali angsuran yang tertunggak sebelum hari ini. */
  nunggakKali: number;
  /** Hari ini ada jadwal tagihan? */
  jadwalHariIni: boolean;
  /** Hari telat dari tanggal tagihan tertua yang belum tertutup (0 = tepat waktu / jatuh hari ini). */
  telat: number;
  /** Lebih bayar di muka (> 0 = sudah bayar melebihi jadwal). */
  diMuka: number;
  /** Angsuran ke berapa berikutnya (1-based). */
  ke: number;
  sisa: number;
};
export function statusPinjaman(l: Loan, today: string): StatusPinjaman {
  const jatuh = l.dueDates.filter((d) => d <= today).length;
  const seharusnya = Math.min(l.total, l.installment * jatuh);
  const tagihan = l.status === 'lunas' ? 0 : Math.max(0, seharusnya - l.paid);
  const tertutup = Math.floor(l.paid / Math.max(1, l.installment));
  const oldest = tertutup < jatuh ? l.dueDates[tertutup] : null;
  const jadwalHariIni = l.dueDates.includes(today);
  const nunggakKali = Math.max(0, Math.ceil(tagihan / Math.max(1, l.installment)) - (jadwalHariIni && tagihan > 0 ? 1 : 0));
  return {
    jatuh,
    seharusnya,
    tagihan,
    nunggakKali,
    jadwalHariIni,
    telat: oldest && oldest < today && l.status !== 'lunas' ? hariAntara(oldest, today) : 0,
    diMuka: Math.max(0, l.paid - seharusnya),
    ke: Math.min(l.count, tertutup + 1),
    sisa: Math.max(0, l.total - l.paid),
  };
}
/**
 * Denda telat yang disarankan untuk pembayaran di tanggal `date` (0 = tidak kena / fitur mati). Tidak pernah menambah sisa
 * pinjaman: hanya usulan yang bisa diubah saat menerima angsuran.
 * per 'hari': dihitung dari jadwal tertua yang belum dibayar, dilanjutkan dari denda terakhir supaya hari yang sama tidak
 * kena dua kali. per 'angsuran': sekali untuk tiap jadwal telat yang belum pernah didenda.
 */
export function hitungDenda(l: Loan, set: DendaSetting, dendas: LoanDenda[], date: string) {
  if (!set.on || l.status === 'lunas') return { nominal: 0, ket: '' };
  const telat = l.dueDates.slice(Math.floor(l.paid / Math.max(1, l.installment))).filter((d) => d < date && hariAntara(d, date) > set.toleransi);
  if (!telat.length) return { nominal: 0, ket: '' };
  const satu = set.satuan === 'persen' ? Math.round((l.installment * set.nilai) / 100) : set.nilai;
  const lama = dendas.filter((d) => d.loanId === l.id);
  const sudah = new Set(lama.flatMap((d) => d.dues));
  const terakhir = lama.reduce((a, d) => (d.date > a ? d.date : a), '');
  const n =
    set.per === 'angsuran'
      ? telat.filter((d) => !sudah.has(d)).length
      : Math.max(0, Math.min(hariAntara(telat[0], date) - set.toleransi, terakhir ? hariAntara(terakhir, date) : Infinity));
  const penuh = n * satu;
  const nominal = set.maks > 0 ? Math.min(set.maks, penuh) : penuh;
  return { nominal, ket: n ? `${n} ${set.per === 'angsuran' ? 'angsuran telat' : 'hari telat'} × ${satu.toLocaleString('id-ID')}${nominal < penuh ? ', dibatasi maksimal' : ''}` : '' };
}
export const kelompokTelat = (telat: number) =>
  telat <= 0 ? 'lancar' : telat <= 7 ? '1–7 hari' : telat <= 30 ? '8–30 hari' : 'lebih dari 30 hari';

/** Jasa yang sudah diakui untuk total dibayar `paid` (proporsional, kumulatif → pas saat lunas). */
export const jasaDiakui = (l: Pick<Loan, 'principal' | 'total'>, paid: number) =>
  l.total > 0 ? Math.round((Math.min(paid, l.total) * (l.total - l.principal)) / l.total) : 0;
/** Modal (pokok) yang masih di luar. */
export const modalDiLuar = (l: Loan) => (l.status === 'lunas' ? 0 : Math.max(0, l.principal - (l.paid - jasaDiakui(l, l.paid))));

/**
 * Pendapatan dalam rentang [from, to]: admin pinjaman yang cair di rentang + jasa dari angsuran di rentang.
 * Jasa per angsuran = jasa diakui (kumulatif setelah) − (sebelum), urut tanggal.
 * Bayar bunga saja: seluruh bunganya jasa, admin perpanjangannya admin (di tanggal bayar).
 */
export function pendapatan(loans: Loan[], payments: LoanPayment[], from: string, to: string, bunga: LoanBunga[] = [], dendas: LoanDenda[] = []) {
  let admin = 0;
  let jasa = 0;
  const byLoan = new Map<string, LoanPayment[]>();
  for (const p of payments) byLoan.set(p.loanId, [...(byLoan.get(p.loanId) ?? []), p]);
  for (const l of loans) {
    if (l.disbursedOn >= from && l.disbursedOn <= to) admin += l.adminFee;
    const list = (byLoan.get(l.id) ?? []).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
    // Angsuran lebih lama dari jendela data (400 hari) sudah termasuk di l.paid.
    let cum = l.paid - list.reduce((a, p) => a + p.amount, 0);
    for (const p of list) {
      const before = jasaDiakui(l, cum);
      cum += p.amount;
      if (p.date >= from && p.date <= to) jasa += jasaDiakui(l, cum) - before;
    }
  }
  for (const b of bunga) {
    if (b.date < from || b.date > to) continue;
    jasa += b.amount;
    admin += b.admin;
  }
  const denda = dendas.filter((d) => d.date >= from && d.date <= to).reduce((a, d) => a + d.amount, 0);
  return { admin, jasa, denda, total: admin + jasa + denda };
}

// ── Laporan per periode (data dari /pinjaman/laporan) ─────────────────────────
export type BarisLaporan = {
  l: LoanReportRow;
  /** Angsuran masuk di periode. */
  masuk: number;
  /** Jasa yang diakui di periode. */
  jasa: number;
  /** Admin yang diakui di periode (pinjaman cair di periode). */
  admin: number;
  /** Sisa tagihan di akhir periode. */
  sisa: number;
  /** Pokok yang masih di luar di akhir periode. */
  modal: number;
  /** Status di akhir periode (telat dihitung per tanggal akhir periode). */
  st: StatusPinjaman;
};
export function rekapLaporan(r: LoanReport) {
  const { from, to } = r.range;
  const bungaOf = new Map<string, { jasa: number; admin: number }>();
  for (const b of r.bunga ?? []) {
    const x = bungaOf.get(b.loanId) ?? { jasa: 0, admin: 0 };
    x.jasa += b.amount;
    x.admin += b.admin;
    bungaOf.set(b.loanId, x);
  }
  const rows: BarisLaporan[] = r.loans.map((l) => {
    const cairDiPeriode = l.disbursedOn >= from && l.disbursedOn <= to;
    const bg = bungaOf.get(l.id) ?? { jasa: 0, admin: 0 };
    const asOf: Loan = { ...l, paid: l.paidTo, status: l.paidTo >= l.total ? 'lunas' : 'aktif' };
    return {
      l,
      masuk: l.paidTo - l.paidBefore + bg.jasa,
      jasa: jasaDiakui(l, l.paidTo) - jasaDiakui(l, l.paidBefore) + bg.jasa,
      admin: (cairDiPeriode ? l.adminFee : 0) + bg.admin,
      sisa: Math.max(0, l.total - l.paidTo),
      modal: modalDiLuar(asOf),
      st: statusPinjaman(asOf, to),
    };
  });
  const cair = rows.filter((x) => x.l.disbursedOn >= from && x.l.disbursedOn <= to);
  const sum = (list: BarisLaporan[], f: (x: BarisLaporan) => number) => list.reduce((a, x) => a + f(x), 0);
  const aktifAkhir = rows.filter((x) => x.sisa > 0);
  const denda = r.dendas.reduce((a, d) => a + d.amount, 0);
  return {
    rows,
    cair: {
      n: cair.length,
      pokok: sum(cair, (x) => x.l.principal),
      diserahkan: sum(cair, (x) => (x.l.adminMode === 'potong' ? x.l.principal - x.l.adminFee : x.l.principal)),
    },
    admin: sum(rows, (x) => x.admin),
    jasa: sum(rows, (x) => x.jasa),
    denda,
    pendapatan: sum(rows, (x) => x.admin + x.jasa) + denda,
    masuk: { n: r.payments.length + (r.bunga ?? []).length, total: r.payments.reduce((a, p) => a + p.amount, 0) + (r.bunga ?? []).reduce((a, b) => a + b.amount, 0) },
    beredar: sum(aktifAkhir, (x) => x.sisa),
    modal: sum(aktifAkhir, (x) => x.modal),
    aktif: aktifAkhir.length,
    lunasDiPeriode: rows.filter((x) => x.sisa === 0 && x.l.paidBefore < x.l.total && x.l.paidTo >= x.l.total).length,
    telat: ['1–7 hari', '8–30 hari', 'lebih dari 30 hari'].map((g) => {
      const list = aktifAkhir.filter((x) => kelompokTelat(x.st.telat) === g);
      return { g, n: list.length, tagihan: sum(list, (x) => x.st.tagihan) };
    }),
  };
}
export type RekapLaporan = ReturnType<typeof rekapLaporan>;

/**
 * Angsuran per kali dari total kembali (dibulatkan ke atas ke ribuan, kalau bisa) — sisa pembulatan masuk angsuran
 * terakhir yang lebih kecil. Syarat server: angsuran × (kali − 1) < total ≤ angsuran × kali.
 */
export function angsuranDariTotal(total: number, count: number) {
  if (!(total > 0) || !(count > 0)) return 0;
  for (const step of [1000, 100, 1]) {
    const a = Math.ceil(total / count / step) * step;
    if (a * (count - 1) < total) return a;
  }
  return Math.ceil(total / count);
}

// ── Level & poin anggota (2026-11-28) ─────────────────────────────────────────
// Dihitung dari riwayat bayar (tanpa tabel baru): +10 tiap angsuran yang tertutup paling lambat di tanggal jatuh
// temponya, +10 tiap bayar bunga tepat waktu, +50 tiap pinjaman lunas tanpa sekali pun telat. Telat tidak mengurangi
// poin — cuma tidak dapat poin. Angsuran lebih lama dari jendela data (400 hari) tidak dihitung.
export const LEVELS = [
  { nama: 'Perunggu', min: 0, warna: 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-200', ikon: '🥉' },
  { nama: 'Perak', min: 200, warna: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100', ikon: '🥈' },
  { nama: 'Emas', min: 500, warna: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200', ikon: '🥇' },
  { nama: 'Platinum', min: 1000, warna: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200', ikon: '💎' },
] as const;
export type PoinAnggota = {
  poin: number;
  level: (typeof LEVELS)[number];
  berikut: { nama: string; kurang: number } | null;
  tepat: number;
  telat: number;
  lunasBersih: number;
  pinjaman: number;
};
export function poinAnggota(loans: Loan[], payments: LoanPayment[], bunga: LoanBunga[], today: string) {
  const byLoan = new Map<string, LoanPayment[]>();
  for (const p of payments) byLoan.set(p.loanId, [...(byLoan.get(p.loanId) ?? []), p]);
  const acc = new Map<string, { tepat: number; telat: number; lunasBersih: number; pinjaman: number; bungaTepat: number }>();
  const get = (id: string) => {
    let x = acc.get(id);
    if (!x) acc.set(id, (x = { tepat: 0, telat: 0, lunasBersih: 0, pinjaman: 0, bungaTepat: 0 }));
    return x;
  };
  for (const l of loans) {
    const x = get(l.borrowerId);
    x.pinjaman++;
    const inst = Math.max(1, l.installment);
    const list = (byLoan.get(l.id) ?? []).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
    let cum = l.paid - list.reduce((a, p) => a + p.amount, 0);
    let k = Math.min(l.count, Math.floor(cum / inst));
    let telatDiSini = 0;
    for (const p of list) {
      cum += p.amount;
      while (k < l.count && cum >= Math.min(l.total, (k + 1) * inst)) {
        const due = l.dueDates[k];
        if (!due || p.date <= due) x.tepat++;
        else {
          x.telat++;
          telatDiSini++;
        }
        k++;
      }
    }
    // Jadwal yang sudah lewat tapi belum dibayar juga dihitung telat (bukan poin).
    if (l.status === 'aktif' && l.dueDates[k] && l.dueDates[k] < today) telatDiSini++;
    if (l.status === 'lunas' && telatDiSini === 0) x.lunasBersih++;
  }
  for (const b of bunga) {
    const l = loans.find((y) => y.id === b.loanId);
    if (l && b.due && b.date <= b.due) get(l.borrowerId).bungaTepat++;
  }
  const out = new Map<string, PoinAnggota>();
  for (const [id, x] of acc) {
    const poin = x.tepat * 10 + x.bungaTepat * 10 + x.lunasBersih * 50;
    const idx = LEVELS.reduce((a, lv, i) => (poin >= lv.min ? i : a), 0);
    const nx = LEVELS[idx + 1];
    out.set(id, { poin, level: LEVELS[idx], berikut: nx ? { nama: nx.nama, kurang: nx.min - poin } : null, tepat: x.tepat + x.bungaTepat, telat: x.telat, lunasBersih: x.lunasBersih, pinjaman: x.pinjaman });
  }
  return out;
}

import { cloudflareApi } from '../cloudflare-api';

// Akun pemilik → /api/member/shops; akun tim Petugas (/tim) → /api/staff/shops (izin terbatas di Worker).
let ROOT = '/api/member/shops';
export const setLoanApiRoot = (root: '/api/member/shops' | '/api/staff/shops') => {
  ROOT = root;
};
import { notifyCollectionChanged } from '../cf-firestore';

// Usahaku › jenis Pinjaman (Worker /api/member/shops/:id/pinjaman, migrasi 0048).
// Uang lewat buku usaha (kas): pinjam_cair (kas −), pinjam_admin (kas +), angsuran (kas +).

export type Borrower = {
  id: string;
  name: string;
  wa: string | null;
  note: string | null;
  archived: boolean;
  /** Anggota (migrasi 0049). registered = sudah daftar lengkap & setuju → boleh diberi pinjaman. */
  memberNo: string | null;
  address: string | null;
  job: string | null;
  registered: boolean;
  registeredAt: string | null;
  hasPhoto: boolean;
  hasKtp: boolean;
  updatedAt: string;
  /** Saldo simpanan anggota (dipotong saat pinjaman cair − yang sudah diambil/dipakai bayar). */
  savings: number;
  /** Bagian yang dikunci sampai pinjamannya lunas (peruntukan "lunas"/"akhir"). Yang bisa diambil = savings − savingsLocked. */
  savingsLocked: number;
};
/** Peruntukan simpanan: bebas = tabungan (ambil kapan saja), lunas = dikembalikan setelah lunas, akhir = bayar cicilan terakhir. */
export type PeruntukanSimpanan = 'bebas' | 'lunas' | 'akhir';
export type Frekuensi = 'harian' | 'mingguan' | 'bulanan';
export type MemberFile = 'foto' | 'ktp';
export type Loan = {
  id: string;
  borrowerId: string;
  principal: number;
  adminFee: number;
  adminMode: 'potong' | 'terpisah';
  installment: number;
  count: number;
  total: number;
  frequency: Frekuensi;
  disbursedOn: string;
  dueDates: string[];
  accountId: string | null;
  status: 'aktif' | 'lunas';
  note: string | null;
  createdAt: string;
  closedAt: string | null;
  paid: number;
  lastPaid: string | null;
  /** Tabungan yang dipotong saat cair & potongan pelunasan (sudah mengurangi total). */
  savings: number;
  savingsPolicy: PeruntukanSimpanan | null;
  /** Simpanan pinjaman ini yang sudah dipakai bayar angsuran. */
  savingsUsed: number;
  discount: number;
  /** Jaminan (opsional, migrasi 0049). Foto privat — hanya jumlahnya yang dikirim. */
  collateral: Collateral | null;
};
export type Collateral = { jenis: string; ket: string; nilai: number | null; photoCount: number; returnedAt: string | null };
export const JENIS_JAMINAN: [string, string][] = [
  ['bpkb_motor', 'BPKB motor'],
  ['bpkb_mobil', 'BPKB mobil'],
  ['sertifikat', 'Sertifikat tanah/rumah'],
  ['elektronik', 'Barang elektronik'],
  ['emas', 'Emas / perhiasan'],
  ['lainnya', 'Lainnya'],
];
export type LoanPayment = { id: string; loanId: string; date: string; amount: number; accountId: string | null; createdAt: string; byName?: string | null; fromSavings?: boolean };
/** Bayar bunga saja (pinjaman bulanan): pendapatan jasa, tidak mengurangi sisa; jadwal yang belum dibayar mundur 1 bulan. */
export type LoanBunga = { id: string; loanId: string; date: string; amount: number; admin: number; due: string | null; accountId: string | null; createdAt: string; byName?: string | null; fromSavings?: boolean };
/** Hadiah / THR anggota (biaya "Hadiah anggota", kas keluar). */
export type LoanHadiah = { id: string; borrowerId: string; date: string; amount: number; note: string | null; jenis: string; level: string | null; createdAt: string };
export type LoanReportRow = Loan & { borrowerName: string; borrowerWa: string | null; paidBefore: number; paidTo: number };
export type LoanReport = { range: { from: string; to: string }; today: string; loans: LoanReportRow[]; payments: LoanPayment[]; bunga: LoanBunga[]; dendas: LoanDenda[]; truncated: boolean };
export type LoanBook = { today: string; memberReady: boolean; collateralReady: boolean; loadedAt: number; borrowers: Borrower[]; loans: Loan[]; payments: LoanPayment[]; bunga: LoanBunga[]; hadiah: LoanHadiah[]; denda: DendaSetting; dendas: LoanDenda[]; pegang: Pegang | null };
/** Denda telat: mati sampai pemilik menyalakan. ready = tabel pengaturannya sudah ada (migrasi 0055). */
export type DendaSetting = { on: boolean; satuan: 'rp' | 'persen'; nilai: number; per: 'hari' | 'angsuran'; toleransi: number; maks: number; ready: boolean };
export const DENDA_MATI: DendaSetting = { on: false, satuan: 'rp', nilai: 0, per: 'hari', toleransi: 0, maks: 0, ready: false };
/** Denda yang sudah diterima (di luar angsuran, tidak mengurangi sisa). dues = jadwal telat yang didenda. */
export type LoanDenda = { id: string; loanId: string; date: string; amount: number; dues: string[]; payId: string | null; byName: string | null };
/** Uang tunai usaha yang sedang dipegang akun tim ini. null = pemilik belum memakai setoran tim. */
export type Pegang = { held: number; last: { date: string; amount: number } | null };
export type AnggotaSetoran = { id: string; name: string; role: string; active: boolean; kasId: string | null; kasName: string | null; held: number };
export type RekapTim = { date: string; staffId: string | null; type: string; n: number; total: number };
export type Setoran = { id: string; staffId: string; nama: string; date: string; arah: 'terima' | 'kasih'; amount: number; fromId: string | null; toId: string | null; note: string | null; createdAt: string };
export type TimPinjaman = { today: string; range: { from: string; to: string }; started: boolean; members: AnggotaSetoran[]; rekap: RekapTim[]; setoran: Setoran[] };

type Row = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v : null);
const num = (v: unknown) => Number(v) || 0;
const bungaFromRow = (p: Row): LoanBunga => ({
  id: String(p.id),
  loanId: String(p.ref_id ?? ''),
  date: String(p.date ?? ''),
  amount: num(p.amount),
  admin: num(p.admin),
  due: str(p.due),
  accountId: str(p.account_id),
  createdAt: String(p.created_at ?? ''),
  byName: str(p.by_name),
  fromSavings: Boolean(p.from_savings),
});
export const dendaDariServer = (v: unknown): DendaSetting => (v && typeof v === 'object' ? { ...DENDA_MATI, ...(v as DendaSetting) } : DENDA_MATI);
export const dendasDariServer = (v: unknown): LoanDenda[] =>
  ((v as Row[] | undefined) ?? []).map((d) => {
    let dues: string[] = [];
    try {
      const x = JSON.parse(String(d.dues ?? '[]'));
      if (Array.isArray(x)) dues = x.filter((s): s is string => typeof s === 'string');
    } catch {
      /* rincian rusak → kosong */
    }
    return { id: String(d.id), loanId: String(d.ref_id ?? ''), date: String(d.date ?? ''), amount: num(d.amount), dues, payId: str(d.pay_id), byName: str(d.by_name) };
  });
export const pegangDariServer = (v: unknown): Pegang | null => (v && typeof v === 'object' ? (v as Pegang) : null);
const loanFromRow = (r: Row): Loan => {
  let dueDates: string[] = [];
  try {
    const v = JSON.parse(String(r.due_dates_json ?? '[]'));
    if (Array.isArray(v)) dueDates = v.filter((d): d is string => typeof d === 'string');
  } catch {
    /* jadwal rusak → kosong */
  }
  return {
    id: String(r.id),
    borrowerId: String(r.borrower_id),
    principal: num(r.principal),
    adminFee: num(r.admin_fee),
    adminMode: r.admin_mode === 'terpisah' ? 'terpisah' : 'potong',
    installment: num(r.installment),
    count: num(r.count),
    total: num(r.total),
    frequency: r.frequency === 'mingguan' || r.frequency === 'bulanan' ? r.frequency : 'harian',
    disbursedOn: String(r.disbursed_on ?? ''),
    dueDates,
    accountId: str(r.account_id),
    status: r.status === 'lunas' ? 'lunas' : 'aktif',
    note: str(r.note),
    createdAt: String(r.created_at ?? ''),
    closedAt: str(r.closed_at),
    paid: num(r.paid),
    lastPaid: str(r.last_paid),
    savings: num(r.savings),
    savingsPolicy: r.savings_policy === 'lunas' || r.savings_policy === 'akhir' || r.savings_policy === 'bebas' ? r.savings_policy : null,
    savingsUsed: num(r.savings_used),
    discount: num(r.discount),
    collateral:
      r.collateral && typeof r.collateral === 'object'
        ? (() => {
            const c = r.collateral as Row;
            return { jenis: String(c.jenis ?? 'lainnya'), ket: String(c.ket ?? ''), nilai: c.nilai ? num(c.nilai) : null, photoCount: num(c.photoCount), returnedAt: str(c.returnedAt) };
          })()
        : null,
  };
};
const changed = () => notifyCollectionChanged('shop_book');

export const shopLoanService = {
  async get(shopId: string): Promise<LoanBook> {
    const r = await cloudflareApi<Row>(`${ROOT}/${shopId}/pinjaman`);
    return {
      today: String(r.today ?? ''),
      memberReady: Boolean(r.memberReady),
      collateralReady: Boolean(r.collateralReady),
      loadedAt: Date.now(),
      borrowers: ((r.borrowers as Row[]) ?? []).map((b) => ({
        id: String(b.id),
        name: String(b.name ?? ''),
        wa: str(b.wa),
        note: str(b.note),
        archived: Boolean(b.archived_at),
        memberNo: str(b.member_no),
        address: str(b.address),
        job: str(b.job),
        registered: Boolean(b.registered_at && b.member_no),
        registeredAt: str(b.registered_at),
        hasPhoto: Boolean(b.has_photo),
        hasKtp: Boolean(b.has_ktp),
        updatedAt: String(b.updated_at ?? b.created_at ?? ''),
        savings: num(b.savings),
        savingsLocked: Math.max(0, num(b.savings_locked)),
      })),
      loans: ((r.loans as Row[]) ?? []).map(loanFromRow),
      payments: ((r.payments as Row[]) ?? []).map((p) => ({
        id: String(p.id),
        loanId: String(p.ref_id ?? ''),
        date: String(p.date ?? ''),
        amount: num(p.amount),
        accountId: str(p.account_id),
        createdAt: String(p.created_at ?? ''),
        byName: str(p.by_name),
        fromSavings: Boolean(p.from_savings),
      })),
      bunga: ((r.bunga as Row[]) ?? []).map(bungaFromRow),
      denda: dendaDariServer(r.denda),
      dendas: dendasDariServer(r.dendas),
      pegang: pegangDariServer(r.pegang),
      hadiah: ((r.hadiah as Row[]) ?? []).map((h) => ({
        id: String(h.id),
        borrowerId: String(h.ref_id ?? ''),
        date: String(h.date ?? ''),
        amount: num(h.amount),
        note: str(h.note),
        jenis: String(h.jenis ?? 'Hadiah'),
        level: str(h.level),
        createdAt: String(h.created_at ?? ''),
      })),
    };
  },
  async laporan(shopId: string, range: { from: string; to: string } | null): Promise<LoanReport> {
    const q = range ? `?from=${range.from}&to=${range.to}` : '';
    const r = await cloudflareApi<Row>(`${ROOT}/${shopId}/pinjaman/laporan${q}`);
    const rg = (r.range as { from: string; to: string }) ?? { from: '', to: '' };
    return {
      range: rg,
      today: String(r.today ?? ''),
      truncated: Boolean(r.truncated),
      dendas: dendasDariServer(r.dendas),
      bunga: ((r.bunga as Row[]) ?? []).map(bungaFromRow),
      loans: ((r.loans as Row[]) ?? []).map((x) => ({
        ...loanFromRow(x),
        paid: num(x.paid_to),
        borrowerName: String(x.borrower_name ?? 'Peminjam'),
        borrowerWa: str(x.borrower_wa),
        paidBefore: num(x.paid_before),
        paidTo: num(x.paid_to),
      })),
      payments: ((r.payments as Row[]) ?? []).map((p) => ({
        id: String(p.id),
        loanId: String(p.ref_id ?? ''),
        date: String(p.date ?? ''),
        amount: num(p.amount),
        accountId: str(p.account_id),
        createdAt: String(p.created_at ?? ''),
      })),
    };
  },
  /** Foto diri / KTP anggota (R2 privat, hanya pemilik yang login). v = penanda versi supaya tidak pakai cache lama. */
  memberFileUrl: (shopId: string, b: Pick<Borrower, 'id' | 'updatedAt'>, kind: MemberFile) =>
    `${ROOT}/${shopId}/pinjaman/peminjam/${b.id}/${kind}?v=${encodeURIComponent(b.updatedAt)}`,
  async uploadMemberFile(shopId: string, id: string, kind: MemberFile, imageBase64: string) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/peminjam/${id}/${kind}`, { method: 'PUT', json: { imageBase64 } });
    changed();
  },
  async register(shopId: string, id: string) {
    const r = await cloudflareApi<{ member_no: string | null }>(`${ROOT}/${shopId}/pinjaman/peminjam/${id}/daftar`, {
      method: 'POST',
      json: { consent: true },
    });
    changed();
    return r.member_no;
  },
  async addBorrower(shopId: string, input: { name: string; wa?: string; note?: string; address?: string; job?: string }) {
    const r = await cloudflareApi<{ id: string }>(`${ROOT}/${shopId}/pinjaman/peminjam`, { method: 'POST', json: input });
    changed();
    return r.id;
  },
  async updateBorrower(shopId: string, id: string, input: { name: string; wa?: string; note?: string; address?: string; job?: string }) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/peminjam/${id}`, { method: 'PUT', json: input });
    changed();
  },
  async archiveBorrower(shopId: string, id: string) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/peminjam/${id}`, { method: 'DELETE' });
    changed();
  },
  async createLoan(
    shopId: string,
    input: {
      requestId: string;
      borrowerId: string;
      principal: number;
      adminFee: number;
      adminMode: 'potong' | 'terpisah';
      installment: number;
      count: number;
      frequency: Frekuensi;
      date: string;
      dueDates: string[];
      accountId: string;
      /** Total kembali yang diisi sendiri (angsuran terakhir boleh lebih kecil). */
      total?: number;
      /** Simpanan dipotong saat uang diserahkan + peruntukannya. */
      savings?: number;
      savingsPolicy?: PeruntukanSimpanan;
      note?: string;
      collateral?: { jenis: string; ket: string; nilai: number | null };
    },
  ) {
    const r = await cloudflareApi<{ id: string; handed: number }>(`${ROOT}/${shopId}/pinjaman/loans`, {
      method: 'POST',
      json: {
        request_id: input.requestId,
        borrower_id: input.borrowerId,
        principal: input.principal,
        admin_fee: input.adminFee,
        admin_mode: input.adminMode,
        installment: input.installment,
        count: input.count,
        frequency: input.frequency,
        date: input.date,
        due_dates: input.dueDates,
        shop_account_id: input.accountId,
        note: input.note,
        collateral: input.collateral,
        ...(input.total ? { total: input.total } : {}),
        ...(input.savings ? { savings: input.savings, savings_policy: input.savingsPolicy ?? 'bebas' } : {}),
      },
    });
    changed();
    return r;
  },
  async pay(shopId: string, loanId: string, input: { requestId: string; amount: number; accountId: string; date?: string; settle?: { discount: number }; fromSavings?: boolean; denda?: number }) {
    const r = await cloudflareApi<{ id: string; lunas: boolean }>(`${ROOT}/${shopId}/pinjaman/loans/${loanId}/pay`, {
      method: 'POST',
      json: {
        request_id: input.requestId,
        amount: input.amount,
        shop_account_id: input.accountId,
        date: input.date,
        ...(input.settle ? { settle: true, discount: input.settle.discount } : {}),
        ...(input.denda ? { denda: input.denda } : {}),
        ...(input.fromSavings ? { from_savings: true } : {}),
      },
    });
    changed();
    return r;
  },
  /** Setoran tim + rekap per petugas (khusus pemilik). */
  async tim(shopId: string, range: { from: string; to: string } | null): Promise<TimPinjaman> {
    const r = await cloudflareApi<Row>(`${ROOT}/${shopId}/pinjaman/tim${range ? `?from=${range.from}&to=${range.to}` : ''}`);
    return {
      today: String(r.today ?? ''),
      range: (r.range as { from: string; to: string }) ?? { from: '', to: '' },
      started: Boolean(r.started),
      members: ((r.members as Row[]) ?? []).map((m) => ({ id: String(m.id), name: String(m.name ?? ''), role: String(m.role ?? ''), active: Boolean(m.active), kasId: str(m.kas_id), kasName: str(m.kas_name), held: num(m.held) })),
      rekap: ((r.rekap as Row[]) ?? []).map((x) => ({ date: String(x.date), staffId: str(x.staff_id), type: String(x.type), n: num(x.n), total: num(x.total) })),
      setoran: ((r.setoran as Row[]) ?? []).map((x) => ({
        id: String(x.id),
        staffId: String(x.staff_id ?? ''),
        nama: String(x.party ?? ''),
        date: String(x.date ?? ''),
        arah: x.category === 'kasih' ? 'kasih' : 'terima',
        amount: num(x.amount),
        fromId: str(x.account_id),
        toId: str(x.to_account_id),
        note: str(x.note),
        createdAt: String(x.created_at ?? ''),
      })),
    };
  },
  async mulaiSetoran(shopId: string, sisa: Record<string, number>) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/tim/mulai`, { method: 'POST', json: { sisa } });
    changed();
  },
  async catatSetoran(shopId: string, input: { requestId: string; staffId: string; arah: 'terima' | 'kasih'; amount: number; accountId: string; note?: string }) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/tim`, {
      method: 'POST',
      json: { request_id: input.requestId, staff_id: input.staffId, arah: input.arah, amount: input.amount, shop_account_id: input.accountId, note: input.note },
    });
    changed();
  },
  async simpanDenda(shopId: string, d: Omit<DendaSetting, 'ready'>) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/denda`, { method: 'PUT', json: d });
    changed();
  },
  /** Bayar bunga saja: sisa tetap, jadwal yang belum dibayar mundur 1 bulan. Admin perpanjangan opsional. */
  async payBunga(shopId: string, loanId: string, input: { requestId: string; amount: number; admin?: number; accountId: string; date?: string; fromSavings?: boolean }) {
    const r = await cloudflareApi<{ id: string; nextDue: string }>(`${ROOT}/${shopId}/pinjaman/loans/${loanId}/bunga`, {
      method: 'POST',
      json: {
        request_id: input.requestId,
        amount: input.amount,
        ...(input.admin ? { admin: input.admin } : {}),
        shop_account_id: input.accountId,
        date: input.date,
        ...(input.fromSavings ? { from_savings: true } : {}),
      },
    });
    changed();
    return r;
  },
  async deleteBunga(shopId: string, loanId: string, bungaId: string) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/loans/${loanId}/bunga/${bungaId}`, { method: 'DELETE' });
    changed();
  },
  /** Hadiah / THR untuk anggota yang lancar (kas keluar, dicatat sebagai biaya "Hadiah anggota"). */
  async beriHadiah(shopId: string, borrowerId: string, input: { requestId: string; amount: number; accountId: string; jenis: 'hadiah' | 'thr'; note?: string; level?: string; poin?: number }) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/peminjam/${borrowerId}/hadiah`, {
      method: 'POST',
      json: { request_id: input.requestId, amount: input.amount, shop_account_id: input.accountId, jenis: input.jenis, note: input.note ?? '', level: input.level, poin: input.poin },
    });
    changed();
  },
  /** Anggota mengambil tabungannya (kas keluar). */
  async tarikTabungan(shopId: string, borrowerId: string, input: { requestId: string; amount: number; accountId: string }) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/peminjam/${borrowerId}/tarik`, {
      method: 'POST',
      json: { request_id: input.requestId, amount: input.amount, shop_account_id: input.accountId },
    });
    changed();
  },
  async reschedule(shopId: string, loanId: string, input: { dueDates: string[]; expectedPaid: number; all?: boolean }) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/loans/${loanId}/jadwal`, {
      method: 'PUT',
      json: { due_dates: input.dueDates, expected_paid: input.expectedPaid, ...(input.all ? { all: true } : {}) },
    });
    changed();
  },
  collateralPhotoUrl: (shopId: string, loanId: string, n: number, v: number) =>
    `${ROOT}/${shopId}/pinjaman/loans/${loanId}/jaminan/foto/${n}?v=${v}`,
  async saveCollateral(shopId: string, loanId: string, c: { jenis: string; ket: string; nilai: number | null }) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/loans/${loanId}/jaminan`, { method: 'PUT', json: c });
    changed();
  },
  async removeCollateral(shopId: string, loanId: string) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/loans/${loanId}/jaminan`, { method: 'DELETE' });
    changed();
  },
  async uploadCollateralPhoto(shopId: string, loanId: string, n: number, imageBase64: string) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/loans/${loanId}/jaminan/foto/${n}`, { method: 'PUT', json: { imageBase64 } });
    changed();
  },
  async deleteCollateralPhoto(shopId: string, loanId: string, n: number) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/loans/${loanId}/jaminan/foto/${n}`, { method: 'DELETE' });
    changed();
  },
  async returnCollateral(shopId: string, loanId: string, undo = false) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/loans/${loanId}/jaminan/kembali`, { method: 'POST', json: { undo } });
    changed();
  },
  async removeLoan(shopId: string, loanId: string) {
    await cloudflareApi(`${ROOT}/${shopId}/pinjaman/loans/${loanId}`, { method: 'DELETE' });
    changed();
  },
};

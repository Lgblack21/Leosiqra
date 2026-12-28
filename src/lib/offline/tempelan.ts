import { bacaJawaban, daftarAntrean, uidSekarang, type ItemAntrean } from './simpanan';

// Catatan yang masih menunggu internet ditempelkan ke daftar transaksi & saldo rekening yang dibaca
// aplikasi, jadi layar tampil sama seperti sudah tersimpan. Hanya tampilan: angka sebenarnya tetap
// dihitung server saat catatan itu terkirim, lalu daftar dimuat ulang.
type Baris = Record<string, unknown>;
const angka = (v: unknown) => Number(v) || 0;
const teks = (v: unknown) => (typeof v === 'string' && v ? v : null);
const AKHIRAN_MASUK = '-masuk';
/** Baris "Masuk" dari transfer yang belum terkirim memakai id sementara; kembalikan ke id catatannya. */
export const idCatatan = (id: string) => (id.endsWith(AKHIRAN_MASUK) ? id.slice(0, -AKHIRAN_MASUK.length) : id);

// Sama dengan debtBalanceDelta di Worker.
const deltaHutang = (j: Baris) =>
  j.category === 'Piutang'
    ? -angka(j.amount)
    : j.category === 'Hutang' && j.sub_category !== 'Kartu Kredit' && j.sub_category !== 'Paylater'
      ? angka(j.amount)
      : 0;

const barisDari = (item: ItemAntrean, rekening: Baris[], kurs: (mataUang: string) => number | null): Baris[] => {
  const j = item.json ?? {};
  const rek = (id: unknown) => rekening.find((a) => a.id === id);
  const mataUang = (id: unknown) => teks(rek(id)?.currency) ?? 'IDR';
  const dasar = (cur: string, amount: number): Baris => ({
    id: item.txId,
    user_id: item.uid,
    amount,
    amount_idr: cur === 'IDR' ? amount : amount * (kurs(cur) ?? 0) || null,
    currency: cur,
    status: 'VERIFIED',
    created_at: item.dibuat,
    updated_at: item.dibuat,
    payload_json: null,
  });
  if (item.jenis === 'cepat') {
    return [
      {
        ...dasar(mataUang(j.account_id), angka(j.amount)),
        type: j.type,
        category: j.category,
        sub_category: teks(j.sub_category),
        account_id: j.account_id,
        note: teks(j.note),
        date: j.date,
        display_date: j.date,
      },
    ];
  }
  if (item.jenis === 'transfer') {
    const luar = j.to_account_id === 'Wallet';
    const dari = mataUang(j.from_account_id);
    const ke = luar ? dari : mataUang(j.to_account_id);
    const label = j.kind === 'topup' || luar || rek(j.to_account_id)?.type === 'E-Wallet' ? 'Top Up' : 'Transfer';
    const catatan = teks(j.note) ?? `${label} ke ${luar ? 'Digital Wallet' : (teks(rek(j.to_account_id)?.name) ?? '')}`;
    const umum = { category: label, date: j.date, display_date: j.date };
    const keluar = {
      ...dasar(dari, angka(j.amount)),
      ...umum,
      type: luar ? 'pengeluaran' : 'transfer',
      sub_category: `${label} Keluar`,
      account_id: j.from_account_id,
      target_account_id: j.to_account_id,
      note: `[${label} Keluar] ${catatan}`,
    };
    const masuk = luar ? null : masukTransfer(item, dari, ke, kurs);
    if (masuk === null) return [keluar];
    return [
      keluar,
      {
        ...dasar(ke, masuk),
        ...umum,
        id: item.txId + AKHIRAN_MASUK,
        type: 'transfer',
        sub_category: `${label} Masuk`,
        account_id: j.to_account_id,
        target_account_id: null,
        note: `[${label} Masuk] ${catatan}`,
      },
    ];
  }
  const cur = teks(j.currency) ?? 'IDR';
  const payload = {
    ...(j.tags ? { tags: j.tags } : {}),
    ...(j.due ? { due: j.due } : {}),
    ...(j.apply_balance ? { balanceApplied: true } : {}),
  };
  return [
    {
      ...dasar(cur, angka(j.amount)),
      ...j,
      id: item.txId,
      amount_idr: j.amount_idr ?? dasar(cur, angka(j.amount)).amount_idr,
      payload_json: JSON.stringify(payload),
    },
  ];
};

/** Nominal yang masuk ke rekening tujuan; null = beda mata uang dan kursnya belum diketahui. */
const masukTransfer = (item: ItemAntrean, dari: string, ke: string, kurs: (m: string) => number | null) => {
  const amount = angka(item.json?.amount);
  if (dari === ke) return amount;
  const a = kurs(dari);
  const b = kurs(ke);
  return a && b ? Math.round(((amount * a) / b) * 100) / 100 : null;
};

const TRANSAKSI = '/api/member/transactions';
const REKENING = '/api/member/accounts';

export async function tempelkan<T>(path: string, data: T): Promise<T> {
  const dasarPath = path.split('?')[0];
  if (dasarPath !== TRANSAKSI && dasarPath !== REKENING) return data;
  const antrean = await daftarAntrean(await uidSekarang()).catch(() => [] as ItemAntrean[]);
  const tunggu = antrean.filter((x) => x.tipe === 'catatan' && !x.gagal);
  const items = (data as { items?: Baris[] } | null)?.items;
  if (!tunggu.length || !Array.isArray(items)) return data;

  const salinan = async (p: string) => ((await bacaJawaban(p))?.data as { items?: Baris[] } | undefined)?.items ?? [];
  const transaksi = dasarPath === TRANSAKSI ? items : await salinan(`${TRANSAKSI}?limit=2000`);
  const rekening = dasarPath === REKENING ? items : await salinan(REKENING);
  // Kurs perkiraan = transaksi terakhir dengan mata uang yang sama.
  const kurs = (m: string) => {
    if (m === 'IDR') return 1;
    const t = transaksi.find((x) => x.currency === m && angka(x.amount) > 0 && angka(x.amount_idr) > 0);
    return t ? angka(t.amount_idr) / angka(t.amount) : null;
  };

  if (dasarPath === TRANSAKSI) {
    const ada = new Set(items.map((x) => x.id));
    const baru = tunggu
      .filter((x) => !ada.has(x.txId))
      .flatMap((x) => {
        const tag = antrean.find((s) => s.tipe === 'susulan' && s.txId === x.txId && s.json?.tags)?.json?.tags;
        return barisDari(x, rekening, kurs).map((b) =>
          tag ? { ...b, payload_json: JSON.stringify({ tags: tag }) } : b,
        );
      });
    const urut = (x: Baris) => `${String(x.date ?? '').slice(0, 10)}|${String(x.created_at ?? '')}`;
    return { ...data, items: [...baru, ...items].sort((a, b) => (urut(a) < urut(b) ? 1 : urut(a) > urut(b) ? -1 : 0)) };
  }

  const ubah = new Map<unknown, number>();
  const tambah = (id: unknown, n: number) => ubah.set(id, (ubah.get(id) ?? 0) + n);
  const mataUang = (id: unknown) => teks(rekening.find((a) => a.id === id)?.currency) ?? 'IDR';
  for (const x of tunggu) {
    const j = x.json ?? {};
    if (x.jenis === 'cepat') tambah(j.account_id, j.type === 'pemasukan' ? angka(j.amount) : -angka(j.amount));
    else if (x.jenis === 'transfer') {
      tambah(j.from_account_id, -angka(j.amount));
      if (j.to_account_id !== 'Wallet')
        tambah(j.to_account_id, masukTransfer(x, mataUang(j.from_account_id), mataUang(j.to_account_id), kurs) ?? 0);
    } else if (j.type === 'debt' && j.apply_balance && mataUang(j.account_id) === (teks(j.currency) ?? 'IDR'))
      tambah(j.account_id, deltaHutang(j));
  }
  return {
    ...data,
    items: items.map((a) => (ubah.has(a.id) ? { ...a, balance: angka(a.balance) + ubah.get(a.id)! } : a)),
  };
}

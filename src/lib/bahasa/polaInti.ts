import { namaKategori } from './namaBawaan';

// Penerjemah kalimat yang memuat nama/angka. Dipakai klien (pesan galat, daftar notifikasi) dan Worker (push),
// jadi file ini tidak boleh mengimpor React atau memakai alias `@/` untuk nilai (tipe boleh).
//
// `{x}` menangkap bagian yang berubah. Awalan namanya menentukan cara menyalinnya:
//   {waktu…}    "hari ini" / "besok" / "3 hari lagi" → diterjemahkan
//   {kategori…} nama kategori bawaan → diterjemahkan, buatan user tetap
//   {bulan…}    "Desember" · {tgl…} "5 Januari" → diterjemahkan
//   {usaha…}    "2 usaha" → diterjemahkan, nama usaha tetap
//   {dm…}       "28/12" atau "28/12/2026" → ditulis dengan nama bulan
//   {alat…}     "Chrome di Windows" · {jam…} "24 Des 2026, 01.32"
//   {rp…} {n…}  nominal rupiah / angka saja, supaya kalimat bebas tidak ikut cocok
//   lainnya     disalin apa adanya (nama, nominal)
export type Pola = [id: string, en: string, zh: string];

const BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const BULAN_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const waktu = (t: string, i: 0 | 1) => {
  const n = /^(\d+) hari/.exec(t)?.[1];
  if (n) return i ? `${n} 天后` : `in ${n} days`;
  const tetap: Record<string, [string, string]> = {
    'hari ini': ['today', '今天'],
    besok: ['tomorrow', '明天'],
  };
  return tetap[t]?.[i] ?? t;
};
const bulan = (t: string, i: 0 | 1) => {
  const n = BULAN.indexOf(t);
  return n < 0 ? t : i ? `${n + 1}月` : BULAN_EN[n];
};
const tanggalPendek = (hari: string, bln: number, tahun: string | undefined, i: 0 | 1) =>
  i
    ? `${tahun ? `${tahun}年` : ''}${bln}月${Number(hari)}日`
    : `${Number(hari)} ${BULAN_EN[bln - 1].slice(0, 3)}${tahun ? ` ${tahun}` : ''}`;
/** "Chrome di Windows" dari Worker (describeUserAgent). */
export const teksPerangkat = (t: string, i: 0 | 1) =>
  t === 'Perangkat tidak dikenal'
    ? i
      ? '未知设备'
      : 'Unknown device'
    : t.replace(/^(\w+) di (\w+)$/, i ? '$2 上的 $1' : '$1 on $2').replace(/^Browser$/, i ? '浏览器' : 'Browser');
const salin = (nama: string, t: string, i: 0 | 1) => {
  if (nama.startsWith('waktu')) return waktu(t, i);
  if (nama.startsWith('kategori')) return namaKategori(t, i ? 'zh' : 'en');
  if (nama.startsWith('bulan')) return bulan(t, i);
  if (nama.startsWith('tgl')) {
    const [hari, bln] = t.split(' ');
    return i ? `${bulan(bln, i)}${hari}日` : `${hari} ${bulan(bln, i)}`;
  }
  if (nama.startsWith('usaha')) return t.replace(/^(\d+) usaha$/, i ? '$1 家生意' : '$1 businesses');
  if (nama.startsWith('alat')) return teksPerangkat(t, i);
  if (nama.startsWith('dm')) {
    const [hari, bln, tahun] = t.split('/');
    return tanggalPendek(hari, Number(bln), tahun, i);
  }
  if (nama.startsWith('jam'))
    return t.replace(/^(\d+) (\p{L}+)\.? (\d{4})/u, (utuh, hari: string, bln: string, tahun: string) => {
      const n = BULAN.findIndex((x) => x.startsWith(bln) || (bln === 'Agu' && x === 'Agustus'));
      return n < 0 ? utuh : tanggalPendek(hari, n + 1, tahun, i);
    });
  return t;
};
const KHUSUS: [awalan: string, pola: string][] = [
  ['waktu', '(hari ini|besok|\\d+ hari lagi)'],
  ['bulan', `(${BULAN.join('|')})`],
  ['tgl', `(\\d{1,2} (?:${BULAN.join('|')}))`],
  ['dm', '(\\d\\d/\\d\\d(?:/\\d{4})?)'],
  ['rp', '(-?Rp\\s?[\\d.,]+)'],
  ['n', '(\\d+)'],
];
const tangkap = (nama: string) => KHUSUS.find(([awalan]) => nama.startsWith(awalan))?.[1] ?? '(.+?)';

const aman = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Pola disusun sekali, saat pertama kali dipakai. Hasilnya null kalau tidak ada yang cocok. */
export const buatPencocok = (ambil: () => Pola[]) => {
  let siap: { re: RegExp; nama: string[]; hasil: [string, string] }[] | null = null;
  return (teks: string, i: 0 | 1): string | null => {
    siap ??= ambil().map(([id, en, zh]) => {
      const nama: string[] = [];
      const isi = id
        .split(/\{(\w+)\}/)
        .map((bagian, n) => (n % 2 ? (nama.push(bagian), tangkap(bagian)) : aman(bagian)))
        .join('');
      return { re: new RegExp(`^${isi}$`, 's'), nama, hasil: [en, zh] };
    });
    for (const { re, nama, hasil } of siap) {
      const m = re.exec(teks);
      if (m) return hasil[i].replace(/\{(\w+)\}/g, (_, k: string) => salin(k, m[nama.indexOf(k) + 1], i));
    }
    return null;
  };
};

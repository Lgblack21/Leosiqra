// Jam yang bisa digeser: data contoh dicatat lewat API asli seolah-olah pada tanggalnya sendiri.
// Modul ini harus di-import paling awal, sebelum kode Worker membaca Date.
const DateAsli = globalThis.Date;
let geserMs = 0;

globalThis.Date = new Proxy(DateAsli, {
  construct: (_, isi, target) =>
    Reflect.construct(DateAsli, isi.length ? isi : [DateAsli.now() + geserMs], target === globalThis.Date ? DateAsli : target),
  apply: () => new DateAsli(DateAsli.now() + geserMs).toString(),
  get: (d, kunci, r) => (kunci === 'now' ? () => DateAsli.now() + geserMs : Reflect.get(d, kunci, r)),
});

export const waktuAsli = () => DateAsli.now();
/** Setel jam ke waktu tertentu; `null` = kembali ke jam perangkat. */
export const setelJam = (ms: number | null) => {
  geserMs = ms === null ? 0 : ms - DateAsli.now();
};

const WIB = 7 * 3600_000;
export const tanggalWIB = (ms = waktuAsli()) => new DateAsli(ms + WIB).toISOString().slice(0, 10);
export const jamWIB = (ms = waktuAsli()) => {
  const d = new DateAsli(ms + WIB);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
};
export const geserHari = (tgl: string, n: number) => new DateAsli(DateAsli.parse(`${tgl}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
/** Epoch ms untuk `tgl` pada menit ke-`menit` (WIB). */
export const saatWIB = (tgl: string, menit: number) => DateAsli.parse(`${tgl}T00:00:00Z`) - WIB + menit * 60_000;

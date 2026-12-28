/** Teks terjemahan dengan bagian tebal: "Nyalakan **lokasi otomatis** di pengaturan". */
export function Tebal({ teks }: { teks: string }) {
  return teks.split('**').map((s, i) => (i % 2 ? <b key={i}>{s}</b> : s));
}

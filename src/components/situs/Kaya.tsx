import Link from 'next/link';

/**
 * Kalimat terjemahan yang berisi tautan atau penekanan: "Buka [halaman daftar](/auth/register) atau **masuk**".
 * Ditulis utuh di kamus supaya urutan katanya bebas di tiap bahasa.
 */
export function Kaya({
  teks,
  isi,
  tautan = 'font-bold text-brand-blue hover:underline',
  tebal,
  tabBaru,
}: {
  teks: string;
  /** Pengganti {x} yang isinya boleh berisi tanda * atau [ (mis. email yang disamarkan). */
  isi?: Record<string, string>;
  tautan?: string;
  /** Kelas untuk bagian **…**; tanpa ini jadi huruf tebal biasa. */
  tebal?: string;
  tabBaru?: boolean;
}) {
  const pasang = (s: string) => (isi ? s.replace(/\{(\w+)\}/g, (asli, k: string) => isi[k] ?? asli) : s);
  return teks.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((s, i) => {
    if (i % 2 === 0) return pasang(s);
    if (s.startsWith('**')) {
      const kuat = pasang(s.slice(2, -2));
      return tebal ? (
        <span key={i} className={tebal}>
          {kuat}
        </span>
      ) : (
        <b key={i}>{kuat}</b>
      );
    }
    const [, label, href] = /^\[(.+)\]\((.+)\)$/.exec(s) ?? ['', s, '/'];
    return (
      <Link key={i} href={href} target={tabBaru ? '_blank' : undefined} className={tautan}>
        {label}
      </Link>
    );
  });
}

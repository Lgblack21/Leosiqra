import Link from 'next/link';

export function Kaya({
  teks,
  isi,
  tautan = 'font-bold text-brand-blue hover:underline',
  tebal,
  tabBaru,
}: {
  teks: string;
  isi?: Record<string, string>;
  tautan?: string;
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

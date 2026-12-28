import type { Metadata } from 'next';

export const OG_GAMBAR = {
  url: '/images/situs/og-leosiqra.jpg',
  width: 1200,
  height: 630,
  alt: 'Leosiqra di laptop dan HP: ringkasan saldo, pemasukan, dan pengeluaran',
};

export function metaSitus({
  title,
  description,
  path,
  index = true,
}: {
  title: string;
  description: string;
  path: string;
  index?: boolean;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index, follow: true },
    openGraph: { title, description, url: path, siteName: 'Leosiqra', locale: 'id_ID', type: 'website', images: [OG_GAMBAR] },
    twitter: { card: 'summary_large_image', title, description, images: [OG_GAMBAR] },
  };
}

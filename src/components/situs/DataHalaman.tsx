// JSON-LD untuk halaman statis situs (kontak, pasang aplikasi, legal): WebPage/ContactPage
// + BreadcrumbList, dihubungkan ke WebSite beranda (`/#situs` di src/app/page.tsx).
// Server component tanpa state — aman dipakai di layout maupun page.
const URL_SITUS = 'https://www.leosiqra.com';

type Props = {
  path: string; // mis. '/hubungi-kami'
  nama: string; // nama halaman di breadcrumb & schema
  deskripsi: string;
  jenis?: 'WebPage' | 'ContactPage';
};

export function DataHalaman({ path, nama, deskripsi, jenis = 'WebPage' }: Props) {
  const url = `${URL_SITUS}${path}`;
  const data = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': jenis,
        '@id': `${url}#halaman`,
        url,
        name: nama,
        description: deskripsi,
        inLanguage: 'id-ID',
        isPartOf: { '@id': `${URL_SITUS}/#situs` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${URL_SITUS}/` },
          { '@type': 'ListItem', position: 2, name: nama, item: url },
        ],
      },
    ],
  }).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />;
}

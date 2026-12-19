import type { MetadataRoute } from 'next';
import { MEMBER_SEGMENTS } from '@/lib/memberRoutes';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Halaman member (butuh login) + tautan lama /membership/.
      disallow: ['/membership/', '/admin/', ...MEMBER_SEGMENTS.map((s) => `/${s}`)],
    },
    sitemap: 'https://www.leosiqra.com/sitemap.xml',
  };
}

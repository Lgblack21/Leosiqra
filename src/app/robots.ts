import type { MetadataRoute } from 'next';
import { MEMBER_SEGMENTS } from '@/lib/memberRoutes';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Halaman member (butuh login) + tautan lama /membership/.
      // /api/ = endpoint, bukan halaman (mis. /api/auth/google?next=… dari tombol Google);
      // /mcp = server MCP untuk aplikasi AI. Keduanya muncul di Search Console sebagai
      // "noindex"/"4xx" padahal memang bukan konten. /_next/ sengaja TIDAK diblokir:
      // Google butuh CSS/JS/font untuk merender halaman.
      disallow: ['/membership/', '/admin/', '/api/', '/mcp', ...MEMBER_SEGMENTS.map((s) => `/${s}`)],
    },
    sitemap: 'https://www.leosiqra.com/sitemap.xml',
  };
}

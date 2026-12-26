import { BRAND } from '@/lib/brand';
import type { MetadataRoute } from 'next';

/** Everything public is indexable; the signed-in app and the API are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/home', '/subjects', '/exams', '/library', '/videos', '/me', '/settings', '/admin'],
      },
    ],
    sitemap: `${BRAND.siteUrl}/sitemap.xml`,
    host: BRAND.siteUrl,
  };
}

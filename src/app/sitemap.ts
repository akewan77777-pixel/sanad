import { BRAND } from '@/lib/brand';
import type { MetadataRoute } from 'next';

/** The public surface is the login screen; the rest needs an account. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BRAND.siteUrl}/`, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
  ];
}

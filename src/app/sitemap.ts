import type { MetadataRoute } from 'next';

/** The public surface is the login screen; the rest needs an account. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://kewex.vercel.app/', lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
  ];
}

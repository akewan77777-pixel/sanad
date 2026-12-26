/**
 * Which product this build is.
 *
 * One deployment serves one brand, chosen by APP_BRAND at build time. Every
 * user-visible name, the manifest, the service-worker caches and the lockup read
 * from here, so a KEWEX build can never show a student the word سند and a سند
 * build never calls itself KEWEX. The default is سند because that is what the
 * code was written as; KEWEX sets APP_BRAND=kewex.
 */

export type BrandId = 'sanad' | 'kewex';

type Brand = {
  id: BrandId;
  /** The name alone: the lockup, the tab title, the manifest short name. */
  name: string;
  /** The name with its descriptor, for the full title and the manifest. */
  fullName: string;
  descriptor: string;
  description: string;
  /** Cache prefixes, so two brands on one origin never share a cache. */
  cachePrefix: string;
  /** The public origin this brand is served from: links in email and share cards. */
  siteUrl: string;
  /** The icon used in email. Null when the brand has no host of its own yet - the
   *  template then sends no image rather than borrowing the other brand's asset. */
  logoUrl: string | null;
  themeColor: string;
  background: string;
  /** The brand's accent, as the bare HSL triplet the stylesheet's tokens use.
   *  Set on <html> so a route that forgets its palette wrapper is still right. */
  accentHsl: string;
  accentForegroundHsl: string;
};

const BRANDS: Record<BrandId, Brand> = {
  sanad: {
    id: 'sanad',
    name: 'سند',
    fullName: 'سند · منصة أكاديمية',
    descriptor: 'منصة أكاديمية',
    description: 'منصة أكاديمية: محاضرات، ملخصات، واختبارات.',
    cachePrefix: 'sanad',
    siteUrl: 'https://sanad-acad.vercel.app',
    logoUrl: null,
    themeColor: '#08080D',
    background: '#08080D',
    accentHsl: '223 58% 48%',
    accentForegroundHsl: '220 40% 96%',
  },
  kewex: {
    id: 'kewex',
    name: 'KEWEX',
    fullName: 'KEWEX · منصة أكاديمية',
    descriptor: 'منصة أكاديمية',
    description: 'منصة أكاديمية: محاضرات، ملخصات، واختبارات.',
    cachePrefix: 'kewex',
    siteUrl: 'https://kewex.vercel.app',
    logoUrl: 'https://kewex.vercel.app/icons/icon-192-v7.png',
    themeColor: '#08080D',
    background: '#08080D',
    accentHsl: '222 88% 57%',
    accentForegroundHsl: '0 0% 100%',
  },
};

function pick(): BrandId {
  // The client bundle only ever receives NEXT_PUBLIC_* variables, so a brand read
  // inside a client component would otherwise fall back to سند in a KEWEX build.
  // Both are set to the same value at deploy time; either one decides the build.
  const raw = (process.env.NEXT_PUBLIC_APP_BRAND || process.env.APP_BRAND || '').trim().toLowerCase();
  return raw === 'kewex' ? 'kewex' : 'sanad';
}

const chosen = BRANDS[pick()];

/** BRAND_SITE_URL / BRAND_LOGO_URL override the defaults at deploy time, so a
 *  deployment can send its own links without a code change. */
export const BRAND: Brand = {
  ...chosen,
  siteUrl: process.env.BRAND_SITE_URL?.trim() || chosen.siteUrl,
  logoUrl: process.env.BRAND_LOGO_URL?.trim() || chosen.logoUrl,
};

/** The host alone, for copy that names where to go. */
export const brandHost = BRAND.siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
export const brandName = BRAND.name;
export const brandFullName = BRAND.fullName;

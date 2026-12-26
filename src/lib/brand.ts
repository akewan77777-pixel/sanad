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
  themeColor: string;
  background: string;
};

const BRANDS: Record<BrandId, Brand> = {
  sanad: {
    id: 'sanad',
    name: 'سند',
    fullName: 'سند · منصة أكاديمية',
    descriptor: 'منصة أكاديمية',
    description: 'منصة أكاديمية: محاضرات، ملخصات، واختبارات.',
    cachePrefix: 'sanad',
    themeColor: '#08080D',
    background: '#08080D',
  },
  kewex: {
    id: 'kewex',
    name: 'KEWEX',
    fullName: 'KEWEX · منصة أكاديمية',
    descriptor: 'منصة أكاديمية',
    description: 'منصة أكاديمية: محاضرات، ملخصات، واختبارات.',
    cachePrefix: 'kewex',
    themeColor: '#08080D',
    background: '#08080D',
  },
};

function pick(): BrandId {
  const raw = (process.env.APP_BRAND || '').trim().toLowerCase();
  return raw === 'kewex' ? 'kewex' : 'sanad';
}

export const BRAND: Brand = BRANDS[pick()];
export const brandName = BRAND.name;
export const brandFullName = BRAND.fullName;

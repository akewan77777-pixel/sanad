import { BRAND } from '../../lib/brand';

/** The manifest follows the build's brand, so an installed KEWEX never says سند. */
export function GET() {
  return Response.json(
    {
      name: BRAND.fullName,
      short_name: BRAND.name,
      description: BRAND.description,
      start_url: '/home',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: BRAND.background,
      theme_color: BRAND.themeColor,
      lang: 'ar',
      dir: 'rtl',
      icons: [
        { src: '/icons/icon-192-v7.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512-v7.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512-v7.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    { headers: { 'content-type': 'application/manifest+json', 'cache-control': 'public, max-age=0, must-revalidate' } },
  );
}

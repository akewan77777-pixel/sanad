import { withSentryConfig } from '@sentry/nextjs';

/** @type {import('next').NextConfig} */

const csp = [
  "default-src 'self'",
  "img-src 'self' data: blob: https://i.ytimg.com https://*.ytimg.com",
  "media-src 'self' blob: https://*.googlevideo.com",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.youtube.com https://s.ytimg.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "connect-src 'self' https://www.youtube.com https://*.ingest.de.sentry.io https://*.ingest.sentry.io",
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, max-age=0' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      { source: '/:path*', headers: securityHeaders },
    ];
  },
  serverExternalPackages: ['pdfjs-dist'],
  outputFileTracingIncludes: {
    '/api/ai/lecture': ['./node_modules/pdfjs-dist/**/*'],
  },
  experimental: {
    // الأيقونات والحركة بيتستورد منهم حاجة صغيرة: من غير ده الحزمة كلها بتتحمّل
    optimizePackageImports: ['@phosphor-icons/react', 'framer-motion', 'date-fns'],
    serverActions: { bodySizeLimit: '9mb' },
    // keep visited pages in the client router cache so going back is instant
    staleTimes: { dynamic: 300, static: 300 },
  },
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  webpack: (config) => {
    config.resolve.alias = { ...(config.resolve.alias || {}), canvas: false };
    return config;
  },
};

// Sentry: error monitoring only. Source-map upload stays off so the build needs no auth token.
const config = withSentryConfig(nextConfig, {
  org: 'k1-dt',
  project: 'kewex',
  silent: true,
  sourcemaps: { disable: true },
  disableLogger: true,
  widenClientFileUpload: false,
});

export default config;

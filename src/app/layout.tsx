import type { Metadata, Viewport } from 'next';
import './sanad-tokens.css';
import './globals.css';
import './christmas.css';
import { Aurora } from '../components/aurora';
import { BrowserGuard } from '../components/browser-guard';
import { RevealGuard } from '../components/reveal-guard';
import { ThemeProvider } from '../components/theme';
import { MotionProvider } from '../components/motion-provider';
import { InstallModal } from '../components/install-modal';
import { BRAND } from '../lib/brand';
import { THEME_INIT } from '../lib/theme-init';
import { HydrationSignal } from '../components/hydration-signal';
import { christmasSeason } from '../lib/season';

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.siteUrl),
  alternates: { canonical: '/' },
  title: { default: BRAND.fullName, template: `%s · ${BRAND.name}` },
  openGraph: {
    type: 'website',
    siteName: BRAND.name,
    locale: 'ar_EG',
    url: `${BRAND.siteUrl}/`,
    title: BRAND.fullName,
    description: 'منصة أكاديمية: محاضرات، ملخصات، واختبارات.',
    images: [{ url: '/icons/icon-512-v7.png?v=7', width: 512, height: 512, alt: BRAND.name }],
  },
  twitter: {
    card: 'summary',
    title: BRAND.fullName,
    description: 'منصة أكاديمية: محاضرات، ملخصات، واختبارات.',
    images: ['/icons/icon-512-v7.png?v=7'],
  },
  description: 'منصة أكاديمية: محاضرات، ملخصات، واختبارات.',
  manifest: '/manifest.webmanifest',
  applicationName: BRAND.name,
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: 'black-translucent' },
  icons: { icon: [{ url: '/icons/favicon-v7.png?v=7', sizes: '32x32', type: 'image/png' }, { url: '/icons/icon-192-v7.png?v=7', sizes: '192x192', type: 'image/png' }, { url: '/icons/icon-512-v7.png?v=7', sizes: '512x512', type: 'image/png' }], apple: '/icons/apple-touch-icon-v7.png?v=7', shortcut: '/icons/favicon-v7.png?v=7' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#08080D' },
    { media: '(prefers-color-scheme: light)', color: '#FAF7F0' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const xmas = christmasSeason().active;
  // applied before the first paint so a returning visitor never sees the normal theme flash
  const seasonInit = xmas
    ? ";try{if(localStorage.getItem('kewex:xmas')==='1'){document.documentElement.setAttribute('data-xmas','1');}}catch(e){}"
    : ";try{localStorage.removeItem('kewex:xmas');document.documentElement.removeAttribute('data-xmas');}catch(e){}";
  return (
    <html
      lang="ar"
      dir="rtl"
      className="dark"
      suppressHydrationWarning
      style={{ '--accent': BRAND.accentHsl, '--accent-foreground': BRAND.accentForegroundHsl } as React.CSSProperties}
    >
      <head>
        <script src="/particle-word.js" defer data-kx-particle="1" />
        {/* مراقبة أخطاء المتصفح: سكربت سطر واحد، مفيش مكتبة */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "addEventListener('error',function(e){try{navigator.sendBeacon('/api/errors',JSON.stringify({m:String(e.message||e.error).slice(0,300),p:location.pathname,u:navigator.userAgent.slice(0,160)}))}catch(_){}});addEventListener('unhandledrejection',function(e){try{navigator.sendBeacon('/api/errors',JSON.stringify({m:String(e.reason).slice(0,300),p:location.pathname,u:navigator.userAgent.slice(0,160)}))}catch(_){}});(function(){var K='kx:recover',BUSY=K+':n';function recover(why){try{var last=+(sessionStorage.getItem(K)||0);if(Date.now()-last<60000)return;var n=+(sessionStorage.getItem(BUSY)||0);if(n>=2)return;sessionStorage.setItem(K,String(Date.now()));sessionStorage.setItem(BUSY,String(n+1));}catch(_){return}try{navigator.sendBeacon('/api/errors',JSON.stringify({m:'RECOVERY '+why,p:location.pathname,u:navigator.userAgent.slice(0,160)}))}catch(_){}var done=function(){location.reload()};try{if('caches' in window){caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}).then(function(){try{navigator.serviceWorker.getRegistrations().then(function(rs){Promise.all(rs.map(function(r){return r.unregister()})).then(done,done)},done)}catch(_){done()}},done)}else if(navigator.serviceWorker){navigator.serviceWorker.getRegistrations().then(function(rs){Promise.all(rs.map(function(r){return r.unregister()})).then(done,done)},done)}else done()}catch(_){done()}}function bad(m){m=String(m||'');return /Minified React error #(418|419|423|425|426)|ChunkLoadError|Loading chunk|dynamically imported module|Importing a module script failed|Failed to fetch/i.test(m)}addEventListener('error',function(e){var m=(e&&(e.message||(e.error&&e.error.message)))||'';if(bad(m))recover(m.slice(0,80))},true);addEventListener('unhandledrejection',function(e){var r=e&&e.reason;var m=(r&&(r.message||r))||'';if(bad(m))recover(String(m).slice(0,80))});})();",
          }}
        />

        <link rel="apple-touch-icon" href="/icons/apple-touch-icon-v7.png?v=7" />
        {/* the app face loads first: it paints the greeting above the fold */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT + seasonInit }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: BRAND.name,
              alternateName: BRAND.fullName,
              url: `${BRAND.siteUrl}/`,
              inLanguage: 'ar',
              description: 'منصة أكاديمية: محاضرات، ملخصات، واختبارات.',
              publisher: {
                '@type': 'EducationalOrganization',
                name: BRAND.name,
                url: `${BRAND.siteUrl}/`,
                logo: `${BRAND.siteUrl}/icons/icon-512-v7.png?v=7`,
              },
            }),
          }}
        />
      </head>
      <body className="min-h-[100svh] bg-obsidian font-sans antialiased">
        <a href="#main" className="skip-link">تخطَّ إلى المحتوى</a>
        <Aurora />
        <div className="sand-glow" aria-hidden="true" />
        <BrowserGuard />
        <RevealGuard />
        <HydrationSignal />
        <ThemeProvider>
          <MotionProvider>
            <div className="relative z-10" id="main">{children}</div>
            <InstallModal />
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

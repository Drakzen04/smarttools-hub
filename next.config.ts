import type {NextConfig} from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/**
 * Security headers. The CSP is intentionally strict; Google domains are only
 * whitelisted when analytics/ads are explicitly enabled via environment
 * variables. See docs/security.md for the rationale and upgrade path
 * (nonce-based CSP) once full AdSense integration is approved.
 */
const adsEnabled = process.env.ADSENSE_ENABLED === 'true';
const analyticsEnabled = Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);

const googleScriptSources = adsEnabled
  ? ['https://pagead2.googlesyndication.com', 'https://*.googleadservices.com', 'https://tpc.googlesyndication.com']
  : [];
const analyticsScriptSources = analyticsEnabled
  ? ['https://www.googletagmanager.com']
  : [];
const googleConnectSources = analyticsEnabled
  ? ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://www.googletagmanager.com']
  : [];
const adsFrameSources = adsEnabled ? ['https://googleads.g.doubleclick.net', 'https://tpc.googlesyndication.com'] : [];
const adsImgSources = adsEnabled ? ['https://pagead2.googlesyndication.com', 'https://googleads.g.doubleclick.net'] : [];

const csp = [
  "default-src 'self'",
  // Next.js injects inline bootstrap scripts for hydration; a nonce-based CSP
  // would force dynamic rendering for every page, which conflicts with the
  // static generation strategy required for SEO. Documented upgrade path in
  // docs/security.md.
  "script-src 'self' 'unsafe-inline'" + [...googleScriptSources, ...analyticsScriptSources].map((s) => ` ${s}`).join(''),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:" + adsImgSources.map((s) => ` ${s}`).join(''),
  "font-src 'self' data:",
  `connect-src 'self' blob: data:${googleConnectSources.map((s) => ` ${s}`).join('')}`,
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "media-src 'self' blob:",
  "object-src 'none'",
  "frame-src 'self'" + adsFrameSources.map((s) => ` ${s}`).join(''),
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "manifest-src 'self'",
  "upgrade-insecure-requests"
].join('; ');

const securityHeaders = [
  {key: 'Content-Security-Policy', value: csp},
  {key: 'X-Content-Type-Options', value: 'nosniff'},
  {key: 'X-Frame-Options', value: 'SAMEORIGIN'},
  {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
  {key: 'X-DNS-Prefetch-Control', value: 'on'},
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()'
  },
  {key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload'}
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  /**
   * Tailwind CSS v4 integration (v1.1 audit fix — critical).
   * The @tailwindcss/turbopack loader must be registered here for
   * Turbopack (dev AND build) to expand @apply / @theme and generate
   * utility classes. Without it, the compiled CSS ships raw @apply
   * rules and the production site renders unstyled — a defect present
   * in v1.0 that no HTML-based check caught.
   * https://nextjs.org/docs/app/getting-started/css#tailwind-css
   */
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack']
      }
    }
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders
      }
    ];
  }
};

export default withNextIntl(nextConfig);

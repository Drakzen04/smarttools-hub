/**
 * Global site configuration.
 * The product name is a variable so it can be changed later without
 * touching component code (see cahier des charges §2).
 */

/**
 * Site URL resolution:
 *  - production: MUST come from NEXT_PUBLIC_SITE_URL. The build fails
 *    early (scripts/verify-config.mjs) when it is missing or still a
 *    localhost/placeholder value, so a production build can never ship
 *    with wrong canonical URLs or sitemap.
 *  - development / tests: falls back to the local dev server.
 */
const rawUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '');
const isProduction = process.env.NODE_ENV === 'production';

export const siteConfig = {
  /** Public product name (displayed in the UI). */
  name: 'SmartTools Hub',
  /** Short tagline key resolved through i18n. */
  version: '1.1.0',
  /**
   * Contact email shown on the contact page; override with env var.
   * The build guard refuses placeholder values in production.
   */
  contactEmail: (process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '').trim() || 'contact@REPLACE-WITH-REAL-EMAIL',
  /**
   * Absolute site URL (no trailing slash) used for canonical URLs,
   * hreflang alternates and the sitemap.
   */
  url: rawUrl !== '' ? rawUrl : isProduction ? 'https://REPLACE-WITH-REAL-DOMAIN' : 'http://localhost:3000',
  /** Organization Twitter handle, used for twitter:card meta. */
  twitter: '@smarttoolshub',
  locales: ['en', 'fr'] as const,
  defaultLocale: 'en' as const
} as const;

export type SiteLocale = (typeof siteConfig.locales)[number];

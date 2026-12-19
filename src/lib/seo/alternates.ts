import type {Metadata} from 'next';
import {getPathname} from '@/i18n/routing';
import {siteConfig} from '@/config/site';
import type {Locale} from '@/i18n/routing';

/**
 * Builds canonical + hreflang alternates for a page.
 *
 * Each page exists as one URL per locale (translated slugs included):
 *  - the CANONICAL is the URL of the page in ITS OWN locale (a French
 *    page must never point to its English version as canonical);
 *  - the hreflang entries link the translations together, plus
 *    x-default pointing to the default locale (English).
 *
 * `locale` is the locale of the page being rendered (validated against
 * the configured locales; unknown values fall back to the default).
 */
export function alternatesFor(href: string, locale: string): Metadata['alternates'] {
  const pageLocale = toLocale(locale);
  const languageUrls: Record<string, string> = {};
  for (const altLocale of siteConfig.locales) {
    languageUrls[altLocale] = absoluteUrl(href, altLocale);
  }
  languageUrls['x-default'] = absoluteUrl(href, siteConfig.defaultLocale);
  return {
    canonical: absoluteUrl(href, pageLocale),
    languages: languageUrls
  };
}

/** Narrows a runtime locale string to a configured locale. */
export function toLocale(locale: string): Locale {
  return siteConfig.locales.includes(locale as Locale) ? (locale as Locale) : siteConfig.defaultLocale;
}

/** Absolute URL for a neutral path in a locale (accepts a runtime string). */
export function absoluteUrl(href: string, locale: string): string {
  const path = getPathname({locale: toLocale(locale), href: href as never});
  return `${siteConfig.url}${path}`;
}

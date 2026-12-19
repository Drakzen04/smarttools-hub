import {defineRouting} from 'next-intl/routing';
import {createNavigation} from 'next-intl/navigation';
import {tools, toolCategories, categorySlugs} from '@/config/tools';

/**
 * Per-locale public paths.
 * Keys are the neutral (English) internal paths; values give the concrete
 * path per locale. This lets next-intl Link/getPathname translate any
 * URL automatically (e.g. `/word-counter` → `/fr/compteur-de-mots`).
 */
const legalPaths = {
  '/about': {en: '/about', fr: '/a-propos'},
  '/contact': {en: '/contact', fr: '/contact'},
  '/privacy-policy': {en: '/privacy-policy', fr: '/politique-de-confidentialite'},
  '/terms': {en: '/terms', fr: '/conditions-utilisation'},
  '/cookie-policy': {en: '/cookie-policy', fr: '/politique-de-cookies'},
  '/disclaimer': {en: '/disclaimer', fr: '/avertissement'}
} as const;

const categoryPaths = Object.fromEntries(
  toolCategories.map((category) => [
    `/tools/${categorySlugs[category].en}`,
    {
      en: `/tools/${categorySlugs[category].en}`,
      fr: `/outils/${categorySlugs[category].fr}`
    }
  ])
) as Record<string, {en: string; fr: string}>;

const toolPaths = Object.fromEntries(
  tools.map((tool) => [`/${tool.slug.en}`, {en: `/${tool.slug.en}`, fr: `/${tool.slug.fr}`}])
) as Record<string, {en: string; fr: string}>;

export const routing = defineRouting({
  locales: ['en', 'fr'],
  defaultLocale: 'en',
  /** English is the primary default locale (cahier des charges §15). */
  localePrefix: 'always',
  pathnames: {
    '/': '/',
    '/tools': {en: '/tools', fr: '/outils'},
    ...categoryPaths,
    ...toolPaths,
    ...legalPaths
  }
});

export type Locale = (typeof routing.locales)[number];

/** Typed Link / useRouter / usePathname / redirect helpers. */
export const {Link, redirect, usePathname, useRouter, getPathname} =
  createNavigation(routing);

/** All neutral pathnames that exist as pages (used by the sitemap). */
export const staticPathnames = {
  home: '/',
  catalog: '/tools',
  categories: toolCategories.map((c) => `/tools/${categorySlugs[c].en}`),
  tools: tools.map((t) => `/${t.slug.en}`),
  legal: Object.keys(legalPaths)
} as const;

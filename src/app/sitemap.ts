import type {MetadataRoute} from 'next';
import {siteConfig} from '@/config/site';
import {getPathname} from '@/i18n/routing';
import {tools, toolCategories, categorySlugs} from '@/config/tools';

/**
 * Dynamic XML sitemap: every page in every locale, with hreflang
 * alternates so search engines discover the localized URLs.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const neutralPaths: string[] = [
    '/',
    '/tools',
    ...toolCategories.map((c) => `/tools/${categorySlugs[c].en}`),
    ...tools.map((t) => `/${t.slug.en}`),
    '/about',
    '/contact',
    '/privacy-policy',
    '/terms',
    '/cookie-policy',
    '/disclaimer'
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const path of neutralPaths) {
    for (const locale of siteConfig.locales) {
      const url = `${siteConfig.url}${getPathname({locale, href: path as never})}`;
      // Alternates: the same page in every locale + x-default.
      const languages: Record<string, string> = {};
      for (const altLocale of siteConfig.locales) {
        languages[altLocale] = `${siteConfig.url}${getPathname({locale: altLocale, href: path as never})}`;
      }
      languages['x-default'] = `${siteConfig.url}${getPathname({locale: siteConfig.defaultLocale, href: path as never})}`;

      entries.push({
        url,
        lastModified: new Date(),
        changeFrequency: path === '/' ? 'weekly' : 'monthly',
        priority: path === '/' ? 1 : path.startsWith('/tools') || !path.includes('/') ? 0.8 : 0.6,
        alternates: {languages}
      });
    }
  }

  return entries;
}

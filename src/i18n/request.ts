import {getRequestConfig} from 'next-intl/server';
import {hasLocale} from 'next-intl';
import {routing} from './routing';

/**
 * Loads the merged message catalog for a locale.
 * Files live in src/i18n/messages/<locale>/ and are grouped by domain
 * (common UI, home, catalog, legal pages, and one file per tool category)
 * to keep files small and reviewable.
 */
async function loadMessages(locale: string): Promise<Record<string, unknown>> {
  const files = await Promise.all([
    import(`./messages/${locale}/common.json`),
    import(`./messages/${locale}/home.json`),
    import(`./messages/${locale}/catalog.json`),
    import(`./messages/${locale}/legal.json`),
    import(`./messages/${locale}/tools-text.json`),
    import(`./messages/${locale}/tools-pdf.json`),
    import(`./messages/${locale}/tools-images.json`),
    import(`./messages/${locale}/tools-study.json`),
    import(`./messages/${locale}/tools-productivity.json`)
  ]);
  return Object.assign({}, ...files.map((m) => m.default)) as Record<string, unknown>;
}

export default getRequestConfig(async ({requestLocale}) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    messages: await loadMessages(locale)
  };
});

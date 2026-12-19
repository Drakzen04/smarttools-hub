'use client';

import {useLocale, useTranslations} from 'next-intl';
import {usePathname, Link} from '@/i18n/routing';
import {Languages} from 'lucide-react';

/**
 * Language switcher: swaps the current page to its equivalent in the
 * other language (tool slugs are translated, e.g. /en/word-counter ↔
 * /fr/compteur-de-mots), then reports the change for analytics.
 */
export function LanguageSwitcher() {
  const t = useTranslations('language');
  const locale = useLocale();
  const pathname = usePathname();

  const other = locale === 'en' ? 'fr' : 'en';

  return (
    <Link
      href={pathname}
      locale={other}
      aria-label={`${t('switch')}: ${t(other)}`}
      title={t(other)}
      onClick={() => {
        // Analytics event — the interface language only, never page content.
        import('@/lib/analytics/analytics').then(({trackEvent}) =>
          trackEvent('language_change', {locale: other})
        );
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-card px-2.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover"
    >
      <Languages aria-hidden className="size-4" />
      <span>{t(other)}</span>
    </Link>
  );
}

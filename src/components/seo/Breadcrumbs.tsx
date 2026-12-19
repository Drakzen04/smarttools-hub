import {Link} from '@/i18n/routing';
import {useTranslations} from 'next-intl';
import {categorySlugs, type ToolCategory} from '@/config/tools';
import {ChevronRight, Home} from 'lucide-react';

/**
 * Breadcrumbs (cahier des charges §8.1) shown on category and tool
 * pages. A matching BreadcrumbList structured data is emitted by the
 * tool pages next to this component.
 */
export function Breadcrumbs({toolName, category}: {toolName?: string; category?: ToolCategory}) {
  const t = useTranslations('toolPage');
  const tCategories = useTranslations('categories');

  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <li className="flex items-center gap-1.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:text-primary-600"
          >
            <Home aria-hidden className="size-3.5" />
            <span className="sr-only sm:not-sr-only">{t('breadcrumbTools')}</span>
          </Link>
        </li>
        <li aria-hidden>
          <ChevronRight className="size-3.5" />
        </li>
        <li>
          <Link
            href="/tools"
            className="rounded px-1 py-0.5 transition-colors hover:text-primary-600"
          >
            {t('breadcrumbTools')}
          </Link>
        </li>
        {category && (
          <>
            <li aria-hidden>
              <ChevronRight className="size-3.5" />
            </li>
            <li>
              <Link
                href={`/tools/${categorySlugs[category].en}` as never}
                className="rounded px-1 py-0.5 transition-colors hover:text-primary-600"
              >
                {tCategories(category)}
              </Link>
            </li>
          </>
        )}
        {toolName && (
          <>
            <li aria-hidden>
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current="page" className="px-1 py-0.5 font-medium text-foreground">
              {toolName}
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}

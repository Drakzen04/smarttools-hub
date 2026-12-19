import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/routing';
import {getToolById, type ToolId} from '@/config/tools';
import {FavoriteButton} from './FavoriteButton';
import {ArrowRight} from 'lucide-react';

/**
 * Discreet, genuinely complementary tool suggestions (cahier des
 * charges §7). Never blocking, never required to access results.
 */
export function RelatedTools({related}: {related: ToolId[]}) {
  const t = useTranslations('toolPage');
  const tNames = useTranslations('toolNames');

  return (
    <section aria-labelledby="related-tools" className="mt-14">
      <h2 id="related-tools" className="text-xl font-bold tracking-tight">
        {t('relatedTitle')}
      </h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {related.map((id) => {
          const tool = getToolById(id);
          const Icon = tool.icon;
          return (
            <Link
              key={id}
              href={`/${tool.slug.en}` as never}
              className="group card flex items-center gap-3.5 p-4 transition-shadow hover:shadow-[var(--shadow-lift)]"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-100 text-primary-600 transition-colors group-hover:bg-primary-600 group-hover:text-white dark:bg-primary-900/50 dark:text-primary-400">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{tNames(id)}</span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
                  <ArrowRight aria-hidden className="size-3" />
                </span>
              </span>
              <FavoriteButton toolId={id} />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

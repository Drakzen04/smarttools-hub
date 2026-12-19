import {Link} from '@/i18n/routing';
import {useTranslations} from 'next-intl';
import type {ToolDefinition} from '@/config/tools';
import {FavoriteButton} from './FavoriteButton';
import {cn} from '@/lib/utils';

/** Tool card used on the home page, catalog and category pages. */
export function ToolCard({
  tool,
  featured = false,
  className
}: {
  tool: ToolDefinition;
  featured?: boolean;
  className?: string;
}) {
  const tNames = useTranslations('toolNames');
  const tCategories = useTranslations('categories');
  const Icon = tool.icon;

  return (
    <div className={cn('group card relative flex gap-4 p-4 transition-shadow hover:shadow-[var(--shadow-lift)] sm:p-5', className)}>
      <span
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-lg transition-colors',
          featured
            ? 'bg-primary-600 text-white'
            : 'bg-primary-100 text-primary-600 group-hover:bg-primary-600 group-hover:text-white dark:bg-primary-900/50 dark:text-primary-400'
        )}
      >
        <Icon aria-hidden className="size-5.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <h3 className="truncate font-semibold leading-tight">
            <Link href={`/${tool.slug.en}` as never} className="transition-colors hover:text-primary-600 dark:hover:text-primary-400">
              {tNames(tool.id)}
            </Link>
          </h3>
        </div>
        <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-muted">
          {tCategories(tool.category)}
        </p>
      </div>
      <div className="absolute end-3 top-3">
        <FavoriteButton toolId={tool.id} />
      </div>
    </div>
  );
}

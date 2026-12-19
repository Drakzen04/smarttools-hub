'use client';

import {useEffect, useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {tools, toolCategories} from '@/config/tools';
import {ToolCard} from './ToolCard';
import {readFavorites, readRecent} from './FavoriteButton';
import {Star, History} from 'lucide-react';
import {cn} from '@/lib/utils';

/**
 * Interactive catalog: live filtering by keyword and category, plus the
 * visitor's favorites and recently used tools (stored locally).
 */
export function ToolsCatalog() {
  const t = useTranslations('catalog');
  const tNames = useTranslations('toolNames');
  const tCategories = useTranslations('categories');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | (typeof toolCategories)[number]>('all');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);

  // Local preferences load after hydration (localStorage is client-only).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time localStorage sync, hydration-safe
    setFavorites(readFavorites());
    setRecent(readRecent());
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((tool) => {
      if (category !== 'all' && tool.category !== category) return false;
      if (!q) return true;
      const text = `${tool.slug.en} ${tool.slug.fr} ${tNames(tool.id)} ${tCategories(tool.category)}`.toLowerCase();
      return text.includes(q);
    });
  }, [query, category, tNames, tCategories]);

  const favoriteTools = favorites
    .map((id) => tools.find((tool) => tool.id === id))
    .filter((tool): tool is (typeof tools)[number] => Boolean(tool));
  const recentTools = recent
    .filter((id) => !favorites.includes(id))
    .map((id) => tools.find((tool) => tool.id === id))
    .filter((tool): tool is (typeof tools)[number] => Boolean(tool));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('title')}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t('subtitle')}</p>
      </header>

      {/* Favorites + recent */}
      {(favoriteTools.length > 0 || recentTools.length > 0) && (
        <div className="mt-8 space-y-5">
          {favoriteTools.length > 0 && (
            <section aria-labelledby="favorites-heading">
              <h2 id="favorites-heading" className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted">
                <Star aria-hidden className="size-4 text-amber-500" />
                {t('favoritesSection')}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {favoriteTools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} />
                ))}
              </div>
            </section>
          )}
          {recentTools.length > 0 && (
            <section aria-labelledby="recent-heading">
              <h2 id="recent-heading" className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted">
                <History aria-hidden className="size-4" />
                {t('recentSection')}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {recentTools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchPlaceholder')}
          className="field lg:max-w-sm"
        />
        <div role="group" aria-label={t('filterAll')} className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory('all')}
            aria-pressed={category === 'all'}
            className={cn(
              'cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
              category === 'all'
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-border-subtle bg-card text-muted hover:bg-surface-hover hover:text-foreground'
            )}
          >
            {t('filterAll')}
          </button>
          {toolCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
              className={cn(
                'cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                category === cat
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-border-subtle bg-card text-muted hover:bg-surface-hover hover:text-foreground'
              )}
            >
              {tCategories(cat)}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted lg:ms-auto" aria-live="polite">
          {t('resultsCount', {count: filtered.length})}
        </p>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <p className="mt-16 text-center text-muted">{t('noResults', {query})}</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}

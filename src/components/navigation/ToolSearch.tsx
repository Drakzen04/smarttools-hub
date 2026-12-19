'use client';

import {useMemo, useRef, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {useRouter} from '@/i18n/routing';
import {tools} from '@/config/tools';
import {cn} from '@/lib/utils';

/**
 * Client-side tool search. Indexes the localized tool names, slugs and
 * category labels; navigation goes through the localized tool routes.
 */
export function ToolSearch({
  autoFocus = false,
  placeholder,
  size = 'md',
  className,
  onNavigate
}: {
  autoFocus?: boolean;
  placeholder?: string;
  size?: 'md' | 'lg';
  className?: string;
  onNavigate?: () => void;
}) {
  const tNav = useTranslations('nav');
  const tNames = useTranslations('toolNames');
  const tCategories = useTranslations('categories');
  const locale = useLocale() as 'en' | 'fr';
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const index = useMemo(
    () =>
      tools.map((tool) => ({
        tool,
        text: `${tool.slug[locale]} ${tNames(tool.id)} ${tCategories(tool.category)}`.toLowerCase()
      })),
    [locale, tNames, tCategories]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return index.filter(({text}) => text.includes(q)).slice(0, 8);
  }, [query, index]);

  function go(slug: string) {
    router.push(`/${slug}` as never);
    setQuery('');
    setActiveIndex(-1);
    onNavigate?.();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' && results.length > 0) {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp' && results.length > 0) {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      const pick = activeIndex >= 0 ? results[activeIndex] : results[0];
      if (pick) {
        e.preventDefault();
        go(pick.tool.slug[locale]);
      }
    } else if (e.key === 'Escape') {
      setQuery('');
    }
  }

  const open = focused && query.trim() !== '';

  return (
    <div className={cn('relative w-full', className)}>
      <div className="relative">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 start-0 grid place-items-center ps-3.5 text-muted"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={size === 'lg' ? 'size-5' : 'size-4'}
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </span>
        <input
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls="tool-search-results"
          aria-autocomplete="list"
          aria-label={tNav('searchLabel')}
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
          }}
          onFocus={() => {
            if (blurTimer.current) clearTimeout(blurTimer.current);
            setFocused(true);
          }}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setFocused(false), 120);
          }}
          onKeyDown={onKeyDown}
          placeholder={placeholder ?? tNav('search')}
          className={cn(
            'w-full rounded-xl border border-input bg-card text-foreground shadow-[var(--shadow-soft)] placeholder:text-muted-foreground focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30',
            size === 'lg' ? 'py-4 ps-12 pe-4 text-base' : 'py-2.5 ps-10 pe-4 text-sm'
          )}
        />
      </div>

      {open && (
        <ul
          id="tool-search-results"
          role="listbox"
          className="card absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-80 overflow-auto p-1.5"
        >
          {results.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-muted">{tNav('noResults')}</li>
          ) : (
            results.map(({tool}, i) => {
              const Icon = tool.icon;
              return (
                <li key={tool.id} role="option" aria-selected={i === activeIndex}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => go(tool.slug[locale])}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition-colors',
                      i === activeIndex
                        ? 'bg-primary-50 dark:bg-slate-700/60'
                        : 'hover:bg-surface-hover'
                    )}
                  >
                    <Icon aria-hidden className="size-4 shrink-0 text-primary-600" />
                    <span className="font-medium">{tNames(tool.id)}</span>
                    <span className="ms-auto shrink-0 text-xs text-muted">
                      {tCategories(tool.category)}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}

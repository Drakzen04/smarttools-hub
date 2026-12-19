'use client';

import {useTheme} from 'next-themes';
import {useTranslations} from 'next-intl';
import {useEffect, useState} from 'react';
import {Moon, Sun, Monitor} from 'lucide-react';

/**
 * Light / Dark / System theme switcher. The choice is memorized locally
 * by next-themes (localStorage), as required by the cahier des charges §6.
 */
export function ThemeToggle() {
  const t = useTranslations('theme');
  const {theme, setTheme, resolvedTheme} = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoids a hydration mismatch: the theme is only known client-side.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- canonical next-themes hydration pattern
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className="size-9" aria-hidden />;
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <div
      role="radiogroup"
      aria-label={t('label')}
      className="flex items-center gap-0.5 rounded-lg border border-border-subtle bg-card p-0.5"
    >
      <button
        role="radio"
        aria-checked={theme === 'light'}
        title={t('light')}
        aria-label={t('light')}
        onClick={() => setTheme('light')}
        className={`grid size-8 cursor-pointer place-items-center rounded-md transition-colors ${
          theme === 'light' ? 'bg-primary-100 text-primary-700' : 'text-muted hover:bg-surface-hover'
        }`}
      >
        <Sun aria-hidden className="size-4" />
      </button>
      <button
        role="radio"
        aria-checked={theme === 'dark'}
        title={t('dark')}
        aria-label={t('dark')}
        onClick={() => setTheme('dark')}
        className={`grid size-8 cursor-pointer place-items-center rounded-md transition-colors ${
          theme === 'dark' ? 'bg-primary-600 text-white' : 'text-muted hover:bg-surface-hover'
        }`}
      >
        <Moon aria-hidden className="size-4" />
      </button>
      <button
        role="radio"
        aria-checked={theme === 'system'}
        title={t('system')}
        aria-label={t('system')}
        onClick={() => setTheme('system')}
        className={`grid size-8 cursor-pointer place-items-center rounded-md transition-colors ${
          theme === 'system' ? 'bg-accent-500 text-white' : 'text-muted hover:bg-surface-hover'
        }`}
      >
        <Monitor aria-hidden className="size-4" />
      </button>
      <span className="sr-only">{isDark ? t('dark') : t('light')}</span>
    </div>
  );
}

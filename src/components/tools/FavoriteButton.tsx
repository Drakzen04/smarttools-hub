'use client';

import {useCallback, useEffect, useState} from 'react';
import {Star} from 'lucide-react';
import {useTranslations} from 'next-intl';
import type {ToolId} from '@/config/tools';
import {cn} from '@/lib/utils';

const FAVORITES_KEY = 'sth-favorites';
const RECENT_KEY = 'sth-recent';

export function readFavorites(): ToolId[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as ToolId[]) : [];
  } catch {
    return [];
  }
}

/** Reads and refreshes the recently-used list (max 6, newest first). */
export function readRecent(): ToolId[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as ToolId[]).slice(0, 6) : [];
  } catch {
    return [];
  }
}

/** Records a tool as recently used; called on tool page mount. */
export function recordRecentTool(id: ToolId): void {
  try {
    const current = readRecent().filter((t) => t !== id);
    localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...current].slice(0, 6)));
  } catch {
    /* storage unavailable — feature silently disabled */
  }
}

/** Star toggle persisted in localStorage. */
export function FavoriteButton({
  toolId,
  className
}: {
  toolId: ToolId;
  className?: string;
}) {
  const t = useTranslations('catalog');
  const tNames = useTranslations('toolNames');
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time localStorage sync, hydration-safe
    setIsFavorite(readFavorites().includes(toolId));
  }, [toolId]);

  const toggle = useCallback(() => {
    const favorites = readFavorites();
    const next = favorites.includes(toolId)
      ? favorites.filter((f) => f !== toolId)
      : [...favorites, toolId];
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setIsFavorite(next.includes(toolId));
  }, [toolId]);

  const label = isFavorite ? t('removeFavorite', {tool: tNames(toolId)}) : t('addFavorite', {tool: tNames(toolId)});

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isFavorite}
      aria-label={label}
      title={label}
      className={cn(
        'grid size-9 cursor-pointer place-items-center rounded-lg text-muted transition-colors hover:bg-surface-hover hover:text-amber-500',
        isFavorite && 'text-amber-500',
        className
      )}
    >
      <Star aria-hidden className={cn('size-4.5', isFavorite && 'fill-amber-400')} />
    </button>
  );
}

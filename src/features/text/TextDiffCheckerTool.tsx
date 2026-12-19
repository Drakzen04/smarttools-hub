'use client';

import {useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {diffTexts, type DiffMode} from '@/lib/text/diff';
import {CopyButton} from '@/components/shared/CopyButton';
import {cn} from '@/lib/utils';
import {Minus, Plus, GitCompare, ListOrdered} from 'lucide-react';

/** Tool 6 — Text Diff Checker: word-by-word or line-by-line, 100% local. */
export default function TextDiffCheckerTool() {
  const t = useTranslations('textDiffChecker.ui');
  const tCommon = useTranslations('common');
  const [oldText, setOldText] = useState('');
  const [newText, setNewText] = useState('');
  const [mode, setMode] = useState<DiffMode>('word');

  const result = useMemo(
    () => (oldText === '' && newText === '' ? null : diffTexts(oldText, newText, mode)),
    [oldText, newText, mode]
  );

  const copyReport = () =>
    result
      ? result.parts
          .map((p) =>
            p.type === 'added' ? `+ ${p.value.trim()}` : p.type === 'removed' ? `- ${p.value.trim()}` : undefined
          )
          .filter((l) => l !== undefined && l !== '')
          .join('\n')
      : '';

  return (
    <div className="card p-4 sm:p-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="d-old" className="label">
            {t('original')}
          </label>
          <textarea
            id="d-old"
            value={oldText}
            onChange={(e) => setOldText(e.target.value)}
            rows={8}
            maxLength={500_000}
            placeholder={t('originalPlaceholder')}
            className="field min-h-40 resize-y font-mono text-sm leading-relaxed"
          />
        </div>
        <div>
          <label htmlFor="d-new" className="label">
            {t('modified')}
          </label>
          <textarea
            id="d-new"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            rows={8}
            maxLength={500_000}
            placeholder={t('modifiedPlaceholder')}
            className="field min-h-40 resize-y font-mono text-sm leading-relaxed"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label={t('mode')}>
        <button
          type="button"
          onClick={() => setMode('word')}
          aria-pressed={mode === 'word'}
          className={cn(
            'btn-secondary gap-1.5',
            mode === 'word' && 'border-primary-500 text-primary-600 dark:text-primary-400'
          )}
        >
          <GitCompare aria-hidden className="size-4" />
          {t('wordMode')}
        </button>
        <button
          type="button"
          onClick={() => setMode('line')}
          aria-pressed={mode === 'line'}
          className={cn(
            'btn-secondary gap-1.5',
            mode === 'line' && 'border-primary-500 text-primary-600 dark:text-primary-400'
          )}
        >
          <ListOrdered aria-hidden className="size-4" />
          {t('lineMode')}
        </button>

        {result && (
          <div className="ms-auto flex flex-wrap items-center gap-3 text-sm" aria-live="polite">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Plus aria-hidden className="size-3.5" />
              {t('additions', {count: result.stats.additions})}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300">
              <Minus aria-hidden className="size-3.5" />
              {t('deletions', {count: result.stats.deletions})}
            </span>
          </div>
        )}
      </div>

      <div className="mt-5">
        <h3 className="label">{t('result')}</h3>
        <div
          aria-live="polite"
          className="max-h-96 overflow-auto rounded-lg border border-border-subtle bg-surface-hover/40 p-4 text-sm leading-7"
        >
          {!result ? (
            <p className="text-muted">{t('emptyResult')}</p>
          ) : result.stats.additions === 0 && result.stats.deletions === 0 ? (
            <p className="font-medium text-emerald-600 dark:text-emerald-400">{t('identical')}</p>
          ) : (
            <p className="whitespace-pre-wrap break-words font-mono">
              {result.parts.map((part, i) => (
                <span
                  key={i}
                  className={cn(
                    'rounded-[3px] px-0.5',
                    part.type === 'added' &&
                      'bg-diff-add-strong/60 text-emerald-900 dark:text-emerald-100',
                    part.type === 'removed' &&
                      'bg-diff-remove-strong/60 text-red-900 line-through decoration-red-700/60 dark:text-red-100'
                  )}
                >
                  {part.value}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <CopyButton
          label={t('copyResult')}
          getText={copyReport}
          disabled={!result || (result.stats.additions === 0 && result.stats.deletions === 0)}
        />
        <button
          type="button"
          className="btn-secondary"
          disabled={oldText === '' && newText === ''}
          onClick={() => {
            setOldText('');
            setNewText('');
          }}
        >
          {tCommon('reset')}
        </button>
      </div>
    </div>
  );
}

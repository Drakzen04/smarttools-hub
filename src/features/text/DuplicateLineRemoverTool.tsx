'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {removeDuplicateLines} from '@/lib/text/dedupe';
import {CopyButton} from '@/components/shared/CopyButton';
import {downloadText} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {Download, CheckSquare} from 'lucide-react';

/** Tool 4 — Duplicate Line Remover. */
export default function DuplicateLineRemoverTool() {
  const t = useTranslations('removeDuplicateLines.ui');
  const tCommon = useTranslations('common');
  const [input, setInput] = useState('');
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [removeEmpty, setRemoveEmpty] = useState(false);
  const [trimLines, setTrimLines] = useState(false);

  const result =
    input === ''
      ? null
      : removeDuplicateLines(input, {ignoreCase, removeEmpty, trimLines});

  const options = [
    {
      key: 'ignoreCase' as const,
      checked: ignoreCase,
      set: setIgnoreCase,
      label: t('options.ignoreCase')
    },
    {
      key: 'removeEmpty' as const,
      checked: removeEmpty,
      set: setRemoveEmpty,
      label: t('options.removeEmpty')
    },
    {
      key: 'trimLines' as const,
      checked: trimLines,
      set: setTrimLines,
      label: t('options.trimLines')
    }
  ];

  return (
    <div className="card p-4 sm:p-6">
      <label htmlFor="dl-input" className="sr-only">
        {t('placeholder')}
      </label>
      <textarea
        id="dl-input"
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          toolEvents.use('remove-duplicate-lines');
        }}
        placeholder={t('placeholder')}
        rows={9}
        maxLength={2_000_000}
        className="field min-h-44 resize-y font-mono text-sm leading-relaxed"
      />

      <fieldset className="mt-4">
        <legend className="sr-only">{t('options.legend')}</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {options.map((opt) => (
            <label key={opt.key} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={opt.checked}
                onChange={(e) => opt.set(e.target.checked)}
                className="size-4 accent-[var(--color-primary-600)]"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </fieldset>

      {result && (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckSquare aria-hidden className="size-3.5" />
              {t('removedCount', {count: result.duplicatesRemoved})}
            </span>
            {result.emptyRemoved > 0 && (
              <span className="text-muted">{t('emptyRemoved', {count: result.emptyRemoved})}</span>
            )}
            <span className="text-muted">
              {t('linesKept', {kept: result.text.split('\n').length, total: result.total})}
            </span>
          </div>
          <h3 className="label">{t('result')}</h3>
          <div className="max-h-72 overflow-auto rounded-lg border border-border-subtle bg-surface-hover/40 p-3.5 font-mono text-sm whitespace-pre-wrap break-words">
            {result.text || t('emptyResult')}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <CopyButton
          getText={() => result?.text ?? ''}
          disabled={!result || result.text === ''}
        />
        <button
          type="button"
          className="btn-secondary"
          disabled={!result || result.text === ''}
          onClick={() => {
            downloadText(result!.text, 'deduplicated-lines.txt');
            toolEvents.download('remove-duplicate-lines');
          }}
        >
          <Download aria-hidden className="size-4" />
          {tCommon('downloadTxt')}
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={input === ''}
          onClick={() => setInput('')}
        >
          {tCommon('reset')}
        </button>
      </div>
    </div>
  );
}

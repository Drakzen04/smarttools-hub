'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {cleanText, defaultCleanOptions, type CleanOptions} from '@/lib/text/clean';
import {CopyButton} from '@/components/shared/CopyButton';
import {downloadText} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {Download, Check, Sparkles, RotateCcw} from 'lucide-react';

/** Tool 5 — Text Cleaner with preview before applying (nothing silent). */
export default function TextCleanerTool() {
  const t = useTranslations('textCleaner.ui');
  const tCommon = useTranslations('common');
  const [input, setInput] = useState('');
  const [options, setOptions] = useState<CleanOptions>(defaultCleanOptions);
  const [applied, setApplied] = useState(false);

  const report = input === '' ? null : cleanText(input, options);
  const output = applied && report ? report.text : null;

  const toggles: Array<{key: keyof CleanOptions; label: string}> = [
    {key: 'collapseSpaces', label: t('options.collapseSpaces')},
    {key: 'trimLines', label: t('options.trimLines')},
    {key: 'removeEmptyLines', label: t('options.removeEmptyLines')},
    {key: 'normalizeLineEndings', label: t('options.normalizeLineEndings')},
    {key: 'removeInvisibleChars', label: t('options.removeInvisibleChars')},
    {key: 'cleanWordArtifacts', label: t('options.cleanWordArtifacts')}
  ];

  return (
    <div className="card p-4 sm:p-6">
      <label htmlFor="tc-input" className="sr-only">
        {t('placeholder')}
      </label>
      <textarea
        id="tc-input"
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          setApplied(false);
          toolEvents.use('text-cleaner');
        }}
        placeholder={t('placeholder')}
        rows={8}
        maxLength={2_000_000}
        className="field min-h-40 resize-y leading-relaxed"
      />

      <fieldset className="mt-4">
        <legend className="label">{t('options.legend')}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {toggles.map(({key, label}) => (
            <label key={key} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={options[key]}
                onChange={(e) => {
                  setOptions((o) => ({...o, [key]: e.target.checked}));
                  setApplied(false);
                }}
                className="size-4 accent-[var(--color-primary-600)]"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {/* Preview: what would change — before anything is replaced. */}
      {report && !applied && report.changed && (
        <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50/60 p-4 dark:border-sky-900 dark:bg-sky-950/40">
          <h3 className="text-sm font-semibold text-sky-800 dark:text-sky-300">
            {t('preview.title')}
          </h3>
          <ul className="mt-2 grid gap-1 text-sm text-sky-900 sm:grid-cols-2 dark:text-sky-200">
            {report.changes.collapsedSpaces > 0 && (
              <li>{t('preview.collapsedSpaces', {count: report.changes.collapsedSpaces})}</li>
            )}
            {report.changes.trimmedLines > 0 && (
              <li>{t('preview.trimmedLines', {count: report.changes.trimmedLines})}</li>
            )}
            {report.changes.removedEmptyLines > 0 && (
              <li>{t('preview.removedEmptyLines', {count: report.changes.removedEmptyLines})}</li>
            )}
            {report.changes.normalizedLineEndings > 0 && (
              <li>{t('preview.normalizedLineEndings', {count: report.changes.normalizedLineEndings})}</li>
            )}
            {report.changes.removedInvisible > 0 && (
              <li>{t('preview.removedInvisible', {count: report.changes.removedInvisible})}</li>
            )}
            {report.changes.wordArtifacts > 0 && (
              <li>{t('preview.wordArtifacts')}</li>
            )}
          </ul>
          <button type="button" className="btn-primary mt-3" onClick={() => setApplied(true)}>
            <Check aria-hidden className="size-4" />
            {t('apply')}
          </button>
        </div>
      )}

      {report && !report.changed && input !== '' && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
          {t('alreadyClean')}
        </p>
      )}

      {output !== null && (
        <div className="mt-5">
          <h3 className="label">{t('result')}</h3>
          <div className="max-h-72 overflow-auto rounded-lg border border-border-subtle bg-surface-hover/40 p-3.5 text-sm whitespace-pre-wrap break-words leading-relaxed">
            {output}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <CopyButton getText={() => output ?? ''} disabled={output === null} />
        <button
          type="button"
          className="btn-secondary"
          disabled={output === null}
          onClick={() => {
            downloadText(output!, 'cleaned-text.txt');
            toolEvents.download('text-cleaner');
          }}
        >
          <Download aria-hidden className="size-4" />
          {tCommon('downloadTxt')}
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={input === '' && output === null}
          onClick={() => {
            setInput('');
            setApplied(false);
          }}
        >
          <RotateCcw aria-hidden className="size-4" />
          {tCommon('reset')}
        </button>
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs text-muted">
        <Sparkles aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        {t('noSilentLoss')}
      </p>
    </div>
  );
}

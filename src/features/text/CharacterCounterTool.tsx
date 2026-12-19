'use client';

import {useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {
  countCharacters,
  countCharactersNoSpaces,
  countDigits,
  countLetters,
  countPunctuation
} from '@/lib/text/stats';
import {CopyButton} from '@/components/shared/CopyButton';
import {StatCard, ProgressBar} from '@/components/shared/StatCard';
import {RotateCcw} from 'lucide-react';

const PRESET_LIMITS = [140, 160, 280, 500, 1000, 2000, 5000];

/** Tool 2 — Character Counter: Unicode-aware counting with a custom limit. */
export default function CharacterCounterTool() {
  const t = useTranslations('characterCounter.ui');
  const tCommon = useTranslations('common');
  const [text, setText] = useState('');
  const [limit, setLimit] = useState(280);

  const characters = countCharacters(text);
  const noSpaces = countCharactersNoSpaces(text);
  const letters = countLetters(text);
  const digits = countDigits(text);
  const punctuation = countPunctuation(text);

  const ratio = useMemo(
    () => (limit > 0 ? characters / limit : 0),
    [characters, limit]
  );

  const report = `${t('report.characters')}: ${characters}
${t('report.noSpaces')}: ${noSpaces}
${t('report.letters')}: ${letters}
${t('report.digits')}: ${digits}
${t('report.punctuation')}: ${punctuation}
${t('report.limit')}: ${limit} (${Math.round(ratio * 100)}%)`;

  return (
    <div className="card p-4 sm:p-6">
      <label htmlFor="cc-input" className="sr-only">
        {t('placeholder')}
      </label>
      <textarea
        id="cc-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('placeholder')}
        rows={8}
        maxLength={2_000_000}
        className="field min-h-40 resize-y leading-relaxed"
      />

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <StatCard value={characters} label={t('characters')} emphasis />
        <StatCard value={noSpaces} label={t('noSpaces')} />
        <StatCard value={letters} label={t('letters')} />
        <StatCard value={digits} label={t('digits')} />
        <StatCard value={punctuation} label={t('punctuation')} />
      </div>

      <fieldset className="mt-6">
        <legend className="label">{t('limitLabel')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_LIMITS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setLimit(preset)}
              aria-pressed={limit === preset}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                limit === preset
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-border-subtle bg-card text-muted hover:bg-surface-hover'
              }`}
            >
              {preset}
            </button>
          ))}
          <label className="flex items-center gap-2 rounded-full border border-border-subtle bg-card px-3 py-1.5">
            <span className="text-sm text-muted">{t('customLimit')}</span>
            <input
              type="number"
              min={1}
              value={limit}
              onChange={(e) => setLimit(Math.max(1, Number(e.target.value) || 1))}
              aria-label={t('customLimit')}
              className="w-20 bg-transparent text-sm outline-none"
            />
          </label>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <ProgressBar
            value={characters}
            max={limit}
            label={t('progressLabel')}
            className="flex-1"
          />
          <span
            className={`shrink-0 text-sm font-semibold tabular-nums ${
              characters > limit ? 'text-red-600 dark:text-red-400' : 'text-muted'
            }`}
            aria-live="polite"
          >
            {characters} / {limit}
          </span>
        </div>
        {characters > limit && (
          <p role="status" className="mt-2 text-sm text-red-600 dark:text-red-400">
            {t('overLimit', {count: characters - limit})}
          </p>
        )}
      </fieldset>

      <div className="mt-5 flex flex-wrap gap-2">
        <CopyButton label={tCommon('copy')} getText={() => report} disabled={text === ''} />
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setText('');
            document.getElementById('cc-input')?.focus();
          }}
        >
          <RotateCcw aria-hidden className="size-4" />
          {tCommon('reset')}
        </button>
      </div>
    </div>
  );
}

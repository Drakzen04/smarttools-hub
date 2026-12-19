'use client';

import {useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {computeTextStats, formatStatsForClipboard, formatDuration} from '@/lib/text/stats';
import {CopyButton} from '@/components/shared/CopyButton';
import {StatCard} from '@/components/shared/StatCard';
import {toolEvents} from '@/lib/analytics/analytics';
import {RotateCcw} from 'lucide-react';

/** Tool 1 — Word Counter: live statistics while typing. */
export default function WordCounterTool() {
  const t = useTranslations('wordCounter.ui');
  const tStats = useTranslations('wordCounter.ui.stats');
  const tCommon = useTranslations('common');
  const [text, setText] = useState('');

  const stats = useMemo(() => computeTextStats(text), [text]);

  return (
    <div className="card p-4 sm:p-6">
      <label htmlFor="wc-input" className="sr-only">
        {t('placeholder')}
      </label>
      <textarea
        id="wc-input"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          toolEvents.use('word-counter');
        }}
        placeholder={t('placeholder')}
        rows={9}
        maxLength={2_000_000}
        className="field min-h-44 resize-y font-normal leading-relaxed"
      />

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard value={stats.words} label={tStats('words')} emphasis />
        <StatCard value={stats.characters} label={tStats('characters')} />
        <StatCard value={stats.charactersNoSpaces} label={tStats('charactersNoSpaces')} />
        <StatCard value={stats.sentences} label={tStats('sentences')} />
        <StatCard value={stats.paragraphs} label={tStats('paragraphs')} />
        <StatCard value={stats.lines} label={tStats('lines')} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border-subtle bg-card px-4 py-3">
          <span className="text-xs font-medium text-muted">{tStats('readingTime')}</span>
          <p className="text-lg font-semibold tabular-nums">
            {formatDuration(stats.readingTimeMin * 60)}
          </p>
        </div>
        <div className="rounded-xl border border-border-subtle bg-card px-4 py-3">
          <span className="text-xs font-medium text-muted">{tStats('speakingTime')}</span>
          <p className="text-lg font-semibold tabular-nums">
            {formatDuration(stats.speakingTimeMin * 60)}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <CopyButton
          label={tCommon('copyStats')}
          getText={() =>
            formatStatsForClipboard(stats, {
              words: tStats('words'),
              characters: tStats('characters'),
              charactersNoSpaces: tStats('charactersNoSpaces'),
              sentences: tStats('sentences'),
              paragraphs: tStats('paragraphs'),
              lines: tStats('lines'),
              readingTime: tStats('readingTime'),
              speakingTime: tStats('speakingTime')
            })
          }
          disabled={text === ''}
        />
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setText('');
            document.getElementById('wc-input')?.focus();
          }}
        >
          <RotateCcw aria-hidden className="size-4" />
          {tCommon('reset')}
        </button>
      </div>
    </div>
  );
}

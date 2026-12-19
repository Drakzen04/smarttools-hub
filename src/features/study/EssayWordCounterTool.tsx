'use client';

import {useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {computeTextStats, formatDuration} from '@/lib/text/stats';
import {CopyButton} from '@/components/shared/CopyButton';
import {StatCard, ProgressBar} from '@/components/shared/StatCard';
import {GraduationCap} from 'lucide-react';

/** Tool 18 — Essay Word Counter: goal-driven experience for students. */
export default function EssayWordCounterTool() {
  const t = useTranslations('essayWordCounter.ui');
  const tCommon = useTranslations('common');
  const [text, setText] = useState('');
  const [goal, setGoal] = useState(1500);
  const [min, setMin] = useState(1200);
  const [max, setMax] = useState(1800);

  const stats = useMemo(() => computeTextStats(text), [text]);
  const progress = goal > 0 ? stats.words / goal : 0;
  const remaining = goal - stats.words;
  const withinRange = stats.words >= min && stats.words <= max;

  const report = [
    `${t('words')}: ${stats.words}`,
    `${t('sentences')}: ${stats.sentences}`,
    `${t('paragraphs')}: ${stats.paragraphs}`,
    `${t('readingTime')}: ${formatDuration(stats.readingTimeMin * 60)}`,
    `${t('goal')}: ${goal} (${Math.round(progress * 100)}%)`,
    `${t('range')}: ${min}–${max} ${withinRange ? '✓' : ''}`
  ].join('\n');

  return (
    <div className="card p-4 sm:p-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="ewc-goal" className="label">{t('goalLabel')}</label>
          <input
            id="ewc-goal"
            type="number"
            min={1}
            value={goal}
            onChange={(e) => setGoal(Math.max(1, Number(e.target.value) || 1))}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="ewc-min" className="label">{t('minLabel')}</label>
          <input
            id="ewc-min"
            type="number"
            min={0}
            value={min}
            onChange={(e) => setMin(Math.max(0, Number(e.target.value) || 0))}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="ewc-max" className="label">{t('maxLabel')}</label>
          <input
            id="ewc-max"
            type="number"
            min={1}
            value={max}
            onChange={(e) => setMax(Math.max(1, Number(e.target.value) || 1))}
            className="field"
          />
        </div>
      </div>

      <label htmlFor="ewc-input" className="sr-only">{t('placeholder')}</label>
      <textarea
        id="ewc-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('placeholder')}
        rows={9}
        maxLength={2_000_000}
        className="field mt-4 min-h-44 resize-y leading-relaxed"
      />

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard value={stats.words} label={t('words')} emphasis />
        <StatCard value={stats.sentences} label={t('sentences')} />
        <StatCard value={stats.paragraphs} label={t('paragraphs')} />
        <StatCard value={formatDuration(stats.readingTimeMin * 60)} label={t('readingTime')} />
      </div>

      <div className="mt-5 rounded-xl border border-border-subtle bg-card p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-medium">
            {remaining > 0
              ? t('remaining', {count: remaining})
              : remaining === 0
                ? t('reached')
                : t('over', {count: -remaining})}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              withinRange
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
            }`}
          >
            {withinRange ? t('withinRange') : t('rangeLabel', {min, max})}
          </span>
        </div>
        <ProgressBar value={stats.words} max={goal} label={t('progressLabel')} />
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
          <GraduationCap aria-hidden className="size-3.5" />
          {t('rangeHint')}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <CopyButton label={tCommon('copyStats')} getText={() => report} disabled={text === ''} />
        <button type="button" className="btn-secondary" disabled={text === ''} onClick={() => setText('')}>
          {tCommon('reset')}
        </button>
      </div>
    </div>
  );
}

'use client';

import {useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {
  percentOf,
  percentBetween,
  percentIncrease,
  percentDecrease,
  percentChange,
  type PercentageMode
} from '@/lib/study/percentage';
import {CopyButton} from '@/components/shared/CopyButton';
import {Alert} from '@/components/shared/Alert';
import {toolEvents} from '@/lib/analytics/analytics';
import {Calculator} from 'lucide-react';

/** Tool 17 — Percentage Calculator with visible computation steps. */
export default function PercentageCalculatorTool() {
  const t = useTranslations('percentageCalculator.ui');
  const tCommon = useTranslations('common');
  const [mode, setMode] = useState<PercentageMode>('of');
  const [x, setX] = useState('');
  const [n, setN] = useState('');

  const numX = parseFloat(x.replace(',', '.'));
  const numN = parseFloat(n.replace(',', '.'));

  const result = useMemo(() => {
    const hasX = Number.isFinite(numX);
    const hasN = Number.isFinite(numN);
    if (mode === 'of' && hasX && hasN) return percentOf(numX, numN);
    if (mode !== 'of' && hasX && hasN) {
      switch (mode) {
        case 'between':
          return percentBetween(numX, numN);
        case 'increase':
          return percentIncrease(numX, numN);
        case 'decrease':
          return percentDecrease(numX, numN);
        case 'change':
          return percentChange(numX, numN);
      }
    }
    return null;
  }, [mode, numX, numN]);

  const MODES: Array<{key: PercentageMode; label: string}> = [
    {key: 'of', label: t('modes.of')},
    {key: 'between', label: t('modes.between')},
    {key: 'increase', label: t('modes.increase')},
    {key: 'decrease', label: t('modes.decrease')},
    {key: 'change', label: t('modes.change')}
  ];

  const xLabel =
    mode === 'of' ? t('labels.x') : mode === 'between' ? t('labels.a') : t('labels.from');
  const nLabel =
    mode === 'of' ? t('labels.n') : mode === 'between' ? t('labels.b') : t('labels.to');

  return (
    <div className="card p-4 sm:p-6">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('modeLabel')}>
        {MODES.map(({key, label}) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setMode(key);
              toolEvents.use('percentage-calculator');
            }}
            aria-pressed={mode === key}
            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
              mode === key
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-border-subtle bg-card text-muted hover:bg-surface-hover'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pc-x" className="label">{xLabel}</label>
          <input
            id="pc-x"
            type="text"
            inputMode="decimal"
            value={x}
            onChange={(e) => setX(e.target.value)}
            placeholder={mode === 'of' ? '15' : '80'}
            className="field"
            autoComplete="off"
          />
        </div>
        <div>
          <label htmlFor="pc-n" className="label">{nLabel}</label>
          <input
            id="pc-n"
            type="text"
            inputMode="decimal"
            value={n}
            onChange={(e) => setN(e.target.value)}
            placeholder={mode === 'of' ? '200' : '100'}
            className="field"
            autoComplete="off"
          />
        </div>
      </div>

      <div className="mt-5" aria-live="polite">
        {!result && (x !== '' || n !== '') && x !== '' && n !== '' && (
          <Alert kind="info">{tCommon('somethingWentWrong')}</Alert>
        )}
        {result?.error && (
          <Alert kind="error">{t(result.error === 'divide-by-zero' ? 'divideByZero' : 'invalidInput')}</Alert>
        )}
        {result && !result.error && result.value !== null && (
          <div className="rounded-xl border border-primary-200 bg-primary-50/60 p-4 dark:border-primary-900 dark:bg-primary-900/20">
            <p className="flex items-center gap-2 text-2xl font-bold tabular-nums text-primary-700 dark:text-primary-300">
              <Calculator aria-hidden className="size-6" />
              {Number.isInteger(result.value)
                ? result.value.toLocaleString()
                : Math.round(result.value * 100) / 100}
              <span className="text-lg font-semibold">%</span>
            </p>
            <div className="mt-3 space-y-1 text-sm text-muted">
              {result.steps.map((step, i) => (
                <p key={i} className="font-mono">{step}</p>
              ))}
            </div>
            <div className="mt-3">
              <CopyButton
                label={tCommon('copy')}
                getText={() =>
                  [...result.steps, `= ${result.value} %`].join('\n')
                }
              />
            </div>
          </div>
        )}
        {result === null && x === '' && n === '' && (
          <p className="text-sm text-muted">{t('placeholder')}</p>
        )}
      </div>
    </div>
  );
}

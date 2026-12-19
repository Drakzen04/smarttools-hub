'use client';

import {useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {countLines, countNonEmptyLines, countEmptyLines} from '@/lib/text/stats';
import {CopyButton} from '@/components/shared/CopyButton';
import {StatCard} from '@/components/shared/StatCard';
import {downloadText} from '@/lib/utils';
import {Download, RotateCcw} from 'lucide-react';

/** Tool 7 — Line Counter with live statistics. */
export default function LineCounterTool() {
  const t = useTranslations('lineCounter.ui');
  const tCommon = useTranslations('common');
  const [text, setText] = useState('');

  const stats = useMemo(
    () => ({
      total: countLines(text),
      nonEmpty: countNonEmptyLines(text),
      empty: countEmptyLines(text),
      withText: countNonEmptyLines(text)
    }),
    [text]
  );

  const report = `${t('total')}: ${stats.total}
${t('nonEmpty')}: ${stats.nonEmpty}
${t('empty')}: ${stats.empty}
${t('withText')}: ${stats.withText}`;

  return (
    <div className="card p-4 sm:p-6">
      <label htmlFor="lc-input" className="sr-only">
        {t('placeholder')}
      </label>
      <textarea
        id="lc-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('placeholder')}
        rows={10}
        maxLength={2_000_000}
        className="field min-h-48 resize-y font-mono text-sm leading-relaxed"
      />

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard value={stats.total} label={t('total')} emphasis />
        <StatCard value={stats.nonEmpty} label={t('nonEmpty')} />
        <StatCard value={stats.empty} label={t('empty')} />
        <StatCard value={stats.withText} label={t('withText')} />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <CopyButton label={tCommon('copyStats')} getText={() => report} disabled={text === ''} />
        <button
          type="button"
          className="btn-secondary"
          disabled={text === ''}
          onClick={() => downloadText(text, 'lines.txt')}
        >
          <Download aria-hidden className="size-4" />
          {tCommon('downloadTxt')}
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={text === ''}
          onClick={() => setText('')}
        >
          <RotateCcw aria-hidden className="size-4" />
          {tCommon('reset')}
        </button>
      </div>
    </div>
  );
}

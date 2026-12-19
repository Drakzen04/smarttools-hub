'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {convertCase, type CaseMode} from '@/lib/text/case';
import {CopyButton} from '@/components/shared/CopyButton';
import {downloadText} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {CaseUpper, CaseLower, Type, CaseSensitive, AlignLeft, ArrowLeftRight, Download, RotateCcw} from 'lucide-react';

const MODES: Array<{mode: CaseMode; icon: typeof CaseUpper; labelKey: string}> = [
  {mode: 'uppercase', icon: CaseUpper, labelKey: 'modes.uppercase'},
  {mode: 'lowercase', icon: CaseLower, labelKey: 'modes.lowercase'},
  {mode: 'title', icon: Type, labelKey: 'modes.title'},
  {mode: 'sentence', icon: CaseSensitive, labelKey: 'modes.sentence'},
  {mode: 'capitalize', icon: AlignLeft, labelKey: 'modes.capitalize'},
  {mode: 'inverse', icon: ArrowLeftRight, labelKey: 'modes.inverse'}
];

/** Tool 3 — Case Converter with TXT download. */
export default function CaseConverterTool() {
  const t = useTranslations('caseConverter.ui');
  const tCommon = useTranslations('common');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<CaseMode | null>(null);

  const canUndo = output !== null;

  function apply(mode: CaseMode) {
    const source = output !== null ? output : input;
    setOutput(convertCase(source, mode));
    setActiveMode(mode);
    toolEvents.use('case-converter');
  }

  function undo() {
    // One-step undo: restore the original text.
    setOutput(null);
    setActiveMode(null);
  }

  return (
    <div className="card p-4 sm:p-6">
      <label htmlFor="cv-input" className="sr-only">
        {t('inputPlaceholder')}
      </label>
      <textarea
        id="cv-input"
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          if (output !== null) setOutput(null);
        }}
        placeholder={t('inputPlaceholder')}
        rows={7}
        maxLength={2_000_000}
        className="field min-h-36 resize-y leading-relaxed"
      />

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t('transformations')}>
        {MODES.map(({mode, icon: Icon, labelKey}) => (
          <button
            key={mode}
            type="button"
            onClick={() => apply(mode)}
            aria-pressed={activeMode === mode}
            disabled={input === '' && output === null}
            className={`btn-secondary gap-1.5 px-3 ${activeMode === mode ? 'border-primary-500 text-primary-600 dark:text-primary-400' : ''}`}
          >
            <Icon aria-hidden className="size-4" />
            {t(labelKey)}
          </button>
        ))}
      </div>

      {output !== null && (
        <div className="mt-5">
          <h3 className="label">{t('result')}</h3>
          <div className="min-h-28 rounded-lg border border-border-subtle bg-surface-hover/40 p-3.5 whitespace-pre-wrap break-words text-sm leading-relaxed">
            {output}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <CopyButton
          getText={() => output ?? input}
          disabled={output === null && input === ''}
        />
        <button
          type="button"
          className="btn-secondary"
          disabled={output === null && input === ''}
          onClick={() => {
            const content = output ?? input;
            downloadText(content, 'converted-text.txt');
            toolEvents.download('case-converter');
          }}
        >
          <Download aria-hidden className="size-4" />
          {tCommon('downloadTxt')}
        </button>
        {canUndo ? (
          <button type="button" className="btn-secondary" onClick={undo}>
            <RotateCcw aria-hidden className="size-4" />
            {t('undo')}
          </button>
        ) : (
          <button
            type="button"
            className="btn-secondary"
            disabled={input === '' && output === null}
            onClick={() => {
              setInput('');
              setOutput(null);
              setActiveMode(null);
            }}
          >
            <RotateCcw aria-hidden className="size-4" />
            {tCommon('reset')}
          </button>
        )}
      </div>
    </div>
  );
}

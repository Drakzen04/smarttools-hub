'use client';

import {useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {formatCitation, validateCitation, type CitationInput, type SourceType, type CitationStyle} from '@/lib/study/citation';
import {CopyButton} from '@/components/shared/CopyButton';
import {Alert} from '@/components/shared/Alert';
import {toolEvents} from '@/lib/analytics/analytics';
import {BookOpen, Globe, Newspaper} from 'lucide-react';

/** Tool 19 — Citation Generator (APA 7 / MLA 9). No invented data. */
export default function CitationGeneratorTool() {
  const t = useTranslations('citationGenerator.ui');
  const tCommon = useTranslations('common');
  const [state, setState] = useState({
    type: 'book' as SourceType,
    style: 'apa' as CitationStyle,
    author: '',
    year: '',
    title: '',
    container: '',
    articleDetails: '',
    url: '',
    accessDate: ''
  });

  const input: CitationInput = useMemo(
    () => ({
      type: state.type,
      style: state.style,
      author: state.author,
      year: state.year,
      title: state.title,
      container: state.container,
      articleDetails: state.articleDetails,
      url: state.url,
      accessDate: state.accessDate
    }),
    [state]
  );

  const validation = useMemo(() => validateCitation(input), [input]);
  const citation = validation.ok ? formatCitation(input) : '';

  function set<K extends keyof typeof state>(key: K, value: string) {
    setState((s) => ({...s, [key]: value as (typeof s)[K]}));
    toolEvents.use('citation-generator');
  }

  const containerLabel =
    state.type === 'book'
      ? t('fields.publisher')
      : state.type === 'article'
        ? t('fields.journal')
        : t('fields.siteName');

  /** Translates a validation key to the visible field label. */
  function fieldLabel(key: string): string {
    if (key === 'container') return containerLabel;
    if (key === 'author') return t('fields.author');
    if (key === 'title') return t('fields.title');
    return t('fields.year');
  }

  return (
    <div className="card p-4 sm:p-6">
      {/* Type + style */}
      <div className="flex flex-wrap gap-x-8 gap-y-4">
        <div>
          <p className="label">{t('typeLabel')}</p>
          <div className="flex gap-1.5" role="group">
            {(
              [
                ['book', t('types.book'), BookOpen],
                ['article', t('types.article'), Newspaper],
                ['website', t('types.website'), Globe]
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                onClick={() => set('type', value)}
                aria-pressed={state.type === value}
                className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  state.type === value
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-border-subtle bg-card text-muted hover:bg-surface-hover'
                }`}
              >
                <Icon aria-hidden className="size-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="label">{t('styleLabel')}</p>
          <div className="flex gap-1.5" role="group">
            {(['apa', 'mla'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => set('style', value)}
                aria-pressed={state.style === value}
                className={`cursor-pointer rounded-lg border px-3.5 py-1.5 text-sm font-semibold uppercase transition-colors ${
                  state.style === value
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-border-subtle bg-card text-muted hover:bg-surface-hover'
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Fields */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cg-author" className="label">{t('fields.author')} *</label>
          <input id="cg-author" value={state.author} onChange={(e) => set('author', e.target.value)} placeholder="Doe, John" className="field" autoComplete="off" />
        </div>
        <div>
          <label htmlFor="cg-year" className="label">
            {t('fields.year')} {state.style === 'apa' ? '*' : `(${tCommon('optional')})`}
          </label>
          <input id="cg-year" value={state.year} onChange={(e) => set('year', e.target.value)} placeholder="2020" className="field" autoComplete="off" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="cg-title" className="label">{t('fields.title')} *</label>
          <input id="cg-title" value={state.title} onChange={(e) => set('title', e.target.value)} placeholder={t('fields.titlePlaceholder')} className="field" autoComplete="off" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="cg-container" className="label">{containerLabel} *</label>
          <input id="cg-container" value={state.container} onChange={(e) => set('container', e.target.value)} placeholder={t('fields.containerPlaceholder')} className="field" autoComplete="off" />
        </div>
        {state.type === 'article' && (
          <div className="sm:col-span-2">
            <label htmlFor="cg-details" className="label">{t('fields.articleDetails')}</label>
            <input id="cg-details" value={state.articleDetails} onChange={(e) => set('articleDetails', e.target.value)} placeholder="12(3), 45-60" className="field" autoComplete="off" />
          </div>
        )}
        {(state.type === 'website' || state.type === 'article') && (
          <div>
            <label htmlFor="cg-url" className="label">
              URL {state.type === 'website' ? '' : `(${tCommon('optional')})`}
            </label>
            <input id="cg-url" value={state.url} onChange={(e) => set('url', e.target.value)} placeholder="https://…" className="field" autoComplete="off" />
          </div>
        )}
        {state.type === 'website' && (
          <div>
            <label htmlFor="cg-access" className="label">
              {t('fields.accessDate')} ({tCommon('optional')})
            </label>
            <input id="cg-access" value={state.accessDate} onChange={(e) => set('accessDate', e.target.value)} placeholder="18 December 2026" className="field" autoComplete="off" />
          </div>
        )}
      </div>

      {/* Result */}
      <div className="mt-6" aria-live="polite">
        {!validation.ok && (
          <Alert kind="info">{t('missingFields', {fields: validation.missing.map(fieldLabel).join(', ')})}</Alert>
        )}
        {citation && (
          <div className="rounded-xl border border-primary-200 bg-primary-50/60 p-4 dark:border-primary-900 dark:bg-primary-900/20">
            <p className="label">{t('resultLabel', {style: state.style.toUpperCase()})}</p>
            <p className="font-serif leading-relaxed">{citation}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CopyButton getText={() => citation} />
              <span className="text-xs text-muted">{t('copyHint')}</span>
            </div>
          </div>
        )}
      </div>

      <Alert kind="info" className="mt-4">
        {t('verifyDisclaimer')}
      </Alert>
    </div>
  );
}

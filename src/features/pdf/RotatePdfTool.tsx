'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {DropZone} from '@/components/shared/DropZone';
import {Alert} from '@/components/shared/Alert';
import {formatBytes} from '@/config/limits';
import {rotatePdfInWorker} from '@/lib/pdf/pdfClient';
import {PdfError, loadPdf, type LoadedPdf} from '@/lib/pdf/pdfjs';
import {downloadBlob} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {PagePreviewGrid} from './PagePreviewGrid';
import {Download, FileText, RotateCw} from 'lucide-react';

/** Tool 12 — PDF Rotator with page previews and per-page rotation. */
export default function RotatePdfTool() {
  const t = useTranslations('rotatePdf.ui');
  const tCommon = useTranslations('common');
  const [file, setFile] = useState<File | null>(null);
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [mode, setMode] = useState<'relative' | 'absolute'>('relative');
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Blob | null>(null);

  async function onFile(f: File) {
    setError(null);
    setResult(null);
    setRotations({});
    setSelected(new Set());
    setFile(f);
    try {
      const buffer = await f.arrayBuffer();
      const loaded = await loadPdf(buffer);
      if (loaded.numPages > 200) {
        loaded.close();
        setFile(null);
        setError(tCommon('tooManyPages', {count: String(loaded.numPages), max: '200'}));
        return;
      }
      setPdf(loaded);
    } catch (e) {
      setFile(null);
      if (e instanceof PdfError && e.kind === 'password-protected') {
        setError(tCommon('passwordProtected'));
      } else {
        setError(tCommon('invalidFile', {type: 'PDF'}));
      }
    }
  }

  function toggle(page: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(page)) next.delete(page);
      else next.add(page);
      return next;
    });
  }

  const allSelected = pdf ? selected.size === pdf.numPages : false;

  function toggleAll() {
    if (!pdf) return;
    setSelected(allSelected ? new Set() : new Set(Array.from({length: pdf.numPages}, (_, i) => i + 1)));
  }

  async function apply() {
    if (!file || !pdf) return;
    setBusy(true);
    setError(null);
    toolEvents.use('rotate-pdf');
    try {
      const buffer = await file.arrayBuffer();
      const target = selected.size === 0 || allSelected ? 'all' : [...selected].sort((a, b) => a - b);
      // Heavy pdf-lib work runs in a Web Worker (see lib/pdf/pdfClient).
      const r = (await rotatePdfInWorker(buffer, target, angle, mode, pdf.numPages)).result;
      const blob = new Blob([r.bytes as BlobPart], {type: 'application/pdf'});
      setResult(blob);
      setRotations(r.applied);
      toolEvents.success('rotate-pdf');
    } catch (e) {
      if (e instanceof PdfError && e.kind === 'password-protected') {
        setError(tCommon('passwordProtected'));
      } else {
        setError(tCommon('processingError'));
      }
      toolEvents.error('rotate-pdf', 'rotate');
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    await pdf?.close();
    setPdf(null);
    setFile(null);
    setResult(null);
    setSelected(new Set());
    setRotations({});
    setMode('relative');
    setAngle(90);
  }

  return (
    <div className="card p-4 sm:p-6">
      {!file && <DropZone accept="application/pdf,.pdf" family="pdf" onFile={onFile} />}

      {error && (
        <Alert kind="error" className="mt-4">
          {error}
        </Alert>
      )}

      {pdf && file && (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-subtle bg-card p-4">
            <span className="grid size-10 place-items-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <FileText aria-hidden className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{file.name}</span>
              <span className="block text-sm text-muted">
                {formatBytes(file.size)} · {t('pagesTotal', {count: pdf.numPages})}
              </span>
            </span>
            <button type="button" className="btn-secondary" onClick={reset}>
              {tCommon('changeFile')}
            </button>
          </div>

          {/* Controls */}
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <div>
              <p className="label mb-1.5">{t('angleLabel')}</p>
              <div className="flex gap-1.5" role="group">
                {([90, 180, 270] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAngle(a)}
                    aria-pressed={angle === a}
                    className={`cursor-pointer rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      angle === a
                        ? 'border-primary-600 bg-primary-600 text-white'
                        : 'border-border-subtle bg-card text-muted hover:bg-surface-hover'
                    }`}
                  >
                    {a}°
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="label mb-1.5">{t('modeLabel')}</p>
              <div className="flex gap-1.5" role="group">
                {(['relative', 'absolute'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    aria-pressed={mode === m}
                    className={`cursor-pointer rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      mode === m
                        ? 'border-primary-600 bg-primary-600 text-white'
                        : 'border-border-subtle bg-card text-muted hover:bg-surface-hover'
                    }`}
                  >
                    {t(m)}
                  </button>
                ))}
              </div>
            </div>
            <div className="ms-auto flex items-center gap-2">
              <span className="text-sm text-muted">
                {t('selectedCount', {count: selected.size})}
              </span>
              <button type="button" className="btn-secondary px-3 py-1.5 text-sm" onClick={toggleAll}>
                {allSelected ? t('deselectAll') : t('selectAll')}
              </button>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted">{t('noSelectionNote')}</p>

          {/* Preview */}
          <div className="mt-4">
            <PagePreviewGrid
              pdf={pdf}
              numPages={pdf.numPages}
              selected={selected}
              onToggle={toggle}
              rotations={rotations}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={apply} disabled={busy}>
              <RotateCw aria-hidden className="size-4" />
              {busy ? tCommon('processing') : t('rotateButton')}
            </button>
          </div>

          {result && (
            <div className="mt-5 space-y-3">
              <Alert kind="success">{t('rotatedOk')}</Alert>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  downloadBlob(result, 'rotated.pdf');
                  toolEvents.download('rotate-pdf');
                }}
              >
                <Download aria-hidden className="size-4" />
                {t('downloadRotated')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

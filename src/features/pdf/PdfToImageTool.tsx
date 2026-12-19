'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {DropZone} from '@/components/shared/DropZone';
import {Alert} from '@/components/shared/Alert';
import {formatBytes} from '@/config/limits';
import {PdfError, loadPdf, renderPageToCanvas, type LoadedPdf} from '@/lib/pdf/pdfjs';
import {downloadBlob} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {PagePreviewGrid} from './PagePreviewGrid';
import JSZip from 'jszip';
import {Download, FileText} from 'lucide-react';

type Format = 'png' | 'jpeg';

/** Tool 10 — PDF to Image with page selection, quality and ZIP output. */
export default function PdfToImageTool() {
  const t = useTranslations('pdfToImage.ui');
  const tCommon = useTranslations('common');
  const [file, setFile] = useState<File | null>(null);
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [format, setFormat] = useState<Format>('png');
  const [quality, setQuality] = useState(92);
  const [scale, setScale] = useState(1.5);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onFile(f: File) {
    setError(null);
    setFile(f);
    setSelected(new Set());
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
      setSelected(new Set([1]));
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

  async function convert() {
    if (!file || !pdf || selected.size === 0) return;
    setBusy(true);
    setError(null);
    toolEvents.use('pdf-to-image');
    try {
      const pages = [...selected].sort((a, b) => a - b);
      const base = file.name.replace(/\.pdf$/i, '');
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const ext = format === 'png' ? 'png' : 'jpg';

      const blobs: Array<{name: string; blob: Blob}> = [];
      for (const page of pages) {
        setProgress(t('convertingPage', {page, total: pages.length}));
        const canvas = document.createElement('canvas');
        await renderPageToCanvas(pdf.doc, page, scale, canvas);
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), mime, quality / 100);
        });
        blobs.push({name: `${base}-page-${page}.${ext}`, blob});
      }

      if (blobs.length === 1) {
        downloadBlob(blobs[0].blob, blobs[0].name);
      } else {
        // Multiple images: propose a real ZIP archive.
        const zip = new JSZip();
        for (const {name, blob} of blobs) zip.file(name, blob);
        const zipBlob = await zip.generateAsync({type: 'blob'});
        downloadBlob(zipBlob, `${base}-images.zip`);
      }
      toolEvents.success('pdf-to-image');
      toolEvents.download('pdf-to-image');
    } catch {
      setError(tCommon('processingError'));
      toolEvents.error('pdf-to-image', 'convert');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function reset() {
    await pdf?.close();
    setPdf(null);
    setFile(null);
    setSelected(new Set());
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

          <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-3">
            <div>
              <p className="label mb-1.5">{t('formatLabel')}</p>
              <div className="flex gap-1.5" role="group">
                {(['png', 'jpeg'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    aria-pressed={format === f}
                    className={`cursor-pointer rounded-lg border px-3.5 py-1.5 text-sm font-medium uppercase transition-colors ${
                      format === f
                        ? 'border-primary-600 bg-primary-600 text-white'
                        : 'border-border-subtle bg-card text-muted hover:bg-surface-hover'
                    }`}
                  >
                    {f === 'jpeg' ? 'JPG' : f}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="pti-quality" className="label mb-1.5">
                {t('qualityLabel')}
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="pti-quality"
                  type="range"
                  min={40}
                  max={100}
                  value={quality}
                  disabled={format === 'png'}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-32 accent-[var(--color-primary-600)]"
                />
                <span className="text-sm tabular-nums text-muted">
                  {format === 'png' ? '—' : `${quality}%`}
                </span>
              </div>
            </div>
            <div>
              <label htmlFor="pti-scale" className="label mb-1.5">
                {t('scaleLabel')}
              </label>
              <select
                id="pti-scale"
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="field w-40 py-1.5"
              >
                <option value={1}>{t('scale1x')}</option>
                <option value={1.5}>{t('scale15x')}</option>
                <option value={2}>{t('scale2x')}</option>
                <option value={3}>{t('scale3x')}</option>
              </select>
            </div>
            <div className="ms-auto flex items-center gap-2">
              <span className="text-sm text-muted">
                {t('selectedCount', {count: selected.size})}
              </span>
              <button
                type="button"
                className="btn-secondary px-3 py-1.5 text-sm"
                onClick={() =>
                  setSelected(allSelected ? new Set() : new Set(Array.from({length: pdf.numPages}, (_, i) => i + 1)))
                }
              >
                {allSelected ? t('deselectAll') : t('selectAll')}
              </button>
            </div>
          </div>

          <div className="mt-4">
            <PagePreviewGrid pdf={pdf} numPages={pdf.numPages} selected={selected} onToggle={toggle} />
          </div>

          <button
            type="button"
            className="btn-primary mt-5"
            onClick={convert}
            disabled={busy || selected.size === 0}
          >
            <Download aria-hidden className="size-4" />
            {busy ? progress ?? tCommon('processing') : t('convertButton', {count: selected.size})}
          </button>
        </>
      )}
    </div>
  );
}

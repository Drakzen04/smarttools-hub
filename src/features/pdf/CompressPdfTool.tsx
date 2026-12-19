'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {DropZone} from '@/components/shared/DropZone';
import {Alert} from '@/components/shared/Alert';
import {formatBytes} from '@/config/limits';
import {compressPdfLosslessInWorker} from '@/lib/pdf/pdfClient';
import {PdfError, loadPdf, renderPageToCanvas} from '@/lib/pdf/pdfjs';
import {downloadBlob} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {PDFDocument} from 'pdf-lib';
import {Download, FileText} from 'lucide-react';

type Level = 'lossless' | 'strong150' | 'strong96';

/**
 * Tool 9 — PDF Compressor.
 * Lossless = pdf-lib re-save. Strong = rasterize each page through
 * pdf.js at 150/96 DPI and rebuild a JPEG-based PDF. The reported
 * result is always honest: if the file did not shrink, the user is
 * told so and the original is kept for download.
 */
export default function CompressPdfTool() {
  const t = useTranslations('compressPdf.ui');
  const tCommon = useTranslations('common');
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<Level>('lossless');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [result, setResult] = useState<{
    bytes: Blob;
    originalSize: number;
    newSize: number;
    reductionPercent: number;
    actuallySmaller: boolean;
    keptOriginal: boolean;
  } | null>(null);

  async function onFile(f: File) {
    setError(null);
    setResult(null);
    setFile(f);
  }

  async function compress() {
    if (!file) return;
    setBusy(true);
    setError(null);
    toolEvents.use('compress-pdf');
    try {
      const buffer = await file.arrayBuffer();
      if (level === 'lossless') {
        // Heavy pdf-lib work runs in a Web Worker (see lib/pdf/pdfClient).
        const r = (await compressPdfLosslessInWorker(buffer)).result;
        const blob = new Blob([r.bytes as BlobPart], {type: 'application/pdf'});
        setResult({
          bytes: r.actuallySmaller ? blob : new Blob([buffer], {type: 'application/pdf'}),
          originalSize: r.originalSize,
          newSize: r.actuallySmaller ? r.newSize : r.originalSize,
          reductionPercent: r.actuallySmaller ? r.reductionPercent : 0,
          actuallySmaller: r.actuallySmaller,
          keptOriginal: !r.actuallySmaller
        });
      } else {
        // Rasterize: each page becomes a JPEG at the chosen DPI.
        const dpi = level === 'strong150' ? 150 : 96;
        const quality = 0.75;
        const {doc, numPages, close} = await loadPdf(buffer);
        const out = await PDFDocument.create();
        for (let p = 1; p <= numPages; p++) {
          setProgress(t('processingPage', {page: p, total: numPages}));
          const canvas = document.createElement('canvas');
          const scale = dpi / 72;
          const {width, height} = await renderPageToCanvas(doc, p, scale, canvas);
          const jpegBlob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/jpeg', quality);
          });
          const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
          const image = await out.embedJpg(jpegBytes);
          const page = out.addPage([width, height]);
          page.drawImage(image, {x: 0, y: 0, width, height});
        }
        await close();
        const saved = await out.save({useObjectStreams: true});
        const newBlob = new Blob([saved as BlobPart], {type: 'application/pdf'});
        const actuallySmaller = newBlob.size < buffer.byteLength;
        setResult({
          bytes: actuallySmaller ? newBlob : new Blob([buffer], {type: 'application/pdf'}),
          originalSize: buffer.byteLength,
          newSize: actuallySmaller ? newBlob.size : buffer.byteLength,
          reductionPercent: actuallySmaller
            ? Math.round((1 - newBlob.size / buffer.byteLength) * 100)
            : 0,
          actuallySmaller,
          keptOriginal: !actuallySmaller
        });
      }
      toolEvents.success('compress-pdf');
    } catch (e) {
      if (e instanceof PdfError && e.kind === 'password-protected') {
        setError(tCommon('passwordProtected'));
      } else {
        setError(tCommon('processingError'));
      }
      toolEvents.error('compress-pdf', 'compress');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <div className="card p-4 sm:p-6">
      {!file && <DropZone accept="application/pdf,.pdf" family="pdf" onFile={onFile} />}

      {file && !result && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-subtle bg-card p-4">
          <span className="grid size-10 place-items-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
            <FileText aria-hidden className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{file.name}</span>
            <span className="block text-sm text-muted">{formatBytes(file.size)}</span>
          </span>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setFile(null);
              setError(null);
            }}
          >
            {tCommon('changeFile')}
          </button>
        </div>
      )}

      {file && !result && (
        <fieldset className="mt-5">
          <legend className="label">{t('levelLabel')}</legend>
          <div className="space-y-2">
            {(
              [
                ['lossless', 'losslessTitle', 'losslessDesc'],
                ['strong150', 'strong150Title', 'strong150Desc'],
                ['strong96', 'strong96Title', 'strong96Desc']
              ] as const
            ).map(([value, titleKey, descKey]) => (
              <label
                key={value}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                  level === value
                    ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-900/20'
                    : 'border-border-subtle hover:bg-surface-hover/50'
                }`}
              >
                <input
                  type="radio"
                  name="compress-level"
                  value={value}
                  checked={level === value}
                  onChange={() => setLevel(value)}
                  className="mt-1 size-4 accent-[var(--color-primary-600)]"
                />
                <span>
                  <span className="block text-sm font-medium">{t(titleKey)}</span>
                  <span className="block text-sm text-muted">{t(descKey)}</span>
                </span>
              </label>
            ))}
          </div>

          {/* Honest warning BEFORE processing: rasterization levels
              convert pages to images — text, links and vectors are lost. */}
          {level !== 'lossless' && (
            <Alert kind="warning" className="mt-4">
              {t('rasterWarning')}
            </Alert>
          )}

          <button type="button" className="btn-primary mt-4" onClick={compress} disabled={busy}>
            {busy ? progress ?? tCommon('processing') : t('compressButton')}
          </button>
          <p className="mt-3 text-xs text-muted">{t('dependsOnContent')}</p>
        </fieldset>
      )}

      {error && (
        <Alert kind="error" className="mt-4">
          {error}
        </Alert>
      )}

      {result && (
        <div className="mt-5 space-y-4">
          <Alert kind={result.actuallySmaller ? 'success' : 'info'}>
            {result.actuallySmaller ? (
              <>
                <p className="font-medium">{t('reduced', {percent: result.reductionPercent})}</p>
                <p className="mt-1 text-sm">
                  {formatBytes(result.originalSize)} → {formatBytes(result.newSize)}
                </p>
              </>
            ) : (
              <p>{t('notReduced')}</p>
            )}
          </Alert>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                downloadBlob(result.bytes, 'compressed.pdf');
                toolEvents.download('compress-pdf');
              }}
            >
              <Download aria-hidden className="size-4" />
              {result.actuallySmaller ? t('downloadCompressed') : t('downloadOriginal')}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setFile(null);
                setResult(null);
              }}
            >
              {tCommon('reset')}
            </button>
          </div>
          <p className="text-xs text-muted">{t('resultNote')}</p>
        </div>
      )}
    </div>
  );
}

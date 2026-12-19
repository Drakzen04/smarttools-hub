'use client';

import {useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {DropZone} from '@/components/shared/DropZone';
import {Alert} from '@/components/shared/Alert';
import {formatBytes, limits} from '@/config/limits';
import {parseRangeGroups, type RangeGroup} from '@/lib/pdf/operations';
import {splitPdfInWorker} from '@/lib/pdf/pdfClient';
import {PdfError, loadPdf} from '@/lib/pdf/pdfjs';
import {downloadBlob} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {Download, FileArchive, FileText} from 'lucide-react';

interface ExtractedDoc {
  label: string;
  blob: Blob;
  pages: number;
}

/**
 * Tool 11 — PDF Splitter, 100% local.
 * Each comma-separated part of the input ("1-3, 5, 8-10") becomes its
 * OWN document (cahier des charges, outil 11); a single range still
 * produces a single PDF. Several documents can be downloaded one by
 * one or together as a ZIP archive.
 */
export default function SplitPdfTool() {
  const t = useTranslations('splitPdf.ui');
  const tCommon = useTranslations('common');
  const [file, setFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [ranges, setRanges] = useState('');
  const [busy, setBusy] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractedDoc[] | null>(null);

  /** Translates a parseRangeGroups error into a UI message. */
  function rangeError(e: Error): string {
    const msg = e.message;
    if (msg.startsWith('invalid-page')) return t('errorPageNotFound', {max: numPages});
    if (msg.startsWith('invalid-range')) return t('errorRange');
    if (msg.startsWith('too-many-documents')) {
      const max = msg.split(':')[2] ?? String(limits.pdfSplitMaxDocuments);
      return t('errorTooMany', {max});
    }
    return t('errorFormat');
  }

  /** Live validation + preview of the output documents (derived, no effect). */
  const preview = useMemo<{error: string | null; groups: RangeGroup[]} | null>(() => {
    if (!ranges.trim()) return null;
    try {
      const groups = parseRangeGroups(ranges, numPages, limits.pdfSplitMaxDocuments);
      return {error: null, groups};
    } catch (e) {
      return {error: rangeError(e as Error), groups: []};
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t depends on numPages, both listed
  }, [ranges, numPages, t]);

  async function onFile(f: File) {
    setError(null);
    setResult(null);
    setFile(f);
    try {
      const buffer = await f.arrayBuffer();
      const {numPages, close} = await loadPdf(buffer);
      if (numPages > limits.pdfMaxPages) {
        close();
        setError(tCommon('tooManyPages', {count: String(numPages), max: String(limits.pdfMaxPages)}));
        setFile(null);
        return;
      }
      setNumPages(numPages);
      await close();
    } catch (e) {
      setFile(null);
      if (e instanceof PdfError && e.kind === 'password-protected') {
        setError(tCommon('passwordProtected'));
      } else {
        setError(tCommon('invalidFile', {type: 'PDF'}));
      }
    }
  }

  async function extract() {
    if (!file || !ranges.trim()) return;
    setBusy(true);
    setError(null);
    toolEvents.use('split-pdf');
    try {
      const buffer = await file.arrayBuffer();
      // Heavy pdf-lib work runs in a Web Worker (see lib/pdf/pdfClient).
      const {result: split} = await splitPdfInWorker(buffer, ranges, numPages);
      // Page counts come from the parsed groups (same order as documents).
      const groups = parseRangeGroups(ranges, numPages, limits.pdfSplitMaxDocuments);
      setResult(
        split.documents.map((doc, i) => ({
          label: doc.label,
          blob: new Blob([doc.bytes as BlobPart], {type: 'application/pdf'}),
          pages: groups[i]?.indices.length ?? 0
        }))
      );
      toolEvents.success('split-pdf');
    } catch (e) {
      const msg = (e as Error).message ?? '';
      if (msg.startsWith('invalid-page')) setError(t('errorPageNotFound', {max: numPages}));
      else if (msg.startsWith('invalid-range')) setError(t('errorRange'));
      else if (msg.startsWith('too-many-documents'))
        setError(t('errorTooMany', {max: String(limits.pdfSplitMaxDocuments)}));
      else if (msg.startsWith('invalid-format')) setError(t('errorFormat'));
      else setError(tCommon('processingError'));
      toolEvents.error('split-pdf', 'split');
    } finally {
      setBusy(false);
    }
  }

  /** Downloads every extracted document inside a single ZIP archive. */
  async function downloadZip(docs: ExtractedDoc[]) {
    setZipping(true);
    try {
      const {default: JSZip} = await import('jszip');
      const zip = new JSZip();
      docs.forEach((doc) => zip.file(`split-${doc.label}.pdf`, doc.blob));
      const archive = await zip.generateAsync({type: 'blob'});
      downloadBlob(archive, 'split-documents.zip');
      toolEvents.download('split-pdf');
    } finally {
      setZipping(false);
    }
  }

  const valid = ranges.trim() !== '' && preview !== null && preview.error === null && numPages > 0;

  return (
    <div className="card p-4 sm:p-6">
      {!file && <DropZone accept="application/pdf,.pdf" family="pdf" onFile={onFile} />}

      {error && (
        <Alert kind="error" className="mt-4">
          {error}
        </Alert>
      )}

      {file && !result && (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-subtle bg-card p-4">
            <span className="grid size-10 place-items-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <FileText aria-hidden className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{file.name}</span>
              <span className="block text-sm text-muted">
                {formatBytes(file.size)} · {t('pagesTotal', {count: numPages})}
              </span>
            </span>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setFile(null);
                setRanges('');
              }}
            >
              {tCommon('changeFile')}
            </button>
          </div>

          <div className="mt-5">
            <label htmlFor="split-ranges" className="label">
              {t('rangesLabel')}
            </label>
            <input
              id="split-ranges"
              type="text"
              value={ranges}
              onChange={(e) => setRanges(e.target.value)}
              placeholder={t('rangesPlaceholder')}
              aria-describedby="split-hint"
              className={`field ${preview?.error ? 'border-red-400' : ''}`}
              autoComplete="off"
            />
            <p id="split-hint" className="mt-1.5 text-xs text-muted">
              {t('rangesHint', {count: numPages})}
            </p>
            {preview?.error && (
              <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
                {preview.error}
              </p>
            )}
            {preview && !preview.error && (
              <p className="mt-2 text-sm text-muted">
                {t('previewCount', {
                  count: preview.groups.length,
                  pages: preview.groups.reduce((sum, g) => sum + g.indices.length, 0)
                })}
              </p>
            )}
          </div>

          <button
            type="button"
            className="btn-primary mt-4"
            onClick={extract}
            disabled={!valid || busy}
          >
            {busy ? tCommon('processing') : t('extractButton')}
          </button>
        </>
      )}

      {result && (
        <div className="mt-5 space-y-4">
          <Alert kind="success">
            <p className="font-medium">
              {t('extractedOk', {count: result.length})}
            </p>
          </Alert>

          <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle">
            {result.map((doc) => (
              <li key={doc.label} className="flex flex-wrap items-center gap-3 p-3.5">
                <span className="grid size-9 place-items-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                  <FileText aria-hidden className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">split-{doc.label}.pdf</span>
                  <span className="block text-xs text-muted">
                    {t('docPages', {count: doc.pages})} · {formatBytes(doc.blob.size)}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    downloadBlob(doc.blob, `split-${doc.label}.pdf`);
                    toolEvents.download('split-pdf');
                  }}
                >
                  <Download aria-hidden className="size-4" />
                  {t('downloadDoc')}
                </button>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2">
            {result.length > 1 && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => downloadZip(result)}
                disabled={zipping}
              >
                <FileArchive aria-hidden className="size-4" />
                {zipping ? tCommon('processing') : t('downloadZip', {count: result.length})}
              </button>
            )}
            {result.length === 1 && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  downloadBlob(result[0].blob, `split-${result[0].label}.pdf`);
                  toolEvents.download('split-pdf');
                }}
              >
                <Download aria-hidden className="size-4" />
                {t('downloadSplit')}
              </button>
            )}
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setFile(null);
                setRanges('');
                setResult(null);
              }}
            >
              {tCommon('reset')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

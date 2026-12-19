'use client';

import {useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {DropZone} from '@/components/shared/DropZone';
import {Alert} from '@/components/shared/Alert';
import {formatBytes} from '@/config/limits';
import {limits} from '@/config/limits';
import {mergePdfsInWorker} from '@/lib/pdf/pdfClient';
import {downloadBlob} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {PDFDocument} from 'pdf-lib';
import {ArrowDown, ArrowUp, FileText, Merge, Trash2, Download} from 'lucide-react';

interface PdfItem {
  id: string;
  file: File;
  size: number;
  pages: number | null;
}

/** Tool 8 — PDF Merger: add, reorder, remove, merge, download. */
export default function MergePdfTool() {
  const t = useTranslations('mergePdf.ui');
  const tCommon = useTranslations('common');
  const [items, setItems] = useState<PdfItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{size: number} | null>(null);
  const counter = useRef(0);

  async function addFiles(files: File[]) {
    setError(null);
    setResult(null);
    if (items.length + files.length > limits.pdfMergeMaxFiles) {
      setError(tCommon('tooManyFiles', {max: String(limits.pdfMergeMaxFiles)}));
      return;
    }
    const enriched: PdfItem[] = [];
    for (const file of files) {
      try {
        // Real page count via pdf-lib (also validates the file).
        const pages = await (async () => {
          const doc = await PDFDocument.load(await file.arrayBuffer(), {
            ignoreEncryption: false
          });
          return doc.getPageCount();
        })();
        enriched.push({
          id: `f${++counter.current}`,
          file,
          size: file.size,
          pages
        });
      } catch {
        setError(t('invalidOrProtected', {name: file.name}));
      }
    }
    setItems((prev) => [...prev, ...enriched]);
  }

  function move(index: number, direction: -1 | 1) {
    setItems((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function merge() {
    if (items.length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const buffers = await Promise.all(items.map((item) => item.file.arrayBuffer()));
      // Heavy pdf-lib work runs in a Web Worker (see lib/pdf/pdfClient).
      const merged = (await mergePdfsInWorker(buffers)).result;
      const blob = new Blob([merged as BlobPart], {type: 'application/pdf'});
      setResult({size: blob.size});
      downloadBlob(blob, 'merged.pdf');
      toolEvents.success('merge-pdf');
      toolEvents.download('merge-pdf');
    } catch {
      setError(tCommon('processingError'));
      toolEvents.error('merge-pdf', 'merge');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card p-4 sm:p-6">
      <DropZone
        accept="application/pdf,.pdf"
        family="pdf"
        allowMultiple
        onFiles={addFiles}
      />

      {error && (
        <Alert kind="error" className="mt-4">
          {error}
        </Alert>
      )}

      {items.length > 0 && (
        <div className="mt-5">
          <h3 className="label">
            {t('fileList', {count: items.length})}
          </h3>
          <ol className="space-y-2">
            {items.map((item, index) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-lg border border-border-subtle bg-card p-3"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                  <FileText aria-hidden className="size-4.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.file.name}</span>
                  <span className="block text-xs text-muted">
                    {formatBytes(item.size)}
                    {item.pages !== null && ` · ${t('pagesCount', {count: item.pages})}`}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    className="btn-ghost grid size-8 place-items-center p-0"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={tCommon('moveUp')}
                    title={tCommon('moveUp')}
                  >
                    <ArrowUp aria-hidden className="size-4" />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost grid size-8 place-items-center p-0"
                    onClick={() => move(index, 1)}
                    disabled={index === items.length - 1}
                    aria-label={tCommon('moveDown')}
                    title={tCommon('moveDown')}
                  >
                    <ArrowDown aria-hidden className="size-4" />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost grid size-8 place-items-center p-0 text-red-600"
                    onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
                    aria-label={tCommon('remove')}
                    title={tCommon('remove')}
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={merge}
              disabled={items.length < 2 || busy}
            >
              <Merge aria-hidden className="size-4" />
              {busy ? tCommon('processing') : t('mergeButton')}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setItems([])}>
              {tCommon('reset')}
            </button>
          </div>
        </div>
      )}

      {result && (
        <Alert kind="success" className="mt-4">
          <p className="font-medium">{t('mergedOk', {size: formatBytes(result.size)})}</p>
          <p className="mt-1 text-sm">{t('downloadStarted')}</p>
        </Alert>
      )}

      <p className="mt-4 flex items-center gap-2 text-xs text-muted">
        <Download aria-hidden className="size-3.5" />
        {t('orderNote')}
      </p>
    </div>
  );
}

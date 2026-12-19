'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {DropZone} from '@/components/shared/DropZone';
import {Alert} from '@/components/shared/Alert';
import {formatBytes} from '@/config/limits';
import type {FileKind} from '@/lib/validation/file';
import {processImage} from '@/lib/image/imageClient';
import {downloadBlob} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {Download, ImageDown, RefreshCw} from 'lucide-react';

/** Tool 13 — Image Compressor with honest before/after comparison. */
export default function ImageCompressorTool() {
  const t = useTranslations('imageCompressor.ui');
  const tCommon = useTranslations('common');
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<FileKind>('jpeg');
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [quality, setQuality] = useState(70);
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    width: number;
    height: number;
    reduction: number | null;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(f: File, k: FileKind) {
    setError(null);
    setResult(null);
    setFile(f);
    setKind(k);
    setOriginalUrl(URL.createObjectURL(f));
  }

  async function compress() {
    if (!file) return;
    setBusy(true);
    setError(null);
    toolEvents.use('image-compressor');
    try {
      const output = await processImage(file, kind, {type: 'compress', quality: quality / 100});
      const reduction =
        output.blob.size < file.size
          ? Math.round((1 - output.blob.size / file.size) * 100)
          : null;
      setResult({
        blob: output.blob,
        url: URL.createObjectURL(output.blob),
        width: output.width,
        height: output.height,
        reduction
      });
      toolEvents.success('image-compressor');
    } catch {
      setError(tCommon('processingError'));
      toolEvents.error('image-compressor', 'compress');
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    if (result) URL.revokeObjectURL(result.url);
    setFile(null);
    setResult(null);
    setOriginalUrl(null);
  }

  return (
    <div className="card p-4 sm:p-6">
      {!file && <DropZone accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" family="image" onFile={onFile} />}

      {error && <Alert kind="error" className="mt-4">{error}</Alert>}

      {file && (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-subtle bg-card p-4">
            <span className="grid size-10 place-items-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-900/40">
              <ImageDown aria-hidden className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{file.name}</span>
              <span className="block text-sm text-muted">{formatBytes(file.size)}</span>
            </span>
            <button type="button" className="btn-secondary" onClick={reset}>
              {tCommon('changeFile')}
            </button>
          </div>

          <div className="mt-5">
            <label htmlFor="ic-quality" className="label">
              {t('qualityLabel')} — <span className="tabular-nums">{quality}%</span>
            </label>
            <input
              id="ic-quality"
              type="range"
              min={10}
              max={95}
              value={quality}
              onChange={(e) => {
                setQuality(Number(e.target.value));
                setResult(null);
              }}
              className="w-full accent-[var(--color-primary-600)]"
            />
            <p className="mt-1 text-xs text-muted">{t('qualityHint')}</p>
          </div>

          <button type="button" className="btn-primary mt-4" onClick={compress} disabled={busy}>
            <RefreshCw aria-hidden className={`size-4 ${busy ? 'animate-spin' : ''}`} />
            {busy ? tCommon('processing') : t('compressButton')}
          </button>

          {result && (
            <div className="mt-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <figure>
                  <figcaption className="label">{t('before')} — {formatBytes(file.size)}</figcaption>
                  {/* eslint-disable-next-line @next/next/no-img-element -- runtime-generated data:/blob: URL, not optimizable by next/image */}
                  <img src={originalUrl!} alt={t('beforeAlt')} className="mt-1 w-full rounded-lg border border-border-subtle object-contain" />
                </figure>
                <figure>
                  <figcaption className="label">
                    {t('after')} — {formatBytes(result.blob.size)}
                    {result.reduction !== null && (
                      <span className="ms-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        −{result.reduction}%
                      </span>
                    )}
                  </figcaption>
                  {/* eslint-disable-next-line @next/next/no-img-element -- runtime-generated data:/blob: URL, not optimizable by next/image */}
                  <img src={result.url} alt={t('afterAlt')} className="mt-1 w-full rounded-lg border border-border-subtle object-contain" />
                </figure>
              </div>

              {result.reduction === null && (
                <Alert kind="info" className="mt-4">
                  {t('notSmaller')}
                </Alert>
              )}

              <button
                type="button"
                className="btn-primary mt-4"
                onClick={() => {
                  const ext = kind === 'jpeg' ? 'jpg' : kind;
                  downloadBlob(result.reduction !== null ? result.blob : file, `compressed.${ext === 'png' ? 'png' : ext === 'webp' ? 'webp' : 'jpg'}`);
                  toolEvents.download('image-compressor');
                }}
              >
                <Download aria-hidden className="size-4" />
                {result.reduction !== null ? t('downloadCompressed') : t('downloadOriginal')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

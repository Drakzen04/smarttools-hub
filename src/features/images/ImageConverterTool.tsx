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
import {Download, RefreshCw} from 'lucide-react';

type Format = 'image/jpeg' | 'image/png' | 'image/webp';

/** Tool 14 — Image Converter (JPG / PNG / WebP). */
export default function ImageConverterTool() {
  const t = useTranslations('imageConverter.ui');
  const tCommon = useTranslations('common');
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<FileKind>('jpeg');
  const [format, setFormat] = useState<Format>('image/webp');
  const [quality, setQuality] = useState(90);
  const [result, setResult] = useState<{blob: Blob; url: string; width: number; height: number} | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // JPG has no alpha channel: warn before flattening transparency.
  const willFlatten =
    format === 'image/jpeg' && (kind === 'png' || kind === 'webp');

  async function onFile(f: File, k: FileKind) {
    setError(null);
    setResult(null);
    setFile(f);
    setKind(k);
  }

  async function convert() {
    if (!file) return;
    setBusy(true);
    setError(null);
    toolEvents.use('image-converter');
    try {
      const output = await processImage(file, kind, {
        type: 'convert',
        format,
        quality: quality / 100
      });
      setResult({
        blob: output.blob,
        url: URL.createObjectURL(output.blob),
        width: output.width,
        height: output.height
      });
      toolEvents.success('image-converter');
    } catch {
      setError(tCommon('processingError'));
      toolEvents.error('image-converter', 'convert');
    } finally {
      setBusy(false);
    }
  }

  const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp';

  return (
    <div className="card p-4 sm:p-6">
      {!file && <DropZone accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" family="image" onFile={onFile} />}

      {error && <Alert kind="error" className="mt-4">{error}</Alert>}

      {file && (
        <>
          <p className="text-sm text-muted">
            {t('sourceIs', {name: file.name, size: formatBytes(file.size)})}
          </p>

          <fieldset className="mt-4">
            <legend className="label">{t('formatLabel')}</legend>
            <div className="flex flex-wrap gap-1.5" role="group">
              {(
                [
                  ['image/jpeg', 'JPG'],
                  ['image/png', 'PNG'],
                  ['image/webp', 'WebP']
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setFormat(value);
                    setResult(null);
                  }}
                  aria-pressed={format === value}
                  className={`cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                    format === value
                      ? 'border-primary-600 bg-primary-600 text-white'
                      : 'border-border-subtle bg-card text-muted hover:bg-surface-hover'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          {format !== 'image/png' && (
            <div className="mt-4">
              <label htmlFor="iconv-quality" className="label">
                {t('qualityLabel')} — <span className="tabular-nums">{quality}%</span>
              </label>
              <input
                id="iconv-quality"
                type="range"
                min={40}
                max={100}
                value={quality}
                onChange={(e) => {
                  setQuality(Number(e.target.value));
                  setResult(null);
                }}
                className="w-full accent-[var(--color-primary-600)]"
              />
            </div>
          )}

          {willFlatten && (
            <Alert kind="info" className="mt-4">
              {t('flattenWarning')}
            </Alert>
          )}

          <button type="button" className="btn-primary mt-4" onClick={convert} disabled={busy}>
            <RefreshCw aria-hidden className={`size-4 ${busy ? 'animate-spin' : ''}`} />
            {busy ? tCommon('processing') : t('convertButton')}
          </button>

          {result && (
            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {ext.toUpperCase()} · {result.width}×{result.height} · {formatBytes(result.blob.size)}
                </span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- runtime-generated data:/blob: URL, not optimizable by next/image */}
              <img
                src={result.url}
                alt={t('resultAlt')}
                className="max-h-80 w-auto rounded-lg border border-border-subtle object-contain"
              />
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  downloadBlob(result.blob, `converted.${ext}`);
                  toolEvents.download('image-converter');
                }}
              >
                <Download aria-hidden className="size-4" />
                {t('download', {format: ext.toUpperCase()})}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

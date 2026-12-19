'use client';

import {useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';
import {DropZone} from '@/components/shared/DropZone';
import {Alert} from '@/components/shared/Alert';
import {formatBytes} from '@/config/limits';
import type {FileKind} from '@/lib/validation/file';
import {processImage} from '@/lib/image/imageClient';
import {downloadBlob} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {clamp} from '@/lib/utils';
import {Download, Link2, Link2Off, RefreshCw} from 'lucide-react';

/** Tool 15 — Image Resizer with optional aspect-ratio lock. */
export default function ImageResizerTool() {
  const t = useTranslations('imageResizer.ui');
  const tCommon = useTranslations('common');
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<FileKind>('jpeg');
  const [original, setOriginal] = useState<{w: number; h: number; url: string} | null>(null);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [lock, setLock] = useState(true);
  const [result, setResult] = useState<{blob: Blob; url: string} | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(f: File, k: FileKind) {
    setError(null);
    setResult(null);
    setFile(f);
    setKind(k);
    const bitmap = await createImageBitmap(f);
    setOriginal({w: bitmap.width, h: bitmap.height, url: URL.createObjectURL(f)});
    setWidth(bitmap.width);
    setHeight(bitmap.height);
  }

  // Aspect lock: changing one side updates the other.
  function onWidth(value: number) {
    const v = clamp(Math.round(value), 1, 10000);
    setWidth(v);
    if (lock && original) setHeight(Math.max(1, Math.round((v / original.w) * original.h)));
    setResult(null);
  }

  function onHeight(value: number) {
    const v = clamp(Math.round(value), 1, 10000);
    setHeight(v);
    if (lock && original) setWidth(Math.max(1, Math.round((v / original.h) * original.w)));
    setResult(null);
  }

  useEffect(() => {
    if (original) document.title = document.title; // no-op keeps hook order stable
  }, [original]);

  async function resize() {
    if (!file || width < 1 || height < 1) return;
    setBusy(true);
    setError(null);
    toolEvents.use('image-resizer');
    try {
      const output = await processImage(file, kind, {
        type: 'resize',
        width,
        height,
        quality: 0.92,
        format: kind === 'png' ? 'image/png' : kind === 'webp' ? 'image/webp' : 'image/jpeg'
      });
      setResult({blob: output.blob, url: URL.createObjectURL(output.blob)});
      toolEvents.success('image-resizer');
    } catch {
      setError(tCommon('processingError'));
      toolEvents.error('image-resizer', 'resize');
    } finally {
      setBusy(false);
    }
  }

  const ext = kind === 'jpeg' ? 'jpg' : kind === 'webp' ? 'webp' : 'png';

  return (
    <div className="card p-4 sm:p-6">
      {!file && <DropZone accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" family="image" onFile={onFile} />}

      {error && <Alert kind="error" className="mt-4">{error}</Alert>}

      {file && original && (
        <>
          <p className="text-sm text-muted">
            {t('originalSize', {width: original.w, height: original.h, size: formatBytes(file.size)})}
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto_1fr_auto]">
            <div>
              <label htmlFor="ir-w" className="label">
                {t('width')}
              </label>
              <input
                id="ir-w"
                type="number"
                min={1}
                max={10000}
                value={width}
                onChange={(e) => onWidth(Number(e.target.value) || 1)}
                className="field"
              />
            </div>
            <button
              type="button"
              onClick={() => setLock((v) => !v)}
              aria-pressed={lock}
              title={lock ? t('lockOn') : t('lockOff')}
              className="mt-8 grid size-10 cursor-pointer place-items-center rounded-lg border border-border-subtle bg-card text-muted transition-colors hover:bg-surface-hover"
            >
              {lock ? (
                <Link2 aria-hidden className="size-4 text-primary-600" />
              ) : (
                <Link2Off aria-hidden className="size-4" />
              )}
            </button>
            <div>
              <label htmlFor="ir-h" className="label">
                {t('height')}
              </label>
              <input
                id="ir-h"
                type="number"
                min={1}
                max={10000}
                value={height}
                onChange={(e) => onHeight(Number(e.target.value) || 1)}
                className="field"
              />
            </div>
            <div className="mt-8">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setWidth(original.w);
                  setHeight(original.h);
                  setResult(null);
                }}
              >
                {t('resetSize')}
              </button>
            </div>
          </div>

          <button type="button" className="btn-primary mt-4" onClick={resize} disabled={busy}>
            <RefreshCw aria-hidden className={`size-4 ${busy ? 'animate-spin' : ''}`} />
            {busy ? tCommon('processing') : t('resizeButton')}
          </button>

          {result && (
            <div className="mt-6 space-y-4">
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
                  downloadBlob(result.blob, `resized-${width}x${height}.${ext}`);
                  toolEvents.download('image-resizer');
                }}
              >
                <Download aria-hidden className="size-4" />
                {t('download')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

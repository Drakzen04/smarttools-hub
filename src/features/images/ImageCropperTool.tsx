'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {DropZone} from '@/components/shared/DropZone';
import {Alert} from '@/components/shared/Alert';
import type {FileKind} from '@/lib/validation/file';
import {processImage} from '@/lib/image/imageClient';
import {downloadBlob, clamp} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {Download, Crop as CropIcon} from 'lucide-react';

interface Selection {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Tool 16 — Image Cropper with touch-friendly selection. */
export default function ImageCropperTool() {
  const t = useTranslations('imageCropper.ui');
  const tCommon = useTranslations('common');
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<FileKind>('jpeg');
  const [image, setImage] = useState<{url: string; w: number; h: number} | null>(null);
  const [ratio, setRatio] = useState<number | null>(null); // null = free
  const [selection, setSelection] = useState<Selection | null>(null);
  const [result, setResult] = useState<{blob: Blob; url: string} | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se';
    startX: number;
    startY: number;
    origin: Selection;
  } | null>(null);

  /** Displayed size of the image inside the container. */
  const [displayed, setDisplayed] = useState({w: 0, h: 0});

  async function onFile(f: File, k: FileKind) {
    setError(null);
    setResult(null);
    setFile(f);
    setKind(k);
    const bitmap = await createImageBitmap(f);
    setImage({url: URL.createObjectURL(f), w: bitmap.width, h: bitmap.height});
    setSelection(null);
  }

  const syncDisplayed = useCallback(() => {
    const img = imgRef.current;
    if (img) setDisplayed({w: img.clientWidth, h: img.clientHeight});
  }, []);

  useEffect(() => {
    syncDisplayed();
    window.addEventListener('resize', syncDisplayed);
    return () => window.removeEventListener('resize', syncDisplayed);
  }, [syncDisplayed, image]);

  /** Initial selection: centered 80% of the image. */
  function initSelection() {
    if (!image) return;
    syncDisplayed();
    const dw = displayed.w || 100;
    const dh = displayed.h || 100;
    const w = dw * 0.8;
    const h = ratio ? (w / ratio) * (ratio >= 1 ? 1 : 1) : dh * 0.8;
    const finalH = ratio ? Math.min(h, dh * 0.95) : dh * 0.8;
    const finalW = ratio ? Math.min(finalH * ratio, dw * 0.95) : w;
    setSelection({
      x: (dw - finalW) / 2,
      y: (dh - finalH) / 2,
      w: finalW,
      h: finalH
    });
  }

  function applyRatio(newRatio: number | null) {
    setRatio(newRatio);
    setResult(null);
    if (!image) return;
    setSelection((sel) => {
      if (!sel) return null;
      if (newRatio === null) return sel;
      // Keep the top-left corner, adjust height to the ratio.
      const h = sel.w / newRatio;
      return {
        ...sel,
        h: Math.min(h, displayed.h - sel.y),
        w: Math.min(sel.w, (displayed.h - sel.y) * newRatio)
      };
    });
  }

  // Note: a plain handler (not a factory) so refs are only touched in events.
  const startDrag = (mode: 'move' | 'nw' | 'ne' | 'sw' | 'se', e: React.PointerEvent) => {
    if (!selection) return;
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origin: {...selection}
    };
  };

  useEffect(() => {
    function onMove(e: PointerEvent) {
      const drag = dragRef.current;
      if (!drag || !selection) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const {origin, mode} = drag;
      let next: Selection;

      if (mode === 'move') {
        next = {
          ...origin,
          x: clamp(origin.x + dx, 0, displayed.w - origin.w),
          y: clamp(origin.y + dy, 0, displayed.h - origin.h)
        };
      } else {
        let x = origin.x;
        let y = origin.y;
        let w = origin.w;
        let h = origin.h;
        if (mode === 'se') {
          w = origin.w + dx;
          h = ratio ? w / ratio : origin.h + dy;
        } else if (mode === 'sw') {
          w = origin.w - dx;
          h = ratio ? w / ratio : origin.h + dy;
          x = origin.x + origin.w - w;
        } else if (mode === 'ne') {
          w = origin.w + dx;
          h = ratio ? w / ratio : origin.h - dy;
          y = origin.y + origin.h - h;
        } else {
          // nw
          w = origin.w - dx;
          h = ratio ? w / ratio : origin.h - dy;
          x = origin.x + origin.w - w;
          y = origin.y + origin.h - h;
        }
        if (w < 16 || h < 16) return;
        next = {
          x: clamp(x, 0, displayed.w),
          y: clamp(y, 0, displayed.h),
          w: clamp(w, 16, displayed.w - clamp(x, 0, displayed.w)),
          h: clamp(h, 16, displayed.h - clamp(y, 0, displayed.h))
        };
      }
      setSelection(next);
      setResult(null);
    }
    function onUp() {
      dragRef.current = null;
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [selection, displayed, ratio]);

  async function crop() {
    if (!file || !image || !selection || displayed.w === 0) return;
    setBusy(true);
    setError(null);
    toolEvents.use('image-cropper');
    try {
      const scale = image.w / displayed.w;
      const cropX = Math.round(selection.x * scale);
      const cropY = Math.round(selection.y * scale);
      const cropW = Math.round(selection.w * scale);
      const cropH = Math.round(selection.h * scale);
      const output = await processImage(file, kind, {
        type: 'crop',
        x: cropX,
        y: cropY,
        width: cropW,
        height: cropH,
        quality: 0.92,
        format: kind === 'png' ? 'image/png' : kind === 'webp' ? 'image/webp' : 'image/jpeg'
      });
      setResult({blob: output.blob, url: URL.createObjectURL(output.blob)});
      toolEvents.success('image-cropper');
    } catch {
      setError(tCommon('processingError'));
      toolEvents.error('image-cropper', 'crop');
    } finally {
      setBusy(false);
    }
  }

  const ext = kind === 'jpeg' ? 'jpg' : kind === 'webp' ? 'webp' : 'png';
  const RATIOS: Array<[string, number | null]> = [
    [t('ratioFree'), null],
    ['1:1', 1],
    ['4:3', 4 / 3],
    ['16:9', 16 / 9],
    ['3:2', 3 / 2]
  ];

  return (
    <div className="card p-4 sm:p-6">
      {!file && <DropZone accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" family="image" onFile={onFile} />}

      {error && <Alert kind="error" className="mt-4">{error}</Alert>}

      {file && image && (
        <>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('ratioLabel')}>
            {RATIOS.map(([label, value]) => (
              <button
                key={label}
                type="button"
                onClick={() => applyRatio(value)}
                aria-pressed={ratio === value}
                className={`cursor-pointer rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  ratio === value
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-border-subtle bg-card text-muted hover:bg-surface-hover'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className="btn-secondary px-3 py-1.5 text-sm"
              onClick={initSelection}
              disabled={!image}
            >
              {t('newSelection')}
            </button>
          </div>

          {/* Crop surface */}
          <div
            ref={containerRef}
            className="relative mt-4 touch-none select-none overflow-hidden rounded-lg border border-border-subtle bg-slate-100 dark:bg-slate-800"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- runtime-generated data:/blob: URL, not optimizable by next/image */}
            <img
              ref={imgRef}
              src={image.url}
              alt={t('imageAlt')}
              onLoad={syncDisplayed}
              className="block max-h-[28rem] w-full object-contain"
              draggable={false}
            />
            {selection && displayed.w > 0 && (
              <>
                {/* Dimmed outside area */}
                <div
                  className="pointer-events-none absolute inset-0 bg-slate-900/50"
                  style={{
                    clipPath: `polygon(
                      0 0, 100% 0, 100% 100%, 0 100%,
                      0 0,
                      ${selection.x}px ${selection.y}px,
                      ${selection.x + selection.w}px ${selection.y}px,
                      ${selection.x + selection.w}px ${selection.y + selection.h}px,
                      ${selection.x}px ${selection.y + selection.h}px,
                      ${selection.x}px ${selection.y}px
                    )`
                  }}
                />
                {/* Selection */}
                <div
                  role="application"
                  aria-label={t('selectionLabel')}
                  tabIndex={0}
                  className="absolute cursor-move border-2 border-primary-500"
                  style={{left: selection.x, top: selection.y, width: selection.w, height: selection.h}}
                  onPointerDown={(e) => startDrag('move', e)}
                  onKeyDown={(e) => {
                    const step = e.shiftKey ? 10 : 2;
                    if (e.key === 'ArrowLeft') setSelection((s) => s && {...s, x: clamp(s.x - step, 0, displayed.w - s.w)});
                    if (e.key === 'ArrowRight') setSelection((s) => s && {...s, x: clamp(s.x + step, 0, displayed.w - s.w)});
                    if (e.key === 'ArrowUp') setSelection((s) => s && {...s, y: clamp(s.y - step, 0, displayed.h - s.h)});
                    if (e.key === 'ArrowDown') setSelection((s) => s && {...s, y: clamp(s.y + step, 0, displayed.h - s.h)});
                  }}
                >
                  {(['nw', 'ne', 'sw', 'se'] as const).map((handle) => (
                    <span
                      key={handle}
                      role="separator"
                      aria-label={handle}
                      onPointerDown={(e) => startDrag(handle, e)}
                      className={`absolute size-4 rounded-sm border-2 border-primary-500 bg-white ${
                        handle === 'nw'
                          ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                          : handle === 'ne'
                            ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                            : handle === 'sw'
                              ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                              : '-bottom-1.5 -right-1.5 cursor-nwse-resize'
                      }`}
                      style={{touchAction: 'none'}}
                    />
                  ))}
                  <span className="absolute inset-x-0 top-1 mx-auto w-fit rounded bg-slate-900/70 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white">
                    {Math.round((selection.w * image.w) / displayed.w)}×
                    {Math.round((selection.h * image.h) / displayed.h)}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={crop}
              disabled={busy || !selection}
            >
              <CropIcon aria-hidden className="size-4" />
              {busy ? tCommon('processing') : t('cropButton')}
            </button>
            {selection && (
              <span className="self-center text-sm text-muted">{t('dragHint')}</span>
            )}
          </div>

          {result && (
            <div className="mt-6 space-y-4">
              <h3 className="label">{t('result')}</h3>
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
                  downloadBlob(result.blob, `cropped.${ext}`);
                  toolEvents.download('image-cropper');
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

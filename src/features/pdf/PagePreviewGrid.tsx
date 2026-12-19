'use client';

/* eslint-disable @next/next/no-img-element -- all images here are runtime-generated data: URLs from pdf.js thumbnails, which next/image cannot optimize. */

import {useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import type {LoadedPdf} from '@/lib/pdf/pdfjs';
import {renderPageToCanvas} from '@/lib/pdf/pdfjs';
import {cn} from '@/lib/utils';

/**
 * Shared pdf.js thumbnail grid with selection + rotation badges,
 * used by the PDF Rotator and PDF-to-Image tools.
 */
export function PagePreviewGrid({
  pdf,
  numPages,
  selected,
  onToggle,
  rotations,
  maxPreview = 200
}: {
  pdf: LoadedPdf;
  numPages: number;
  selected: Set<number>;
  onToggle: (page: number) => void;
  /** Current absolute rotation per page (for the rotator preview). */
  rotations?: Record<number, number>;
  maxPreview?: number;
}) {
  const t = useTranslations('pdfCommon.ui');
  const [thumbs, setThumbs] = useState<Map<number, string>>(new Map());
  const cancelled = useRef(false);

  useEffect(() => {
    cancelled.current = false;
    const count = Math.min(numPages, maxPreview);
    (async () => {
      for (let p = 1; p <= count; p++) {
        if (cancelled.current) return;
        try {
          const canvas = document.createElement('canvas');
          await renderPageToCanvas(pdf.doc, p, 0.18, canvas);
          const url = canvas.toDataURL('image/jpeg', 0.7);
          if (cancelled.current) return;
          setThumbs((prev) => new Map(prev).set(p, url));
        } catch {
          /* a page that fails to preview can still be selected */
        }
      }
    })();
    return () => {
      cancelled.current = true;
    };
  }, [pdf, numPages, maxPreview]);

  if (numPages > maxPreview) {
    return (
      <p className="text-sm text-muted">
        {t('previewLimited', {shown: maxPreview, total: numPages})}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {Array.from({length: numPages}, (_, i) => i + 1).map((page) => {
        const isSelected = selected.has(page);
        const rotation = rotations?.[page] ?? 0;
        return (
          <button
            key={page}
            type="button"
            onClick={() => onToggle(page)}
            aria-pressed={isSelected}
            className={cn(
              'group relative cursor-pointer overflow-hidden rounded-lg border-2 bg-white transition-all',
              isSelected
                ? 'border-primary-600 ring-2 ring-primary-500/30'
                : 'border-border-subtle hover:border-primary-400'
            )}
          >
            <span className="block aspect-[3/4] w-full bg-slate-100">
              {thumbs.get(page) ? (
                <img
                  src={thumbs.get(page)}
                  alt={t('pageAlt', {page})}
                  className="size-full object-cover"
                  style={
                    rotation
                      ? {transform: `rotate(${rotation}deg) scale(${rotation % 180 === 0 ? 1 : 0.72})`}
                      : undefined
                  }
                  loading="lazy"
                />
              ) : (
                <span className="block size-full animate-pulse" />
              )}
            </span>
            <span className="flex items-center justify-between gap-1 px-1.5 py-1 text-xs font-medium">
              <span>{t('page', {page})}</span>
              {rotation ? <span className="text-primary-600">{rotation}°</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

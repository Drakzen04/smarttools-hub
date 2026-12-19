'use client';

import dynamic from 'next/dynamic';
import {useEffect} from 'react';
import type {ComponentType} from 'react';
import {NextIntlClientProvider} from 'next-intl';
import type {ToolId} from '@/config/tools';
import {recordRecentTool} from './FavoriteButton';
import {toolEvents} from '@/lib/analytics/analytics';

/**
 * Lazy tool registry: each interactive tool (and its heavy libraries —
 * pdf.js, pdf-lib, qrcode…) is code-split and loaded only on its own
 * page (cahier des charges §8.5). Entries are added as each development
 * phase completes; the final release ships all 20 tools.
 */
function ToolSkeleton() {
  return (
    <div
      aria-hidden
      className="h-96 animate-pulse rounded-xl border border-border-subtle bg-surface-hover/40"
    />
  );
}

const registry: Partial<Record<ToolId, ComponentType>> = {
  // Phase 2 — Text tools
  'word-counter': dynamic(() => import('@/features/text/WordCounterTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'character-counter': dynamic(() => import('@/features/text/CharacterCounterTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'case-converter': dynamic(() => import('@/features/text/CaseConverterTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'remove-duplicate-lines': dynamic(() => import('@/features/text/DuplicateLineRemoverTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'text-cleaner': dynamic(() => import('@/features/text/TextCleanerTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'text-diff-checker': dynamic(() => import('@/features/text/TextDiffCheckerTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'line-counter': dynamic(() => import('@/features/text/LineCounterTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  // Phase 3 — PDF tools
  'merge-pdf': dynamic(() => import('@/features/pdf/MergePdfTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'compress-pdf': dynamic(() => import('@/features/pdf/CompressPdfTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'pdf-to-image': dynamic(() => import('@/features/pdf/PdfToImageTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'split-pdf': dynamic(() => import('@/features/pdf/SplitPdfTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'rotate-pdf': dynamic(() => import('@/features/pdf/RotatePdfTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  // Phase 4 — Image tools
  'image-compressor': dynamic(() => import('@/features/images/ImageCompressorTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'image-converter': dynamic(() => import('@/features/images/ImageConverterTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'image-resizer': dynamic(() => import('@/features/images/ImageResizerTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'image-cropper': dynamic(() => import('@/features/images/ImageCropperTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  // Phase 5 — Study & productivity tools
  'percentage-calculator': dynamic(() => import('@/features/study/PercentageCalculatorTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'essay-word-counter': dynamic(() => import('@/features/study/EssayWordCounterTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'citation-generator': dynamic(() => import('@/features/study/CitationGeneratorTool'), {ssr: false, loading: () => <ToolSkeleton />}),
  'qr-code-generator': dynamic(() => import('@/features/productivity/QrCodeGeneratorTool'), {ssr: false, loading: () => <ToolSkeleton />})
};

/**
 * Renders the interactive tool inside its own i18n provider carrying
 * exactly the two namespaces the tool UI needs (common + the tool).
 */
export function ToolRenderer({
  id,
  locale,
  messages
}: {
  id: ToolId;
  locale: string;
  messages: Record<string, unknown>;
}) {
  const Component = registry[id];
  // Track tool opens (recent tools list + anonymous analytics event).
  useEffect(() => {
    recordRecentTool(id);
    toolEvents.open(id);
  }, [id]);

  if (!Component) return null;

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <Component />
    </NextIntlClientProvider>
  );
}

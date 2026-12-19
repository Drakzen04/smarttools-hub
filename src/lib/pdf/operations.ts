/**
 * PDF operations built on pdf-lib: merge, split, rotate and lossless
 * re-save. All functions are pure (bytes in → bytes out) and are unit
 * tested in Node (tests/unit/pdf-operations.test.ts).
 */
import {PDFDocument, degrees, type PDFPage} from 'pdf-lib';

/** Merges PDFs in the given order. Password-protected files throw. */
export async function mergePdfs(buffers: Array<ArrayBuffer | Uint8Array>): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const buffer of buffers) {
    const src = await PDFDocument.load(buffer, {ignoreEncryption: false});
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((page) => out.addPage(page));
  }
  return out.save({useObjectStreams: true});
}

export interface SplitResult {
  /** Extracted documents: label + bytes (one per range group). */
  documents: Array<{label: string; bytes: Uint8Array}>;
}

/** One comma-separated part of the user input (one output document). */
export interface RangeGroup {
  /** File-system-safe label, e.g. "pages-1-3" or "page-5". */
  label: string;
  /** 0-based page indices, in ascending order. */
  indices: number[];
}

/**
 * Parses "1-3, 5, 8-10" into independent range groups. Each comma-
 * separated part becomes its own output document (cahier des charges,
 * outil 11): "1-3, 5, 8-10" produces THREE distinct PDFs plus keeps
 * the single-range case ("2-4" → one document) fully working.
 * Page numbers are 1-based and validated against the document length.
 */
export function parseRangeGroups(input: string, numPages: number, maxDocuments = 50): RangeGroup[] {
  const parts = input.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) {
    throw new Error('invalid-format:(empty)');
  }
  if (parts.length > maxDocuments) {
    throw new Error(`too-many-documents:${parts.length}:${maxDocuments}`);
  }
  return parts.map((part) => {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    const singleMatch = part.match(/^(\d+)$/);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1], 10);
      const end = parseInt(rangeMatch[2], 10);
      if (start < 1 || end > numPages || start > end) {
        throw new Error(`invalid-range:${part}:${numPages}`);
      }
      const indices: number[] = [];
      for (let p = start; p <= end; p++) indices.push(p - 1);
      return {label: `pages-${start}-${end}`, indices};
    }
    if (singleMatch) {
      const page = parseInt(singleMatch[1], 10);
      if (page < 1 || page > numPages) {
        throw new Error(`invalid-page:${page}:${numPages}`);
      }
      return {label: `page-${page}`, indices: [page - 1]};
    }
    throw new Error(`invalid-format:${part}`);
  });
}

/**
 * Splits a PDF into one or several new PDFs. Each comma-separated
 * range group of `ranges` (e.g. "1-3, 5, 8-10") becomes its own
 * document; a single range produces a single document.
 */
export async function splitPdf(
  buffer: ArrayBuffer | Uint8Array,
  ranges: string,
  numPages: number
): Promise<SplitResult> {
  const groups = parseRangeGroups(ranges, numPages);
  const src = await PDFDocument.load(buffer, {ignoreEncryption: false});
  const documents: SplitResult['documents'] = [];
  for (const group of groups) {
    const out = await PDFDocument.create();
    const pages = await out.copyPages(src, group.indices);
    pages.forEach((page) => out.addPage(page));
    documents.push({label: group.label, bytes: await out.save()});
  }
  return {documents};
}

/** Parses "1-3, 5, 8-10" into a sorted, deduplicated list of 0-based indices. */
export function parseRanges(input: string, numPages: number): number[] {
  const indices: number[] = [];
  const parts = input.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) {
    throw new Error('invalid-format:(empty)');
  }
  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    const singleMatch = part.match(/^(\d+)$/);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1], 10);
      const end = parseInt(rangeMatch[2], 10);
      if (start < 1 || end > numPages || start > end) {
        throw new Error(`invalid-range:${part}:${numPages}`);
      }
      for (let p = start; p <= end; p++) indices.push(p - 1);
    } else if (singleMatch) {
      const page = parseInt(singleMatch[1], 10);
      if (page < 1 || page > numPages) {
        throw new Error(`invalid-page:${page}:${numPages}`);
      }
      indices.push(page - 1);
    } else {
      throw new Error(`invalid-format:${part}`);
    }
  }
  return [...new Set(indices)].sort((a, b) => a - b);
}

export interface RotationResult {
  bytes: Uint8Array;
  /** New rotation (degrees, absolute) applied per page. */
  applied: Record<number, number>;
}

/**
 * Rotates specific pages (or all) by an absolute or relative angle.
 * Angles are multiples of 90°, as required by the PDF specification.
 */
export async function rotatePdf(
  buffer: ArrayBuffer | Uint8Array,
  pages: number[] | 'all',
  angle: 90 | 180 | 270,
  mode: 'absolute' | 'relative',
  numPages: number
): Promise<RotationResult> {
  const doc = await PDFDocument.load(buffer, {ignoreEncryption: false});
  const targets = pages === 'all' ? doc.getPages() : pages.map((p) => doc.getPage(p - 1));

  const applied: Record<number, number> = {};
  doc.getPages().forEach((page: PDFPage, i: number) => {
    if (!targets.includes(page)) return;
    const current = page.getRotation().angle;
    const next =
      mode === 'relative'
        ? (((current + angle) % 360) + 360) % 360
        : angle;
    page.setRotation(degrees(next));
    applied[i + 1] = next;
  });
  void numPages;

  return {bytes: await doc.save({useObjectStreams: true}), applied};
}

export interface CompressResult {
  bytes: Uint8Array;
  originalSize: number;
  newSize: number;
  /** True only when the file actually shrank (no fake compression). */
  actuallySmaller: boolean;
  reductionPercent: number;
}

/**
 * Lossless optimization: re-saves the document with object streams and
 * updated compression. Gains are usually modest; the UI honestly
 * reports when no reduction is achieved (cahier des charges, outil 9).
 */
export async function compressPdfLossless(buffer: ArrayBuffer | Uint8Array): Promise<CompressResult> {
  const doc = await PDFDocument.load(buffer, {ignoreEncryption: false});
  const bytes = await doc.save({useObjectStreams: true});
  return summarize(bufferSize(buffer), bytes);
}

/** Accepts both raw buffers and typed arrays. */
function bufferSize(buffer: ArrayBuffer | Uint8Array): number {
  return buffer instanceof Uint8Array ? buffer.byteLength : buffer.byteLength;
}

function summarize(originalSize: number, bytes: Uint8Array): CompressResult {
  const newSize = bytes.byteLength;
  const actuallySmaller = newSize < originalSize;
  const reductionPercent = originalSize > 0
    ? Math.round(((originalSize - newSize) / originalSize) * 100)
    : 0;
  return {bytes, originalSize, newSize, actuallySmaller, reductionPercent};
}

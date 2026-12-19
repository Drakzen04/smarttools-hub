import {describe, expect, it} from 'vitest';
import {PDFDocument, StandardFonts} from 'pdf-lib';
import {parseRangeGroups, splitPdf} from '@/lib/pdf/operations';

/**
 * v1.1 audit fix — multi-document PDF splitter (outil 11).
 * Requirement: several independent ranges produce several DISTINCT PDF
 * documents (one per comma-separated part), downloadable individually
 * or as a ZIP; the single-range case keeps producing one document.
 */

async function makePdf(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([200, 300]);
    page.drawText(`Page ${i + 1}`, {x: 60, y: 150, size: 24, font});
  }
  return doc.save();
}

async function countPages(bytes: Uint8Array | ArrayBuffer): Promise<number> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPageCount();
}

describe('parseRangeGroups', () => {
  it('splits comma-separated input into one group per document', () => {
    const groups = parseRangeGroups('1-3, 5, 8-10', 10);
    expect(groups).toHaveLength(3);
    expect(groups[0]).toEqual({label: 'pages-1-3', indices: [0, 1, 2]});
    expect(groups[1]).toEqual({label: 'page-5', indices: [4]});
    expect(groups[2]).toEqual({label: 'pages-8-10', indices: [7, 8, 9]});
  });

  it('returns a single group for a single range or page', () => {
    expect(parseRangeGroups('2-4', 10)).toEqual([{label: 'pages-2-4', indices: [1, 2, 3]}]);
    expect(parseRangeGroups('7', 10)).toEqual([{label: 'page-7', indices: [6]}]);
  });

  it('tolerates spaces inside ranges', () => {
    const groups = parseRangeGroups('2 - 4', 10);
    expect(groups[0].indices).toEqual([1, 2, 3]);
  });

  it('produces file-system-safe labels', () => {
    for (const group of parseRangeGroups('1-3, 5, 8-10', 10)) {
      expect(group.label).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it('rejects invalid pages, ranges and formats', () => {
    expect(() => parseRangeGroups('11', 10)).toThrow(/invalid-page/);
    expect(() => parseRangeGroups('8-12', 10)).toThrow(/invalid-range/);
    expect(() => parseRangeGroups('5-2', 10)).toThrow(/invalid-range/);
    expect(() => parseRangeGroups('abc', 10)).toThrow(/invalid-format/);
    expect(() => parseRangeGroups('', 10)).toThrow(/invalid-format/);
    expect(() => parseRangeGroups('1,,2', 10)).not.toThrow(); // empty parts ignored
  });

  it('caps the number of documents to protect the browser', () => {
    const input = Array.from({length: 51}, (_, i) => String(i + 1)).join(', ');
    expect(() => parseRangeGroups(input, 60, 50)).toThrow(/too-many-documents/);
    const ok = Array.from({length: 50}, (_, i) => String(i + 1)).join(', ');
    expect(parseRangeGroups(ok, 60, 50)).toHaveLength(50);
  });
});

describe('splitPdf — multi-document extraction', () => {
  it('produces THREE distinct PDFs from three ranges', async () => {
    const pdf = await makePdf(10);
    const result = await splitPdf(pdf, '1-3, 5, 8-10', 10);
    expect(result.documents).toHaveLength(3);
    expect(await countPages(result.documents[0].bytes)).toBe(3);
    expect(await countPages(result.documents[1].bytes)).toBe(1);
    expect(await countPages(result.documents[2].bytes)).toBe(3);
  });

  it('produces one PDF per single page from a scattered selection', async () => {
    const pdf = await makePdf(6);
    const result = await splitPdf(pdf, '2, 5, 6', 6);
    expect(result.documents).toHaveLength(3);
    for (const doc of result.documents) {
      expect(await countPages(doc.bytes)).toBe(1);
    }
  });

  it('still extracts a single document for a single range (backwards compatible)', async () => {
    const pdf = await makePdf(5);
    const result = await splitPdf(pdf, '2-4', 5);
    expect(result.documents).toHaveLength(1);
    expect(await countPages(result.documents[0].bytes)).toBe(3);
  });

  it('labels each document after its range', async () => {
    const pdf = await makePdf(10);
    const result = await splitPdf(pdf, '1-3, 7', 10);
    expect(result.documents.map((d) => d.label)).toEqual(['pages-1-3', 'page-7']);
  });

  it('every produced document is a valid, loadable PDF', async () => {
    const pdf = await makePdf(9);
    const result = await splitPdf(pdf, '1-2, 4-6, 9', 9);
    for (const doc of result.documents) {
      const reloaded = await PDFDocument.load(doc.bytes);
      expect(reloaded.getPageCount()).toBeGreaterThan(0);
    }
  });

  it('rejects ranges beyond the document length', async () => {
    const pdf = await makePdf(4);
    await expect(splitPdf(pdf, '3-9', 4)).rejects.toThrow(/invalid-range/);
  });
});

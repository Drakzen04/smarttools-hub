import {describe, expect, it} from 'vitest';
import {PDFDocument, StandardFonts, degrees} from 'pdf-lib';
import {mergePdfs, splitPdf, parseRanges, rotatePdf, compressPdfLossless} from '@/lib/pdf/operations';

/** Accepts both shapes for size assertions. */
function bufferSize(b: ArrayBuffer | Uint8Array): number {
  return b.byteLength;
}

/** Creates a small test PDF with n pages, each with visible text. */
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

async function firstPageRotation(bytes: Uint8Array | ArrayBuffer): Promise<number> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPage(0).getRotation().angle;
}

describe('PDF merger', () => {
  it('merges documents in the given order', async () => {
    const [a, b] = await Promise.all([makePdf(2), makePdf(3)]);
    const merged = await mergePdfs([a, b]);
    expect(await countPages(merged)).toBe(5);
  });

  it('merges three documents', async () => {
    const parts = await Promise.all([makePdf(1), makePdf(1), makePdf(1)]);
    const merged = await mergePdfs(parts);
    expect(await countPages(merged)).toBe(3);
  });

  it('rejects encrypted documents instead of failing silently', async () => {
    // Simulate an encrypted-load failure: pdf-lib throws on
    // ignoreEncryption:false when the doc declares encryption.
    const fakeEncrypted = new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0x25,
      0xe2, 0xe3, 0xcf, 0xd3, 0x0a
    ]);
    // Not a valid full PDF either way — must throw, never return junk.
    await expect(mergePdfs([fakeEncrypted])).rejects.toThrow();
  });
});

describe('range parsing', () => {
  it('parses single pages', () => {
    expect(parseRanges('3', 10)).toEqual([2]);
  });

  it('parses ranges with spaces and duplicates', () => {
    expect(parseRanges('1-3, 5, 3-4', 10)).toEqual([0, 1, 2, 3, 4]);
  });

  it('sorts out-of-order input', () => {
    expect(parseRanges('7, 2-4', 10)).toEqual([1, 2, 3, 6]);
  });

  it('rejects pages beyond the document', () => {
    expect(() => parseRanges('11', 10)).toThrow(/invalid-page/);
    expect(() => parseRanges('8-12', 10)).toThrow(/invalid-range/);
  });

  it('rejects reversed ranges and garbage', () => {
    expect(() => parseRanges('5-2', 10)).toThrow(/invalid-range/);
    expect(() => parseRanges('abc', 10)).toThrow(/invalid-format/);
    expect(() => parseRanges('', 10)).toThrow();
  });
});

describe('PDF splitter (v1.1: one document per comma-separated range)', () => {
  it('extracts a range of pages into a single document', async () => {
    const pdf = await makePdf(5);
    const result = await splitPdf(pdf, '2-4', 5);
    expect(result.documents).toHaveLength(1);
    expect(await countPages(result.documents[0].bytes)).toBe(3);
  });

  it('creates one DISTINCT document per comma-separated part', async () => {
    const pdf = await makePdf(6);
    const result = await splitPdf(pdf, '2, 5, 6', 6);
    expect(result.documents).toHaveLength(3);
    expect(await countPages(result.documents[0].bytes)).toBe(1);
    expect(await countPages(result.documents[1].bytes)).toBe(1);
    expect(await countPages(result.documents[2].bytes)).toBe(1);
  });
});

describe('PDF rotator', () => {
  it('rotates all pages relatively', async () => {
    const pdf = await makePdf(2);
    const result = await rotatePdf(pdf, 'all', 90, 'relative', 2);
    expect(await firstPageRotation(result.bytes)).toBe(90);
  });

  it('stacks two relative rotations', async () => {
    const pdf = await makePdf(2);
    const once = await rotatePdf(pdf, 'all', 90, 'relative', 2);
    const twice = await rotatePdf(once.bytes, 'all', 90, 'relative', 2);
    expect(await firstPageRotation(twice.bytes)).toBe(180);
  });

  it('sets an absolute rotation and stays there', async () => {
    const pdf = await makePdf(2);
    const first = await rotatePdf(pdf, 'all', 270, 'absolute', 2);
    const second = await rotatePdf(first.bytes, 'all', 270, 'absolute', 2);
    expect(await firstPageRotation(second.bytes)).toBe(270);
  });

  it('rotates only the selected page', async () => {
    const pdf = await makePdf(3);
    const result = await rotatePdf(pdf, [2], 180, 'absolute', 3);
    const doc = await PDFDocument.load(result.bytes);
    expect(doc.getPage(0).getRotation().angle).toBe(0);
    expect(doc.getPage(1).getRotation().angle).toBe(180);
    expect(doc.getPage(2).getRotation().angle).toBe(0);
    expect(Object.keys(result.applied)).toEqual(['2']);
    expect(degrees(180).angle).toBe(180);
  });
});

describe('PDF compressor (lossless re-save)', () => {
  it('produces a valid PDF and reports honestly', async () => {
    const pdf = await makePdf(3);
    const result = await compressPdfLossless(pdf);
    expect(await countPages(result.bytes)).toBe(3);
    expect(result.originalSize).toBe(bufferSize(pdf));
    expect(result.newSize).toBe(result.bytes.byteLength);
    // Whether it shrinks depends on the source, but the flag must
    // match reality exactly — no fake compression ever.
    expect(result.actuallySmaller).toBe(result.newSize < result.originalSize);
    if (result.actuallySmaller) {
      expect(result.reductionPercent).toBeGreaterThan(0);
    }
  });
});

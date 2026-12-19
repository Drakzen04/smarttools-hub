/**
 * pdf.js loader — browser-only module.
 * The worker is served from /pdfjs/ (copied at install time by
 * scripts/copy-pdf-assets.mjs) so rendering runs in a real Web Worker,
 * off the main thread. CMaps and standard fonts are provided locally
 * so complex documents (CJK, embedded font subsets) render correctly.
 */
import type * as PdfjsModule from 'pdfjs-dist';

let pdfjs: typeof PdfjsModule | null = null;

export async function getPdfjs(): Promise<typeof PdfjsModule> {
  if (pdfjs) return pdfjs;
  const mod = (await import('pdfjs-dist')) as unknown as typeof PdfjsModule;
  if (typeof window !== 'undefined') {
    mod.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
  }
  pdfjs = mod;
  return mod;
}

export interface LoadedPdf {
  /** pdf.js document proxy. */
  doc: Awaited<ReturnType<typeof PdfjsModule.getDocument>['promise']>;
  numPages: number;
  /** Destroys the underlying worker and frees memory. */
  close: () => Promise<void>;
}

/**
 * Loads a PDF from raw bytes. Throws a categorized error the UI can
 * translate: password-protected and corrupted documents are detected
 * explicitly (cahier des charges §13 — test PDFs protégés/endommagés).
 */
export async function loadPdf(
  data: ArrayBuffer | Uint8Array,
  onProgress?: (ratio: number) => void
): Promise<LoadedPdf> {
  const pdfjs = await getPdfjs();
  const task = pdfjs.getDocument({
    data: data instanceof Uint8Array ? data : new Uint8Array(data),
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
    wasmUrl: '/pdfjs/wasm/',
    password: undefined
  });
  task.onProgress = (evt: {loaded: number; total: number}) => {
    if (onProgress && evt.total > 0) onProgress(evt.loaded / evt.total);
  };
  try {
    const doc = await task.promise;
    return {
      doc,
      numPages: doc.numPages,
      close: async () => {
        try {
          await task.destroy();
        } catch {
          /* ignore */
        }
      }
    };
  } catch (error) {
    const name = (error as {name?: string}).name;
    if (name === 'PasswordException') {
      throw new PdfError('password-protected');
    }
    if (name === 'InvalidPDFException') {
      throw new PdfError('invalid');
    }
    throw new PdfError('invalid');
  }
}

export class PdfError extends Error {
  constructor(public kind: 'password-protected' | 'invalid' | 'too-many-pages' | 'cancelled') {
    super(kind);
    this.name = 'PdfError';
  }
}

/** Renders one page of the document to a canvas at the given scale. */
export async function renderPageToCanvas(
  doc: LoadedPdf['doc'],
  pageNumber: number,
  scale: number,
  canvas: HTMLCanvasElement | OffscreenCanvas
): Promise<{width: number; height: number}> {
  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({scale});
  const context = canvas.getContext('2d') as CanvasRenderingContext2D | null;
  if (!context) throw new PdfError('invalid');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  await page.render({
    // pdf.js v5+ accepts a plain context; canvas is inferred from it.
    canvasContext: context as CanvasRenderingContext2D,
    canvas,
    viewport,
    background: 'white'
  } as Parameters<typeof page.render>[0]).promise;
  return {width: canvas.width, height: canvas.height};
}

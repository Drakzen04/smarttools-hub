/**
 * Reasonable, documented limits for file processing (cahier des charges §10).
 * All values can be adjusted here in one place. When a limit is reached the
 * UI shows a clear, translated message — processing simply does not start.
 */
export const limits = {
  /** Maximum PDF size: 50 MB. */
  pdfMaxBytes: 50 * 1024 * 1024,
  /** Maximum number of PDF files merged at once. */
  pdfMergeMaxFiles: 10,
  /**
   * Maximum number of pages for per-page operations (split preview,
   * rotate, rasterize compression, pdf-to-image). Larger documents are
   * refused with an explanatory message to avoid freezing the browser.
   */
  pdfMaxPages: 200,
  /** Maximum number of distinct PDFs the splitter produces in one run. */
  pdfSplitMaxDocuments: 50,
  /** Rasterization DPI levels offered by the PDF compressor. */
  pdfCompressDpis: [150, 96] as const,
  /** JPEG quality when rasterizing pages, per compression level. */
  pdfCompressJpegQuality: 0.75,
  /** Maximum image size: 25 MB. */
  imageMaxBytes: 25 * 1024 * 1024,
  /** Maximum image resolution (width or height) accepted as input. */
  imageMaxDimension: 12000,
  /** Maximum output pixels for resize/crop export. */
  imageMaxExportPixels: 40_000_000,
  /** Maximum text length processed by the text tools (2 M characters). */
  textMaxChars: 2_000_000,
  /** Diff tool: maximum characters per text area. */
  diffMaxChars: 500_000,
  /** Download link validity — not applicable (local generation), kept for docs. */
  qrMaxTextLength: 2000
} as const;

export function formatBytes(bytes: number, locale = 'en'): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  const digits = value >= 100 || i === 0 ? 0 : 1;
  return `${new Intl.NumberFormat(locale, {maximumFractionDigits: digits}).format(value)} ${units[i]}`;
}

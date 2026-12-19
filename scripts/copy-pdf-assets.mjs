/**
 * Copies the pdf.js worker and its support files (cmaps, standard fonts)
 * into /public/pdfjs so PDF rendering works fully client-side.
 * Runs automatically after `npm install` (postinstall) and before builds.
 */
import {cpSync, existsSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';

const root = process.cwd();
const pdfjsDir = join(root, 'node_modules', 'pdfjs-dist');
const publicPdfjs = join(root, 'public', 'pdfjs');

if (!existsSync(pdfjsDir)) {
  console.log('[copy-pdf-assets] pdfjs-dist not installed yet, skipping.');
  process.exit(0);
}

mkdirSync(publicPdfjs, {recursive: true});

// Worker
cpSync(
  join(pdfjsDir, 'build', 'pdf.worker.min.mjs'),
  join(publicPdfjs, 'pdf.worker.min.mjs')
);

// CMaps (needed for CJK / complex encodings) and standard fonts
for (const asset of ['cmaps', 'standard_fonts', 'wasm']) {
  const src = join(pdfjsDir, asset);
  if (existsSync(src)) {
    cpSync(src, join(publicPdfjs, asset), {recursive: true});
  }
}

console.log('[copy-pdf-assets] pdf.js worker + support files copied to public/pdfjs.');

/**
 * PDF processing worker message protocol.
 *
 * Heavy pdf-lib operations (merge, split, rotate, lossless compression)
 * run inside a dedicated Web Worker so the main thread stays responsive
 * (cahier des charges §3 — Web Workers for heavy processing). When the
 * worker cannot be created, pdfClient falls back to the main thread —
 * same pure functions, same results.
 */
import type {CompressResult, RotationResult, SplitResult} from './operations';

export type PdfWorkerRequest =
  | {id: number; op: 'merge'; buffers: ArrayBuffer[]}
  | {id: number; op: 'split'; buffer: ArrayBuffer; ranges: string; numPages: number}
  | {
      id: number;
      op: 'rotate';
      buffer: ArrayBuffer;
      pages: number[] | 'all';
      angle: 90 | 180 | 270;
      mode: 'absolute' | 'relative';
      numPages: number;
    }
  | {id: number; op: 'compressLossless'; buffer: ArrayBuffer};

export type PdfWorkerResult =
  | {op: 'merge'; bytes: Uint8Array}
  | {op: 'split'; result: SplitResult}
  | {op: 'rotate'; result: RotationResult}
  | {op: 'compressLossless'; result: CompressResult};

export interface PdfWorkerResponse {
  id: number;
  ok: boolean;
  result?: PdfWorkerResult;
  /** Raw Error message; the caller maps it to a translated message. */
  error?: string;
}

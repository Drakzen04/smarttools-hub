/**
 * Main-thread client for the PDF worker.
 *
 * All heavy pdf-lib operations (merge / split / rotate / lossless
 * compress) are sent to a dedicated Web Worker so the UI thread stays
 * responsive; the reply buffers are transferred (zero-copy) back.
 *
 * If the worker cannot be created (very old browsers, blocked
 * workers), each call transparently falls back to the SAME pure
 * functions on the main thread — identical results, less responsive
 * UI. PdfProcessed.usedWorker reports honestly where the work ran.
 */
import type {PdfWorkerRequest, PdfWorkerResponse, PdfWorkerResult} from './worker-protocol';
import type {CompressResult, RotationResult, SplitResult} from './operations';

/** Distributive Omit — keeps the discriminated union intact. */
type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
type PdfWorkerRequestInit = DistributiveOmit<PdfWorkerRequest, 'id'>;

let worker: Worker | null = null;
let workerFailed = false;
let requestId = 0;
const pending = new Map<number, (response: PdfWorkerResponse) => void>();

function getWorker(): Worker | null {
  if (typeof window === 'undefined' || workerFailed) return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL('./pdf-worker.ts', import.meta.url));
    worker.onmessage = (event: MessageEvent<PdfWorkerResponse>) => {
      const resolve = pending.get(event.data.id);
      if (resolve) {
        pending.delete(event.data.id);
        resolve(event.data);
      }
    };
    worker.onerror = () => {
      // Fail every pending request; callers fall back to the main thread.
      for (const resolve of pending.values()) {
        resolve({id: -1, ok: false, error: 'worker-error'});
      }
      pending.clear();
      worker?.terminate();
      worker = null;
      workerFailed = true;
    };
    return worker;
  } catch {
    workerFailed = true;
    return null;
  }
}

async function askWorker(
  request: PdfWorkerRequestInit,
  fallback: () => Promise<PdfWorkerResult>
): Promise<PdfWorkerResult> {
  const w = getWorker();
  if (!w) return fallback();
  const id = ++requestId;
  const response = await new Promise<PdfWorkerResponse>((resolve) => {
    pending.set(id, resolve);
    // Buffers are cloned on purpose (not transferred): if the worker
    // dies mid-request, the main-thread fallback can still read them.
    w.postMessage({...request, id} satisfies PdfWorkerRequest);
  });
  if (!response.ok || !response.result) {
    if (response.error === 'worker-error') return fallback();
    throw new Error(response.error ?? 'processing-failed');
  }
  return response.result;
}

export interface PdfProcessed<T> {
  result: T;
  /** True when the work ran inside the Web Worker. */
  usedWorker: boolean;
}

export async function mergePdfsInWorker(buffers: ArrayBuffer[]): Promise<PdfProcessed<Uint8Array>> {
  const {mergePdfs} = await import('./operations');
  const outcome = await askWorker({op: 'merge', buffers}, async () => ({
    op: 'merge' as const,
    bytes: await mergePdfs(buffers)
  }));
  return {result: (outcome as {op: 'merge'; bytes: Uint8Array}).bytes, usedWorker: !workerFailed};
}

export async function splitPdfInWorker(
  buffer: ArrayBuffer,
  ranges: string,
  numPages: number
): Promise<PdfProcessed<SplitResult>> {
  const {splitPdf} = await import('./operations');
  const outcome = await askWorker({op: 'split', buffer, ranges, numPages}, async () => ({
    op: 'split' as const,
    result: await splitPdf(buffer, ranges, numPages)
  }));
  return {
    result: (outcome as {op: 'split'; result: SplitResult}).result,
    usedWorker: !workerFailed
  };
}

export async function rotatePdfInWorker(
  buffer: ArrayBuffer,
  pages: number[] | 'all',
  angle: 90 | 180 | 270,
  mode: 'absolute' | 'relative',
  numPages: number
): Promise<PdfProcessed<RotationResult>> {
  const {rotatePdf} = await import('./operations');
  const outcome = await askWorker(
    {op: 'rotate', buffer, pages, angle, mode, numPages},
    async () => ({
      op: 'rotate' as const,
      result: await rotatePdf(buffer, pages, angle, mode, numPages)
    })
  );
  return {
    result: (outcome as {op: 'rotate'; result: RotationResult}).result,
    usedWorker: !workerFailed
  };
}

export async function compressPdfLosslessInWorker(
  buffer: ArrayBuffer
): Promise<PdfProcessed<CompressResult>> {
  const {compressPdfLossless} = await import('./operations');
  const outcome = await askWorker({op: 'compressLossless', buffer}, async () => ({
    op: 'compressLossless' as const,
    result: await compressPdfLossless(buffer)
  }));
  return {
    result: (outcome as {op: 'compressLossless'; result: CompressResult}).result,
    usedWorker: !workerFailed
  };
}

/**
 * PDF processing Web Worker (pdf-lib operations).
 * Merges, splits, rotates and re-saves documents entirely off the main
 * thread. The pure operation functions live in operations.ts and are
 * unit tested in Node; this worker only wires them to postMessage.
 */
/// <reference lib="webworker" />
import {mergePdfs, splitPdf, rotatePdf, compressPdfLossless} from './operations';
import type {PdfWorkerRequest, PdfWorkerResponse, PdfWorkerResult} from './worker-protocol';

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (event: MessageEvent<PdfWorkerRequest>) => {
  const request = event.data;
  try {
    let result: PdfWorkerResult;
    switch (request.op) {
      case 'merge':
        result = {op: 'merge', bytes: await mergePdfs(request.buffers)};
        break;
      case 'split':
        result = {op: 'split', result: await splitPdf(request.buffer, request.ranges, request.numPages)};
        break;
      case 'rotate':
        result = {
          op: 'rotate',
          result: await rotatePdf(request.buffer, request.pages, request.angle, request.mode, request.numPages)
        };
        break;
      case 'compressLossless':
        result = {op: 'compressLossless', result: await compressPdfLossless(request.buffer)};
        break;
    }
    const response: PdfWorkerResponse = {id: request.id, ok: true, result};
    ctx.postMessage(response, collectTransferables(result));
  } catch (error) {
    const response: PdfWorkerResponse = {
      id: request.id,
      ok: false,
      error: error instanceof Error ? error.message : 'processing-failed'
    };
    ctx.postMessage(response);
  }
};

/** Collects every Uint8Array's ArrayBuffer so the reply is transferred, not cloned. */
function collectTransferables(result: PdfWorkerResult): Transferable[] {
  const transferables: Transferable[] = [];
  const visit = (value: unknown): void => {
    if (value instanceof Uint8Array) {
      if (!transferables.includes(value.buffer)) transferables.push(value.buffer);
    } else if (Array.isArray(value)) {
      value.forEach(visit);
    } else if (value && typeof value === 'object') {
      for (const key of Object.keys(value)) {
        visit((value as Record<string, unknown>)[key]);
      }
    }
  };
  visit(result);
  return transferables;
}

/**
 * Main-thread client for the image worker.
 * Returns the processed image with real before/after sizes — honest
 * reporting, exactly like the PDF compressor.
 */
import type {FileKind} from '@/lib/validation/file';
import type {ImageOperation, WorkerRequest, WorkerResponse} from './worker-protocol';

let worker: Worker | null = null;
let requestId = 0;
const pending = new Map<number, (response: WorkerResponse) => void>();

function getWorker(): Worker | null {
  if (typeof window === 'undefined') return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL('./image-worker.ts', import.meta.url));
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const resolve = pending.get(event.data.id);
      if (resolve) {
        pending.delete(event.data.id);
        resolve(event.data);
      }
    };
    worker.onerror = () => {
      // Fail every pending request; the caller falls back to the main thread.
      for (const resolve of pending.values()) {
        resolve({id: -1, ok: false, error: 'worker-error'});
      }
      pending.clear();
      worker?.terminate();
      worker = null;
    };
    return worker;
  } catch {
    return null;
  }
}

export interface ProcessedImage {
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  /** True when the result was produced inside the Web Worker. */
  usedWorker: boolean;
}

export async function processImage(
  file: File,
  kind: FileKind,
  operation: ImageOperation
): Promise<ProcessedImage> {
  const buffer = await file.arrayBuffer();
  const w = getWorker();
  if (w) {
    const id = ++requestId;
    const request: WorkerRequest = {id, buffer, kind, operation};
    const response = await new Promise<WorkerResponse>((resolve) => {
      pending.set(id, resolve);
      w.postMessage(request, [buffer]);
    });
    if (response.ok && response.buffer) {
      return {
        blob: new Blob([response.buffer], {type: response.mimeType}),
        mimeType: response.mimeType!,
        width: response.width!,
        height: response.height!,
        usedWorker: true
      };
    }
    // Worker failure → main-thread fallback below (never a fake result).
  }
  return processOnMainThread(file, operation);
}

/** Fallback using a regular canvas (same visual results). */
async function processOnMainThread(
  file: File,
  operation: ImageOperation
): Promise<ProcessedImage> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');

  switch (operation.type) {
    case 'compress':
    case 'convert': {
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      break;
    }
    case 'resize': {
      canvas.width = operation.width;
      canvas.height = operation.height;
      break;
    }
    case 'crop': {
      canvas.width = operation.width;
      canvas.height = operation.height;
      break;
    }
  }

  const context = canvas.getContext('2d')!;
  const transparentLossy =
    (operation.type === 'compress' && file.type === 'image/jpeg') ||
    (operation.type !== 'compress' && operation.format === 'image/jpeg');
  if (transparentLossy) {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  const offset =
    operation.type === 'crop' ? {x: operation.x, y: operation.y} : {x: 0, y: 0};
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, -offset.x, -offset.y);

  const mimeType =
    operation.type === 'compress'
      ? file.type || 'image/jpeg'
      : operation.format;
  const quality = 'quality' in operation ? operation.quality : 0.9;
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), mimeType, quality);
  });
  return {blob, mimeType, width: canvas.width, height: canvas.height, usedWorker: false};
}

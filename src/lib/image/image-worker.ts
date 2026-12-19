/**
 * Image processing Web Worker.
 * Decodes the source image, applies the requested operation on an
 * OffscreenCanvas and re-encodes it — entirely off the main thread.
 */
/// <reference lib="webworker" />
import type {WorkerRequest, WorkerResponse} from './worker-protocol';

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const {id, buffer, kind, operation} = event.data;
  try {
    const bitmap = await createImageBitmap(new Blob([buffer], {type: mimeOf(kind)}));
    let source: OffscreenCanvas | HTMLCanvasElement;

    const makeCanvas = (w: number, h: number) => {
      if (typeof OffscreenCanvas !== 'undefined') {
        return new OffscreenCanvas(w, h);
      }
      // Fallback for browsers without OffscreenCanvas.
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      return canvas;
    };

    switch (operation.type) {
      case 'compress':
      case 'convert': {
        source = makeCanvas(bitmap.width, bitmap.height);
        draw(source, bitmap);
        break;
      }
      case 'resize': {
        source = makeCanvas(operation.width, operation.height);
        draw(source, bitmap);
        break;
      }
      case 'crop': {
        source = makeCanvas(operation.width, operation.height);
        draw(source, bitmap, operation.x, operation.y);
        break;
      }
    }

    const mimeType =
      operation.type === 'compress'
        ? kind === 'png'
          ? 'image/png'
          : kind === 'webp'
            ? 'image/webp'
            : 'image/jpeg'
        : operation.format;

    const quality = 'quality' in operation ? operation.quality : 0.9;
    const blob = await encode(source, mimeType, quality);

    const response: WorkerResponse = {
      id,
      ok: true,
      buffer: await blob.arrayBuffer(),
      mimeType,
      width: source.width,
      height: source.height
    };
    ctx.postMessage(response, [response.buffer!]);
  } catch (error) {
    const response: WorkerResponse = {
      id,
      ok: false,
      error: error instanceof Error ? error.message : 'processing-failed'
    };
    ctx.postMessage(response);
  }
};

function mimeOf(kind: string): string {
  if (kind === 'png') return 'image/png';
  if (kind === 'webp') return 'image/webp';
  return 'image/jpeg';
}

function draw(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  bitmap: ImageBitmap,
  offsetX = 0,
  offsetY = 0
): void {
  const context = canvas.getContext('2d') as
    | OffscreenCanvasRenderingContext2D
    | CanvasRenderingContext2D;
  // White background for formats without transparency (jpg conversion).
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, -offsetX, -offsetY);
}

async function encode(
  canvas: OffscreenCanvas | HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob> {
  if ('convertToBlob' in canvas) {
    return canvas.convertToBlob({type: mimeType, quality});
  }
  return new Promise<Blob>((resolve, reject) => {
    (canvas as HTMLCanvasElement).toBlob(
      (b) => (b ? resolve(b) : reject(new Error('encode-failed'))),
      mimeType,
      quality
    );
  });
}

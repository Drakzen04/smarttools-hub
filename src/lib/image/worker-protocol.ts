/**
 * Image processing worker message protocol.
 * All operations run inside a Web Worker using OffscreenCanvas when
 * available (cahier des charges §3 — Web Workers for heavy processing),
 * with a transparent main-thread fallback for older browsers.
 */
import type {FileKind} from '@/lib/validation/file';

export type ImageOperation =
  | {type: 'compress'; quality: number}
  | {type: 'convert'; format: 'image/jpeg' | 'image/png' | 'image/webp'; quality: number}
  | {type: 'resize'; width: number; height: number; quality: number; format: 'image/jpeg' | 'image/png' | 'image/webp'}
  | {type: 'crop'; x: number; y: number; width: number; height: number; quality: number; format: 'image/jpeg' | 'image/png' | 'image/webp'};

export interface WorkerRequest {
  id: number;
  /** Raw file bytes. */
  buffer: ArrayBuffer;
  kind: FileKind;
  operation: ImageOperation;
}

export interface WorkerResponse {
  id: number;
  ok: boolean;
  /** PNG/JPEG/WebP bytes of the result. */
  buffer?: ArrayBuffer;
  mimeType?: string;
  width?: number;
  height?: number;
  error?: string;
}

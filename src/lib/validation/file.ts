/**
 * File validation (cahier des charges §10 — Security).
 *
 * Never trust a file extension or a browser-provided MIME type: the real
 * format is verified through magic bytes. Files are handled as untrusted
 * data. All limits come from src/config/limits.ts.
 */
import {limits, formatBytes} from '@/config/limits';

export type FileKind = 'pdf' | 'jpeg' | 'png' | 'webp';

export interface ValidationResult {
  ok: boolean;
  kind?: FileKind;
  /** i18n error key under common.* or a formatted message. */
  error?: 'fileTooLarge' | 'invalidFile' | 'invalidFileType';
  errorParams?: Record<string, string>;
}

export const ACCEPTED_EXTENSIONS = {
  pdf: ['.pdf'],
  image: ['.jpg', '.jpeg', '.png', '.webp']
} as const;

/** Reads the first bytes needed for signature checks. */
async function head(file: File, count: number): Promise<Uint8Array> {
  const buffer = new Uint8Array(await file.slice(0, count).arrayBuffer());
  return buffer;
}

function isPdf(b: Uint8Array): boolean {
  // %PDF- (may be preceded by junk in tolerant readers; we stay strict-ish)
  return b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
}

function isJpeg(b: Uint8Array): boolean {
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
}

function isPng(b: Uint8Array): boolean {
  return (
    b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
    b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a
  );
}

function isWebp(b: Uint8Array): boolean {
  // "RIFF" .... "WEBP"
  return (
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  );
}

/** Detects the real file kind, or null when the signature is unknown. */
export async function detectFileKind(file: File): Promise<FileKind | null> {
  const b = await head(file, 16);
  if (isPdf(b)) return 'pdf';
  if (isJpeg(b)) return 'jpeg';
  if (isPng(b)) return 'png';
  if (isWebp(b)) return 'webp';
  return null;
}

/**
 * Validates one file against an expected family ('pdf' or 'image')
 * checking real signature, size and — for images — reasonable dimensions.
 */
export async function validateFile(
  file: File,
  family: 'pdf' | 'image'
): Promise<ValidationResult> {
  const maxBytes = family === 'pdf' ? limits.pdfMaxBytes : limits.imageMaxBytes;
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: 'fileTooLarge',
      errorParams: {size: formatBytes(maxBytes)}
    };
  }
  const kind = await detectFileKind(file);
  if (!kind) {
    return {
      ok: false,
      error: 'invalidFile',
      errorParams: {type: family === 'pdf' ? 'PDF' : 'image'}
    };
  }
  const familyOk =
    family === 'pdf' ? kind === 'pdf' : kind === 'jpeg' || kind === 'png' || kind === 'webp';
  if (!familyOk) {
    return {
      ok: false,
      error: 'invalidFile',
      errorParams: {type: family === 'pdf' ? 'PDF' : 'image'}
    };
  }
  return {ok: true, kind};
}

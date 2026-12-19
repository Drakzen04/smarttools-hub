/**
 * Text cleaning (Text Cleaner tool).
 * Every operation is opt-in and reported; nothing is removed silently.
 */

export interface CleanOptions {
  /** Collapse multiple spaces/tabs into one space. */
  collapseSpaces: boolean;
  /** Remove empty lines (or lines with only whitespace). */
  removeEmptyLines: boolean;
  /** Trim leading/trailing whitespace on each line. */
  trimLines: boolean;
  /** Normalize line endings (CRLF / CR) to LF. */
  normalizeLineEndings: boolean;
  /** Remove invisible/formatting characters (zero-width, BOM, soft hyphen). */
  removeInvisibleChars: boolean;
  /** Replace typographic quotes, non-breaking spaces and Word artifacts. */
  cleanWordArtifacts: boolean;
}

export const defaultCleanOptions: CleanOptions = {
  collapseSpaces: true,
  removeEmptyLines: false,
  trimLines: true,
  normalizeLineEndings: true,
  removeInvisibleChars: true,
  cleanWordArtifacts: false
};

export interface CleanReport {
  /** Cleaned text. */
  text: string;
  /** Per-operation counters, shown in the preview before applying. */
  changes: {
    collapsedSpaces: number;
    removedEmptyLines: number;
    trimmedLines: number;
    normalizedLineEndings: number;
    removedInvisible: number;
    wordArtifacts: number;
  };
  /** True when at least one operation changed something. */
  changed: boolean;
}

const INVISIBLE_RE = /[\u200B\u200C\u200D\u2060\uFEFF\u00AD\u180E]/g;
const NBSP_RE = /\u00A0/g;
const WORD_ARTIFACTS: Array<[RegExp, string]> = [
  [/[\u2018\u2019\u201B]/g, "'"], // ‘ ’ ‛ → '
  [/[\u201C\u201D\u201F]/g, '"'], // “ ” ‟ → "
  [/\u2013/g, '-'], // en dash
  [/\u2014/g, '—'], // em dash (kept, just normalized)
  [/\u2026/g, '...'] // ellipsis
];

export function cleanText(input: string, options: CleanOptions): CleanReport {
  let text = input;
  let wordArtifacts = 0;

  if (options.cleanWordArtifacts) {
    for (const [re, replacement] of WORD_ARTIFACTS) {
      const before = text;
      text = text.replace(re, replacement);
      if (before !== text) wordArtifacts++;
    }
    // Non-breaking spaces become plain spaces.
    text = text.replace(NBSP_RE, ' ');
  }

  let normalizedLineEndings = 0;
  if (options.normalizeLineEndings) {
    if (/\r\n|\r/.test(text)) {
      normalizedLineEndings = (text.match(/\r\n|\r/g) ?? []).length;
      text = text.replace(/\r\n?/g, '\n');
    }
  }

  let removedInvisible = 0;
  if (options.removeInvisibleChars) {
    removedInvisible = (text.match(INVISIBLE_RE) ?? []).length;
    text = text.replace(INVISIBLE_RE, '');
  }

  let collapsedSpaces = 0;
  if (options.collapseSpaces) {
    const before = text;
    text = text.replace(/[^\S\n]+/g, ' ');
    collapsedSpaces = Math.max(
      0,
      before.length - text.length
    );
  }

  let trimmedLines = 0;
  if (options.trimLines) {
    text = text
      .split('\n')
      .map((line) => {
        const trimmed = line.trim();
        if (trimmed !== line) trimmedLines++;
        return trimmed;
      })
      .join('\n');
  }

  let removedEmptyLines = 0;
  if (options.removeEmptyLines) {
    const before = text.split('\n').length;
    text = text
      .split('\n')
      .filter((line) => line.trim() !== '')
      .join('\n');
    removedEmptyLines = before - text.split('\n').length;
  }

  const changes = {
    collapsedSpaces,
    removedEmptyLines,
    trimmedLines,
    normalizedLineEndings,
    removedInvisible,
    wordArtifacts
  };

  return {
    text,
    changes,
    changed: text !== input
  };
}

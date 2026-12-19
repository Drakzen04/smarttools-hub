/**
 * Core text statistics (Word Counter, Character Counter, Line Counter,
 * Essay Word Counter). All functions are Unicode-aware and run locally.
 */

/** Splits text into words: sequences of letters/digits/marks (Unicode). */
export function extractWords(text: string): string[] {
  if (!text) return [];
  // \p{L} letters, \p{N} numbers, \p{M} combining marks, apostrophes,
  // hyphens inside words. Emoji-only sequences are not words.
  const matches = text.match(/[\p{L}\p{N}\p{M}]+(?:['’\-][\p{L}\p{N}\p{M}]+)*/gu);
  return matches ?? [];
}

/** Count of words. */
export function countWords(text: string): number {
  return extractWords(text).length;
}

/** Characters with spaces, counted by Unicode code points (emoji = 1). */
export function countCharacters(text: string): number {
  return [...text].length;
}

/** Characters without spaces (code points, all whitespace removed). */
export function countCharactersNoSpaces(text: string): number {
  return [...text.replace(/\s/g, '')].length;
}

/**
 * Letters only (\p{L} + combining marks), code point based — "café" = 4.
 */
export function countLetters(text: string): number {
  return [...text].filter((ch) => /\p{L}|\p{M}/u.test(ch)).length;
}

/** Digits (\p{Nd} + other number characters). */
export function countDigits(text: string): number {
  return [...text].filter((ch) => /\p{N}/u.test(ch)).length;
}

/** Punctuation marks (\p{P}). */
export function countPunctuation(text: string): number {
  return [...text].filter((ch) => /\p{P}/u.test(ch)).length;
}

/** Sentences: non-empty fragments ending with . ! ? … or CJK stops. */
const ABBREVIATIONS = new Set([
  // English
  'mr', 'mrs', 'ms', 'dr', 'st', 'jr', 'sr', 'prof', 'inc', 'ltd', 'co',
  'etc', 'eg', 'ie', 'vs', 'fig', 'approx', 'dept', 'est', 'no',
  // French
  'm', 'mm', 'mme', 'mlle', 'dr', 'pr', 'st', 'no', 'vol', 'p', 'art',
  'cf', 'env'
]);

function isAbbreviation(fragment: string): boolean {
  // The fragment ends with the separator; check the word right before a '.'.
  const m = fragment.match(/([\p{L}\p{N}]+)[.]$/u);
  return m ? ABBREVIATIONS.has(m[1].toLowerCase()) : false;
}

export function countSentences(text: string): number {
  if (!text.trim()) return 0;
  const normalized = text
    .replace(/\.{3,}/g, '…') // treat ellipsis as one mark
    // A sentence mark only counts when followed by whitespace or the end
    // (this keeps "3.14" and "example.com" as single fragments).
    .replace(/([.!?…。！？]+["'»”’)]*)(\s+|$)/gu, '$1\u0001$2');
  const fragments = normalized.split('\u0001').filter((s) => s.trim().length > 0);
  if (fragments.length === 0) return 0;

  let count = 0;
  for (let i = 0; i < fragments.length; i++) {
    if (i === fragments.length - 1) {
      count++;
      break;
    }
    // A fragment ending with an abbreviation dot ("Dr.") is merged with
    // the next one instead of ending a sentence.
    if (isAbbreviation(fragments[i])) continue;
    count++;
  }
  return count;
}

/** Paragraphs: blocks separated by one or more blank lines. */
export function countParagraphs(text: string): number {
  if (!text.trim()) return 0;
  return text
    .split(/\n\s*\n+/u)
    .map((p) => p.trim())
    .filter((p) => p.length > 0).length;
}

/** Total lines (as displayed; a trailing newline does not add a line). */
export function countLines(text: string): number {
  if (text === '') return 0;
  const lines = text.split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.length;
}

/** Non-empty lines. */
export function countNonEmptyLines(text: string): number {
  return text.split('\n').filter((l) => l.trim() !== '').length;
}

/** Empty (or whitespace-only) lines. */
export function countEmptyLines(text: string): number {
  return text.split('\n').filter((l) => l.trim() === '').length;
}

/** Estimated reading time in minutes (200 wpm average). */
export function readingTimeMinutes(words: number, wpm = 200): number {
  return words / wpm;
}

/** Estimated speaking time in minutes (130 wpm average). */
export function speakingTimeMinutes(words: number, wpm = 130): number {
  return words / wpm;
}

/** Human duration label: "1 min 30 s" / "45 s". */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds % 60);
  const parts: string[] = [];
  if (minutes > 0) parts.push(`${minutes} min`);
  if (seconds > 0 || minutes === 0) parts.push(`${seconds} s`);
  return parts.join(' ');
}

export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  nonEmptyLines: number;
  emptyLines: number;
  letters: number;
  digits: number;
  punctuation: number;
  readingTimeMin: number;
  speakingTimeMin: number;
}

/** Complete statistics in one pass (used by several tools). */
export function computeTextStats(text: string): TextStats {
  const words = extractWords(text);
  return {
    words: words.length,
    characters: countCharacters(text),
    charactersNoSpaces: countCharactersNoSpaces(text),
    sentences: countSentences(text),
    paragraphs: countParagraphs(text),
    lines: countLines(text),
    nonEmptyLines: countNonEmptyLines(text),
    emptyLines: countEmptyLines(text),
    letters: countLetters(text),
    digits: countDigits(text),
    punctuation: countPunctuation(text),
    readingTimeMin: readingTimeMinutes(words.length),
    speakingTimeMin: speakingTimeMinutes(words.length)
  };
}

/** Formats the full statistics block for the "copy stats" feature. */
export function formatStatsForClipboard(
  stats: TextStats,
  labels: Record<string, string>
): string {
  return [
    `${labels.words}: ${stats.words}`,
    `${labels.characters}: ${stats.characters}`,
    `${labels.charactersNoSpaces}: ${stats.charactersNoSpaces}`,
    `${labels.sentences}: ${stats.sentences}`,
    `${labels.paragraphs}: ${stats.paragraphs}`,
    `${labels.lines}: ${stats.lines}`,
    `${labels.readingTime}: ${formatDuration(stats.readingTimeMin * 60)}`,
    `${labels.speakingTime}: ${formatDuration(stats.speakingTimeMin * 60)}`
  ].join('\n');
}

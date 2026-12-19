/**
 * Duplicate line removal (Duplicate Line Remover tool).
 * The first occurrence is always kept and the original order is
 * preserved.
 */

export interface DedupOptions {
  /** Ignore case when comparing lines ("A" == "a"). */
  ignoreCase: boolean;
  /** Remove lines that are empty or whitespace-only. */
  removeEmpty: boolean;
  /** Trim each line before comparison (output keeps original text). */
  trimLines: boolean;
}

export interface DedupResult {
  /** The cleaned text (lines joined with \n). */
  text: string;
  /** Number of duplicate lines removed. */
  duplicatesRemoved: number;
  /** Number of empty lines removed. */
  emptyRemoved: number;
  /** Total lines before processing. */
  total: number;
}

export function removeDuplicateLines(
  input: string,
  options: DedupOptions
): DedupResult {
  const lines = input.split('\n');
  const seen = new Set<string>();
  const kept: string[] = [];
  let duplicatesRemoved = 0;
  let emptyRemoved = 0;

  for (const line of lines) {
    const trimmed = options.trimLines ? line.trim() : line;
    if (options.removeEmpty && trimmed.trim() === '') {
      emptyRemoved++;
      continue;
    }
    const key = options.ignoreCase ? trimmed.toLowerCase() : trimmed;
    if (seen.has(key)) {
      duplicatesRemoved++;
      continue;
    }
    seen.add(key);
    kept.push(options.trimLines ? trimmed : line);
  }

  return {
    text: kept.join('\n'),
    duplicatesRemoved,
    emptyRemoved,
    total: lines.length
  };
}

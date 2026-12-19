/**
 * Text diff wrapper (Text Diff Checker tool) around the `diff` package,
 * with word-level and line-level modes, statistics and a copyable
 * unified-style result. Everything runs locally in the browser.
 */
import {diffLines, diffWords, type Change} from 'diff';

export type DiffMode = 'word' | 'line';

export interface DiffStats {
  additions: number;
  deletions: number;
  changes: number;
  unchanged: number;
}

export interface DiffResult {
  /** Typed chunks for highlighted rendering. */
  parts: Array<{type: 'added' | 'removed' | 'same'; value: string}>;
  stats: DiffStats;
}

/** Computes a real diff (Myers algorithm via the `diff` package). */
export function diffTexts(
  oldText: string,
  newText: string,
  mode: DiffMode
): DiffResult {
  const changes: Change[] =
    mode === 'word'
      ? diffWords(oldText, newText)
      : diffLines(oldText, newText);

  const parts: DiffResult['parts'] = changes.map((c) => ({
    type: c.added ? 'added' : c.removed ? 'removed' : 'same',
    value: c.value
  }));

  let additions = 0;
  let deletions = 0;
  let changesCount = 0;
  let unchanged = 0;
  for (const c of changes) {
    if (c.added) {
      additions++;
      changesCount++;
    } else if (c.removed) {
      deletions++;
      changesCount++;
    } else {
      unchanged++;
    }
  }

  return {
    parts,
    stats: {additions, deletions, changes: changesCount, unchanged}
  };
}

/** Plain-text report for the copy feature. */
export function formatDiffResult(result: DiffResult, labels: {additions: string; deletions: string; changes: string}): string {
  const {additions, deletions, changes} = result.stats;
  return [
    ...result.parts.map((p) =>
      p.type === 'added' ? `+ ${p.value.trim()}` : p.type === 'removed' ? `- ${p.value.trim()}` : undefined
    ),
    '',
    `--- ${labels.additions}: ${additions} | ${labels.deletions}: ${deletions} | ${labels.changes}: ${changes} ---`
  ]
    .filter((line) => line !== undefined && line !== '')
    .join('\n');
}

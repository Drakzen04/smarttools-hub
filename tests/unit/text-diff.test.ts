import {describe, expect, it} from 'vitest';
import {diffTexts} from '@/lib/text/diff';

describe('text diff', () => {
  it('detects word-level additions and deletions', () => {
    const result = diffTexts('The quick fox', 'The slow fox', 'word');
    expect(result.parts.some((p) => p.type === 'removed' && p.value.includes('quick'))).toBe(true);
    expect(result.parts.some((p) => p.type === 'added' && p.value.includes('slow'))).toBe(true);
    expect(result.stats.additions).toBe(1);
    expect(result.stats.deletions).toBe(1);
  });

  it('detects line-level changes', () => {
    const result = diffTexts('line one\nline two\nline three', 'line one\nline TWO\nline three', 'line');
    expect(result.stats.changes).toBeGreaterThanOrEqual(1);
    // 'line two' removed, 'line TWO' added
    expect(result.parts.some((p) => p.type === 'removed')).toBe(true);
    expect(result.parts.some((p) => p.type === 'added')).toBe(true);
  });

  it('returns zero changes for identical texts', () => {
    const result = diffTexts('same text', 'same text', 'word');
    expect(result.stats.additions).toBe(0);
    expect(result.stats.deletions).toBe(0);
    expect(result.stats.unchanged).toBe(1);
  });

  it('handles accented and multilingual content', () => {
    const result = diffTexts('Été français', 'Hiver français', 'word');
    expect(result.parts.some((p) => p.type === 'removed' && /Été/.test(p.value))).toBe(true);
    expect(result.parts.some((p) => p.type === 'added' && /Hiver/.test(p.value))).toBe(true);
  });

  it('handles empty sides', () => {
    const added = diffTexts('', 'new content', 'word');
    expect(added.stats.additions).toBeGreaterThan(0);
    const removed = diffTexts('old content', '', 'word');
    expect(removed.stats.deletions).toBeGreaterThan(0);
  });
});

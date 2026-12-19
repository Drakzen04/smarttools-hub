import {describe, expect, it} from 'vitest';
import {removeDuplicateLines} from '@/lib/text/dedupe';
import {cleanText, defaultCleanOptions} from '@/lib/text/clean';

describe('duplicate line removal', () => {
  it('keeps the first occurrence and the original order', () => {
    const result = removeDuplicateLines('b\na\nb\nc\na', {
      ignoreCase: false,
      removeEmpty: false,
      trimLines: false
    });
    expect(result.text).toBe('b\na\nc');
    expect(result.duplicatesRemoved).toBe(2);
  });

  it('ignores case when requested', () => {
    const result = removeDuplicateLines('Apple\napple\nBANANA', {
      ignoreCase: true,
      removeEmpty: false,
      trimLines: false
    });
    expect(result.text).toBe('Apple\nBANANA');
    expect(result.duplicatesRemoved).toBe(1);
  });

  it('respects case when requested', () => {
    const result = removeDuplicateLines('Apple\napple', {
      ignoreCase: false,
      removeEmpty: false,
      trimLines: false
    });
    expect(result.text).toBe('Apple\napple');
    expect(result.duplicatesRemoved).toBe(0);
  });

  it('removes empty lines when requested', () => {
    const result = removeDuplicateLines('a\n\n \nb', {
      ignoreCase: false,
      removeEmpty: true,
      trimLines: false
    });
    expect(result.text).toBe('a\nb');
    expect(result.emptyRemoved).toBe(2);
  });

  it('trims lines before comparison but keeps them trimmed in output', () => {
    const result = removeDuplicateLines('word\n  word  \nword', {
      ignoreCase: false,
      removeEmpty: false,
      trimLines: true
    });
    expect(result.text).toBe('word');
    expect(result.duplicatesRemoved).toBe(2);
  });

  it('handles empty input', () => {
    const result = removeDuplicateLines('', {
      ignoreCase: false,
      removeEmpty: false,
      trimLines: false
    });
    expect(result.text).toBe('');
    expect(result.total).toBe(1);
  });
});

describe('text cleaning', () => {
  it('collapses multiple spaces', () => {
    const r = cleanText('a    b\t\tc', defaultCleanOptions);
    expect(r.text).toBe('a b c');
    expect(r.changes.collapsedSpaces).toBeGreaterThan(0);
  });

  it('normalizes CRLF and CR to LF', () => {
    const r = cleanText('line1\r\nline2\rline3', defaultCleanOptions);
    expect(r.text).toBe('line1\nline2\nline3');
    expect(r.changes.normalizedLineEndings).toBe(2);
  });

  it('removes invisible characters (zero-width, BOM, soft hyphen)', () => {
    const r = cleanText('a\u200Bb\uFEFFc\u00ADd', defaultCleanOptions);
    expect(r.text).toBe('abcd');
    expect(r.changes.removedInvisible).toBe(3);
  });

  it('trims each line', () => {
    const r = cleanText('  hello  \n  world  ', defaultCleanOptions);
    expect(r.text).toBe('hello\nworld');
  });

  it('removes empty lines when requested', () => {
    const r = cleanText('a\n\nb', {...defaultCleanOptions, removeEmptyLines: true});
    expect(r.text).toBe('a\nb');
    expect(r.changes.removedEmptyLines).toBe(1);
  });

  it('cleans Word artifacts (quotes, dashes, nbsp) when requested', () => {
    const r = cleanText('“hello”\u00A0world — the…', {
      ...defaultCleanOptions,
      cleanWordArtifacts: true
    });
    expect(r.text).toContain('"hello" world — the...');
    expect(r.text).not.toContain('“');
    expect(r.text).not.toContain('\u00A0');
  });

  it('never changes clean text and reports changed=false', () => {
    const r = cleanText('already clean', defaultCleanOptions);
    expect(r.text).toBe('already clean');
    expect(r.changed).toBe(false);
  });

  it('reports what would change without losing information (preview)', () => {
    const original = 'a  b\n\u200B\n   c   ';
    const r = cleanText(original, {...defaultCleanOptions, removeEmptyLines: true});
    // 'a b' line kept, zero-width line becomes empty then removed, 'c' kept.
    expect(r.text).toBe('a b\nc');
    expect(r.changes.removedInvisible).toBe(1);
    expect(r.changes.removedEmptyLines).toBe(1);
  });
});

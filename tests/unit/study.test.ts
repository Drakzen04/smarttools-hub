import {describe, expect, it} from 'vitest';
import {
  percentOf,
  percentBetween,
  percentIncrease,
  percentDecrease,
  percentChange
} from '@/lib/study/percentage';
import {formatCitation, validateCitation} from '@/lib/study/citation';

describe('percentage calculator', () => {
  it('computes X% of N', () => {
    expect(percentOf(15, 200).value).toBe(30);
    expect(percentOf(50, 40).value).toBe(20);
    expect(percentOf(7.5, 80).value).toBe(6);
  });

  it('computes what percentage A is of B', () => {
    expect(percentBetween(30, 200).value).toBe(15);
    expect(percentBetween(50, 50).value).toBe(100);
  });

  it('handles division by zero explicitly', () => {
    expect(percentBetween(30, 0).error).toBe('divide-by-zero');
    expect(percentChange(0, 10).error).toBe('divide-by-zero');
  });

  it('rejects invalid input', () => {
    expect(percentOf(NaN, 10).error).toBe('invalid-input');
    expect(percentOf(10, Infinity).error).toBe('invalid-input');
  });

  it('computes increases and decreases', () => {
    expect(percentIncrease(80, 100).value).toBe(25);
    expect(percentDecrease(100, 80).value).toBe(20);
    expect(percentIncrease(100, 80).value).toBe(-20);
  });

  it('computes signed change', () => {
    const up = percentChange(200, 250);
    expect(up.value).toBe(25);
    const down = percentChange(250, 200);
    expect(down.value).toBe(-20);
  });

  it('handles negative numbers correctly', () => {
    // From -50 to 50: change = 100 / |-50| = +200%
    expect(percentChange(-50, 50).value).toBe(200);
    expect(percentOf(10, -50).value).toBe(-5);
  });

  it('always provides readable steps', () => {
    const r = percentOf(15, 200);
    expect(r.steps.length).toBeGreaterThan(0);
    expect(r.steps[0]).toContain('15');
  });
});

describe('citation generator', () => {
  const base = {
    type: 'book',
    style: 'apa',
    author: 'Doe, John',
    year: '2020',
    title: 'The Art of Testing',
    container: 'Tech Press'
  } as const;

  it('formats an APA book citation', () => {
    expect(formatCitation({...base})).toBe(
      'Doe, John (2020). The Art of Testing. Tech Press.'
    );
  });

  it('formats an MLA book citation', () => {
    expect(formatCitation({...base, style: 'mla'})).toBe(
      'Doe, John. “The Art of Testing.” Tech Press, 2020.'
    );
  });

  it('formats an APA journal article', () => {
    const result = formatCitation({
      ...base,
      type: 'article',
      container: 'Journal of Quality',
      articleDetails: '12(3), 45-60',
      url: 'https://example.org/article'
    });
    expect(result).toBe(
      'Doe, John (2020). The Art of Testing. Journal of Quality, 12(3), 45-60. https://example.org/article'
    );
  });

  it('formats an MLA website with access date', () => {
    const result = formatCitation({
      ...base,
      style: 'mla',
      type: 'website',
      container: 'Example.org',
      url: 'https://example.org/page',
      accessDate: '1 March 2026'
    });
    expect(result).toBe(
      'Doe, John. “The Art of Testing.” Example.org, 2020. https://example.org/page Accessed 1 March 2026.'
    );
  });

  it('formats an APA website with retrieval date', () => {
    const result = formatCitation({
      ...base,
      type: 'website',
      container: 'Example.org',
      url: 'https://example.org/page',
      accessDate: 'March 1, 2026'
    });
    expect(result).toContain('Retrieved March 1, 2026');
  });

  it('refuses to generate with missing required fields', () => {
    const v = validateCitation({...base, author: ''});
    expect(v.ok).toBe(false);
    expect(v.missing).toContain('author');
    expect(formatCitation({...base, title: ''})).toBe('');
  });

  it('does not invent a year for MLA (optional there)', () => {
    const v = validateCitation({...base, style: 'mla', year: ''});
    expect(v.ok).toBe(true);
    expect(formatCitation({...base, style: 'mla', year: ''})).not.toContain('n.d.');
  });
});

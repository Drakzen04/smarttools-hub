import {describe, expect, it} from 'vitest';
import {
  computeTextStats,
  countCharacters,
  countCharactersNoSpaces,
  countDigits,
  countEmptyLines,
  countLetters,
  countLines,
  countNonEmptyLines,
  countParagraphs,
  countPunctuation,
  countSentences,
  countWords,
  formatDuration,
  extractWords
} from '@/lib/text/stats';

describe('word / character counting (Unicode-aware)', () => {
  it('counts simple English words', () => {
    expect(countWords('Hello world')).toBe(2);
    expect(countWords('  Hello   world  ')).toBe(2);
  });

  it('counts French words with accents and apostrophes', () => {
    // "l'été" = one word (elision counts as a single word, like Word).
    expect(countWords("L'été arrive bientôt")).toBe(3);
    expect(extractWords("L'été")).toEqual(["L'été"]);
  });

  it('counts words in multilingual text (CJK counted per block)', () => {
    // CJK text without spaces: one block counts as one word.
    expect(countWords('你好世界')).toBe(1);
    expect(countWords('你好 世界')).toBe(2);
  });

  it('counts hyphenated words as one', () => {
    expect(countWords('well-known fact')).toBe(2);
    expect(countWords('rendez-vous')).toBe(1);
  });

  it('does not count punctuation-only tokens', () => {
    expect(countWords('... !!! ---')).toBe(0);
    expect(countWords('')).toBe(0);
  });

  it('counts characters by code points (emoji = 1)', () => {
    expect(countCharacters('👍')).toBe(1); // UTF-16 length would be 2
    expect(countCharacters('café')).toBe(4);
    expect(countCharacters('a👍b')).toBe(3);
  });

  it('counts characters without spaces', () => {
    expect(countCharactersNoSpaces(' hello world ')).toBe(10);
  });

  it('counts letters, digits and punctuation separately', () => {
    const text = 'Version 2.0 : "Bonjour" — 2024 !';
    expect(countLetters(text)).toBe(14); // Version(7) + Bonjour(7)
    expect(countDigits(text)).toBe(6); // 2,0,2,0,2,4
    expect(countPunctuation(text)).toBeGreaterThan(0);
  });

  it('counts digits across scripts', () => {
    expect(countDigits('abc123')).toBe(3);
    expect(countDigits('٣٤')).toBe(2); // Arabic-Indic digits
  });
});

describe('sentence / paragraph / line counting', () => {
  it('counts sentences', () => {
    expect(countSentences('')).toBe(0);
    expect(countSentences('One sentence.')).toBe(1);
    expect(countSentences('Hello! How are you? Fine… Thanks.')).toBe(4);
    expect(countSentences('No final punctuation')).toBe(1);
    expect(countSentences('Dr. Smith arrived. He left.')).toBe(2);
  });

  it('counts paragraphs separated by blank lines', () => {
    expect(countParagraphs('')).toBe(0);
    expect(countParagraphs('Single paragraph')).toBe(1);
    expect(countParagraphs('Para one.\n\nPara two.\n\n\nPara three.')).toBe(3);
    expect(countParagraphs('Line one.\nLine two.')).toBe(1);
  });

  it('counts lines correctly, including the trailing newline case', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('one')).toBe(1);
    expect(countLines('one\ntwo')).toBe(2);
    expect(countLines('one\ntwo\n')).toBe(2);
    expect(countLines('\n\n')).toBe(2);
  });

  it('counts non-empty and empty lines', () => {
    const text = 'a\n\nb\n \n';
    expect(countNonEmptyLines(text)).toBe(2);
    expect(countEmptyLines(text)).toBe(3);
  });
});

describe('durations', () => {
  it('formats reading/speaking time', () => {
    expect(formatDuration(90)).toBe('1 min 30 s');
    expect(formatDuration(45)).toBe('45 s');
    expect(formatDuration(60)).toBe('1 min');
  });
});

describe('computeTextStats integration', () => {
  it('computes a coherent full report', () => {
    const stats = computeTextStats(
      "L'été arrive. Il fait beau !\n\nSecond paragraph with 2 numbers: 42."
    );
    expect(stats.sentences).toBe(3);
    expect(stats.paragraphs).toBe(2);
    expect(stats.lines).toBe(3);
    expect(stats.words).toBeGreaterThan(5);
    expect(stats.readingTimeMin).toBeGreaterThan(0);
  });

  it('handles very long text without stack overflow', () => {
    const long = 'word '.repeat(200_000);
    const stats = computeTextStats(long);
    expect(stats.words).toBe(200_000);
  });
});

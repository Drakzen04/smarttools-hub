import {describe, expect, it} from 'vitest';
import {
  convertCase,
  toCapitalizeEachWord,
  toInverseCase,
  toSentenceCase,
  toTitleCase
} from '@/lib/text/case';

describe('case conversion', () => {
  it('uppercases and lowercases Unicode text', () => {
    expect(convertCase('Héllo Wörld', 'uppercase')).toBe('HÉLLO WÖRLD');
    expect(convertCase('ÇA VA Bien', 'lowercase')).toBe('ça va bien');
  });

  it('title case keeps minor words lowercase except first/last', () => {
    const result = toTitleCase('the lord of the rings');
    expect(result).toBe('The Lord of the Rings');
    expect(toTitleCase('a tale of two cities')).toBe('A Tale of Two Cities');
    expect(toTitleCase('gone with the wind')).toBe('Gone with the Wind');
  });

  it('title case handles punctuation and French', () => {
    expect(toTitleCase('bonjour le monde')).toBe('Bonjour le Monde');
    expect(toTitleCase('l"école de la vie')).toContain('L"école');
  });

  it('sentence case capitalizes each sentence start only', () => {
    expect(toSentenceCase('hello WORLD. this is FINE.')).toBe(
      'Hello world. This is fine.'
    );
    expect(toSentenceCase('première PHRASE ! deuxième ? oui.')).toBe(
      'Première phrase ! Deuxième ? Oui.'
    );
  });

  it('capitalize each word (apostrophes and hyphens, like Word)', () => {
    expect(toCapitalizeEachWord('bonjour tout le monde')).toBe(
      'Bonjour Tout Le Monde'
    );
    // MS Word also capitalizes after apostrophes: l'été → L'Été.
    expect(toCapitalizeEachWord("l'été s'annonce")).toBe("L'Été S'Annonce");
    expect(toCapitalizeEachWord('rendez-vous')).toBe('Rendez-Vous');
  });

  it('inverse case swaps each character', () => {
    expect(toInverseCase('Hello World')).toBe('hELLO wORLD');
    expect(toInverseCase('ÉTÉ été')).toBe('été ÉTÉ');
  });

  it('handles empty text', () => {
    expect(convertCase('', 'uppercase')).toBe('');
    expect(toTitleCase('')).toBe('');
    expect(toSentenceCase('')).toBe('');
    expect(toInverseCase('')).toBe('');
  });
});

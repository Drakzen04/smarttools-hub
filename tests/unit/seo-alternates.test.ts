import {describe, expect, it} from 'vitest';

// The module under test imports next-intl's navigation helpers, which
// import hooks from 'next/navigation' — a Next.js-internal module that
// only resolves inside the framework bundler. vitest.config.ts aliases
// it to tests/stubs/next-navigation.ts, so the REAL next-intl
// getPathname (the actual production code path) runs under Node.
import {alternatesFor, absoluteUrl} from '@/lib/seo/alternates';
import {siteConfig} from '@/config/site';

/**
 * v1.1 audit fix — canonical URLs.
 * Rule under test: EVERY page must have a canonical in ITS OWN locale.
 * A French page must never declare its English version as canonical
 * (before v1.1 the canonical defaulted to the English URL for every
 * page, including French ones).
 */
const base = siteConfig.url;

describe('alternatesFor — canonical per locale', () => {
  it('gives an English tool page an English canonical with the English slug', () => {
    const alt = alternatesFor('/word-counter', 'en');
    expect(alt?.canonical).toBe(`${base}/en/word-counter`);
  });

  it('gives a French tool page a FRENCH canonical with the translated slug', () => {
    const alt = alternatesFor('/word-counter', 'fr');
    expect(alt?.canonical).toBe(`${base}/fr/compteur-de-mots`);
  });

  it('keeps the two versions distinct (no shared canonical between locales)', () => {
    const en = alternatesFor('/split-pdf', 'en')?.canonical;
    const fr = alternatesFor('/split-pdf', 'fr')?.canonical;
    expect(en).toBe(`${base}/en/split-pdf`);
    expect(fr).toBe(`${base}/fr/diviser-pdf`);
    expect(en).not.toBe(fr);
  });

  it('uses the translated slug for French legal pages', () => {
    expect(alternatesFor('/privacy-policy', 'fr')?.canonical).toBe(
      `${base}/fr/politique-de-confidentialite`
    );
    expect(alternatesFor('/terms', 'fr')?.canonical).toBe(`${base}/fr/conditions-utilisation`);
  });

  it('uses the translated slug for French category pages', () => {
    expect(alternatesFor('/tools/text', 'fr')?.canonical).toBe(`${base}/fr/outils/texte`);
    expect(alternatesFor('/tools', 'fr')?.canonical).toBe(`${base}/fr/outils`);
  });

  it('gives the home page its own canonical per locale (no shared "/")', () => {
    expect(alternatesFor('/', 'en')?.canonical).toBe(`${base}/en`);
    expect(alternatesFor('/', 'fr')?.canonical).toBe(`${base}/fr`);
  });

  it('falls back to the default locale for unknown locale values', () => {
    expect(alternatesFor('/word-counter', 'de')?.canonical).toBe(`${base}/en/word-counter`);
  });
});

describe('alternatesFor — hreflang entries', () => {
  it('links both translations together on every page', () => {
    const languages = alternatesFor('/word-counter', 'fr')?.languages as Record<string, string>;
    expect(languages?.en).toBe(`${base}/en/word-counter`);
    expect(languages?.fr).toBe(`${base}/fr/compteur-de-mots`);
  });

  it('points x-default to the default (English) version', () => {
    const languages = alternatesFor('/split-pdf', 'fr')?.languages as Record<string, string>;
    expect(languages?.['x-default']).toBe(`${base}/en/split-pdf`);
  });

  it('covers the home page with both locales', () => {
    const languages = alternatesFor('/', 'fr')?.languages as Record<string, string>;
    expect(languages).toEqual({
      en: `${base}/en`,
      fr: `${base}/fr`,
      'x-default': `${base}/en`
    });
  });
});

describe('absoluteUrl', () => {
  it('resolves translated paths per locale', () => {
    expect(absoluteUrl('/word-counter', 'fr')).toBe(`${base}/fr/compteur-de-mots`);
    expect(absoluteUrl('/word-counter', 'en')).toBe(`${base}/en/word-counter`);
  });
});

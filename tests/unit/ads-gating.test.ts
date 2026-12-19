import {describe, expect, it} from 'vitest';
import {isAdsActive, canLoadAdSense} from '@/config/ads';

/**
 * v1.1 audit fix — AdSense wiring and gating.
 *
 * Rules under test:
 *  1. The official script may only load when the owner enabled it
 *     (ADSENSE_ENABLED=true), the build targets production, AND a
 *     publisher id is configured — all three server-side conditions.
 *  2. On top of the owner's activation, the visitor must have
 *     explicitly granted AD consent (undecided or declined = no ads).
 *  3. Nothing may load in development, even when enabled by mistake.
 */
describe('isAdsActive (owner + environment activation)', () => {
  const active = {
    ADSENSE_ENABLED: 'true',
    NODE_ENV: 'production',
    NEXT_PUBLIC_ADSENSE_CLIENT: 'ca-pub-1234567890123456'
  };

  it('activates only when enabled + production + publisher id are all set', () => {
    expect(isAdsActive(active)).toBe(true);
  });

  it('never activates while disabled (the shipped default)', () => {
    expect(isAdsActive({...active, ADSENSE_ENABLED: 'false'})).toBe(false);
    expect(isAdsActive({...active, ADSENSE_ENABLED: undefined})).toBe(false);
  });

  it('never activates in development, whatever the flag', () => {
    expect(isAdsActive({...active, NODE_ENV: 'development'})).toBe(false);
    expect(isAdsActive({...active, ADSENSE_ENABLED: 'true', NODE_ENV: 'development'})).toBe(false);
  });

  it('never activates without a configured publisher id', () => {
    expect(isAdsActive({...active, NEXT_PUBLIC_ADSENSE_CLIENT: ''})).toBe(false);
    expect(isAdsActive({...active, NEXT_PUBLIC_ADSENSE_CLIENT: '  '})).toBe(false);
    expect(isAdsActive({...active, NEXT_PUBLIC_ADSENSE_CLIENT: undefined})).toBe(false);
  });

  it('does not activate for random flag values (strict "true" only)', () => {
    expect(isAdsActive({...active, ADSENSE_ENABLED: 'yes'})).toBe(false);
    expect(isAdsActive({...active, ADSENSE_ENABLED: '1'})).toBe(false);
  });
});

describe('canLoadAdSense (visitor consent gate)', () => {
  const granted = {ads: true};

  it('loads only after explicit ad consent', () => {
    expect(canLoadAdSense(true, granted, 'granted')).toBe(true);
  });

  it('does not load while consent is undecided or declined', () => {
    expect(canLoadAdSense(true, granted, 'undecided')).toBe(false);
    expect(canLoadAdSense(true, granted, 'declined')).toBe(false);
  });

  it('does not load when the visitor granted analytics but not ads', () => {
    expect(canLoadAdSense(true, {ads: false}, 'granted')).toBe(false);
  });

  it('does not load when the owner did not activate ads', () => {
    expect(canLoadAdSense(false, granted, 'granted')).toBe(false);
  });

  it('requires owner activation AND consent together', () => {
    expect(canLoadAdSense(false, {ads: false}, 'undecided')).toBe(false);
    expect(canLoadAdSense(true, {ads: true}, 'granted')).toBe(true);
  });
});

'use client';

import {useConsent} from '@/components/consent/ConsentProvider';
import {canLoadAdSense} from '@/config/ads';
import {AdSenseScript} from './AdSenseScript';

/**
 * Single wiring point between the consent manager and the official
 * AdSense script (v1.1 audit fix: the script component existed but was
 * never mounted).
 *
 * `enabled` is computed ONCE on the server (owner activation +
 * production + publisher id — see adsActive() in config/ads.ts) and
 * passed from the [locale] layout. This client component adds the
 * missing piece: the visitor's explicit ad consent, read from the
 * consent context. The official script is therefore loaded only when
 * BOTH the owner and the visitor allow it, and only in production.
 */
export function AdSenseGate({enabled}: {enabled: boolean}) {
  const {consent, status} = useConsent();
  if (!canLoadAdSense(enabled, consent, status)) return null;
  return <AdSenseScript enabled={enabled} />;
}

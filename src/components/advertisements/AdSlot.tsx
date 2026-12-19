'use client';

import {useEffect, useRef} from 'react';
import {adsConfig, type AdPlacement} from '@/config/ads';
import {useConsent} from '@/components/consent/ConsentProvider';

/**
 * AdSense placement (cahier des charges §9).
 *
 * Contract:
 *  - Renders NOTHING when ads are disabled (default), in development,
 *    without a configured client id, or without the visitor's ad
 *    consent. No fake ad, no placeholder box.
 *  - When the owner enabled ads AND consent was granted, renders the
 *    official <ins> tag at the given placement. The official script
 *    itself is loaded once by AdSenseGate (see the [locale] layout).
 *  - Placements are chosen away from tool action buttons (see ads.ts).
 *  - Ad load errors never break the page (no error UI, no overlay).
 *
 * `enabled` comes from the SERVER (adsActive()): ADSENSE_ENABLED and
 * NODE_ENV are server-side variables that client code cannot read.
 */
export function AdSlot({placement, enabled}: {placement: AdPlacement; enabled: boolean}) {
  const {consent, status} = useConsent();
  const insRef = useRef<HTMLModElement>(null);
  const slotId = adsConfig.slots[placement];
  const active = enabled && status === 'granted' && consent.ads && slotId !== '';

  // (Re)push the ad when it becomes active after consent.
  useEffect(() => {
    if (active && insRef.current) {
      try {
        // Official Google tag — never modified, per AdSense policies.
        (window as unknown as {adsbygoogle?: unknown[]}).adsbygoogle =
          (window as unknown as {adsbygoogle?: unknown[]}).adsbygoogle || [];
        (window as unknown as {adsbygoogle: unknown[]}).adsbygoogle.push({});
      } catch {
        // Ad errors must stay invisible to the user (§9.5).
      }
    }
  }, [active]);

  if (!active) return null;

  return (
    <aside
      aria-label="Advertisement"
      className="my-8 border border-dashed border-border-subtle/70 p-2"
    >
      <ins
        ref={insRef}
        className="adsbygoogle block"
        style={{display: 'block', minHeight: 90}}
        data-ad-client={adsConfig.client}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}

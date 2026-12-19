'use client';

import Script from 'next/script';
import {adsConfig} from '@/config/ads';

/**
 * Official AdSense loader script (cahier des charges §9).
 *
 * Mounting rules (all three required, enforced by AdSenseGate):
 *  1. the owner set ADSENSE_ENABLED=true and configured a publisher id
 *     (evaluated on the SERVER, passed here as `enabled`);
 *  2. the build targets production — never in development;
 *  3. the visitor granted ad consent through the cookie banner.
 *
 * While any condition is missing, this component renders nothing: no
 * script tag, no placeholder, no fake ad. The script URL is the
 * official Google tag, never modified (AdSense policy).
 */
export function AdSenseScript({enabled}: {enabled: boolean}) {
  if (!enabled || !adsConfig.client) return null;
  return (
    <Script
      id="adsbygoogle-init"
      async
      strategy="afterInteractive"
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsConfig.client}`}
    />
  );
}

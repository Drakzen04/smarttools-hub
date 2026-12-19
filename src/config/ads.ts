/**
 * Advertisement module configuration (cahier des charges §9).
 *
 * Ads are DISABLED by default. No real ad is loaded and no fake ad is
 * rendered unless ADSENSE_ENABLED=true is explicitly set by the owner,
 * after Google AdSense account approval.
 *
 * IMPORTANT (v1.1 audit fix): ADSENSE_ENABLED and NODE_ENV are
 * SERVER-side variables — they are NOT readable from client
 * components. The master switch is therefore evaluated ONCE on the
 * server (adsActive()) and passed down to the client components
 * (AdSenseGate / AdSlot) as an `enabled` prop, which also carries
 * the production check. Placements still require the visitor's ad
 * consent on top of the owner's activation.
 *
 * Placements respect Google policies:
 *  - 'after-content'  : after the explanatory content / FAQ of a tool page
 *  - 'tool-page'      : secondary zone of some tool pages (sidebar-like area)
 * Never next to download / generate / convert / copy buttons, never as a
 * popup and never inside the tool controls area.
 */

/** Environment snapshot used by the pure gating helpers (unit tested). */
export interface AdsEnv {
  ADSENSE_ENABLED?: string;
  NODE_ENV?: string;
  NEXT_PUBLIC_ADSENSE_CLIENT?: string;
}

/**
 * Pure decision: may AdSense run in this environment at all?
 * True only when the owner enabled it AND the build targets
 * production AND a publisher id is configured.
 */
export function isAdsActive(env: AdsEnv): boolean {
  return (
    env.ADSENSE_ENABLED === 'true' &&
    env.NODE_ENV === 'production' &&
    (env.NEXT_PUBLIC_ADSENSE_CLIENT ?? '').trim() !== ''
  );
}

/** Pure decision: may the official AdSense script be loaded? */
export function canLoadAdSense(
  active: boolean,
  consent: {ads: boolean},
  status: 'undecided' | 'granted' | 'declined'
): boolean {
  return active && status === 'granted' && consent.ads === true;
}

export const adsConfig = {
  /** AdSense publisher id, e.g. 'ca-pub-1234567890123456' (public env var). */
  client: process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '',
  /** Slot ids per placement; empty string = placement disabled. */
  slots: {
    toolPage: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL_PAGE || '',
    afterContent: process.env.NEXT_PUBLIC_ADSENSE_SLOT_AFTER_CONTENT || ''
  }
} as const;

export type AdPlacement = keyof typeof adsConfig.slots;

/**
 * SERVER-ONLY master switch (call from server components / layouts).
 * Evaluates the owner activation + production + publisher id against
 * the real server environment, then pass the result as a prop.
 */
export function adsActive(): boolean {
  return isAdsActive({
    ADSENSE_ENABLED: process.env.ADSENSE_ENABLED,
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_ADSENSE_CLIENT: process.env.NEXT_PUBLIC_ADSENSE_CLIENT
  });
}

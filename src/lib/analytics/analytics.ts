/**
 * Analytics layer (cahier des charges §11).
 *
 * Google Analytics 4 is OPTIONAL: it only loads when a measurement id is
 * configured AND the visitor granted analytics consent. Events measure
 * tool usage, never content: no text, no file, no personal data is ever
 * attached to an event.
 */

export type AnalyticsEvent =
  | 'page_view'
  | 'tool_open'
  | 'tool_use'
  | 'tool_success'
  | 'tool_error'
  | 'file_download'
  | 'language_change'
  | 'theme_change';

interface EventPayload {
  tool_id?: string;
  category?: string;
  locale?: string;
  theme?: string;
  error_type?: string;
  [key: string]: string | number | boolean | undefined;
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  }
}

let measurementId: string | null = null;
let loaded = false;

/** Reads the GA id from env at call time (client-side). */
function gaId(): string | null {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  return id && id.startsWith('G-') ? id : null;
}

/**
 * Initializes GA4. Called by the consent provider when (and only when)
 * the visitor has accepted analytics.
 */
export function initAnalytics(): void {
  if (loaded || typeof window === 'undefined') return;
  measurementId = gaId();
  if (!measurementId) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer!.push(args as unknown as Record<string, unknown>);
  };

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);
  window.gtag('js', new Date());
  // Privacy: no content data is ever sent.
  window.gtag('config', measurementId, {anonymize_ip: true});
  loaded = true;
}

/**
 * Tracks an event. Safe to call anywhere: if GA is not loaded or not
 * consented, the call is a no-op.
 */
export function trackEvent(event: AnalyticsEvent, payload: EventPayload = {}): void {
  if (!loaded || !measurementId || typeof window === 'undefined') return;
  window.gtag?.('event', event, payload);
}

/** Convenience wrappers for the standard tool lifecycle events. */
export const toolEvents = {
  open: (toolId: string) => trackEvent('tool_open', {tool_id: toolId}),
  use: (toolId: string) => trackEvent('tool_use', {tool_id: toolId}),
  success: (toolId: string) => trackEvent('tool_success', {tool_id: toolId}),
  error: (toolId: string, errorType: string) =>
    trackEvent('tool_error', {tool_id: toolId, error_type: errorType}),
  download: (toolId: string) => trackEvent('file_download', {tool_id: toolId})
};

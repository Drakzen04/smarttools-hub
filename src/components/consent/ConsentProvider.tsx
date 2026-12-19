'use client';

/**
 * Lightweight consent manager (cahier des charges §9.4).
 *
 * Real choices with real effects: analytics and ads only ever load when
 * the corresponding consent is granted (and when the owner enabled them).
 * Choices are stored locally; the banner re-opens from the footer link
 * ("Cookie preferences") at any time.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';
import {initAnalytics} from '@/lib/analytics/analytics';

export interface ConsentState {
  necessary: true; // always on, never trackable
  analytics: boolean;
  ads: boolean;
}

const STORAGE_KEY = 'sth-consent-v1';

export type ConsentStatus = 'undecided' | 'granted' | 'declined';

interface ConsentContextValue {
  status: ConsentStatus;
  consent: ConsentState;
  save: (state: Omit<ConsentState, 'necessary'>) => void;
  reopen: () => void;
  isOpen: boolean;
  close: () => void;
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

function readStored(): {status: ConsentStatus; consent: ConsentState} {
  const fallback: ConsentState = {necessary: true, analytics: false, ads: false};
  if (typeof window === 'undefined') return {status: 'undecided', consent: fallback};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {status: 'undecided', consent: fallback};
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    return {
      status: 'granted',
      consent: {
        necessary: true,
        analytics: parsed.analytics === true,
        ads: parsed.ads === true
      }
    };
  } catch {
    return {status: 'undecided', consent: fallback};
  }
}

export function ConsentProvider({children}: {children: ReactNode}) {
  const [consent, setConsent] = useState<ConsentState>({
    necessary: true,
    analytics: false,
    ads: false
  });
  const [status, setStatus] = useState<ConsentStatus>('undecided');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const stored = readStored();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync with localStorage (client-only store), the documented hydration-safe pattern
    setConsent(stored.consent);
    setStatus(stored.status);
    if (stored.status === 'undecided') {
      // Show the banner only after a short delay to avoid CLS on load.
      const t = setTimeout(() => setIsOpen(true), 600);
      return () => clearTimeout(t);
    }
    if (stored.consent.analytics) initAnalytics();
  }, []);

  const save = useCallback((state: Omit<ConsentState, 'necessary'>) => {
    const next: ConsentState = {necessary: true, ...state};
    setConsent(next);
    setStatus('granted');
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable — consent applies to this session only */
    }
    if (next.analytics) {
      initAnalytics();
    }
    setIsOpen(false);
  }, []);

  const reopen = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  const value = useMemo(
    () => ({status, consent, save, reopen, isOpen, close}),
    [status, consent, save, reopen, isOpen, close]
  );

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export function useConsent(): ConsentContextValue {
  const ctx = useContext(ConsentContext);
  if (!ctx) throw new Error('useConsent must be used within ConsentProvider');
  return ctx;
}

/**
 * True when the VISITOR granted ad consent (client-side knowledge only).
 * Whether ads actually run additionally requires the owner's activation,
 * which is evaluated on the server and passed via props (see AdSenseGate).
 */
export function adsConsentActive(): boolean {
  return readStored().consent.ads;
}

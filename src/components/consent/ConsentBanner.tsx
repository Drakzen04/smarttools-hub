'use client';

import {useTranslations} from 'next-intl';
import {useState} from 'react';
import {Cookie, X} from 'lucide-react';
import {useConsent} from './ConsentProvider';

/**
 * Cookie consent banner. Presents real choices: nothing is pre-checked,
 * "Decline" is as accessible as "Accept", and the exact effect of each
 * option is explained. Customization allows granular control.
 */
export function ConsentBanner() {
  const t = useTranslations('consent');
  const {isOpen, save, close} = useConsent();
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [ads, setAds] = useState(false);

  if (!isOpen) return null;

  const declinedAll = {analytics: false, ads: false};

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={t('title')}
      className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4"
    >
      <div className="card mx-auto max-w-3xl animate-[var(--animate-fade-in)] p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Cookie aria-hidden className="mt-0.5 size-5 shrink-0 text-primary-600" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold">{t('title')}</h2>
            <p className="mt-1 text-sm text-muted">{t('description')}</p>

            {customizing ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-lg border border-border-subtle p-3">
                  <p className="text-sm font-medium">{t('necessaryTitle')}</p>
                  <p className="text-sm text-muted">{t('necessaryDescription')}</p>
                </div>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border-subtle p-3">
                  <input
                    type="checkbox"
                    checked={analytics}
                    onChange={(e) => setAnalytics(e.target.checked)}
                    className="mt-0.5 size-4 accent-[var(--color-primary-600)]"
                  />
                  <span>
                    <span className="block text-sm font-medium">{t('analyticsTitle')}</span>
                    <span className="block text-sm text-muted">{t('analyticsDescription')}</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border-subtle p-3">
                  <input
                    type="checkbox"
                    checked={ads}
                    onChange={(e) => setAds(e.target.checked)}
                    className="mt-0.5 size-4 accent-[var(--color-primary-600)]"
                  />
                  <span>
                    <span className="block text-sm font-medium">{t('adsTitle')}</span>
                    <span className="block text-sm text-muted">{t('adsDescription')}</span>
                  </span>
                </label>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-primary" onClick={() => save({analytics, ads})}>
                    {t('save')}
                  </button>
                  <button className="btn-secondary" onClick={() => save(declinedAll)}>
                    {t('reject')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-primary" onClick={() => save({analytics: true, ads: true})}>
                  {t('accept')}
                </button>
                <button className="btn-secondary" onClick={() => save(declinedAll)}>
                  {t('reject')}
                </button>
                <button className="btn-ghost" onClick={() => setCustomizing(true)}>
                  {t('customize')}
                </button>
              </div>
            )}
          </div>
          {!customizing && (
            <button
              className="btn-ghost -m-1 p-1"
              onClick={close}
              aria-label={t('title')}
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Footer link that reopens the banner. */
export function ConsentManageLink({className}: {className?: string}) {
  const t = useTranslations('consent');
  const {reopen} = useConsent();
  return (
    <button onClick={reopen} className={className}>
      {t('manage')}
    </button>
  );
}

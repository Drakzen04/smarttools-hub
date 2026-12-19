import {useTranslations} from 'next-intl';
import {Breadcrumbs} from '@/components/seo/Breadcrumbs';
import {siteConfig} from '@/config/site';

/**
 * Shared layout for editorial & legal pages: unique H1, structured
 * sections rendered from the message catalogs.
 */
export function LegalPage({
  page,
  showBreadcrumbs = true
}: {
  page: 'about' | 'contact' | 'privacy' | 'terms' | 'cookies' | 'disclaimer';
  showBreadcrumbs?: boolean;
}) {
  const t = useTranslations(`legal.${page}`);
  const sections = (
    t.has('sections') ? t.raw('sections') : []
  ) as Array<{heading: string; body: string}>;
  const hasUpdated = ['privacy', 'terms', 'cookies'].includes(page);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      {showBreadcrumbs && <Breadcrumbs />}
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('title')}</h1>
      {hasUpdated && (
        <p className="mt-2 text-sm text-muted">{t('updated', {date: '2026-12-18'})}</p>
      )}
      <p className="mt-4 leading-relaxed text-muted">{t('intro')}</p>

      <div className="mt-10 space-y-9">
        {sections.map((section, i) => (
          <section key={i} aria-labelledby={`section-${i}`}>
            <h2 id={`section-${i}`} className="text-xl font-bold tracking-tight">
              {section.heading}
            </h2>
            <p className="mt-3 leading-relaxed text-muted">{section.body}</p>
          </section>
        ))}
      </div>

      {page === 'contact' && <ContactDetails />}
    </div>
  );
}

function ContactDetails() {
  const t = useTranslations('legal.contact');
  return (
    <div className="mt-10 space-y-6">
      <div className="card p-6">
        <h2 className="text-lg font-bold">{t('emailTitle')}</h2>
        <p className="mt-2 text-muted">{t('emailBody')}</p>
        <p className="mt-3">
          <a
            href={`mailto:${siteConfig.contactEmail}`}
            className="text-link"
          >
            {siteConfig.contactEmail}
          </a>
        </p>
        <p className="mt-3 text-sm text-muted">{t('responseTime')}</p>
      </div>
      <div className="card p-6">
        <h2 className="text-lg font-bold">{t('bugTitle')}</h2>
        <p className="mt-2 text-muted">{t('bugBody')}</p>
      </div>
      <div className="card p-6">
        <h2 className="text-lg font-bold">{t('ideaTitle')}</h2>
        <p className="mt-2 text-muted">{t('ideaBody')}</p>
      </div>
    </div>
  );
}

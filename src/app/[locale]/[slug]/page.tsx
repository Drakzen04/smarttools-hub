import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {setRequestLocale} from 'next-intl/server';
import {getMessages, getTranslations} from 'next-intl/server';
import {
  getToolBySlug,
  toolIds,
  toolNamespace,
  type ToolId
} from '@/config/tools';
import {siteConfig} from '@/config/site';
import {adsActive} from '@/config/ads';
import {alternatesFor} from '@/lib/seo/alternates';
import {Breadcrumbs} from '@/components/seo/Breadcrumbs';
import {JsonLd} from '@/components/seo/JsonLd';
import {ToolRenderer} from '@/components/tools/ToolRenderer';
import {RelatedTools} from '@/components/tools/RelatedTools';
import {AdSlot} from '@/components/advertisements/AdSlot';
import {ShieldCheck} from 'lucide-react';

/**
 * Tool pages are individually routed by their neutral (English) slug;
 * localized slugs (e.g. /fr/compteur-de-mots) are rewritten here by the
 * i18n middleware. The list below follows the development phases; the
 * final release ships all 20 tools.
 */
const availableToolIds: ToolId[] = toolIds.filter((id) =>
  [
    'word-counter',
    'character-counter',
    'case-converter',
    'remove-duplicate-lines',
    'text-cleaner',
    'text-diff-checker',
    'line-counter',
    'merge-pdf',
    'compress-pdf',
    'pdf-to-image',
    'split-pdf',
    'rotate-pdf',
    'image-compressor',
    'image-converter',
    'image-resizer',
    'image-cropper',
    'percentage-calculator',
    'essay-word-counter',
    'citation-generator',
    'qr-code-generator'
  ].includes(id)
);

export const dynamicParams = false;

export function generateStaticParams() {
  return siteConfig.locales.flatMap((locale) =>
    availableToolIds.map((id) => {
      const tool = getToolBySlug(id, 'en')!;
      return {locale, slug: tool.slug.en};
    })
  );
}

export async function generateMetadata({
  params
}: {
  params: Promise<{locale: string; slug: string}>;
}): Promise<Metadata> {
  const {locale, slug} = await params;
  const tool = getToolBySlug(slug, 'en');
  if (!tool) notFound();
  const t = await getTranslations({locale, namespace: toolNamespace(tool.id)});
  const tNames = await getTranslations({locale, namespace: 'toolNames'});

  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: alternatesFor(`/${tool.slug.en}`, locale),
    openGraph: {
      type: 'website',
      title: `${tNames(tool.id)} | ${siteConfig.name}`,
      description: t('metaDescription'),
      siteName: siteConfig.name
    },
    twitter: {card: 'summary_large_image'}
  };
}

export default async function ToolPage({
  params
}: {
  params: Promise<{locale: string; slug: string}>;
}) {
  const {locale, slug} = await params;
  setRequestLocale(locale);
  const tool = getToolBySlug(slug, 'en');
  if (!tool || !availableToolIds.includes(tool.id)) notFound();

  const ns = toolNamespace(tool.id);
  const t = await getTranslations({locale, namespace: ns});
  const tNames = await getTranslations({locale, namespace: 'toolNames'});
  const tCommon = await getTranslations({locale, namespace: 'common'});
  const messages = await getMessages({locale});
  const toolMessages = {
    common: messages.common,
    pdfCommon: messages.pdfCommon,
    [ns]: messages[ns]
  };

  const toolName = tNames(tool.id);

  const faqItems = t.raw('faq.items') as Array<{q: string; a: string}>;
  const tNav = await getTranslations({locale, namespace: 'nav'});

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: toolName,
      url: `${siteConfig.url}/${locale}/${tool.slug[locale as 'en' | 'fr']}`,
      applicationCategory: 'UtilityApplication',
      operatingSystem: 'Any',
      description: t('metaDescription'),
      inLanguage: locale,
      isAccessibleForFree: true
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {'@type': 'ListItem', position: 1, name: tNav('home'), item: `${siteConfig.url}/${locale}`},
        {'@type': 'ListItem', position: 2, name: tNav('allTools'), item: `${siteConfig.url}/${locale}/tools`},
        {'@type': 'ListItem', position: 3, name: toolName}
      ]
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {'@type': 'Answer', text: item.a}
      }))
    }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <JsonLd data={jsonLd} />
      <Breadcrumbs toolName={toolName} category={tool.category} />

      <header className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{toolName}</h1>
        <p className="mt-3 max-w-3xl text-pretty text-lg leading-relaxed text-muted">
          {t('intro')}
        </p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-accent-500/30 bg-accent-500/10 px-3 py-1 text-xs font-medium text-accent-700 dark:text-accent-400">
          <ShieldCheck aria-hidden className="size-3.5" />
          {tCommon('privacyNote')}
        </p>
      </header>

      {/* The interactive tool itself (loads only its own code) */}
      <ToolRenderer id={tool.id} locale={locale} messages={toolMessages} />

      {/* Editorial content */}
      <div className="mt-14 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="guide">
          <h2 id="guide" className="text-xl font-bold tracking-tight">
            {t('guide.title')}
          </h2>
          <ol className="mt-4 space-y-3">
            {(t.raw('guide.steps') as string[]).map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700 dark:bg-primary-900/60 dark:text-primary-300">
                  {i + 1}
                </span>
                <p className="leading-relaxed text-muted">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="how-it-works">
          <h2 id="how-it-works" className="text-xl font-bold tracking-tight">
            {t('howItWorks.title')}
          </h2>
          <p className="mt-4 leading-relaxed text-muted">{t('howItWorks.body')}</p>
        </section>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-3">
        <section aria-labelledby="examples">
          <h2 id="examples" className="text-lg font-bold tracking-tight">
            {t('examples.title')}
          </h2>
          <ul className="mt-4 space-y-2.5">
            {(t.raw('examples.items') as string[]).map((item, i) => (
              <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-primary-500" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="use-cases">
          <h2 id="use-cases" className="text-lg font-bold tracking-tight">
            {t('useCases.title')}
          </h2>
          <ul className="mt-4 space-y-2.5">
            {(t.raw('useCases.items') as string[]).map((item, i) => (
              <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-500" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="limitations">
          <h2 id="limitations" className="text-lg font-bold tracking-tight">
            {t('limitations.title')}
          </h2>
          <ul className="mt-4 space-y-2.5">
            {(t.raw('limitations.items') as string[]).map((item, i) => (
              <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Ad placement: after the explanatory content, away from tool
          controls. Renders nothing while ads are disabled. `enabled` is
          evaluated on the server (owner activation + production). */}
      <AdSlot placement="afterContent" enabled={adsActive()} />

      <section aria-labelledby="faq" className="mt-12">
        <h2 id="faq" className="text-xl font-bold tracking-tight">
          {t('faq.title')}
        </h2>
        <div className="mt-5 space-y-3">
          {faqItems.map((item, i) => (
            <details key={i} className="card group p-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer items-center justify-between gap-3 font-medium">
                {item.q}
                <span
                  aria-hidden
                  className="grid size-6 shrink-0 place-items-center rounded-full border border-border-subtle text-muted transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <RelatedTools related={tool.related} />
    </div>
  );
}

import {setRequestLocale} from 'next-intl/server';
import {getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/routing';
import {tools, toolCategories, getToolsByCategory, categorySlugs} from '@/config/tools';
import {ToolSearch} from '@/components/navigation/ToolSearch';
import {ToolCard} from '@/components/tools/ToolCard';
import {JsonLd} from '@/components/seo/JsonLd';
import {siteConfig} from '@/config/site';
import {
  ArrowRight,
  Files,
  ImageIcon,
  BookOpen,
  Zap,
  ShieldCheck,
  Type
} from 'lucide-react';

const categoryIcons = {text: Type, pdf: Files, images: ImageIcon, study: BookOpen, productivity: Zap};

export default async function HomePage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);

  const t = await getTranslations('home');
  const tCategories = await getTranslations('categories');
  const tCatalog = await getTranslations('catalog.categories');

  const popularTools = tools.filter((tool) => tool.popular);
  const newTools = tools.filter((tool) => tool.recentlyAdded);

  const benefits = [
    'free',
    'private',
    'fast',
    'multilingual',
    'accessible',
    'honest'
  ] as const;

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.name,
    url: `${siteConfig.url}/${locale}`,
    inLanguage: locale,
    description: t('hero.subtitle')
  };

  return (
    <>
      <JsonLd data={websiteJsonLd} />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border-subtle bg-gradient-to-b from-primary-50/70 via-background to-background dark:from-primary-900/20">
        <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 sm:py-20 lg:px-8">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-primary-200 bg-card px-3.5 py-1.5 text-xs font-medium text-primary-700 dark:border-primary-800 dark:text-primary-300">
            <ShieldCheck aria-hidden className="size-3.5" />
            {t('hero.badge')}
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-extrabold tracking-tight sm:text-5xl">
            {t('hero.title')}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-muted">
            {t('hero.subtitle')}
          </p>
          <div className="mx-auto mt-8 max-w-xl">
            <ToolSearch size="lg" placeholder={t('hero.searchPlaceholder')} />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Popular tools */}
        <section aria-labelledby="popular-tools" className="py-12 sm:py-14">
          <h2 id="popular-tools" className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t('popular.title')}
          </h2>
          <p className="mt-1.5 text-muted">{t('popular.subtitle')}</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {popularTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </section>

        {/* Categories */}
        <section aria-labelledby="categories" className="py-12 sm:py-14">
          <h2 id="categories" className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t('categories.title')}
          </h2>
          <p className="mt-1.5 text-muted">{t('categories.subtitle')}</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {toolCategories.map((category) => {
              const Icon = categoryIcons[category];
              const count = getToolsByCategory(category).length;
              return (
                <Link
                  key={category}
                  href={`/tools/${categorySlugs[category].en}` as never}
                  className="group card flex flex-col gap-3 p-5 transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
                >
                  <span className="grid size-11 place-items-center rounded-lg bg-primary-100 text-primary-600 transition-colors group-hover:bg-primary-600 group-hover:text-white dark:bg-primary-900/50 dark:text-primary-400">
                    <Icon aria-hidden className="size-5.5" />
                  </span>
                  <span>
                    <span className="block font-semibold">{tCategories(category)}</span>
                    <span className="mt-1 block text-sm leading-snug text-muted">
                      {tCatalog(`${category}.description` as never)}
                    </span>
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-primary-600 opacity-0 transition-opacity group-hover:opacity-100">
                    {t('categories.explore', {category: tCategories(category)})}
                    <ArrowRight aria-hidden className="size-4" />
                  </span>
                  <span className="sr-only">({count} tools)</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Benefits */}
        <section aria-labelledby="benefits" className="py-12 sm:py-14">
          <h2 id="benefits" className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t('benefits.title')}
          </h2>
          <p className="mt-1.5 text-muted">{t('benefits.subtitle')}</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map((key) => (
              <div key={key} className="card p-5">
                <h3 className="font-semibold">{t(`benefits.items.${key}.title` as never)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {t(`benefits.items.${key}.description` as never)}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recently added */}
        <section aria-labelledby="recent-tools" className="py-12 sm:py-14">
          <h2 id="recent-tools" className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t('recentlyAdded.title')}
          </h2>
          <p className="mt-1.5 text-muted">{t('recentlyAdded.subtitle')}</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {newTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </section>

        {/* Privacy */}
        <section
          aria-labelledby="privacy-section"
          className="my-12 rounded-2xl border border-accent-500/25 bg-accent-500/5 p-6 sm:my-14 sm:p-10"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent-500 text-white">
              <ShieldCheck aria-hidden className="size-7" />
            </span>
            <div>
              <h2 id="privacy-section" className="text-2xl font-bold tracking-tight">
                {t('privacy.title')}
              </h2>
              <p className="mt-3 max-w-3xl leading-relaxed text-muted">{t('privacy.description')}</p>
              <ul className="mt-4 space-y-2">
                <li className="flex items-center gap-2 text-sm">
                  <ShieldCheck aria-hidden className="size-4 text-accent-600" />
                  {t('privacy.bullet1')}
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <ShieldCheck aria-hidden className="size-4 text-accent-600" />
                  {t('privacy.bullet2')}
                </li>
                <li className="flex items-center gap-2 text-sm">
                  <ShieldCheck aria-hidden className="size-4 text-accent-600" />
                  {t('privacy.bullet3')}
                </li>
              </ul>
              <Link
                href="/privacy-policy"
                className="mt-5 inline-flex items-center gap-1.5 font-medium text-primary-600 hover:underline dark:text-primary-400"
              >
                {t('privacy.cta')}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mb-8 rounded-2xl bg-primary-600 px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t('cta.title')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-primary-100">{t('cta.description')}</p>
          <Link
            href="/tools"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-primary-700 transition-colors hover:bg-primary-50"
          >
            {t('cta.button')}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </section>
      </div>

    </>
  );
}

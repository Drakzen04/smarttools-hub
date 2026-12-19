import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {setRequestLocale} from 'next-intl/server';
import {getTranslations} from 'next-intl/server';
import {toolCategories, categorySlugs, getToolsByCategory, type ToolCategory} from '@/config/tools';
import {ToolCard} from '@/components/tools/ToolCard';
import {Breadcrumbs} from '@/components/seo/Breadcrumbs';
import {alternatesFor} from '@/lib/seo/alternates';

export function generateStaticParams() {
  return toolCategories.map((category) => ({category: categorySlugs[category].en}));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{locale: string; category: string}>;
}): Promise<Metadata> {
  const {locale, category} = await params;
  const cat = toolCategories.find((c) => categorySlugs[c].en === category);
  if (!cat) notFound();
  const t = await getTranslations({locale, namespace: `catalog.categories.${cat}`});
  return {
    title: t('title'),
    description: t('description'),
    alternates: alternatesFor(`/tools/${categorySlugs[cat].en}`, locale)
  };
}

export default async function CategoryPage({
  params
}: {
  params: Promise<{locale: string; category: string}>;
}) {
  const {locale, category} = await params;
  setRequestLocale(locale);
  const cat = toolCategories.find((c) => categorySlugs[c].en === category) as
    | ToolCategory
    | undefined;
  if (!cat) notFound();

  const t = await getTranslations({locale, namespace: `catalog.categories.${cat}`});
  const tNames = await getTranslations({locale, namespace: 'toolNames'});
  const toolsInCategory = getToolsByCategory(cat);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs />
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('title')}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t('subtitle')}</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {toolsInCategory.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
      <span className="sr-only">
        {toolsInCategory.map((tool) => tNames(tool.id)).join(', ')}
      </span>
    </div>
  );
}

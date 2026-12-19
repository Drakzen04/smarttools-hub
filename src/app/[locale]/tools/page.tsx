import type {Metadata} from 'next';
import {setRequestLocale} from 'next-intl/server';
import {getTranslations} from 'next-intl/server';
import {ToolsCatalog} from '@/components/tools/ToolsCatalog';
import {alternatesFor} from '@/lib/seo/alternates';

export async function generateMetadata({
  params
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'catalog'});
  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: alternatesFor('/tools', locale)
  };
}

export default async function ToolsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  return <ToolsCatalog />;
}

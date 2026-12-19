import type {Metadata} from 'next';
import {setRequestLocale} from 'next-intl/server';
import {getTranslations} from 'next-intl/server';
import {LegalPage} from '@/components/layout/LegalPage';
import {alternatesFor} from '@/lib/seo/alternates';

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'legal.cookies'});
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: alternatesFor('/cookie-policy', locale)
  };
}

export default async function CookiePolicyPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  return <LegalPage page="cookies" />;
}

import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/routing';

/** 404 inside a locale (unknown slug, unknown category…). */
export default function NotFound() {
  const t = useTranslations('notFound');

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:py-32">
      <p className="text-7xl font-extrabold text-primary-200 dark:text-primary-800">404</p>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">{t('title')}</h1>
      <p className="mt-3 text-muted">{t('description')}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">
          {t('backHome')}
        </Link>
        <Link href="/tools" className="btn-secondary">
          {t('browseTools')}
        </Link>
      </div>
    </div>
  );
}

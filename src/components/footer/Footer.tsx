import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/routing';
import {siteConfig} from '@/config/site';
import {tools, toolCategories, categorySlugs, type ToolCategory} from '@/config/tools';
import {ConsentManageLink} from '@/components/consent/ConsentBanner';
import {ShieldCheck, Wrench} from 'lucide-react';

/** Complete footer: categories, all 20 tools, project pages, legal pages. */
export function Footer() {
  const t = useTranslations('footer');
  const tNav = useTranslations('nav');
  const tNames = useTranslations('toolNames');
  const tCategories = useTranslations('categories');

  return (
    <footer className="mt-20 border-t border-border-subtle bg-card">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1.2fr]">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 text-lg font-bold">
              <span className="grid size-8 place-items-center rounded-lg bg-primary-600 text-white">
                <Wrench aria-hidden className="size-4.5" />
              </span>
              {siteConfig.name}
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">{t('description')}</p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-accent-500/30 bg-accent-500/10 px-3 py-1 text-xs font-medium text-accent-600 dark:text-accent-400">
              <ShieldCheck aria-hidden className="size-3.5" />
              {t('privacyBadge')}
            </p>
          </div>

          {/* Categories */}
          <nav aria-label={tCategories('text')}>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              {t('categories')}
            </h2>
            <ul className="mt-4 space-y-2">
              {toolCategories.map((category: ToolCategory) => (
                <li key={category}>
                  <Link
                    href={`/tools/${categorySlugs[category].en}` as never}
                    className="text-sm text-muted transition-colors hover:text-primary-600"
                  >
                    {tCategories(category)}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/tools"
                  className="text-sm font-medium text-foreground transition-colors hover:text-primary-600"
                >
                  {tNav('allTools')} →
                </Link>
              </li>
            </ul>
          </nav>

          {/* Most useful tools */}
          <nav aria-label={tNav('allTools')}>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              {tNav('allTools')}
            </h2>
            <ul className="mt-4 space-y-2">
              {tools.slice(0, 10).map((tool) => (
                <li key={tool.id}>
                  <Link
                    href={`/${tool.slug.en}` as never}
                    className="text-sm text-muted transition-colors hover:text-primary-600"
                  >
                    {tNames(tool.id)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Project + legal */}
          <div className="space-y-8">
            <nav aria-label={t('project')}>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                {t('project')}
              </h2>
              <ul className="mt-4 space-y-2">
                <li>
                  <Link href="/about" className="text-sm text-muted transition-colors hover:text-primary-600">
                    {t('about')}
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-sm text-muted transition-colors hover:text-primary-600">
                    {t('contact')}
                  </Link>
                </li>
              </ul>
            </nav>
            <nav aria-label={t('legal')}>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                {t('legal')}
              </h2>
              <ul className="mt-4 space-y-2">
                <li>
                  <Link href="/privacy-policy" className="text-sm text-muted transition-colors hover:text-primary-600">
                    {t('privacyPolicy')}
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="text-sm text-muted transition-colors hover:text-primary-600">
                    {t('terms')}
                  </Link>
                </li>
                <li>
                  <Link href="/cookie-policy" className="text-sm text-muted transition-colors hover:text-primary-600">
                    {t('cookiePolicy')}
                  </Link>
                </li>
                <li>
                  <Link href="/disclaimer" className="text-sm text-muted transition-colors hover:text-primary-600">
                    {t('disclaimer')}
                  </Link>
                </li>
                <li>
                  <ConsentManageLink className="text-sm text-muted transition-colors hover:text-primary-600" />
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-10 border-t border-border-subtle pt-6 text-center text-xs text-muted">
          <p>
            © {new Date().getFullYear()} {siteConfig.name} — {t('madeFor')}
          </p>
        </div>
      </div>
    </footer>
  );
}

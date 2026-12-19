import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {NextIntlClientProvider, hasLocale} from 'next-intl';
import {getMessages, getTranslations, setRequestLocale} from 'next-intl/server';
import {routing} from '@/i18n/routing';
import {siteConfig} from '@/config/site';
import {adsActive} from '@/config/ads';
import {absoluteUrl} from '@/lib/seo/alternates';
import {Header} from '@/components/layout/Header';
import {Footer} from '@/components/footer/Footer';
import {ConsentProvider} from '@/components/consent/ConsentProvider';
import {ConsentBanner} from '@/components/consent/ConsentBanner';
import {ThemeProvider} from '@/components/layout/ThemeProvider';
import {AdSenseGate} from '@/components/advertisements/AdSenseGate';

import '@/app/globals.css';

/** Locales are part of every URL; unprefixed requests are handled by proxy.ts. */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'home.hero'});

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: `${siteConfig.name} — ${t('title')}`,
      template: `%s | ${siteConfig.name}`
    },
    description: t('subtitle'),
    alternates: {
      // Each locale version of the home page has its own canonical URL
      // (/en and /fr); hreflang entries link the two versions together.
      canonical: absoluteUrl('/', locale),
      languages: {
        en: absoluteUrl('/', 'en'),
        fr: absoluteUrl('/', 'fr'),
        'x-default': absoluteUrl('/', siteConfig.defaultLocale)
      }
    },
    openGraph: {
      type: 'website',
      siteName: siteConfig.name,
      locale,
      title: siteConfig.name,
      description: t('subtitle')
    },
    twitter: {card: 'summary_large_image', site: siteConfig.twitter},
    icons: {icon: '/favicon.ico'}
  };
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  /**
   * Only the namespaces needed by the interactive shell are sent to the
   * browser. Tool pages inject their own (small) namespace through a
   * nested provider, so heavy tool content never ships to the client.
   */
  const messages = await getMessages({locale});
  const clientMessages = {
    common: messages.common,
    nav: messages.nav,
    theme: messages.theme,
    language: messages.language,
    consent: messages.consent,
    notFound: messages.notFound,
    categories: messages.categories,
    toolNames: messages.toolNames,
    catalog: messages.catalog,
    toolPage: messages.toolPage
  };

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="flex min-h-svh flex-col font-sans">
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          <ThemeProvider>
            <ConsentProvider>
              {/* Skip link for keyboard users (WCAG 2.4.1) */}
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary-600 focus:px-4 focus:py-2 focus:text-white"
              >
                Skip to main content
              </a>
              <Header />
              <main id="main-content" className="flex-1">
                {children}
              </main>
              <Footer />
              {/* Official AdSense script — mounted ONLY when the owner
                  enabled ads AND the visitor granted ad consent. Renders
                  nothing while ads are disabled (default). */}
              <AdSenseGate enabled={adsActive()} />
              <ConsentBanner />
            </ConsentProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

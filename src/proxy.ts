import {NextResponse, type NextRequest} from 'next/server';
import createMiddleware from 'next-intl/middleware';
import {routing} from '@/i18n/routing';

/**
 * Next.js 16 replaced `middleware.ts` with `proxy.ts`. The next-intl
 * handler redirects unprefixed paths to the right locale; we intercept
 * only the root path to serve the localized home page directly (HTTP
 * 200) instead of a redirect, while `/en` and `/fr` remain the
 * canonical URLs (declared via rel=canonical + hreflang).
 */
const handle = createMiddleware(routing);

function bestLocale(request: NextRequest): 'en' | 'fr' {
  const header = request.headers.get('accept-language') ?? '';
  // French is served when the browser clearly prefers it.
  return /(^|,\s*)fr\b/i.test(header) ? 'fr' : 'en';
}

export default function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === '/') {
    return NextResponse.rewrite(new URL(`/${bestLocale(request)}`, request.url));
  }
  return handle(request);
}

export const config = {
  // Skip Next.js internals and all files (favicon, images, workers…).
  matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)'
};

/**
 * Node-test stub for 'next/navigation' (Next.js internal module).
 * The bundler aliases this module inside Next.js; under Vitest the
 * import would otherwise fail to resolve. Only hook-shaped exports
 * are needed at import time — next-intl's getPathname itself is pure.
 */
export function useRouter() {
  return {push: () => {}, replace: () => {}, prefetch: () => {}, back: () => {}};
}
export function usePathname(): string {
  return '/';
}
export function redirect(): never {
  throw new Error('not-implemented-in-tests');
}
export function notFound(): never {
  throw new Error('not-implemented-in-tests');
}

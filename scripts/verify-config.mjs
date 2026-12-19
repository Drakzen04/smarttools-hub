#!/usr/bin/env node
/**
 * Production configuration guard — SmartTools Hub.
 *
 * Runs before `next build` (see package.json). In a production build it
 * FAILS the build when required public configuration is missing or still
 * contains a placeholder value:
 *
 *   NEXT_PUBLIC_SITE_URL
 *     - must be set
 *     - must use https://
 *     - must not be localhost, 127.0.0.1, *.local, *.example,
 *       example.com/org/net, your-domain.com or a bare IP
 *
 *   NEXT_PUBLIC_CONTACT_EMAIL
 *     - must be set
 *     - must be a syntactically valid address
 *     - must not be @example.com/org/net, @your-domain.com or
 *       @REPLACE-WITH-REAL-EMAIL
 *
 * Without this guard a production build could ship a sitemap and
 * canonical URLs pointing at localhost, or a contact page with a
 * non-functional address.
 *
 * Escape hatch (CI dry-run builds ONLY, never for deployment):
 *   ALLOW_PLACEHOLDER_CONFIG=true downgrades the failures to warnings.
 */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

const isProduction = process.env.NODE_ENV === 'production';
const downgradeToWarning = process.env.ALLOW_PLACEHOLDER_CONFIG === 'true';

const PLACEHOLDER_HOSTS = [
  'localhost',
  'your-domain.com',
  'www.your-domain.com',
  'example.com',
  'www.example.com',
  'example.org',
  'www.example.org',
  'example.net',
  'www.example.net'
];

const PLACEHOLDER_HOST_PATTERNS = [
  /^127\.\d+\.\d+\.\d+$/, // loopback
  /^localhost$/i,
  /\.local$/i,
  /\.example$/i, // reserved TLD
  /\.invalid$/i,
  /^replace-with/i
];

const PLACEHOLDER_EMAIL_DOMAINS = [
  'example.com',
  'example.org',
  'example.net',
  'your-domain.com',
  'replace-with-real-email',
  'smarttoolshub.invalid'
];

function isPlaceholderHost(hostname) {
  if (PLACEHOLDER_HOSTS.includes(hostname.toLowerCase())) return true;
  return PLACEHOLDER_HOST_PATTERNS.some((pattern) => pattern.test(hostname));
}

function checkSiteUrl(problems) {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim();
  if (raw === '') {
    problems.push(
      'NEXT_PUBLIC_SITE_URL is not set. Canonical URLs, hreflang tags and the ' +
        'sitemap cannot be generated. Set it to your real public URL, e.g. https://www.example-of-your-site.com'
    );
    return;
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    problems.push(`NEXT_PUBLIC_SITE_URL is not a valid URL: "${raw}"`);
    return;
  }
  if (url.protocol !== 'https:') {
    problems.push(`NEXT_PUBLIC_SITE_URL must use https:// in production (got "${raw}").`);
  }
  if (url.username || url.password) {
    problems.push('NEXT_PUBLIC_SITE_URL must not contain credentials.');
  }
  if (isPlaceholderHost(url.hostname)) {
    problems.push(
      `NEXT_PUBLIC_SITE_URL still contains a placeholder host ("${url.hostname}"). ` +
        'Replace it with your real domain before building for production.'
    );
  }
  if (url.pathname !== '/' && url.pathname !== '') {
    problems.push(`NEXT_PUBLIC_SITE_URL must be the site root, without a path (got "${url.pathname}").`);
  }
}

function checkContactEmail(problems) {
  const raw = (process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '').trim();
  if (raw === '') {
    problems.push(
      'NEXT_PUBLIC_CONTACT_EMAIL is not set. The contact page needs a real, ' +
        'monitored address (required by Google quality guidelines).'
    );
    return;
  }
  const match = raw.match(/^[^\s@]+@([^\s@]+)$/);
  if (!match) {
    problems.push(`NEXT_PUBLIC_CONTACT_EMAIL is not a valid email address: "${raw}"`);
    return;
  }
  const domain = match[1].toLowerCase();
  if (PLACEHOLDER_EMAIL_DOMAINS.includes(domain)) {
    problems.push(
      `NEXT_PUBLIC_CONTACT_EMAIL still contains a placeholder domain ("${domain}"). ` +
        'Set a real, monitored inbox before building for production.'
    );
  }
}

function main() {
  // Enforce during `npm run build` (npm_lifecycle_event is set by npm
  // itself, cross-platform) and during any explicitly production run.
  const enforced = isProduction || process.env.npm_lifecycle_event === 'build';
  if (!enforced) {
    console.log(
      '[verify-config] development mode — production guard skipped ' +
        '(run via `npm run build` or NODE_ENV=production to enforce).'
    );
    return;
  }

  const problems = [];
  checkSiteUrl(problems);
  checkContactEmail(problems);

  if (problems.length === 0) {
    console.log(
      `[verify-config] OK — SmartTools Hub v${pkg.version} production configuration is valid ` +
        `(site: ${process.env.NEXT_PUBLIC_SITE_URL}).`
    );
    return;
  }

  const header =
    `\n[verify-config] Production configuration is INVALID for SmartTools Hub v${pkg.version}:\n`;
  const body = problems.map((p) => `  - ${p}`).join('\n');
  const footer =
    '\n  Fix .env.local (or your host environment variables), then rebuild.\n';

  if (downgradeToWarning) {
    console.warn(
      `${header}${body}\n\n  ALLOW_PLACEHOLDER_CONFIG=true — continuing anyway (CI dry-run build,\n  NOT suitable for deployment).\n`
    );
    return;
  }

  console.error(`${header}${body}${footer}`);
  process.exit(1);
}

main();

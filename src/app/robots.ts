import type {MetadataRoute} from 'next';
import {siteConfig} from '@/config/site';

/**
 * robots.txt — public pages are all indexable; nothing is accidentally
 * blocked (cahier des charges §8.1). The sitemap is referenced.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Local-only functional endpoints (none today, kept explicit).
        disallow: ['/api/']
      }
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url
  };
}

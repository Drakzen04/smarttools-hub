import type {ReactNode} from 'react';

/**
 * Renders JSON-LD structured data matching the VISIBLE content only
 * (cahier des charges §8.3): no invented ratings, reviews or prices.
 */
export function JsonLd({data}: {data: Record<string, unknown> | Record<string, unknown>[]}) {
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output only; data is built by us, never user input.
      dangerouslySetInnerHTML={{__html: JSON.stringify(data).replace(/</g, '\\u003c')}}
    />
  );
}

export type JsonLdNode = ReactNode;

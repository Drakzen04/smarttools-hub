/**
 * Citation formatting (Citation Generator tool) — APA 7th edition and
 * MLA 9th edition for the three most common source types.
 *
 * Honesty rules (cahier des charges, outil 19):
 *  - Missing information is NEVER invented: optional fields simply do
 *    not appear, and the required ones are validated.
 *  - The generated reference must be verified against the school's own
 *    guide; the UI says so explicitly.
 */

export type SourceType = 'book' | 'article' | 'website';
export type CitationStyle = 'apa' | 'mla';

export interface CitationInput {
  type: SourceType;
  style: CitationStyle;
  /** "Last, First" or plain name; kept exactly as provided. */
  author: string;
  year: string;
  title: string;
  /** Book: publisher. Article: journal name. Website: site name. */
  container: string;
  /** Article only: volume/issue/pages. */
  articleDetails?: string;
  url?: string;
  accessDate?: string; // ISO yyyy-mm-dd or free text
}

interface Validation {
  ok: boolean;
  missing: string[];
}

export function validateCitation(input: CitationInput): Validation {
  const missing: string[] = [];
  if (!input.author.trim()) missing.push('author');
  if (!input.title.trim()) missing.push('title');
  if (!input.container.trim()) missing.push('container');
  if (input.style === 'apa' && !input.year.trim()) missing.push('year');
  return {ok: missing.length === 0, missing};
}

/** APA 7: Author, A. A. (Year). Title of work. Publisher. URL */
function formatApa(input: CitationInput): string {
  const author = input.author.trim().replace(/,\s*$/, '');
  const year = input.year.trim() || 'n.d.';
  const title = italicizeApa(input.title.trim());
  const container = input.container.trim();

  switch (input.type) {
    case 'book':
      return joinParts([`${author} (${year}).`, `${title}.`, `${container}.`, input.url?.trim()]);
    case 'article': {
      const journal = italicizeApa(container, 'container');
      const details = input.articleDetails?.trim();
      return joinParts([
        `${author} (${year}).`,
        `${title}.`,
        `${journal}${details ? `, ${details}` : ''}.`,
        input.url?.trim()
      ]);
    }
    case 'website': {
      const site = italicizeApa(container, 'container');
      return joinParts([
        `${author} (${year}).`,
        `${title}.`,
        `${site}.`,
        input.url?.trim(),
        input.accessDate?.trim() ? `Retrieved ${input.accessDate.trim()}.` : undefined
      ]);
    }
  }
}

/** APA format: kept plain — italics are applied after pasting. */
function italicizeApa(text: string, _kind?: 'title' | 'container' | 'source'): string {
  void _kind;
  return text;
}

/** MLA 9: Author. "Title." Container, Publisher, Year, URL. */
function formatMla(input: CitationInput): string {
  const author = input.author.trim().replace(/,\s*$/, '');
  const title = input.title.trim();
  const container = input.container.trim();
  const year = input.year.trim();

  switch (input.type) {
    case 'book':
      return joinParts([`${author}.`, `“${title}.”`, `${container}${year ? `, ${year}` : ''}.`, input.url?.trim()]);
    case 'article':
      return joinParts([
        `${author}.`,
        `“${title}.”`,
        `${container}${input.articleDetails?.trim() ? `, ${input.articleDetails.trim()}` : ''}${year ? `, ${year}` : ''}.`,
        input.url?.trim()
      ]);
    case 'website':
      return joinParts([
        `${author}.`,
        `“${title}.”`,
        `${container}${year ? `, ${year}` : ''}.`,
        input.url?.trim(),
        input.accessDate?.trim() ? `Accessed ${input.accessDate.trim()}.` : undefined
      ]);
  }
}

function joinParts(parts: Array<string | undefined>): string {
  return parts.filter((p): p is string => Boolean(p && p.trim())).join(' ');
}

/** Builds the reference in the selected style. */
export function formatCitation(input: CitationInput): string {
  const validation = validateCitation(input);
  if (!validation.ok) return '';
  return input.style === 'apa' ? formatApa(input) : formatMla(input);
}

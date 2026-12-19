/**
 * Central registry of all 20 tools.
 *
 * This file is the single source of truth used by:
 * - routing ([locale]/[slug] pages, generateStaticParams)
 * - the tools catalog and category pages
 * - the search engine
 * - the sitemap
 * - the "related tools" recommendation system (cahier des charges §7)
 * - favorites and recently-used tracking
 */
import type {LucideIcon} from 'lucide-react';
import {
  BookOpen,
  Calculator,
  CaseSensitive,
  Crop,
  Eraser,
  FileDown,
  FileOutput,
  FileText,
  Files,
  GitCompare,
  ImageDown,
  Image as ImageIcon,
  ListOrdered,
  QrCode,
  RotateCw,
  Scaling,
  Scissors,
  Type
} from 'lucide-react';

export const toolCategories = ['text', 'pdf', 'images', 'study', 'productivity'] as const;
export type ToolCategory = (typeof toolCategories)[number];

export const toolIds = [
  // A. Text tools
  'word-counter',
  'character-counter',
  'case-converter',
  'remove-duplicate-lines',
  'text-cleaner',
  'text-diff-checker',
  'line-counter',
  // B. PDF tools
  'merge-pdf',
  'compress-pdf',
  'pdf-to-image',
  'split-pdf',
  'rotate-pdf',
  // C. Image tools
  'image-compressor',
  'image-converter',
  'image-resizer',
  'image-cropper',
  // D. Study tools
  'percentage-calculator',
  'essay-word-counter',
  'citation-generator',
  // E. Productivity
  'qr-code-generator'
] as const;

export type ToolId = (typeof toolIds)[number];

export interface ToolDefinition {
  id: ToolId;
  category: ToolCategory;
  /** Per-locale URL slugs (must stay unique within a locale). */
  slug: {en: string; fr: string};
  /** Lucide icon used on cards and page headers. */
  icon: LucideIcon;
  /** Genuinely complementary tools (never required, never blocking). */
  related: ToolId[];
  /** Featured in the "popular" section of the home page. */
  popular?: boolean;
  /** Featured in the "recently added" section. */
  recentlyAdded?: boolean;
}

export const tools: ToolDefinition[] = [
  // ---------------------------------------------------------------- Text
  {
    id: 'word-counter',
    category: 'text',
    slug: {en: 'word-counter', fr: 'compteur-de-mots'},
    icon: Type,
    related: ['character-counter', 'essay-word-counter', 'line-counter'],
    popular: true
  },
  {
    id: 'character-counter',
    category: 'text',
    slug: {en: 'character-counter', fr: 'compteur-de-caracteres'},
    icon: CaseSensitive,
    related: ['word-counter', 'text-cleaner', 'case-converter']
  },
  {
    id: 'case-converter',
    category: 'text',
    slug: {en: 'case-converter', fr: 'convertisseur-de-casse'},
    icon: FileText,
    related: ['text-cleaner', 'character-counter', 'word-counter'],
    popular: true
  },
  {
    id: 'remove-duplicate-lines',
    category: 'text',
    slug: {en: 'remove-duplicate-lines', fr: 'supprimer-lignes-en-double'},
    icon: ListOrdered,
    related: ['text-cleaner', 'line-counter', 'text-diff-checker']
  },
  {
    id: 'text-cleaner',
    category: 'text',
    slug: {en: 'text-cleaner', fr: 'nettoyeur-de-texte'},
    icon: Eraser,
    related: ['remove-duplicate-lines', 'case-converter', 'text-diff-checker']
  },
  {
    id: 'text-diff-checker',
    category: 'text',
    slug: {en: 'text-diff-checker', fr: 'comparateur-de-texte'},
    icon: GitCompare,
    related: ['text-cleaner', 'word-counter', 'remove-duplicate-lines'],
    recentlyAdded: true
  },
  {
    id: 'line-counter',
    category: 'text',
    slug: {en: 'line-counter', fr: 'compteur-de-lignes'},
    icon: ListOrdered,
    related: ['word-counter', 'remove-duplicate-lines', 'text-cleaner']
  },
  // ---------------------------------------------------------------- PDF
  {
    id: 'merge-pdf',
    category: 'pdf',
    slug: {en: 'merge-pdf', fr: 'fusionner-pdf'},
    icon: Files,
    related: ['split-pdf', 'rotate-pdf', 'compress-pdf'],
    popular: true
  },
  {
    id: 'compress-pdf',
    category: 'pdf',
    slug: {en: 'compress-pdf', fr: 'compresser-pdf'},
    icon: FileDown,
    related: ['pdf-to-image', 'merge-pdf', 'image-compressor'],
    popular: true
  },
  {
    id: 'pdf-to-image',
    category: 'pdf',
    slug: {en: 'pdf-to-image', fr: 'pdf-vers-image'},
    icon: FileOutput,
    related: ['compress-pdf', 'image-compressor', 'image-converter']
  },
  {
    id: 'split-pdf',
    category: 'pdf',
    slug: {en: 'split-pdf', fr: 'diviser-pdf'},
    icon: Scissors,
    related: ['merge-pdf', 'rotate-pdf', 'pdf-to-image']
  },
  {
    id: 'rotate-pdf',
    category: 'pdf',
    slug: {en: 'rotate-pdf', fr: 'pivoter-pdf'},
    icon: RotateCw,
    related: ['split-pdf', 'merge-pdf', 'compress-pdf'],
    recentlyAdded: true
  },
  // ---------------------------------------------------------------- Images
  {
    id: 'image-compressor',
    category: 'images',
    slug: {en: 'image-compressor', fr: 'compresser-image'},
    icon: ImageIcon,
    related: ['image-converter', 'image-resizer', 'compress-pdf'],
    popular: true
  },
  {
    id: 'image-converter',
    category: 'images',
    slug: {en: 'image-converter', fr: 'convertisseur-image'},
    icon: ImageDown,
    related: ['image-compressor', 'image-resizer', 'image-cropper']
  },
  {
    id: 'image-resizer',
    category: 'images',
    slug: {en: 'image-resizer', fr: 'redimensionner-image'},
    icon: Scaling,
    related: ['image-cropper', 'image-compressor', 'image-converter']
  },
  {
    id: 'image-cropper',
    category: 'images',
    slug: {en: 'image-cropper', fr: 'recadrer-image'},
    icon: Crop,
    related: ['image-resizer', 'image-converter', 'image-compressor'],
    recentlyAdded: true
  },
  // ---------------------------------------------------------------- Study
  {
    id: 'percentage-calculator',
    category: 'study',
    slug: {en: 'percentage-calculator', fr: 'calculateur-de-pourcentage'},
    icon: Calculator,
    related: ['essay-word-counter', 'word-counter', 'qr-code-generator'],
    popular: true
  },
  {
    id: 'essay-word-counter',
    category: 'study',
    slug: {en: 'essay-word-counter', fr: 'compteur-de-mots-dissertation'},
    icon: BookOpen,
    related: ['word-counter', 'citation-generator', 'character-counter']
  },
  {
    id: 'citation-generator',
    category: 'study',
    slug: {en: 'citation-generator', fr: 'generateur-de-citations'},
    icon: BookOpen,
    related: ['essay-word-counter', 'word-counter', 'percentage-calculator'],
    recentlyAdded: true
  },
  // ---------------------------------------------------------------- Productivity
  {
    id: 'qr-code-generator',
    category: 'productivity',
    slug: {en: 'qr-code-generator', fr: 'generateur-qr-code'},
    icon: QrCode,
    related: ['percentage-calculator', 'case-converter', 'word-counter'],
    popular: true,
    recentlyAdded: true
  }
];

export function getToolById(id: ToolId): ToolDefinition {
  const tool = tools.find((t) => t.id === id);
  if (!tool) throw new Error(`Unknown tool: ${id}`);
  return tool;
}

export function getToolsByCategory(category: ToolCategory): ToolDefinition[] {
  return tools.filter((t) => t.category === category);
}

/** Resolves a URL slug (within a locale) to a tool, or null. */
export function getToolBySlug(slug: string, locale: 'en' | 'fr'): ToolDefinition | null {
  return tools.find((t) => t.slug[locale] === slug) ?? null;
}

/** Returns [locale]: [slug] pairs for generateStaticParams. */
export function getAllToolSlugParams(): {locale: 'en' | 'fr'; slug: string}[] {
  return siteLocales().flatMap((locale) =>
    tools.map((tool) => ({locale, slug: tool.slug[locale]}))
  );
}

function siteLocales(): ('en' | 'fr')[] {
  return ['en', 'fr'];
}

/** Message namespace for a tool (camelCase id). */
export function toolNamespace(id: ToolId): string {
  return id.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
}

export const categorySlugs: Record<ToolCategory, {en: string; fr: string}> = {
  text: {en: 'text', fr: 'texte'},
  pdf: {en: 'pdf', fr: 'pdf'},
  images: {en: 'images', fr: 'images'},
  study: {en: 'study', fr: 'etudes'},
  productivity: {en: 'productivity', fr: 'productivite'}
};

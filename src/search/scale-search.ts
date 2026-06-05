import type { Questionnaire } from '@/types/questionnaire';

/** Pre-built search entry for a single scale. */
export interface ScaleSearchEntry {
  id: string;
  /** Normalized searchable text set. */
  haystack: string[];
}

/** category key → display labels for that category in all locales. */
export type CategoryLabels = Record<string, string[]>;

/** Normalizes a string: lowercase, strips spaces, hyphens, dashes, and dots so "PHQ-9" / "phq 9" / "phq9" are equivalent. */
export function normalize(s: string): string {
  return s.toLowerCase().replace(/[\s\-—–.·]/g, '');
}

/**
 * Builds the search index (without pinyin; pinyin is added via addPinyin). Each scale's
 * searchable text includes: names in all locales, the abbreviation, the internal category keys,
 * and the category labels in all locales.
 */
export function buildIndex(
  questionnaires: readonly Pick<Questionnaire, 'id' | 'name' | 'abbr' | 'categories'>[],
  categoryLabels: CategoryLabels,
): ScaleSearchEntry[] {
  return questionnaires.map((q) => {
    const texts = [
      ...Object.values(q.name),
      q.abbr,
      ...q.categories,
      ...q.categories.flatMap((c) => categoryLabels[c] ?? []),
    ];
    return { id: q.id, haystack: [...new Set(texts.map(normalize))].filter(Boolean) };
  });
}

/** Only text containing CJK Unified Ideographs (U+4E00–U+9FFF) needs pinyin conversion. */
const HAS_CJK = /[一-鿿]/;

/**
 * Appends pinyin forms (full pinyin + initials, produced by the converter) for Chinese text in
 * the index. The converter is injected by the caller — in production it is the lazily-loaded
 * pinyin-pro (see pinyin.ts), in tests a mock is used; this module has zero dependency on pinyin-pro.
 * Returns a new index; does not mutate the input.
 */
export function addPinyin(
  index: readonly ScaleSearchEntry[],
  toPinyin: (text: string) => string[],
): ScaleSearchEntry[] {
  return index.map((entry) => {
    const pinyinTexts = entry.haystack
      .filter((t) => HAS_CJK.test(t))
      .flatMap(toPinyin)
      .map(normalize)
      .filter(Boolean);
    if (pinyinTexts.length === 0) return entry;
    return { id: entry.id, haystack: [...new Set([...entry.haystack, ...pinyinTexts])] };
  });
}

/** Search: normalizes the query and returns the set of matching scale ids via substring match; an empty query returns all ids. */
export function searchScales(index: readonly ScaleSearchEntry[], query: string): Set<string> {
  const q = normalize(query.trim());
  if (!q) return new Set(index.map((e) => e.id));
  return new Set(index.filter((e) => e.haystack.some((t) => t.includes(q))).map((e) => e.id));
}

import enCommon from '@/locales/en/common.json';
import zhCNCommon from '@/locales/zh-CN/common.json';
import type { CategoryLabels } from './scale-search';

// Locale JSON files are static bundled assets (same import style as i18n/index.ts); aggregated
// directly here, bypassing the i18next runtime — ensures the search index covers labels for
// all locales, not just the current one.
const CATEGORY_SOURCES: Record<string, string>[] = [zhCNCommon.category, enCommon.category];

/** Aggregates category key → display labels in all locales, for use by buildIndex. */
export function collectCategoryLabels(): CategoryLabels {
  const labels: CategoryLabels = {};
  for (const source of CATEGORY_SOURCES) {
    for (const [key, label] of Object.entries(source)) {
      const list = labels[key] ?? [];
      list.push(label);
      labels[key] = list;
    }
  }
  return labels;
}

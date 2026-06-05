import { describe, expect, it } from 'vitest';
import { questionnaires } from '@/data/registry';
import enCommon from '@/locales/en/common.json';
import zhCNCommon from '@/locales/zh-CN/common.json';
import { collectCategoryLabels } from './category-labels';

// Category label matching in search requires complete category sections in every locale; this
// test guards against missing keys (en was once missing general-symptoms / bipolar, causing raw
// keys to appear in the English UI).
describe('category translation completeness', () => {
  const sources: Record<string, Record<string, string>> = {
    'zh-CN': zhCNCommon.category,
    en: enCommon.category,
  };

  it('every category key used by a scale has a translation in every locale', () => {
    const usedKeys = [...new Set(questionnaires.flatMap((q) => q.categories))];
    for (const [locale, labels] of Object.entries(sources)) {
      const missing = usedKeys.filter((k) => !(k in labels));
      expect(missing, `locale ${locale} is missing category translations`).toEqual([]);
    }
  });
});

describe('collectCategoryLabels', () => {
  it('aggregates labels for each category across all locales', () => {
    const labels = collectCategoryLabels();
    expect(labels.depression).toContain('抑郁');
    expect(labels.depression).toContain('Depression');
    expect(labels.bipolar).toContain('双相障碍');
  });
});

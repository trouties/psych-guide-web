import { describe, expect, it } from 'vitest';
import { addPinyin, buildIndex, normalize, searchScales } from './scale-search';

// Minimal fixtures: only the fields needed by the search (buildIndex accepts Pick<Questionnaire, ...>).
const FIXTURES = [
  {
    id: 'phq-9',
    name: { 'zh-CN': '患者健康问卷抑郁量表', en: 'Patient Health Questionnaire-9' },
    abbr: 'PHQ-9',
    categories: ['depression'],
  },
  {
    id: 'mdq',
    name: { 'zh-CN': '心境障碍问卷', en: 'Mood Disorder Questionnaire' },
    abbr: 'MDQ',
    categories: ['bipolar'],
  },
];

const LABELS = {
  depression: ['抑郁', 'Depression'],
  bipolar: ['双相障碍', 'Bipolar Disorder'],
};

describe('normalize', () => {
  it('lowercases and strips spaces, hyphens, and dots', () => {
    expect(normalize('PHQ-9')).toBe('phq9');
    expect(normalize('phq 9')).toBe('phq9');
    expect(normalize('Zung S.D.S.')).toBe('zungsds');
    expect(normalize('心境 障碍')).toBe('心境障碍');
  });
});

describe('buildIndex + searchScales', () => {
  const index = buildIndex(FIXTURES, LABELS);

  it('abbreviation normalized match: phq9 / phq 9 / PHQ-9 all match', () => {
    for (const q of ['phq9', 'phq 9', 'PHQ-9', 'Phq-9']) {
      expect(searchScales(index, q).has('phq-9'), `query: ${q}`).toBe(true);
    }
  });

  it('localized category label match: searching "抑郁" hits depression-category scales', () => {
    expect(searchScales(index, '抑郁')).toEqual(new Set(['phq-9']));
    expect(searchScales(index, '双相')).toEqual(new Set(['mdq']));
  });

  it('cross-language categories: English key and English label match regardless of UI locale', () => {
    expect(searchScales(index, 'depression').has('phq-9')).toBe(true);
    expect(searchScales(index, 'Bipolar Disorder').has('mdq')).toBe(true);
  });

  it('cross-language names: both Chinese and English names are indexed', () => {
    expect(searchScales(index, 'mood disorder').has('mdq')).toBe(true);
    expect(searchScales(index, '心境障碍').has('mdq')).toBe(true);
    expect(searchScales(index, 'patient health').has('phq-9')).toBe(true);
  });

  it('empty query and whitespace-only query return all scales', () => {
    expect(searchScales(index, '')).toEqual(new Set(['phq-9', 'mdq']));
    expect(searchScales(index, '   ')).toEqual(new Set(['phq-9', 'mdq']));
  });

  it('returns an empty set when there are no matches', () => {
    expect(searchScales(index, 'zzzz')).toEqual(new Set());
  });
});

describe('addPinyin', () => {
  const index = buildIndex(FIXTURES, LABELS);
  // Mock converter: fixed mapping to verify injection and matching behavior, no pinyin-pro dependency.
  const mockToPinyin = (text: string): string[] => {
    const map: Record<string, string[]> = {
      心境障碍问卷: ['xinjingzhangaiwenjuan', 'xjzawj'],
      双相障碍: ['shuangxiangzhangai', 'sxza'],
    };
    return map[text] ?? [];
  };

  it('baseline: pinyin search does not match before the index is enhanced', () => {
    expect(searchScales(index, 'xinjingzhangai')).toEqual(new Set());
  });

  it('after enhancement, both full pinyin and initials match', () => {
    const enhanced = addPinyin(index, mockToPinyin);
    expect(searchScales(enhanced, 'xinjingzhangai').has('mdq')).toBe(true);
    expect(searchScales(enhanced, 'xjzawj').has('mdq')).toBe(true);
    expect(searchScales(enhanced, 'sxza').has('mdq')).toBe(true);
  });

  it('converter is only called for text that contains Chinese characters', () => {
    const calls: string[] = [];
    addPinyin(index, (text) => {
      calls.push(text);
      return [];
    });
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every((t) => /[一-鿿]/.test(t))).toBe(true);
  });

  it('does not mutate the original index (returns a new object)', () => {
    const before = index.map((e) => e.haystack.length);
    addPinyin(index, mockToPinyin);
    expect(index.map((e) => e.haystack.length)).toEqual(before);
  });
});

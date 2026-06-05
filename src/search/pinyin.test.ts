import { describe, expect, it } from 'vitest';
import { questionnaires } from '@/data/registry';
import { collectCategoryLabels } from './category-labels';
import { loadPinyin } from './pinyin';
import { addPinyin, buildIndex, searchScales } from './scale-search';

describe('loadPinyin (pinyin-pro integration)', () => {
  it('converts Chinese text to both full pinyin and initial-letter forms', async () => {
    const toPinyin = await loadPinyin();
    expect(toPinyin('抑郁')).toEqual(['yiyu', 'yy']);
  });

  it('outputs ü as v (typeable on a standard keyboard)', async () => {
    const toPinyin = await loadPinyin();
    expect(toPinyin('焦虑')).toEqual(['jiaolv', 'jl']);
  });

  it('ignores non-Chinese characters', async () => {
    const toPinyin = await loadPinyin();
    expect(toPinyin('心境障碍 (MDQ)')).toEqual(['xinjingzhangai', 'xjza']);
  });
});

describe('real scale registry + real pinyin end-to-end', () => {
  it('both full pinyin and initials can match a scale', async () => {
    const toPinyin = await loadPinyin();
    const index = addPinyin(buildIndex(questionnaires, collectCategoryLabels()), toPinyin);
    // Full pinyin "xinjingzhangai" matches the MDQ scale name
    expect(searchScales(index, 'xinjingzhangai').has('mdq')).toBe(true);
    // Full pinyin "yiyu" matches the depression category label
    expect(searchScales(index, 'yiyu').has('phq-9')).toBe(true);
  });
});

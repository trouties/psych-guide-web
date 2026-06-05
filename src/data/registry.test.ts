import { describe, expect, it } from 'vitest';
import { DISPLAY_ORDER, questionnaires } from '@/data/registry';

// The fixed display order (DISPLAY_ORDER) must not drift from the scales actually loaded at runtime:
// every scale should be registered in DISPLAY_ORDER, and the actual order must strictly match the filtered DISPLAY_ORDER.
describe('registry scale display order', () => {
  it('every loaded scale is registered in DISPLAY_ORDER (guards against new scales silently dropping to the end)', () => {
    const unranked = questionnaires.map((q) => q.id).filter((id) => !DISPLAY_ORDER.includes(id));
    expect(unranked).toEqual([]);
  });

  it('DISPLAY_ORDER has no duplicates and no dangling entries pointing to non-existent scales', () => {
    expect(DISPLAY_ORDER).toEqual([...new Set(DISPLAY_ORDER)]);
    const loadedIds = new Set(questionnaires.map((q) => q.id));
    const dangling = DISPLAY_ORDER.filter((id) => !loadedIds.has(id));
    expect(dangling).toEqual([]);
  });

  it('actual loaded order strictly equals DISPLAY_ORDER', () => {
    const actual = questionnaires.map((q) => q.id);
    const expected = DISPLAY_ORDER.filter((id) => actual.includes(id));
    expect(actual).toEqual(expected);
  });

  it('display order sentinels at head and tail (consistent with DISPLAY_ORDER, guards against accidental reordering)', () => {
    expect(questionnaires.slice(0, 2).map((q) => q.id)).toEqual(['phq-9', 'gad-7']);
    expect(questionnaires.slice(-3).map((q) => q.id)).toEqual(['core-10', 'gds-15', 'scared']);
  });
});

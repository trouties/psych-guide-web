import { describe, expect, it } from 'vitest';
import { toPersistedScore } from '@/scoring/persist';
import { score } from '@/scoring/score';
import type { Questionnaire } from '@/types/questionnaire';

const band = (severity: string, min: number, max: number) => ({
  severity,
  min,
  max,
  label: { 'zh-CN': severity, en: severity },
  description: { 'zh-CN': '', en: '' },
});

// Minimal single-dimension questionnaire with a total score
const q = {
  id: 't',
  version: 1,
  polarity: 'higher-is-worse',
  items: [
    {
      id: 'q1',
      text: { 'zh-CN': '', en: '' },
      options: [{ value: 0 }, { value: 1 }, { value: 2 }],
    },
    {
      id: 'q2',
      text: { 'zh-CN': '', en: '' },
      options: [{ value: 0 }, { value: 1 }, { value: 2 }],
    },
  ],
  scoring: { subscales: [], total: { itemIds: ['q1', 'q2'] } },
  interpretation: { total: [band('low', 0, 2), band('high', 3, 4)] },
} as unknown as Questionnaire;

describe('toPersistedScore', () => {
  it('converts interpretation to severity identifiers and preserves total score', () => {
    const result = score(q, { q1: 2, q2: 2 });
    const persisted = toPersistedScore(q, result);
    expect(persisted.scores.totalScore).toBe(4);
    expect(persisted.interpretation.total).toBe('high');
  });

  it('omits totalScore for scales with empty total.itemIds', () => {
    const noTotal = {
      ...q,
      scoring: { subscales: [], total: { itemIds: [] } },
      interpretation: {},
    } as unknown as Questionnaire;
    const result = score(noTotal, { q1: 1, q2: 1 });
    const persisted = toPersistedScore(noTotal, result);
    expect('totalScore' in persisted.scores).toBe(false);
  });
});

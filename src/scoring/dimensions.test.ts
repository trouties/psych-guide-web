import { describe, expect, it } from 'vitest';
import { bandsForDim, getDimScore } from '@/scoring/dimensions';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

const band = (severity: string, min: number, max: number) => ({
  severity,
  min,
  max,
  label: { 'zh-CN': severity, en: severity },
  description: { 'zh-CN': '', en: '' },
});

describe('bandsForDim (get bands for a dimension, fall back to total)', () => {
  const q = {
    interpretation: {
      total: [band('a', 0, 10)],
      sub1: [band('b', 0, 5)],
    },
  } as unknown as Questionnaire;

  it('returns own bands when the dimension has them', () => {
    expect(bandsForDim(q, 'sub1')[0]?.severity).toBe('b');
  });

  it('falls back to total when dimension has no bands', () => {
    expect(bandsForDim(q, 'missing')[0]?.severity).toBe('a');
  });

  it('returns empty array when total is also missing', () => {
    const empty = { interpretation: {} } as unknown as Questionnaire;
    expect(bandsForDim(empty, 'x')).toEqual([]);
  });
});

describe('getDimScore (get dimension score from a history record)', () => {
  const rec = {
    scores: {
      totalScore: 42,
      subscaleScores: { sub1: 7 },
      indexScores: { gsi: 1.5 },
    },
  } as unknown as ResultRecord;

  it("key='total' returns total score", () => {
    expect(getDimScore(rec, 'total')).toBe(42);
  });

  it('subscale score takes priority', () => {
    expect(getDimScore(rec, 'sub1')).toBe(7);
  });

  it('falls back to global index score', () => {
    expect(getDimScore(rec, 'gsi')).toBe(1.5);
  });

  it('returns 0 when all lookups miss', () => {
    expect(getDimScore(rec, 'none')).toBe(0);
  });
});

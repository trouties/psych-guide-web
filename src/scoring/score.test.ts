import { describe, expect, it } from 'vitest';
import { getQuestionnaire } from '@/data/registry';
import { bandFor, score } from '@/scoring/score';
import { makeValidQuestionnaire } from '@/test/fixtures';
import type { Band } from '@/types/questionnaire';

const txt = { 'zh-CN': 'x', en: 'x' };
const mkBand = (min: number, max: number, severity: string): Band => ({
  min,
  max,
  severity,
  label: txt,
  description: txt,
});

describe('score()', () => {
  it('sum + band hit (total and subscale)', () => {
    const q = makeValidQuestionnaire(); // q1,q2 ∈ s1; total range 0..2
    const r = score(q, { q1: 1, q2: 1 });
    expect(r.totalScore).toBe(2);
    expect(r.subscaleScores.s1).toBe(2);
    expect(r.interpretation.total?.severity).toBe('high'); // 2 hits high
    expect(r.interpretation.s1?.severity).toBe('high');
  });

  it('low score hits low band', () => {
    const q = makeValidQuestionnaire();
    const r = score(q, { q1: 0, q2: 1 });
    expect(r.totalScore).toBe(1);
    expect(r.interpretation.total?.severity).toBe('low');
  });

  it('throws on missing answer', () => {
    const q = makeValidQuestionnaire();
    expect(() => score(q, { q1: 0 })).toThrow(/q2|missing/);
  });

  it('multiplier scaling (subscale ×2)', () => {
    const q = makeValidQuestionnaire();
    q.scoring.subscales[0]!.multiplier = 2;
    // s1 range becomes 0..4; update s1 Band upper bound to cover
    q.interpretation.s1 = [
      {
        min: 0,
        max: 2,
        severity: 'low',
        label: { 'zh-CN': '低', en: 'Low' },
        description: { 'zh-CN': '低', en: 'Low' },
      },
      {
        min: 3,
        max: 4,
        severity: 'high',
        label: { 'zh-CN': '高', en: 'High' },
        description: { 'zh-CN': '高', en: 'High' },
      },
    ];
    const r = score(q, { q1: 1, q2: 1 });
    expect(r.subscaleScores.s1).toBe(4); // (1+1)*2
    expect(r.interpretation.s1?.severity).toBe('high');
  });

  it('reverse scoring: effective = (max+min) - value', () => {
    const q = makeValidQuestionnaire();
    q.items[0]!.reverse = true; // q1 options value ∈ {0,1} → max+min=1; value 1 → effective 0
    const r = score(q, { q1: 1, q2: 0 });
    expect(r.totalScore).toBe(0); // effective(q1)=0, q2=0
  });

  it('empty total.itemIds yields totalScore=0 and no total interpretation', () => {
    const q = makeValidQuestionnaire();
    q.scoring.total = { itemIds: [] };
    delete (q.interpretation as Record<string, unknown>).total;
    const r = score(q, { q1: 1, q2: 1 });
    expect(r.totalScore).toBe(0);
    expect(r.interpretation.total).toBeUndefined();
    expect(r.subscaleScores.s1).toBe(2);
  });

  it('mean aggregate (aggregate:mean): subscale score = sum/count, multiplier ignored', () => {
    const q = makeValidQuestionnaire();
    q.scoring.subscales[0]!.aggregate = 'mean';
    q.scoring.subscales[0]!.multiplier = 99; // should be ignored in mean mode
    const r = score(q, { q1: 0, q2: 1 });
    expect(r.subscaleScores.s1).toBe(0.5); // (0+1)/2
  });
});

describe('bandFor() continuous half-open intervals', () => {
  const bands = [mkBand(1, 2, 'a'), mkBand(2, 5, 'b')];

  it('integer mode (default): closed interval, boundary hits the earlier segment', () => {
    expect(bandFor(bands, 2)?.severity).toBe('a'); // 2 <= 2
  });

  it('continuous mode: half-open [min,max), boundary falls into next segment, last segment closed', () => {
    expect(bandFor(bands, 1.99, true)?.severity).toBe('a');
    expect(bandFor(bands, 2, true)?.severity).toBe('b'); // 2 no longer hits the first segment
    expect(bandFor(bands, 3.5, true)?.severity).toBe('b');
    expect(bandFor(bands, 5, true)?.severity).toBe('b'); // last segment closed, upper bound included
  });
});

describe('MDQ verdict (three-part AND positive screen)', () => {
  const mdq = getQuestionnaire('mdq');
  if (!mdq) throw new Error('questionnaire mdq not found');
  const PART1 = Array.from({ length: 13 }, (_, i) => `mdq${i + 1}`);

  /** Build a complete answer set: first yesCount symptom items are "yes", co-occurrence = co, impairment = imp. */
  const answersOf = (yesCount: number, co: number, imp: number): Record<string, number> => {
    const a: Record<string, number> = {};
    PART1.forEach((id, i) => {
      a[id] = i < yesCount ? 1 : 0;
    });
    a.mdq_co = co;
    a.mdq_imp = imp;
    return a;
  };

  it('all three conditions met (>=7, co-occurrence, impairment>=moderate) → positive', () => {
    const r = score(mdq, answersOf(7, 1, 2));
    expect(r.subscaleScores.part1).toBe(7);
    expect(r.indexScores?.verdict).toBe(1);
    expect(r.interpretation.verdict?.severity).toBe('screen-positive');
    expect(r.interpretation.part1?.severity).toBe('at-cutoff');
  });

  it('symptom count 6 (<7) → negative even with co-occurrence and severe impairment', () => {
    const r = score(mdq, answersOf(6, 1, 3));
    expect(r.subscaleScores.part1).toBe(6);
    expect(r.indexScores?.verdict).toBe(0);
    expect(r.interpretation.verdict?.severity).toBe('screen-negative');
    expect(r.interpretation.part1?.severity).toBe('below-cutoff');
  });

  it('symptom threshold met but no co-occurrence → negative', () => {
    const r = score(mdq, answersOf(10, 0, 3));
    expect(r.indexScores?.verdict).toBe(0);
    expect(r.interpretation.verdict?.severity).toBe('screen-negative');
  });

  it('symptom threshold met and co-occurrence but impairment only mild (<moderate) → negative', () => {
    const r = score(mdq, answersOf(10, 1, 1));
    expect(r.indexScores?.verdict).toBe(0);
  });

  it('all 13 symptoms + co-occurrence + severe impairment → positive, part1=13', () => {
    const r = score(mdq, answersOf(13, 1, 3));
    expect(r.subscaleScores.part1).toBe(13);
    expect(r.indexScores?.verdict).toBe(1);
  });
});

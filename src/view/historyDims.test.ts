import { describe, expect, it } from 'vitest';
import { getQuestionnaire } from '@/data/registry';
import { dimColorRoles } from '@/design/severity';
import { bandFor, score } from '@/scoring/score';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';
import { resolveHistoryDims } from '@/view/historyDims';

/** Builds a production-consistent history record by answering all items with the given value and running through the scoring engine. */
function makeRecordWith(q: Questionnaire, value: number): ResultRecord {
  const answers = Object.fromEntries(q.items.map((it) => [it.id, value]));
  const result = score(q, answers);
  return {
    id: `${q.id}-test`,
    instrumentId: q.id,
    instrumentVersion: q.version,
    completedAt: '2026-06-01T00:00:00.000Z',
    answers,
    scores: {
      subscaleScores: result.subscaleScores,
      ...(q.scoring.total.itemIds.length > 0 && { totalScore: result.totalScore }),
      ...(result.indexScores && { indexScores: result.indexScores }),
    },
    interpretation: Object.fromEntries(
      Object.entries(result.interpretation).map(([k, b]) => [k, b.severity]),
    ),
  };
}

/** Builds a production-consistent history record by answering all items with 0 and running through the scoring engine. */
function makeRecord(q: Questionnaire): ResultRecord {
  const answers = Object.fromEntries(q.items.map((it) => [it.id, 0]));
  const result = score(q, answers);
  return {
    id: `${q.id}-test`,
    instrumentId: q.id,
    instrumentVersion: q.version,
    completedAt: '2026-06-01T00:00:00.000Z',
    answers,
    scores: { subscaleScores: result.subscaleScores, totalScore: result.totalScore },
    interpretation: Object.fromEntries(
      Object.entries(result.interpretation).map(([k, b]) => [k, b.severity]),
    ),
  };
}

describe('bandFor', () => {
  it('matches the closed interval containing the score (boundaries inclusive)', () => {
    const phq = getQuestionnaire('phq-9');
    expect(phq).toBeDefined();
    if (!phq) return;
    const bands = phq.interpretation.total ?? [];
    expect(bands.length).toBeGreaterThan(0);

    const lowest = bandFor(bands, 0);
    expect(lowest?.min).toBe(0);

    const last = bands[bands.length - 1];
    expect(last).toBeDefined();
    if (last) {
      // upper boundary hits the last band
      expect(bandFor(bands, last.max)?.severity).toBe(last.severity);
    }
  });
});

describe('resolveHistoryDims', () => {
  it('single-dim scale (PHQ-9): resolves to 1 total dimension; all-zero answers → lowest band', () => {
    const phq = getQuestionnaire('phq-9');
    expect(phq).toBeDefined();
    if (!phq) return;
    const dims = resolveHistoryDims(makeRecord(phq), phq, 'zh-CN');
    expect(dims).toHaveLength(1);
    expect(dims[0]?.key).toBe('total');
    expect(dims[0]?.score).toBe(0);
    expect(dims[0]?.sevIdx).toBe(0);
    expect(dims[0]?.name).toBe('');
    expect(dims[0]?.label).not.toBe('');
    expect(dims[0]?.max).toBeGreaterThan(0);
  });

  it('multi-dim scale (DASS-21): one entry per subscale, each with name/score/max/band', () => {
    const dass = getQuestionnaire('dass-21');
    expect(dass).toBeDefined();
    if (!dass) return;
    const dims = resolveHistoryDims(makeRecord(dass), dass, 'zh-CN');
    expect(dims.map((d) => d.key)).toEqual(dass.scoring.subscales.map((s) => s.id));
    for (const d of dims) {
      expect(d.name).not.toBe('');
      expect(d.label).not.toBe('');
      expect(d.score).toBe(0);
      expect(d.max).toBeGreaterThan(0);
      expect(d.sevIdx).toBeGreaterThanOrEqual(0);
    }
  });

  it('each dimension carries the "result color" triple, sourced from dimColorRoles (for direct chip consumption)', () => {
    const phq = getQuestionnaire('phq-9');
    if (!phq) return;
    const rec = makeRecord(phq);
    const dim = resolveHistoryDims(rec, phq, 'zh-CN')[0];
    expect(dim?.colors).toEqual(
      dimColorRoles(phq, 'total', dim?.score ?? 0, rec.interpretation.total),
    );
    // Banded dimension all-zero → discrete lowest band green.
    expect(dim?.colors.solid).toBe('var(--sev-0)');
  });

  it('continuous dimension (PSWQ) chip color interpolates with the score, no longer always green sev-0', () => {
    const pswq = getQuestionnaire('pswq');
    if (!pswq) return;
    // All answers = 3 (moderate worry) → falls in the norm-derived middle band; result color should be warm interpolated, not always green.
    const rec = makeRecordWith(pswq, 3);
    const dim = resolveHistoryDims(rec, pswq, 'zh-CN')[0];
    expect(dim?.colors).toEqual(
      dimColorRoles(pswq, 'total', dim?.score ?? 0, rec.interpretation.total),
    );
    expect(dim?.colors.solid).not.toBe('var(--sev-0)');
  });
});

import { describe, expect, it } from 'vitest';
import { buildAiDocument } from '@/ai-export/build-document';
import { makeValidQuestionnaire } from '@/test/fixtures';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

const t = (k: string) => k; // stub: category.* keys returned as-is
const exportedAt = '2026-06-04T08:00:00.000Z';

function rec(overrides: Partial<ResultRecord>): ResultRecord {
  return {
    id: 'r1',
    instrumentId: 'fixture-2',
    instrumentVersion: '1.0',
    completedAt: '2026-06-01T00:00:00.000Z',
    answers: { q1: 1, q2: 1 },
    scores: { subscaleScores: { s1: 2 }, totalScore: 2 },
    interpretation: { total: 'high', s1: 'high' },
    ...overrides,
  };
}

function getQ(map: Record<string, Questionnaire>) {
  return (id: string): Questionnaire | undefined => map[id];
}

describe('buildAiDocument', () => {
  const q = makeValidQuestionnaire();
  const getQuestionnaire = getQ({ 'fixture-2': q });

  it('contains embedded prompt, instrument name/abbr, score and band description', () => {
    const doc = buildAiDocument({
      records: [rec({})],
      getQuestionnaire,
      locale: 'zh-CN',
      exportedAt,
      t,
    });
    expect(doc).toContain('## 你的角色'); // Prompt is first
    expect(doc).toContain('# 我的自测数据');
    expect(doc).toContain('示例量表（FIX-2）');
    expect(doc).toContain('总分: 2 / 2');
    expect(doc).toContain('高分'); // band description
    expect(doc).toContain('维度一: 2 / 2'); // subscale dimension
  });

  it('never leaks per-item answers', () => {
    const doc = buildAiDocument({
      records: [rec({})],
      getQuestionnaire,
      locale: 'zh-CN',
      exportedAt,
      t,
    });
    expect(doc).not.toContain('q1');
    expect(doc).not.toContain('q2');
    expect(doc).not.toContain('answers');
  });

  it('multiple records produce a trend line (primary dimension: total)', () => {
    const recs = [
      rec({
        id: 'a',
        completedAt: '2026-05-01T00:00:00.000Z',
        scores: { subscaleScores: { s1: 0 }, totalScore: 0 },
        interpretation: { total: 'low', s1: 'low' },
      }),
      rec({
        id: 'b',
        completedAt: '2026-06-01T00:00:00.000Z',
        scores: { subscaleScores: { s1: 2 }, totalScore: 2 },
        interpretation: { total: 'high', s1: 'high' },
      }),
    ];
    const doc = buildAiDocument({
      records: recs,
      getQuestionnaire,
      locale: 'zh-CN',
      exportedAt,
      t,
    });
    expect(doc).toContain('趋势：从「低」到「高」（+2 分）');
  });

  it('English locale → English prompt and structural words', () => {
    const doc = buildAiDocument({
      records: [rec({})],
      getQuestionnaire,
      locale: 'en',
      exportedAt,
      t,
    });
    expect(doc).toContain('## Your role');
    expect(doc).toContain('Total: 2 / 2');
    expect(doc).toContain('High score');
  });

  it('positive-polarity instrument → direction copy is "状态越好"', () => {
    const hb: Questionnaire = { ...makeValidQuestionnaire(), polarity: 'higher-is-better' };
    const doc = buildAiDocument({
      records: [rec({})],
      getQuestionnaire: getQ({ 'fixture-2': hb }),
      locale: 'zh-CN',
      exportedAt,
      t,
    });
    expect(doc).toContain('状态越好');
  });

  it('with norms → outputs norm groups and citation; without norms → section absent', () => {
    const withNorms: Questionnaire = {
      ...makeValidQuestionnaire(),
      norms: {
        total: {
          groups: [
            {
              id: 'gen',
              label: { 'zh-CN': '一般人群', en: 'General' },
              p25: 0,
              p50: 1,
              p75: 2,
              citation: 'Doe 2020',
            },
          ],
        },
      },
    };
    const doc = buildAiDocument({
      records: [rec({})],
      getQuestionnaire: getQ({ 'fixture-2': withNorms }),
      locale: 'zh-CN',
      exportedAt,
      t,
    });
    expect(doc).toContain('常模参考');
    expect(doc).toContain('一般人群');
    expect(doc).toContain('Doe 2020');

    const noNorms = buildAiDocument({
      records: [rec({})],
      getQuestionnaire,
      locale: 'zh-CN',
      exportedAt,
      t,
    });
    expect(noNorms).not.toContain('常模参考');
  });

  it('instrument not found → falls back to raw scores without throwing', () => {
    const doc = buildAiDocument({
      records: [rec({ instrumentId: 'ghost' })],
      getQuestionnaire: getQ({}),
      locale: 'zh-CN',
      exportedAt,
      t,
    });
    expect(doc).toContain('## ghost');
    expect(doc).toContain('total=2');
  });
});

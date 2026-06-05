import { describe, expect, it } from 'vitest';
import { getQuestionnaire } from '@/data/registry';
import { buildReportModel } from '@/report/report-model';
import type { ResultRecord } from '@/types/result';

const NOW = '2026-06-02T14:31:00.000Z';
function rec(id: string, answers: Record<string, number>, completedAt: string): ResultRecord {
  return {
    id,
    instrumentId: id.split('@')[0] ?? id,
    instrumentVersion: 'v',
    completedAt,
    answers,
    scores: { subscaleScores: {} },
    interpretation: {},
  };
}
// rec is used by the trend tests below

describe('buildReportModel — single-dim PHQ-9', () => {
  const q = getQuestionnaire('phq-9')!;
  const answers: Record<string, number> = {};
  q.items.forEach((it, i) => {
    answers[it.id] = i < 7 ? 2 : 0;
  }); // 7*2=14

  it('produces meta and a single band dimension', () => {
    const m = buildReportModel(
      q,
      [],
      { answers, completedAt: NOW },
      'zh-CN',
      { includeItems: false, includeTrend: false },
      NOW,
    );
    expect(m.abbr).toBe('PHQ-9');
    expect(m.multi).toBe(false);
    expect(m.dims).toHaveLength(1);
    const dim0 = m.dims[0]!;
    expect(dim0.render).toBe('band');
    expect(dim0.resultIdx).toBe(2); // moderate
    expect(dim0.bands[2]!.isResult).toBe(true);
    expect(dim0.bandLabel).toBe('中度');
    expect(m.urgent).toBe(false);
    expect(m.summary).toHaveLength(0);
  });

  it('severe result → urgent', () => {
    const severe: Record<string, number> = {};
    q.items.forEach((it) => {
      severe[it.id] = 3;
    }); // 27 = severe
    const m = buildReportModel(
      q,
      [],
      { answers: severe, completedAt: NOW },
      'zh-CN',
      { includeItems: false, includeTrend: false },
      NOW,
    );
    expect(m.urgent).toBe(true);
  });
});

describe('buildReportModel — items and trend', () => {
  const q = getQuestionnaire('phq-9')!;
  const answers: Record<string, number> = {};
  q.items.forEach((it, i) => {
    answers[it.id] = i < 7 ? 2 : 0;
  });

  it('includeItems=false → items is null; true → each item has stem + selected option text + value', () => {
    const off = buildReportModel(
      q,
      [],
      { answers, completedAt: NOW },
      'zh-CN',
      { includeItems: false, includeTrend: false },
      NOW,
    );
    expect(off.items).toBeNull();
    const on = buildReportModel(
      q,
      [],
      { answers, completedAt: NOW },
      'zh-CN',
      { includeItems: true, includeTrend: false },
      NOW,
    );
    expect(on.items).toHaveLength(q.items.length);
    expect(on.items![0]!.no).toBe(1);
    expect(typeof on.items![0]!.stem).toBe('string');
    expect(typeof on.items![0]!.optionText).toBe('string');
  });

  it('trend: fewer than 2 records → null; 2+ → points sorted in ascending time order', () => {
    const r1 = { ...rec('phq-9@1', answers, '2026-05-01T00:00:00.000Z') };
    const r2 = { ...rec('phq-9@2', answers, '2026-06-02T00:00:00.000Z') };
    const one = buildReportModel(
      q,
      [r1],
      { answers, completedAt: NOW },
      'zh-CN',
      { includeItems: false, includeTrend: true },
      NOW,
    );
    expect(one.trend).toBeNull(); // only 1 record
    const two = buildReportModel(
      q,
      [r2, r1],
      { answers, completedAt: NOW },
      'zh-CN',
      { includeItems: false, includeTrend: true },
      NOW,
    );
    expect(two.trend).not.toBeNull();
    expect(two.trend!.points.map((p) => p.iso)).toEqual([r1.completedAt, r2.completedAt]);
    expect(two.trend!.bands.length).toBeGreaterThan(1);
  });
});

describe('buildReportModel — multi-dim DASS-21', () => {
  const q = getQuestionnaire('dass-21')!;
  it('multi=true + summary chip count equals number of subscales; each dim uses band render', () => {
    const answers: Record<string, number> = {};
    q.items.forEach((it) => {
      answers[it.id] = 1;
    });
    const m = buildReportModel(
      q,
      [],
      { answers, completedAt: NOW },
      'zh-CN',
      { includeItems: false, includeTrend: false },
      NOW,
    );
    expect(m.multi).toBe(true);
    expect(m.summary.length).toBe(q.scoring.subscales.length);
    expect(m.dims.every((d) => d.render === 'band')).toBe(true);
    expect(m.dims[0]!.bands).toHaveLength(5);
  });
});

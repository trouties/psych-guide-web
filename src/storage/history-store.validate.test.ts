import { describe, expect, it } from 'vitest';
import { HISTORY_SCHEMA_VERSION, parseHistoryExport } from '@/storage/history-store';
import type { ResultRecord } from '@/types/result';

function rec(over: Partial<ResultRecord> = {}): ResultRecord {
  return {
    id: 'r1',
    instrumentId: 'phq-9',
    instrumentVersion: '1.0',
    completedAt: '2026-05-30T10:00:00.000Z',
    answers: { phq1: 1 },
    scores: { subscaleScores: { depression: 1 }, totalScore: 1 },
    interpretation: { total: 'minimal', depression: 'minimal' },
    ...over,
  };
}

function env(records: unknown[], extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    schemaVersion: HISTORY_SCHEMA_VERSION,
    exportedAt: '2026-05-30T00:00:00.000Z',
    records,
    ...extra,
  });
}

describe('parseHistoryExport', () => {
  it('accepts a valid envelope and returns sanitised records', () => {
    const out = parseHistoryExport(env([rec()]));
    expect(out.schemaVersion).toBe(HISTORY_SCHEMA_VERSION);
    expect(out.records).toHaveLength(1);
    expect(out.records[0]?.id).toBe('r1');
  });

  it('preserves optional totalScore / indexScores fields', () => {
    const out = parseHistoryExport(
      env([rec({ scores: { subscaleScores: { gsi: 2 }, indexScores: { gsi: 0.5 } } })]),
    );
    expect(out.records[0]?.scores.indexScores).toEqual({ gsi: 0.5 });
    expect(out.records[0]?.scores.totalScore).toBeUndefined();
  });

  it('strips extra keys from records, keeping only known fields', () => {
    const out = parseHistoryExport(env([{ ...rec(), evil: '<script>', extra: 1 }]));
    expect(out.records[0]).not.toHaveProperty('evil');
    expect(out.records[0]).not.toHaveProperty('extra');
  });

  it.each([
    ['bad JSON', '{ not json', /JSON/],
    ['top-level non-object', '[]', /top-level|records/],
    ['records not an array', env([]).replace('[]', '{}'), /records/],
  ])('rejects %s', (_label, input, re) => {
    expect(() => parseHistoryExport(input)).toThrow(re);
  });

  it.each([
    ['id missing', { ...rec(), id: undefined }],
    ['id empty string', { ...rec(), id: '' }],
    ['answers value not a number', { ...rec(), answers: { q1: 'x' } }],
    ['interpretation value not a string', { ...rec(), interpretation: { total: 3 } }],
    ['scores missing subscaleScores', { ...rec(), scores: {} }],
    ['scores not an object', { ...rec(), scores: null }],
    ['totalScore wrong type', { ...rec(), scores: { subscaleScores: {}, totalScore: 'x' } }],
  ])('rejects malformed record: %s', (_label, bad) => {
    expect(() => parseHistoryExport(env([bad]))).toThrow();
  });
});

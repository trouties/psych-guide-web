import { describe, expect, it } from 'vitest';
import {
  answeredCount,
  DRAFT_TTL_MS,
  type Draft,
  firstUnansweredIndex,
  isDraftValid,
} from '@/draft/draft';

function draft(over: Partial<Draft> = {}): Draft {
  return {
    instrumentId: over.instrumentId ?? 'gad-7',
    instrumentVersion: over.instrumentVersion ?? '1.0',
    answers: over.answers ?? { gad1: 1 },
    startedAt: over.startedAt ?? '2026-06-02T08:00:00.000Z',
    lastSavedAt: over.lastSavedAt ?? '2026-06-02T10:00:00.000Z',
  };
}

const now = Date.parse('2026-06-02T10:30:00.000Z');

describe('isDraftValid', () => {
  it('version and time both satisfied → valid', () => {
    expect(isDraftValid(draft(), '1.0', now)).toBe(true);
  });

  it('version mismatch → invalid', () => {
    expect(isDraftValid(draft({ instrumentVersion: '1.0' }), '2.0', now)).toBe(false);
  });

  it('last saved time exceeds TTL → invalid', () => {
    const stale = now + DRAFT_TTL_MS + 1;
    expect(isDraftValid(draft(), '1.0', stale)).toBe(false);
  });

  it('exactly at the TTL boundary is still valid (endpoint inclusive)', () => {
    const edge = Date.parse('2026-06-02T10:00:00.000Z') + DRAFT_TTL_MS;
    expect(isDraftValid(draft(), '1.0', edge)).toBe(true);
  });
});

describe('firstUnansweredIndex', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('returns the index of the first unanswered item', () => {
    expect(firstUnansweredIndex(items, { a: 1 })).toBe(1);
  });

  it('all answered → returns the last item index (for submission)', () => {
    expect(firstUnansweredIndex(items, { a: 1, b: 0, c: 2 })).toBe(2);
  });

  it('empty answers → 0', () => {
    expect(firstUnansweredIndex(items, {})).toBe(0);
  });
});

describe('answeredCount', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  it('counts answered items (0 is a valid answer)', () => {
    expect(answeredCount(items, { a: 0, c: 2 })).toBe(2);
  });
});

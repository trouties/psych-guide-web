import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '@/i18n';

// In jsdom, element clientWidth is always 0 (no layout), so TrendChart would fall into the "unknown width" placeholder branch.
// Stub a fixed container width so the chart renders fully, enabling assertions on background and data-point branches.
vi.mock('@/hooks/useElementWidth', () => ({
  useElementWidth: () => ({ ref: { current: null }, width: 640 }),
}));

import TrendChart from '@/components/TrendChart';
import { getQuestionnaire } from '@/data/registry';
import type { ResultRecord } from '@/types/result';

/** Build a result record (instrumentId / scores are typically overridden by each test case). */
function rec(
  id: string,
  day: number,
  scores: Record<string, number>,
  interp: Record<string, string>,
): ResultRecord {
  return {
    id,
    instrumentId: '',
    instrumentVersion: '1.0',
    completedAt: `2026-05-0${day}T09:00:00.000Z`,
    answers: {},
    scores: { subscaleScores: scores },
    interpretation: interp,
  };
}

describe('TrendChart (history trend chart: gradient vs. banded background branch)', () => {
  it('multi-band dimension without norms (PHQ-9 total: five bands) uses banded colour strips + discrete point colours', () => {
    const phq = getQuestionnaire('phq-9');
    if (!phq) throw new Error('phq-9 not found');
    const phqRecs: ResultRecord[] = [
      {
        ...rec('p1', 1, {}, { total: 'none-minimal' }),
        instrumentId: 'phq-9',
        scores: { subscaleScores: {}, totalScore: 3 },
      },
      {
        ...rec('p2', 2, {}, { total: 'moderate' }),
        instrumentId: 'phq-9',
        scores: { subscaleScores: {}, totalScore: 12 },
      },
    ];
    const { container } = render(
      <TrendChart records={phqRecs} questionnaire={phq} dimKey="total" />,
    );
    expect(container.querySelector('#trend-grad')).toBeNull();
    const bandRects = [...container.querySelectorAll('rect')].filter((r) =>
      (r.getAttribute('fill') ?? '').includes('-soft'),
    );
    // PHQ-9 total has five bands, so more than one soft background rect should be rendered.
    expect(bandRects.length).toBeGreaterThan(1);
    // Multi-band dimension without norms: data points use the band's solid severity colour
    // (fill attribute as var(--sev-N)), not an inline interpolated colour.
    const dots = [...container.querySelectorAll<SVGCircleElement>('.trend2 circle')];
    expect(dots[0]?.getAttribute('fill')).toMatch(/var\(--sev-\d\)/);
    expect(dots[0]?.style.fill).toBe('');
  });

  it('MID annotation includes a text meaning label (.trend-mid-label; visibility controlled by CSS via data-cues)', async () => {
    const { default: i18n } = await import('@/i18n');
    const pswq = getQuestionnaire('pswq');
    if (!pswq) throw new Error('pswq not found');
    // PSWQ norms.total.mid = 6: only annotate when |Δ| ≥ 6 between consecutive tests.
    // 58 → 40 (↓18, annotate "improved"); 40 → 44 (+4 < 6, no annotation).
    const pswqRecs: ResultRecord[] = [
      {
        ...rec('w1', 1, {}, { total: 'gad-range' }),
        instrumentId: 'pswq',
        scores: { subscaleScores: {}, totalScore: 58 },
      },
      {
        ...rec('w2', 2, {}, { total: 'typical' }),
        instrumentId: 'pswq',
        scores: { subscaleScores: {}, totalScore: 40 },
      },
      {
        ...rec('w3', 3, {}, { total: 'typical' }),
        instrumentId: 'pswq',
        scores: { subscaleScores: {}, totalScore: 44 },
      },
    ];
    const { container } = render(
      <TrendChart records={pswqRecs} questionnaire={pswq} dimKey="total" />,
    );

    // Delta annotation (↓18) and text meaning label appear as a pair, only once for the interval where |Δ| ≥ mid.
    const mids = [...container.querySelectorAll('.trend-mid')];
    const labels = [...container.querySelectorAll('.trend-mid-label')];
    expect(mids).toHaveLength(1);
    expect(labels).toHaveLength(1);
    expect(mids[0]?.textContent).toContain('↓18');
    expect(labels[0]?.textContent).toBe(i18n.t('trend.improved'));
    // Both use the same colour (improvement = --positive); text provides redundant encoding alongside colour.
    expect(labels[0]?.getAttribute('fill')).toBe('var(--positive)');
    expect(mids[0]?.getAttribute('fill')).toBe('var(--positive)');
  });
});

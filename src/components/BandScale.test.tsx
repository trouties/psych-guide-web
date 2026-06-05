import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import BandScale from '@/components/BandScale';
import type { Questionnaire } from '@/types/questionnaire';

/** Minimal renderable questionnaire stub — only fills in fields used by BandScale. */
function makeQ(partial: Partial<Questionnaire>): Questionnaire {
  return {
    interpretation: {},
    scoring: { subscales: [], total: { itemIds: [] } },
    ...partial,
  } as Questionnaire;
}

/** MDQ-like fixture: verdict index + two category bands (negative/positive, each with min===max). */
const VERDICT_Q = makeQ({
  scoring: {
    subscales: [],
    total: { itemIds: [] },
    indices: [
      {
        id: 'verdict',
        name: { 'zh-CN': '筛查结果', en: 'Screen Result' },
        kind: 'verdict',
        itemIds: [],
        domainMin: 0,
        domainMax: 1,
      },
    ],
  },
  interpretation: {
    verdict: [
      {
        min: 0,
        max: 0,
        severity: 'screen-negative',
        label: { 'zh-CN': '筛查阴性', en: 'Negative screen' },
        description: { 'zh-CN': '未同时满足三项条件。', en: 'Criteria not all met.' },
      },
      {
        min: 1,
        max: 1,
        severity: 'screen-positive',
        label: { 'zh-CN': '筛查阳性', en: 'Positive screen' },
        description: { 'zh-CN': '三项条件同时满足。', en: 'All criteria met.' },
      },
    ],
  },
});

/** Standard integer-range dimension (regression control): intervals must still render as numbers. */
const NUMERIC_Q = makeQ({
  scoring: {
    subscales: [{ id: 'part1', name: { 'zh-CN': '症状数', en: 'Symptoms' }, itemIds: [] }],
    total: { itemIds: [] },
  },
  interpretation: {
    part1: [
      {
        min: 0,
        max: 6,
        severity: 'below-cutoff',
        label: { 'zh-CN': '低于界值', en: 'Below cutoff' },
        description: { 'zh-CN': '未达界值。', en: 'Below cutoff.' },
      },
      {
        min: 7,
        max: 13,
        severity: 'at-cutoff',
        label: { 'zh-CN': '达到界值', en: 'At cutoff' },
        description: { 'zh-CN': '达到界值。', en: 'At cutoff.' },
      },
    ],
  },
});

describe('BandScale · verdict (binary decision dimension)', () => {
  it('band labels show category names (negative/positive), not meaningless 0–0 / 1–1 numeric ranges', () => {
    const { container } = render(
      <BandScale q={VERDICT_Q} dimKey="verdict" score={1} dimName="筛查结果" />,
    );
    const ranges = Array.from(container.querySelectorAll('.bs-range')).map((el) => el.textContent);
    expect(ranges).toEqual(['筛查阴性', '筛查阳性']);
    expect(ranges).not.toContain('0–0');
    expect(ranges).not.toContain('1–1');
  });

  it('does not show "score X / max" header (verdict 0/1 are codes, not scores)', () => {
    const { container } = render(
      <BandScale q={VERDICT_Q} dimKey="verdict" score={1} dimName="筛查结果" />,
    );
    expect(container.querySelector('.bs-now')).toBeNull();
    // Dimension name is still shown
    expect(screen.getByText('筛查结果')).toBeInTheDocument();
  });
});

describe('BandScale · standard integer dimension (regression)', () => {
  it('intervals are still rendered as numeric ranges', () => {
    const { container } = render(
      <BandScale q={NUMERIC_Q} dimKey="part1" score={3} dimName="症状数" />,
    );
    const ranges = Array.from(container.querySelectorAll('.bs-range')).map((el) => el.textContent);
    expect(ranges).toEqual(['0–6', '7–13']);
    expect(container.querySelector('.bs-now')).not.toBeNull();
  });
});

describe('BandScale · structural cue (.bs-mark, visibility controlled by CSS via data-cues)', () => {
  it('renders the checkmark node inside the result band, not in other bands', () => {
    const { container } = render(
      <BandScale q={NUMERIC_Q} dimKey="part1" score={9} dimName="症状数" />,
    );
    // score=9 hits the second band (7–13)
    const segs = Array.from(container.querySelectorAll('.bs-seg'));
    expect(segs).toHaveLength(2);
    expect(segs[0]?.querySelector('.bs-mark')).toBeNull();
    expect(segs[1]?.classList.contains('is-result')).toBe(true);
    expect(segs[1]?.querySelector('.bs-mark')).not.toBeNull();
    // The mark contains an icon (aria-hidden, excluded from the accessible name)
    expect(segs[1]?.querySelector('.bs-mark .icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('clicking another band (inspect) does not move the result mark — it follows the result band, not the selected band', () => {
    const { container } = render(
      <BandScale q={NUMERIC_Q} dimKey="part1" score={9} dimName="症状数" />,
    );
    const segs = Array.from(container.querySelectorAll<HTMLButtonElement>('.bs-seg'));
    segs[0]?.click();
    expect(segs[0]?.querySelector('.bs-mark')).toBeNull();
    expect(segs[1]?.querySelector('.bs-mark')).not.toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { questionnaires } from '@/data/registry';
import {
  computeTrend,
  estimateTextWidth,
  midDeltas,
  TREND_LABEL_FONT,
  TREND_TEXT_GAP,
  trendGutter,
  wrapLabel,
} from '@/design/trendLayout';
import { localize } from '@/i18n/localize';
import { toPersistedScore } from '@/scoring/persist';
import { score } from '@/scoring/score';
import type { LocaleCode } from '@/types/i18n';
import type { ResultRecord } from '@/types/result';

describe('estimateTextWidth(SVG text width estimation)', () => {
  it('CJK characters are estimated at full width (= fontSize)', () => {
    expect(estimateTextWidth('中至重度抑郁', 10)).toBe(60);
  });

  it('Latin characters are estimated at 0.55 × fontSize', () => {
    expect(estimateTextWidth('Mild', 10)).toBeCloseTo(4 * 5.5);
  });
});

describe('wrapLabel(over-wide label wrapping)', () => {
  it('no wrapping when width is sufficient', () => {
    expect(wrapLabel('中至重度抑郁', 60, 10)).toEqual(['中至重度抑郁']);
  });

  it('CJK wraps character-by-character when over-wide', () => {
    expect(wrapLabel('重度至极重度抑郁', 60, 10)).toEqual(['重度至极重度', '抑郁']);
  });

  it('Latin text wraps word-by-word when over-wide', () => {
    expect(wrapLabel('Clinically Significant Depressive Symptoms', 130, 10)).toEqual([
      'Clinically Significant',
      'Depressive Symptoms',
    ]);
  });

  it('capped at two lines and never truncated: overflow is merged into the last line', () => {
    const lines = wrapLabel('一二三四五六七八九十', 30, 10);
    expect(lines).toHaveLength(2);
    expect(lines.join('')).toBe('一二三四五六七八九十');
  });
});

describe('trendGutter(trend chart left-side meaning gutter)', () => {
  it('regression: Zung SDS long labels fit entirely in the gutter (were clipped at padL=66 in old implementation)', () => {
    const labels = ['正常范围', '轻微至轻度抑郁', '中至重度抑郁', '重度至极重度抑郁'];
    const { padL, lines } = trendGutter(labels, 480);
    for (const line of lines.flat()) {
      // text right-aligned to padL - TREND_TEXT_GAP; left edge must not overflow canvas (≥ 0)
      expect(
        padL - TREND_TEXT_GAP - estimateTextWidth(line, TREND_LABEL_FONT),
      ).toBeGreaterThanOrEqual(0);
    }
  });

  it('narrows to minimum gutter width for short labels, not wasting plot area', () => {
    const wide = trendGutter(['重度至极重度抑郁'], 900).padL;
    const narrow = trendGutter(['正常', '轻度'], 900).padL;
    expect(narrow).toBeLessThan(wide);
  });

  it('all scales × all dimensions × zh/en labels: gutter ≤ 42% chart width and no clipping at desktop width (900px)', () => {
    assertNoClipping(900);
  });

  it('all scales × all dimensions × zh/en labels: no clipping after wrapping at mobile width (360px)', () => {
    assertNoClipping(360);
  });
});

describe('midDeltas(meaningful change between adjacent assessments, MID threshold)', () => {
  it('intervals with |Δ| ≥ mid return a signed delta; intervals below mid return null', () => {
    // PSWQ example (mid=6): 60 → 52 improvement of 8; 52 → 49 normal fluctuation; 49 → 56 worsening of 7
    expect(midDeltas([60, 52, 49, 56], 6)).toEqual([-8, null, 7]);
  });

  it('exactly equal to mid counts as meaningful change (closed interval threshold)', () => {
    expect(midDeltas([40, 46], 6)).toEqual([6]);
    expect(midDeltas([40, 34], 6)).toEqual([-6]);
  });

  it('single record (no interval) returns empty array', () => {
    expect(midDeltas([42], 6)).toEqual([]);
    expect(midDeltas([], 6)).toEqual([]);
  });
});

// ─── computeTrend ────────────────────────────────────────────────────────────

function recordOf(qid: string, value: number): ResultRecord {
  const q = questionnaires.find((x) => x.id === qid);
  if (!q) throw new Error(`Questionnaire not found: ${qid}`);
  const answers = Object.fromEntries(q.items.map((it) => [it.id, value]));
  const { scores, interpretation } = toPersistedScore(q, score(q, answers));
  return {
    id: `${qid}-${value}`,
    instrumentId: qid,
    instrumentVersion: q.version,
    completedAt: '2026-01-01T00:00:00.000Z',
    answers,
    scores,
    interpretation,
  };
}

describe('computeTrend(pure geometry computation for trend chart)', () => {
  it('point count equals record count, W is at least 320', () => {
    const recs = [recordOf('phq-9', 0), recordOf('phq-9', 1)];
    const q = questionnaires.find((x) => x.id === 'phq-9')!;
    const layout = computeTrend(recs, q, 'total', 600, 'zh-CN');
    expect(layout.pts).toHaveLength(2);
    expect(layout.W).toBeGreaterThanOrEqual(320);
  });

  it('continuous and continuousColor are exported separately, both booleans', () => {
    const recs = [recordOf('phq-9', 0)];
    const q = questionnaires.find((x) => x.id === 'phq-9')!;
    const layout = computeTrend(recs, q, 'total', 600, 'zh-CN');
    expect(typeof layout.continuous).toBe('boolean');
    expect(typeof layout.continuousColor).toBe('boolean');
  });

  it('bands count equals number of band segments, each containing y1/y2/sevIdx', () => {
    const recs = [recordOf('phq-9', 0), recordOf('phq-9', 2)];
    const q = questionnaires.find((x) => x.id === 'phq-9')!;
    const layout = computeTrend(recs, q, 'total', 600, 'zh-CN');
    const expectedBandCount = q.interpretation.total?.length ?? 0;
    expect(layout.bands).toHaveLength(expectedBandCount);
    for (const b of layout.bands) {
      expect(typeof b.y1).toBe('number');
      expect(typeof b.y2).toBe('number');
      expect(typeof b.sevIdx).toBe('number');
    }
  });

  it('deltas is an empty array for a single record', () => {
    const recs = [recordOf('phq-9', 0)];
    const q = questionnaires.find((x) => x.id === 'phq-9')!;
    const layout = computeTrend(recs, q, 'total', 600, 'zh-CN');
    expect(layout.deltas).toEqual([]);
  });

  it('first and last data points are inset when there are multiple points, not touching y-axis or right edge', () => {
    const recs = [recordOf('phq-9', 0), recordOf('phq-9', 1), recordOf('phq-9', 2)];
    const q = questionnaires.find((x) => x.id === 'phq-9')!;
    const layout = computeTrend(recs, q, 'total', 600, 'zh-CN');
    const first = layout.pts[0]!;
    const last = layout.pts[layout.pts.length - 1]!;
    // first point strictly clear of y-axis (x=padL); last point strictly clear of right edge (x=W-padR)
    expect(first.x).toBeGreaterThan(layout.padL);
    expect(last.x).toBeLessThan(layout.W - layout.padR);
    // first/last insets are symmetric
    expect(first.x - layout.padL).toBeCloseTo(layout.W - layout.padR - last.x, 5);
  });

  it('single record data point is centered', () => {
    const recs = [recordOf('phq-9', 1)];
    const q = questionnaires.find((x) => x.id === 'phq-9')!;
    const layout = computeTrend(recs, q, 'total', 600, 'zh-CN');
    expect(layout.pts[0]!.x).toBeCloseTo(layout.padL + layout.plotW / 2, 5);
  });

  it('x-axis labels are not rotated when points are sparse', () => {
    const recs = [recordOf('phq-9', 0), recordOf('phq-9', 1), recordOf('phq-9', 2)];
    const q = questionnaires.find((x) => x.id === 'phq-9')!;
    const layout = computeTrend(recs, q, 'total', 600, 'zh-CN');
    expect(layout.rotateXLabels).toBe(false);
  });

  it('x-axis labels rotate when points are dense, canvas extends downward to keep plot height unchanged', () => {
    // narrow canvas + many points, adjacent spacing < label width → rotate
    const dense = Array.from({ length: 12 }, (_, i) => recordOf('phq-9', i % 4));
    const q = questionnaires.find((x) => x.id === 'phq-9')!;
    const wide = computeTrend(
      [recordOf('phq-9', 0), recordOf('phq-9', 1)],
      q,
      'total',
      360,
      'zh-CN',
    );
    const layout = computeTrend(dense, q, 'total', 360, 'zh-CN');
    expect(layout.rotateXLabels).toBe(true);
    // rotation only extends canvas downward (plotH matches non-rotated), does not squeeze plot area
    expect(layout.plotH).toBeCloseTo(wide.plotH, 5);
    expect(layout.H).toBeGreaterThan(wide.H);
  });

  it('x-axis labels are not rotated for a single record', () => {
    const recs = [recordOf('phq-9', 0)];
    const q = questionnaires.find((x) => x.id === 'phq-9')!;
    const layout = computeTrend(recs, q, 'total', 360, 'zh-CN');
    expect(layout.rotateXLabels).toBe(false);
  });
});

/** Asserts for every scale in the registry, every dimension, every locale: gutter is within limit and no horizontal clipping. */
function assertNoClipping(chartWidth: number) {
  for (const q of questionnaires) {
    for (const [dim, bands] of Object.entries(q.interpretation)) {
      for (const locale of ['zh-CN', 'en'] as LocaleCode[]) {
        const labels = bands.map((b) => localize(b.label, locale));
        const { padL, lines } = trendGutter(labels, chartWidth);
        expect(padL, `${q.id}/${dim}/${locale} gutter too wide`).toBeLessThanOrEqual(
          0.42 * chartWidth,
        );
        for (const line of lines.flat()) {
          expect(
            padL - TREND_TEXT_GAP - estimateTextWidth(line, TREND_LABEL_FONT),
            `${q.id}/${dim}/${locale} label clipped: ${line}`,
          ).toBeGreaterThanOrEqual(0);
        }
      }
    }
  }
}

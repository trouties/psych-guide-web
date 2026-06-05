import { describe, expect, it } from 'vitest';
import { questionnaires } from '@/data/registry';
import {
  dimColorRoles,
  dimPosition,
  dimUsesGradient,
  isUrgentPosition,
  sevIndexOfBand,
  sevIndexOfSeverity,
  sevMixVars,
  sevPos,
  sevRoles,
  sevScale,
  URGENT_POSITION,
  URGENT_THRESHOLD,
} from '@/design/severity';
import { isHigherBetter, scoreRange } from '@/scoring/dimensions';
import type { Band, Questionnaire } from '@/types/questionnaire';

function get(id: string): Questionnaire {
  const q = questionnaires.find((x) => x.id === id);
  if (!q) throw new Error(`Questionnaire not found: ${id}`);
  return q;
}

function bandsOf(id: string, dimKey: string): Band[] {
  return get(id).interpretation[dimKey] ?? [];
}

describe('sevScale(algorithmic band severity scale: first band fixed at 0, rest evenly distributed across 1..5)', () => {
  it('first band is always 0 (any segment count)', () => {
    for (const n of [2, 3, 4, 5, 6]) {
      expect(sevScale(0, n), `count=${n}`).toBe(0);
    }
  });

  it('two bands (threshold type, e.g. CES-D): non-first band maps to mid-range 3, does not trigger urgent escalation', () => {
    expect(sevScale(1, 2)).toBe(3);
    expect(sevScale(1, 2)).toBeLessThan(URGENT_THRESHOLD);
  });

  it('three bands (PSS-10): 0 / 1 / 5', () => {
    expect([0, 1, 2].map((i) => sevScale(i, 3))).toEqual([0, 1, 5]);
  });

  it('four bands (GAD-7 / GDS-15 / Zung / PSWQ): 0 / 1 / 3 / 5', () => {
    expect([0, 1, 2, 3].map((i) => sevScale(i, 4))).toEqual([0, 1, 3, 5]);
  });

  it('five bands (PHQ-9 / DASS-21 / R-GPTS): 0 / 1 / 2 / 4 / 5', () => {
    expect([0, 1, 2, 3, 4].map((i) => sevScale(i, 5))).toEqual([0, 1, 2, 4, 5]);
  });

  it('six bands (CORE-10): full 0–5 gradient', () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => sevScale(i, 6))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('last band is always 5 for three or more bands (most severe = darkest color)', () => {
    for (const n of [3, 4, 5, 6]) {
      expect(sevScale(n - 1, n), `count=${n}`).toBe(5);
    }
  });

  it('severity scale is monotonically non-decreasing with band position', () => {
    for (const n of [2, 3, 4, 5, 6]) {
      const seq = Array.from({ length: n }, (_, i) => sevScale(i, n));
      for (let i = 1; i < n; i++) {
        expect(seq[i], `count=${n} position=${i}`).toBeGreaterThanOrEqual(seq[i - 1] ?? 0);
      }
    }
  });
});

describe('sevIndexOfBand / sevIndexOfSeverity(locating severity scale index from band)', () => {
  it('R-GPTS highest band (very-severe) → 5, triggers urgent escalation (fixes inverted mapping)', () => {
    const bands = bandsOf('r-gpts', 'persecution');
    const last = bands[bands.length - 1];
    expect(last?.severity).toBe('very-severe');
    expect(sevIndexOfBand(bands, last)).toBe(5);
    expect(sevIndexOfSeverity(bands, 'very-severe')).toBe(5);
    expect(sevIndexOfSeverity(bands, 'very-severe')).toBeGreaterThanOrEqual(URGENT_THRESHOLD);
  });

  it('R-GPTS severe (second-highest band) → 4, also triggers urgent escalation', () => {
    const bands = bandsOf('r-gpts', 'persecution');
    expect(sevIndexOfSeverity(bands, 'severe')).toBe(4);
  });

  it('CORE-10 six-band scale is monotonic and all values distinct', () => {
    const bands = bandsOf('core-10', 'total');
    const seq = bands.map((b) => sevIndexOfBand(bands, b));
    expect(seq).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('CES-D clinically significant → mid-range 3, does not trigger urgent escalation', () => {
    const bands = bandsOf('ces-d', 'total');
    expect(sevIndexOfSeverity(bands, 'significant')).toBe(3);
    expect(sevIndexOfSeverity(bands, 'significant')).toBeLessThan(URGENT_THRESHOLD);
  });

  it('PSWQ norm-derived four bands: 0 / 1 / 3 / 5; highest band (gad-range) triggers urgent escalation', () => {
    const bands = bandsOf('pswq', 'total');
    expect(bands.map((b) => sevIndexOfBand(bands, b))).toEqual([0, 1, 3, 5]);
    expect(sevIndexOfSeverity(bands, 'gad-range')).toBeGreaterThanOrEqual(URGENT_THRESHOLD);
  });

  it('unknown severity or unmatched band → falls back to mild mid-range 2', () => {
    const bands = bandsOf('phq-9', 'total');
    expect(sevIndexOfSeverity(bands, 'no-such-severity')).toBe(2);
    expect(sevIndexOfSeverity(bands, undefined)).toBe(2);
    expect(sevIndexOfBand(bands, undefined)).toBe(2);
  });
});

describe('isUrgentPosition(urgent escalation check for continuous position, used by gradient / non-banded scales)', () => {
  it('threshold aligns with banded path: URGENT_POSITION = URGENT_THRESHOLD / 5 = 0.8', () => {
    expect(URGENT_POSITION).toBe(URGENT_THRESHOLD / 5);
    expect(URGENT_POSITION).toBe(0.8);
  });

  it('position ≥ 0.8 → escalate; < 0.8 → no escalation', () => {
    expect(isUrgentPosition(0.8)).toBe(true);
    expect(isUrgentPosition(1)).toBe(true);
    expect(isUrgentPosition(0.79)).toBe(false);
    expect(isUrgentPosition(0)).toBe(false);
    expect(isUrgentPosition(0.5)).toBe(false);
  });

  it('out-of-range positions are clamped to [0, 1] before checking', () => {
    expect(isUrgentPosition(1.7)).toBe(true);
    expect(isUrgentPosition(-0.3)).toBe(false);
  });

  it('consistent with sevMixVars color mapping: position 0.8 is exactly --sev-4 (the URGENT_THRESHOLD color from the banded path)', () => {
    expect(sevMixVars(URGENT_POSITION).solid).toBe(`var(--sev-${URGENT_THRESHOLD})`);
  });
});

describe('sevMixVars(continuous position → interpolated sev color, used by gradient bar)', () => {
  it('position 0 → pure --sev-0 (calm end, no mixing)', () => {
    expect(sevMixVars(0)).toEqual({
      solid: 'var(--sev-0)',
      soft: 'var(--sev-0-soft)',
      on: 'var(--sev-0-on)',
    });
  });

  it('position 1 → pure --sev-5 (concern end, no mixing)', () => {
    expect(sevMixVars(1)).toEqual({
      solid: 'var(--sev-5)',
      soft: 'var(--sev-5-soft)',
      on: 'var(--sev-5-on)',
    });
  });

  it('position 0.5 → equal blend of sev-2 and sev-3, all three roles interpolated consistently', () => {
    expect(sevMixVars(0.5)).toEqual({
      solid: 'color-mix(in srgb, var(--sev-3) 50%, var(--sev-2))',
      soft: 'color-mix(in srgb, var(--sev-3-soft) 50%, var(--sev-2-soft))',
      on: 'color-mix(in srgb, var(--sev-3-on) 50%, var(--sev-2-on))',
    });
  });

  it('exactly on a step boundary (0.2 / 0.4 / …) → pure color, no 0% mix expression generated', () => {
    for (let i = 0; i <= 5; i++) {
      expect(sevMixVars(i / 5).solid).toBe(`var(--sev-${i})`);
    }
  });

  it('out-of-range positions are clamped to [0, 1]', () => {
    expect(sevMixVars(-0.3)).toEqual(sevMixVars(0));
    expect(sevMixVars(1.7)).toEqual(sevMixVars(1));
  });
});

describe('scoreRange(actual scoring range, not a hard-coded zero origin)', () => {
  it('PHQ-9 (options 0–3) → 0–27', () => {
    expect(scoreRange(get('phq-9'))).toBe('0–27');
  });

  it('PSWQ (options 1–5) → 16–80', () => {
    expect(scoreRange(get('pswq'))).toBe('16–80');
  });

  it('DASS-21 (subscales ×2) → 0–42', () => {
    expect(scoreRange(get('dass-21'))).toBe('0–42');
  });
});

describe('severity scale inversion for positive scales (higher score = healthier)', () => {
  it('isHigherBetter: WHO-5 is positive; clinical scales (PHQ-9) are negative', () => {
    expect(isHigherBetter(get('who-5'))).toBe(true);
    expect(isHigherBetter(get('phq-9'))).toBe(false);
  });

  it('sevPos: flips position as n-1-i for positive scales before computing scale, default (negative) equals sevScale', () => {
    // negative (default): same as sevScale
    expect(sevPos(0, 2)).toBe(sevScale(0, 2));
    expect(sevPos(1, 2)).toBe(sevScale(1, 2));
    // positive, two bands: last band (good, i=1) → calm end 0; first band (low, i=0) → mid-range 3
    expect(sevPos(1, 2, true)).toBe(0);
    expect(sevPos(0, 2, true)).toBe(3);
  });

  it('WHO-5 good band (high score) → calm green 0; low band (low score) → warm mid-range 3', () => {
    const bands = bandsOf('who-5', 'total');
    expect(sevIndexOfSeverity(bands, 'good', true)).toBe(0);
    expect(sevIndexOfSeverity(bands, 'low', true)).toBe(3);
    const good = bands.find((b) => b.severity === 'good');
    expect(sevIndexOfBand(bands, good, true)).toBe(0);
  });

  it('positive scales never trigger urgent escalation (good=0, low=3, both < URGENT_THRESHOLD)', () => {
    const bands = bandsOf('who-5', 'total');
    expect(sevIndexOfSeverity(bands, 'good', true)).toBeLessThan(URGENT_THRESHOLD);
    expect(sevIndexOfSeverity(bands, 'low', true)).toBeLessThan(URGENT_THRESHOLD);
  });
});

describe('dimUsesGradient(result color paradigm: exactly consistent with ResultPage DimScale)', () => {
  it('has norms (PSWQ total) → continuous gradient paradigm', () => {
    expect(dimUsesGradient(get('pswq'), 'total')).toBe(true);
  });

  it('no norms, multi-band dimension (PHQ-9 total / WHO-5 total) → discrete banded paradigm', () => {
    expect(dimUsesGradient(get('phq-9'), 'total')).toBe(false);
    expect(dimUsesGradient(get('who-5'), 'total')).toBe(false);
  });
});

describe('dimPosition(range-normalized position, same formula as GradientScale on result page)', () => {
  it('PSWQ (16–80): midpoint 48 → 0.5, lower bound 16 → 0, upper bound 80 → 1', () => {
    expect(dimPosition(get('pswq'), 'total', 48)).toBeCloseTo(0.5, 5);
    expect(dimPosition(get('pswq'), 'total', 16)).toBe(0);
    expect(dimPosition(get('pswq'), 'total', 80)).toBe(1);
  });

  it('out-of-range scores are clamped to [0, 1]', () => {
    expect(dimPosition(get('pswq'), 'total', 0)).toBe(0);
    expect(dimPosition(get('pswq'), 'total', 999)).toBe(1);
  });
});

describe('dimColorRoles(unified "result color": history chip / trend point / result page all share the same source)', () => {
  it('continuous dimension (PSWQ) → interpolated via dimPosition, equivalent to result page sevMixVars(position)', () => {
    const q = get('pswq');
    for (const s of [20, 42, 56, 70]) {
      expect(dimColorRoles(q, 'total', s).solid).toBe(sevMixVars(dimPosition(q, 'total', s)).solid);
    }
    // mid-range score → warm interpolated color (color-mix), not the always-green (--sev-0) of the old implementation.
    expect(dimColorRoles(q, 'total', 56).solid).toContain('color-mix');
  });

  it('banded dimension (PHQ-9) → discrete band color, equivalent to result page BandScale sevPos', () => {
    const q = get('phq-9');
    const bands = q.interpretation.total ?? [];
    bands.forEach((b, i) => {
      expect(dimColorRoles(q, 'total', b.min, b.severity).solid).toBe(
        sevRoles(sevPos(i, bands.length)).solid,
      );
    });
  });

  it('positive banded dimension (WHO-5) → inverted discrete color, consistent with result page (good high score = calm green 0)', () => {
    const q = get('who-5');
    const bands = q.interpretation.total ?? [];
    const good = bands.find((b) => b.severity === 'good');
    if (good) {
      expect(dimColorRoles(q, 'total', good.max, 'good').solid).toBe(sevRoles(0).solid);
    }
  });
});

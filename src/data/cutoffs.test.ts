import { describe, expect, it } from 'vitest';
import { questionnaires } from '@/data/registry';
import { dimMax, dimMin } from '@/scoring/dimensions';
import { bandFor } from '@/scoring/score';
import type { Questionnaire } from '@/types/questionnaire';

function get(id: string): Questionnaire {
  const q = questionnaires.find((x) => x.id === id);
  if (!q) throw new Error(`questionnaire not found: ${id}`);
  return q;
}

/**
 * Authoritative band lower-bound table for all live scales (verified 2026-06-01):
 * Each dimension lists the min of each band in order; first band min = lowest achievable score.
 *
 * - PHQ-9:   5/10/15/20 (Kroenke et al. 2001)
 * - GAD-7:   5/10/15 (Spitzer et al. 2006)
 * - DASS-21: ×2 scaled scores: D 10/14/21/28, A 8/10/15/20, S 15/19/26/34 (Lovibond & Lovibond 1995)
 * - CES-D:   16 (Radloff 1977, clinically significant threshold)
 * - PSWQ:    34/46/58 (norm-derived four segments: cutoff = p25 of each norm group;
 *            general population 34 (Gillis 1995), social anxiety 46 (Fresco 2003),
 *            GAD 58 (Behar 2003 + Fresco 2003); quartile values pending verification)
 * - CORE-10: 6/11/15/20/25 (CORE System Trust official segments, clinical cutoff 11)
 * - GDS-15:  5/9/12 (Sheikh & Yesavage 1986 conventional segments)
 * - R-GPTS:  reference 10/16/21/25, persecution 6/11/18/28 (Freeman et al. 2021)
 * - PSS-10:  0/14/27 (common reference segments 0–13/14–26/27–40; not a clinical diagnostic cutoff)
 * - PHQ-15:  0/5/10/15 (Kroenke et al. 2002, minimal/low/medium/high)
 * - WHO-5:   0/51 (×4 percentage scale; ≤50 suggests low well-being, Topp et al. 2015)
 * - AUDIT:   0/8/16/20 (WHO manual four zones: 0–7/8–15/16–19/20–40)
 * - PCL-5:   0/33 (cutoff 33, VA National Center for PTSD)
 * - SCARED:  total 0/25; panic 0/7; gad 0/9; separation 0/5; social 0/8; school 0/3 (official subscale cutoffs)
 * - K10:     10/16/22/30 (Andrews & Slade 2001 four levels: low 10–15/medium 16–21/high 22–29/very high 30–50)
 * - MDQ:     part1 0/7 (threshold 7, Hirschfeld 2000); verdict 0/1 (three-part AND screen, negative 0 / positive 1).
 */
const AUTHORITATIVE_BAND_MINS: Record<string, Record<string, number[]>> = {
  'phq-9': { total: [0, 5, 10, 15, 20] },
  'gad-7': { total: [0, 5, 10, 15] },
  'dass-21': {
    depression: [0, 10, 14, 21, 28],
    anxiety: [0, 8, 10, 15, 20],
    stress: [0, 15, 19, 26, 34],
  },
  'ces-d': { total: [0, 16] },
  k10: { total: [10, 16, 22, 30] },
  pswq: { total: [16, 34, 46, 58] },
  'core-10': { total: [0, 6, 11, 15, 20, 25] },
  'gds-15': { total: [0, 5, 9, 12] },
  'r-gpts': {
    reference: [0, 10, 16, 21, 25],
    persecution: [0, 6, 11, 18, 28],
  },
  'pss-10': { total: [0, 14, 27] },
  mdq: { part1: [0, 7], verdict: [0, 1] },
  'phq-15': { total: [0, 5, 10, 15] },
  'who-5': { total: [0, 51] },
  audit: { total: [0, 8, 16, 20] },
  'pcl-5': { total: [0, 33] },
  scared: {
    total: [0, 25],
    panic: [0, 7],
    gad: [0, 9],
    separation: [0, 5],
    social: [0, 8],
    school: [0, 3],
  },
};

describe('band cutpoints (authoritative table)', () => {
  it('authoritative table covers exactly all live scales', () => {
    expect(questionnaires.map((q) => q.id).sort()).toEqual(
      Object.keys(AUTHORITATIVE_BAND_MINS).sort(),
    );
  });

  it('each scale dimension band lower bounds match the authoritative table', () => {
    for (const [id, dims] of Object.entries(AUTHORITATIVE_BAND_MINS)) {
      const q = get(id);
      for (const [dimKey, mins] of Object.entries(dims)) {
        const bands = q.interpretation[dimKey] ?? [];
        expect(
          bands.map((b) => b.min),
          `${id}.${dimKey} band lower bounds`,
        ).toEqual(mins);
      }
    }
  });

  it('first band min equals actual minimum score, last band max equals actual maximum score', () => {
    for (const q of questionnaires) {
      const dimKeys =
        q.scoring.subscales.length > 0 ? q.scoring.subscales.map((s) => s.id) : ['total'];
      for (const key of dimKeys) {
        const bands = q.interpretation[key] ?? [];
        expect(bands.length, `${q.id}.${key} should have bands`).toBeGreaterThan(0);
        expect(bands[0]?.min, `${q.id}.${key} first band min`).toBe(dimMin(q, key));
        expect(bands[bands.length - 1]?.max, `${q.id}.${key} last band max`).toBe(dimMax(q, key));
      }
    }
  });
});

describe('PSWQ norm-derived four segments (cutoff = p25 of each norm group)', () => {
  const bands = () => get('pswq').interpretation.total ?? [];

  it('33 → below typical range; 34 (general population p25) → typical range', () => {
    expect(bandFor(bands(), 33)?.severity).toBe('below-typical');
    expect(bandFor(bands(), 34)?.severity).toBe('typical');
  });
  it('45 → typical range; 46 (social anxiety p25) → comparable to social anxiety population', () => {
    expect(bandFor(bands(), 45)?.severity).toBe('typical');
    expect(bandFor(bands(), 46)?.severity).toBe('sad-range');
  });
  it('57 → comparable to social anxiety population; 58 (GAD p25) → comparable to GAD population', () => {
    expect(bandFor(bands(), 57)?.severity).toBe('sad-range');
    expect(bandFor(bands(), 58)?.severity).toBe('gad-range');
  });

  it('norm percentiles consistent with cutpoints: band mins = [domain min, ...group p25 values]', () => {
    const groups = get('pswq').norms?.total?.groups ?? [];
    expect(groups.map((g) => g.p25)).toEqual([34, 46, 58]);
    expect(groups.map((g) => g.p50)).toEqual([42, 56, 64]);
    expect(groups.map((g) => g.p75)).toEqual([50, 66, 70]);
    expect(bands().map((b) => b.min)).toEqual([16, ...groups.map((g) => g.p25)]);
  });

  it('MID = 6 (half of non-clinical SD ≈ 11.5)', () => {
    expect(get('pswq').norms?.total?.mid).toBe(6);
  });
});

describe('R-GPTS option anchors (faithful to original, no invented labels)', () => {
  // Official scale (Oxford official PDF, verified 2026-06-01): each item is a 0–4 numeric scale
  // with text anchors only at the two ends (0 = Not at all, 4 = Totally); 1/2/3 have no labels.
  it('all five values 0–4 selectable; only endpoints have text anchors, 1/2/3 have none', () => {
    const opts = get('r-gpts').items[0]?.options ?? [];
    expect(opts.map((o) => o.value)).toEqual([0, 1, 2, 3, 4]);
    expect(opts.map((o) => o.label?.en)).toEqual([
      'Not at all',
      undefined,
      undefined,
      undefined,
      'Totally',
    ]);
    expect(opts.map((o) => o.label?.['zh-CN'])).toEqual([
      '完全没有',
      undefined,
      undefined,
      undefined,
      '完全如此',
    ]);
  });

  it('all 18 items share the same option set', () => {
    const q = get('r-gpts');
    const first = q.items[0]?.options;
    for (const item of q.items) {
      expect(item.options, item.id).toEqual(first);
    }
  });
});

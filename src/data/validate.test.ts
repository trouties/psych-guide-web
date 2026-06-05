import { describe, expect, it } from 'vitest';
import { questionnaires } from '@/data/registry';
import { validateQuestionnaire } from '@/data/validate';
import { makeValidQuestionnaire } from '@/test/fixtures';

describe('validateQuestionnaire', () => {
  it('valid questionnaire returns empty array', () => {
    expect(validateQuestionnaire(makeValidQuestionnaire())).toEqual([]);
  });

  it('detects scoring reference to non-existent itemId', () => {
    const q = makeValidQuestionnaire();
    q.scoring.total.itemIds = ['q1', 'nope'];
    expect(validateQuestionnaire(q).join('\n')).toMatch(/nope/);
  });

  it('detects gap in Band coverage (not continuously covered)', () => {
    const q = makeValidQuestionnaire();
    q.interpretation.total = [
      {
        min: 1,
        max: 2,
        severity: 'x',
        label: { 'zh-CN': 'x', en: 'x' },
        description: { 'zh-CN': 'x', en: 'x' },
      },
    ];
    expect(validateQuestionnaire(q).join('\n')).toMatch(/total/);
  });

  it('detects overlapping Band intervals', () => {
    const q = makeValidQuestionnaire();
    q.interpretation.total = [
      {
        min: 0,
        max: 1,
        severity: 'a',
        label: { 'zh-CN': 'a', en: 'a' },
        description: { 'zh-CN': 'a', en: 'a' },
      },
      {
        min: 1,
        max: 2,
        severity: 'b',
        label: { 'zh-CN': 'b', en: 'b' },
        description: { 'zh-CN': 'b', en: 'b' },
      },
    ];
    expect(validateQuestionnaire(q).join('\n')).toMatch(/overlap|total/);
  });

  it('detects bands not declared in ascending min order (position-driven colour ramp depends on declaration order)', () => {
    const q = makeValidQuestionnaire();
    q.interpretation.total = [...(q.interpretation.total ?? [])].reverse();
    expect(validateQuestionnaire(q).join('\n')).toMatch(/ascending/);
  });

  it('detects duplicate severity within a dimension (colour ramp looks up position by severity)', () => {
    const q = makeValidQuestionnaire();
    const total = q.interpretation.total ?? [];
    if (total[1]) total[1].severity = total[0]?.severity ?? 'low';
    expect(validateQuestionnaire(q).join('\n')).toMatch(/severity.*duplicated/);
  });

  it('detects missing LocalizedString text for a locale', () => {
    const q = makeValidQuestionnaire();
    q.items[0]!.text = { 'zh-CN': '题一' };
    expect(validateQuestionnaire(q).join('\n')).toMatch(/en/);
  });

  it('detects localeSources missing a locale', () => {
    const q = makeValidQuestionnaire();
    q.localeSources = { 'zh-CN': { kind: 'site-translation', source: '本站翻译' } };
    expect(validateQuestionnaire(q).join('\n')).toMatch(/localeSources.*en|en.*localeSources/);
  });

  it('detects reverse item with too few options for folding', () => {
    const q = makeValidQuestionnaire();
    q.items[0]!.reverse = true;
    q.items[0]!.options = [{ label: { 'zh-CN': 'a', en: 'a' }, value: 5 }];
    expect(validateQuestionnaire(q).join('\n')).toMatch(/reverse|q1/);
  });

  it('skips total dimension validation when total.itemIds is empty (subscale-only scale)', () => {
    const q = makeValidQuestionnaire();
    q.scoring.total = { itemIds: [] };
    delete (q.interpretation as Record<string, unknown>).total;
    expect(validateQuestionnaire(q)).toEqual([]);
  });
});

describe('validateQuestionnaire — norms (norm spec)', () => {
  /** Attaches a valid norms spec to the fixture (total range 0–2). */
  function withNorms() {
    const q = makeValidQuestionnaire();
    q.norms = {
      total: {
        groups: [
          {
            id: 'non-clinical',
            label: { 'zh-CN': '一般人群', en: 'Non-clinical' },
            p25: 0,
            p50: 1,
            p75: 2,
            citation: 'Test (2020)',
          },
        ],
        mid: 1,
      },
    };
    return q;
  }

  it('valid norms returns empty array', () => {
    expect(validateQuestionnaire(withNorms())).toEqual([]);
  });

  it('detects norms referencing non-existent score dimension', () => {
    const q = withNorms();
    q.norms = { 'no-such-dim': q.norms?.total ?? { groups: [] } };
    expect(validateQuestionnaire(q).join('\n')).toMatch(/no-such-dim/);
  });

  it('detects empty groups', () => {
    const q = withNorms();
    if (q.norms?.total) q.norms.total.groups = [];
    expect(validateQuestionnaire(q).join('\n')).toMatch(/norms.*total/);
  });

  it('detects percentiles not strictly ascending (p25 < p50 < p75)', () => {
    const q = withNorms();
    const g = q.norms?.total?.groups[0];
    if (g) {
      g.p25 = 1;
      g.p50 = 1;
    }
    expect(validateQuestionnaire(q).join('\n')).toMatch(/ascending|p25/);
  });

  it('detects percentile value outside the domain', () => {
    const q = withNorms();
    const g = q.norms?.total?.groups[0];
    if (g) g.p75 = 99;
    expect(validateQuestionnaire(q).join('\n')).toMatch(/domain|outside/);
  });

  it('detects groups not in ascending median order / duplicate group id', () => {
    const q = withNorms();
    const first = q.norms?.total?.groups[0];
    if (first && q.norms?.total) {
      // same id and median less than previous group → both problems should be detected
      q.norms.total.groups = [first, { ...first, p25: 0, p50: 0.5, p75: 1 } as typeof first];
    }
    const problems = validateQuestionnaire(q).join('\n');
    expect(problems).toMatch(/ascending/);
    expect(problems).toMatch(/duplicated/);
  });

  it('detects missing locale text in group label', () => {
    const q = withNorms();
    const g = q.norms?.total?.groups[0];
    if (g) g.label = { 'zh-CN': '一般人群' };
    expect(validateQuestionnaire(q).join('\n')).toMatch(/en/);
  });

  it('detects non-positive mid', () => {
    const q = withNorms();
    if (q.norms?.total) q.norms.total.mid = 0;
    expect(validateQuestionnaire(q).join('\n')).toMatch(/mid/);
  });

  // Mean aggregate + continuous Band intervals (SCL-90 engine extension).
  const meanBand = (min: number, max: number, severity: string) => ({
    min,
    max,
    severity,
    label: { 'zh-CN': 'x', en: 'x' },
    description: { 'zh-CN': 'x', en: 'x' },
  });

  it('mean subscale + valid continuous bands (adjacent half-open) passes validation', () => {
    const q = makeValidQuestionnaire();
    q.scoring.subscales[0]!.aggregate = 'mean'; // s1 domain becomes [0,1]
    q.interpretation.s1 = [meanBand(0, 0.5, 'low'), meanBand(0.5, 1, 'high')];
    expect(validateQuestionnaire(q)).toEqual([]);
  });

  it("detects aggregate:'mean' combined with multiplier", () => {
    const q = makeValidQuestionnaire();
    q.scoring.subscales[0]!.aggregate = 'mean';
    q.scoring.subscales[0]!.multiplier = 2;
    q.interpretation.s1 = [meanBand(0, 0.5, 'low'), meanBand(0.5, 1, 'high')];
    expect(validateQuestionnaire(q).join('\n')).toMatch(/multiplier/);
  });

  it('detects gap in continuous bands (adjacent segments must be contiguous)', () => {
    const q = makeValidQuestionnaire();
    q.scoring.subscales[0]!.aggregate = 'mean';
    q.interpretation.s1 = [meanBand(0, 0.4, 'low'), meanBand(0.5, 1, 'high')];
    expect(validateQuestionnaire(q).join('\n')).toMatch(/gap/);
  });

  // Verdict index (MDQ three-part AND) is an integer dimension, domain [0,1], bands [0,0]/[1,1].
  it('verdict index bands [0,0]/[1,1] (integer dimension) passes validation', () => {
    const q = makeValidQuestionnaire();
    q.scoring.indices = [
      {
        id: 'verdict',
        name: { 'zh-CN': '判定', en: 'Verdict' },
        kind: 'verdict',
        itemIds: ['q1', 'q2'],
        conditions: [{ itemIds: ['q1', 'q2'], min: 2 }],
        domainMin: 0,
        domainMax: 1,
      },
    ];
    q.interpretation.verdict = [meanBand(0, 0, 'neg'), meanBand(1, 1, 'pos')];
    expect(validateQuestionnaire(q)).toEqual([]);
  });

  it('detects verdict conditions referencing non-existent itemId', () => {
    const q = makeValidQuestionnaire();
    q.scoring.indices = [
      {
        id: 'verdict',
        name: { 'zh-CN': '判定', en: 'Verdict' },
        kind: 'verdict',
        itemIds: ['q1'],
        conditions: [{ itemIds: ['nope'], min: 1 }],
        domainMin: 0,
        domainMax: 1,
      },
    ];
    q.interpretation.verdict = [meanBand(0, 0, 'neg'), meanBand(1, 1, 'pos')];
    expect(validateQuestionnaire(q).join('\n')).toMatch(/nope/);
  });
});

describe('registry full self-validation', () => {
  it('every questionnaire is valid', () => {
    const all = questionnaires.flatMap((q) =>
      validateQuestionnaire(q).map((p) => `[${q.id}] ${p}`),
    );
    expect(all).toEqual([]);
  });

  it('includes PHQ-9 / GAD-7 / DASS-21 and other expected scales', () => {
    const ids = questionnaires.map((q) => q.id).sort();
    expect(ids).toEqual([
      'audit',
      'ces-d',
      'core-10',
      'dass-21',
      'gad-7',
      'gds-15',
      'k10',
      'mdq',
      'pcl-5',
      'phq-15',
      'phq-9',
      'pss-10',
      'pswq',
      'r-gpts',
      'scared',
      'who-5',
    ]);
  });
});

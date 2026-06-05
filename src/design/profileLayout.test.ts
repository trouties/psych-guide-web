import { describe, expect, it } from 'vitest';
import dass21 from '@/data/questionnaires/dass-21';
import pcl5 from '@/data/questionnaires/pcl-5';
import phq9 from '@/data/questionnaires/phq-9';
import {
  factorCode,
  overlayOpacity,
  sharedCutoffs,
  subscalesShareAxis,
} from '@/design/profileLayout';
import { makeValidQuestionnaire } from '@/test/fixtures';
import type { Questionnaire } from '@/types/questionnaire';

/**
 * Builds a synthetic "shared-axis multi-factor" scale: 3 mean-aggregate factors
 * (aggregate:'mean'), all with a 1–5 score range and the same two-band segmentation
 * (cutpoint 2). This is the structural condition matched by subscalesShareAxis;
 * using a synthetic fixture rather than binding to a specific scale allows
 * the logic to be verified independently.
 */
function makeSharedAxisQuestionnaire(): Questionnaire {
  const base = makeValidQuestionnaire();
  const options = [1, 2, 3, 4, 5].map((v) => ({
    label: { 'zh-CN': String(v), en: String(v) },
    value: v,
  }));
  const mkItem = (id: string, subscale: string) => ({
    id,
    text: { 'zh-CN': id, en: id },
    options,
    subscale,
  });
  const bands = [
    {
      min: 1,
      max: 2,
      severity: 'normal',
      label: { 'zh-CN': '正常', en: 'Normal' },
      description: { 'zh-CN': '正常', en: 'Normal' },
    },
    {
      min: 2,
      max: 5,
      severity: 'elevated',
      label: { 'zh-CN': '偏高', en: 'Elevated' },
      description: { 'zh-CN': '偏高', en: 'Elevated' },
    },
  ];
  return {
    ...base,
    items: [mkItem('a1', 'sa'), mkItem('b1', 'sb'), mkItem('c1', 'sc')],
    scoring: {
      subscales: [
        { id: 'sa', name: { 'zh-CN': 'A', en: 'A' }, itemIds: ['a1'], aggregate: 'mean' },
        { id: 'sb', name: { 'zh-CN': 'B', en: 'B' }, itemIds: ['b1'], aggregate: 'mean' },
        { id: 'sc', name: { 'zh-CN': 'C', en: 'C' }, itemIds: ['c1'], aggregate: 'mean' },
      ],
      total: { itemIds: ['a1', 'b1', 'c1'] },
    },
    interpretation: { sa: bands, sb: bands, sc: bands, total: bands },
  };
}

describe('subscalesShareAxis', () => {
  it('multiple mean-aggregate factors with identical range and bands can share a y-axis', () => {
    expect(subscalesShareAxis(makeSharedAxisQuestionnaire())).toBe(true);
  });

  it('scale with no subscales (PHQ-9) does not share axis', () => {
    expect(subscalesShareAxis(phq9)).toBe(false);
  });

  it('sum-aggregate multi-subscale (DASS-21, each with different bands) does not share axis', () => {
    expect(subscalesShareAxis(dass21)).toBe(false);
  });

  it('no subscales (PCL-5, total only) does not share axis', () => {
    expect(subscalesShareAxis(pcl5)).toBe(false);
  });
});

describe('sharedCutoffs', () => {
  it('two-band segmentation → single cutpoint (upper bound of first band)', () => {
    expect(sharedCutoffs(makeSharedAxisQuestionnaire())).toEqual([2]);
  });
});

describe('overlayOpacity', () => {
  it('most recent assessment is fully opaque (1), previous is 0.4', () => {
    expect(overlayOpacity(0)).toBe(1);
    expect(overlayOpacity(1)).toBeCloseTo(0.4);
  });

  it('earlier assessments continue to decrease but not below the floor value', () => {
    expect(overlayOpacity(2)).toBeCloseTo(0.22);
    expect(overlayOpacity(10)).toBe(0.18);
  });
});

describe('factorCode', () => {
  it('subscale id is uppercased as the x-axis code', () => {
    expect(factorCode('som')).toBe('SOM');
    expect(factorCode('phob')).toBe('PHOB');
  });
});

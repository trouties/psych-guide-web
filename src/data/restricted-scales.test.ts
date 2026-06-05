import { describe, expect, it } from 'vitest';
import { matchRestrictedScale, RESTRICTED_SCALES } from './restricted-scales';

describe('matchRestrictedScale', () => {
  it('空串或纯空白不命中', () => {
    expect(matchRestrictedScale('')).toBeNull();
    expect(matchRestrictedScale('   ')).toBeNull();
  });

  it('大小写与前后空白不敏感', () => {
    expect(matchRestrictedScale('  HADS  ')).toBe('hads');
    expect(matchRestrictedScale('SPIN')).toBe('spin');
  });

  it('命中 HADS 的中英文关键词', () => {
    expect(matchRestrictedScale('hospital anxiety and depression scale')).toBe('hads');
    expect(matchRestrictedScale('医院焦虑抑郁')).toBe('hads');
    expect(matchRestrictedScale('snaith')).toBe('hads');
  });

  it('命中 SPIN 的中英文关键词与精简版', () => {
    expect(matchRestrictedScale('social phobia inventory')).toBe('spin');
    expect(matchRestrictedScale('mini-spin')).toBe('spin');
    expect(matchRestrictedScale('社交恐惧量表')).toBe('spin');
  });

  it('不收 connor / davidson,避免误伤同作者的 CD-RISC', () => {
    expect(matchRestrictedScale('connor')).toBeNull();
    expect(matchRestrictedScale('davidson')).toBeNull();
    expect(matchRestrictedScale('connor-davidson resilience')).toBeNull();
  });

  it('无关搜索词不命中', () => {
    expect(matchRestrictedScale('phq')).toBeNull();
    expect(matchRestrictedScale('睡眠')).toBeNull();
  });

  it('每个受限量表的关键词均为小写且非空', () => {
    for (const scale of RESTRICTED_SCALES) {
      expect(scale.keywords.length).toBeGreaterThan(0);
      for (const k of scale.keywords) {
        expect(k).toBe(k.toLowerCase());
        expect(k.trim()).toBe(k);
      }
    }
  });
});

import { describe, expect, it } from 'vitest';
import {
  allGuideNodes,
  allGuideScaleRefs,
  findGuideNode,
  guideParentChain,
  isDirectScale,
} from '@/data/guide';

describe('guide query helpers', () => {
  it('findGuideNode can find a deeply nested node', () => {
    expect(findGuideNode('low-mood')?.id).toBe('low-mood');
    expect(findGuideNode('mood')?.id).toBe('mood');
    expect(findGuideNode('nonexistent')).toBeUndefined();
  });

  it('guideParentChain returns the chain from root to node (inclusive)', () => {
    expect(guideParentChain('low-mood').map((n) => n.id)).toEqual(['mood', 'low-mood']);
    expect(guideParentChain('mood').map((n) => n.id)).toEqual(['mood']);
    expect(guideParentChain('nonexistent')).toEqual([]);
  });

  it('isDirectScale: leaf with exactly 1 scale → returns the ref, otherwise null', () => {
    expect(isDirectScale(findGuideNode('somatic')!)?.id).toBe('phq-15'); // single-scale leaf
    expect(isDirectScale(findGuideNode('low-mood')!)).toBeNull(); // multi-scale leaf
    expect(isDirectScale(findGuideNode('mood')!)).toBeNull(); // branch node
  });

  it('allGuideScaleRefs / allGuideNodes flatten the entire tree', () => {
    expect(allGuideScaleRefs().length).toBeGreaterThanOrEqual(15);
    expect(allGuideNodes().some((n) => n.id === 'paranoia')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { allGuideNodes, allGuideScaleRefs } from '@/data/guide';
import { questionnaires } from '@/data/registry';

const liveIds = new Set(questionnaires.map((q) => q.id));

describe('guide data invariants', () => {
  it('every scale reference points to an existing live scale', () => {
    const bad = allGuideScaleRefs()
      .map((r) => r.id)
      .filter((id) => !liveIds.has(id));
    expect(bad).toEqual([]);
  });

  it('every live scale appears in at least one domain (guards against new scales being forgotten)', () => {
    const covered = new Set(allGuideScaleRefs().map((r) => r.id));
    const missing = [...liveIds].filter((id) => !covered.has(id));
    expect(missing).toEqual([]);
  });

  it('every node is either a branch or a leaf (exactly one, non-empty)', () => {
    for (const n of allGuideNodes()) {
      const isBranch = Array.isArray(n.children) && n.children.length > 0;
      const isLeaf = Array.isArray(n.scales) && n.scales.length > 0;
      expect(isBranch !== isLeaf).toBe(true); // XOR
    }
  });

  it('node ids are unique across the whole tree', () => {
    const ids = allGuideNodes().map((n) => n.id);
    expect(ids).toEqual([...new Set(ids)]);
  });

  it('every node has an icon', () => {
    for (const n of allGuideNodes()) expect(n.icon).toBeTruthy();
  });
});

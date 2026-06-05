import { GUIDE_DOMAINS } from './domains';
import type { GuideNode, GuideScaleRef } from './types';

export type { GuideFitMark, GuideNode, GuideScaleRef } from './types';
export { GUIDE_DOMAINS };

/** Finds a node by id in the tree. */
export function findGuideNode(
  id: string,
  nodes: GuideNode[] = GUIDE_DOMAINS,
): GuideNode | undefined {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children) {
      const hit = findGuideNode(id, n.children);
      if (hit) return hit;
    }
  }
  return undefined;
}

/** Returns the chain from the root to the target node (inclusive); empty array if not found. */
export function guideParentChain(id: string, nodes: GuideNode[] = GUIDE_DOMAINS): GuideNode[] {
  for (const n of nodes) {
    if (n.id === id) return [n];
    if (n.children) {
      const sub = guideParentChain(id, n.children);
      if (sub.length) return [n, ...sub];
    }
  }
  return [];
}

/** Leaf node with exactly 1 scale → returns that ref (for direct navigation to the intro page); otherwise null. */
export function isDirectScale(node: GuideNode): GuideScaleRef | null {
  if (node.children || node.scales?.length !== 1) return null;
  return node.scales[0] ?? null;
}

/** All scale refs in the tree, flattened. */
export function allGuideScaleRefs(nodes: GuideNode[] = GUIDE_DOMAINS): GuideScaleRef[] {
  const out: GuideScaleRef[] = [];
  for (const n of nodes) {
    if (n.scales) out.push(...n.scales);
    if (n.children) out.push(...allGuideScaleRefs(n.children));
  }
  return out;
}

/** All nodes in the tree, flattened. */
export function allGuideNodes(nodes: GuideNode[] = GUIDE_DOMAINS): GuideNode[] {
  const out: GuideNode[] = [];
  for (const n of nodes) {
    out.push(n);
    if (n.children) out.push(...allGuideNodes(n.children));
  }
  return out;
}

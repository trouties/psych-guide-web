import { dimMax, dimMin } from '@/scoring/dimensions';
import type { Questionnaire } from '@/types/questionnaire';

/**
 * Pure logic for the factor profile chart (FactorProfileChart): determines whether
 * a set of subscales can share a single y-axis, and computes the visual layout
 * (opacity etc.) when multiple assessment lines are overlaid. No DOM / React dependency.
 */

/** Minimum number of subscales required to share a single axis (fewer than this is more intuitive as vertical stacks, not worth merging). */
const MIN_SHARED_SUBSCALES = 3;

/** Fingerprint of a dimension's band boundary sequence (used to check whether all subscales share the same band boundaries). */
function boundsKey(q: Questionnaire, dimKey: string): string | null {
  const bands = q.interpretation[dimKey];
  if (!bands || bands.length === 0) return null;
  return bands.map((b) => `${b.min}~${b.max}`).join('|');
}

/**
 * Whether the subscales can share a single y-axis (→ display in a factor profile chart
 * laid out along the x-axis, rather than stacked vertically):
 * requires at least MIN_SHARED_SUBSCALES subscales, all mean aggregates
 * (aggregate==='mean'), and identical score ranges (dimMin/dimMax) and band boundary
 * fingerprints. Determined by structure rather than hard-coded IDs, so it is compatible
 * with future same-type scales (currently matches the 10 mean-score factors of SCL-90).
 */
export function subscalesShareAxis(q: Questionnaire): boolean {
  const subs = q.scoring.subscales;
  if (subs.length < MIN_SHARED_SUBSCALES) return false;
  if (!subs.every((s) => s.aggregate === 'mean')) return false;
  const first = subs[0];
  if (!first) return false;
  const min0 = dimMin(q, first.id);
  const max0 = dimMax(q, first.id);
  const bounds0 = boundsKey(q, first.id);
  if (bounds0 === null) return false;
  return subs.every(
    (s) => dimMin(q, s.id) === min0 && dimMax(q, s.id) === max0 && boundsKey(q, s.id) === bounds0,
  );
}

/**
 * Internal band cutpoints (boundary values between adjacent bands) for shared-axis
 * subscales, used to draw cutoff dashed lines on the profile chart.
 * Uses the first subscale's bands (subscalesShareAxis guarantees all subscales share
 * the same segmentation). Two-band threshold types (e.g. SCL-90 factors,
 * normal/elevated) return a single cutpoint [2].
 */
export function sharedCutoffs(q: Questionnaire): number[] {
  const first = q.scoring.subscales[0];
  const bands = first ? q.interpretation[first.id] : undefined;
  if (!bands || bands.length < 2) return [];
  return bands.slice(0, -1).map((b) => b.max);
}

/**
 * Opacity for overlaid assessment lines from most recent to earlier
 * (index 0 = most recent, fully opaque = 1).
 * Currently only the most recent and the previous assessment are drawn,
 * so returns [1, 0.4]; earlier assessments (if enabled in the future) continue to decrease.
 */
export function overlayOpacity(indexFromLatest: number): number {
  if (indexFromLatest <= 0) return 1;
  return Math.max(0.18, 0.4 - (indexFromLatest - 1) * 0.18);
}

/** Compact code for a factor on the x-axis: subscale id uppercased (som→SOM, phob→PHOB); full name is shown in the meaning panel. */
export function factorCode(subId: string): string {
  return subId.toUpperCase();
}

import type { Band, Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

/** Whether the scale is positive-direction (higher = healthier, e.g. WHO-5), which reverses the colour ramp. */
export function isHigherBetter(q: Questionnaire): boolean {
  return q.polarity === 'higher-is-better';
}

function dimSpec(
  q: Questionnaire,
  dimKey: string,
): { itemIds: string[]; multiplier: number; mean: boolean } | null {
  if (dimKey === 'total') {
    return {
      itemIds: q.scoring.total.itemIds,
      multiplier: q.scoring.total.multiplier ?? 1,
      mean: false,
    };
  }
  const sub = q.scoring.subscales.find((s) => s.id === dimKey);
  return sub
    ? { itemIds: sub.itemIds, multiplier: sub.multiplier ?? 1, mean: sub.aggregate === 'mean' }
    : null;
}

/**
 * The extreme value reachable for a dimension (which='max' for highest / 'min' for lowest score),
 * used for the score bar and trend chart y-axis.
 * - Index dimension: uses the explicitly declared domainMin/domainMax (cannot be inferred from item extremes).
 * - Mean dimension: sum of each item's extreme / item count (e.g. 1–5 scale → [1, 5]).
 * - Regular dimension: sum of each item's extreme × multiplier.
 */
function dimExtreme(q: Questionnaire, dimKey: string, which: 'min' | 'max'): number {
  const idx = q.scoring.indices?.find((i) => i.id === dimKey);
  if (idx) return which === 'max' ? idx.domainMax : idx.domainMin;
  const spec = dimSpec(q, dimKey);
  if (!spec) return 0;
  const pick = which === 'max' ? Math.max : Math.min;
  const byId = new Map(q.items.map((it) => [it.id, it]));
  const raw = spec.itemIds.reduce((sum, id) => {
    const item = byId.get(id);
    if (!item) return sum;
    return sum + pick(...item.options.map((o) => o.value));
  }, 0);
  return spec.mean ? raw / (spec.itemIds.length || 1) : raw * spec.multiplier;
}

/** Maximum reachable score for a dimension, used for the score bar and trend chart y-axis. */
export function dimMax(q: Questionnaire, dimKey: string): number {
  return dimExtreme(q, dimKey, 'max');
}

/** Minimum reachable score for a dimension (non-zero for scales not starting at 0, e.g. PSWQ 1–5, Zung 1–4). */
export function dimMin(q: Questionnaire, dimKey: string): number {
  return dimExtreme(q, dimKey, 'min');
}

/**
 * Whether a dimension takes continuous (decimal) values: mean-aggregate subscales and mean-type
 * global indices (GSI/PSDI) are continuous; sum and count dimensions are integers.
 * Band matching (half-open intervals) and display format depend on this.
 */
export function isContinuousDim(q: Questionnaire, dimKey: string): boolean {
  const idx = q.scoring.indices?.find((i) => i.id === dimKey);
  // Continuous dimension allowlist: mean-type only; count (positive-count) and binary verdict are integers.
  if (idx) return idx.kind === 'mean-all' || idx.kind === 'positive-mean';
  const sub = q.scoring.subscales.find((s) => s.id === dimKey);
  return sub?.aggregate === 'mean';
}

/**
 * Whether a dimension is a binary verdict index: its Bands are categories (e.g. screen-negative/positive)
 * rather than numeric ranges, with min===max per segment (0/1 are internal codes only).
 * The result page should label segments by category name and hide the score/max header,
 * rather than rendering a meaningless 0–0 / 1–1 range.
 */
export function isVerdictDim(q: Questionnaire, dimKey: string): boolean {
  return q.scoring.indices?.find((i) => i.id === dimKey)?.kind === 'verdict';
}

/** Score range display string (single-dimension uses total, multi-dimension uses first subscale), e.g. "0–27" or "16–80". */
export function scoreRange(q: Questionnaire): string {
  const multi = q.scoring.subscales.length > 0;
  const dimKey = multi ? (q.scoring.subscales[0]?.id ?? 'total') : 'total';
  return `${dimMin(q, dimKey)}–${dimMax(q, dimKey)}`;
}

/** Returns the Band array for a dimension (falls back to total); all band lookups should use this function for consistent fallback semantics. */
export function bandsForDim(q: Questionnaire, dimKey: string): Band[] {
  return q.interpretation[dimKey] ?? q.interpretation.total ?? [];
}

/**
 * Gets the score for a dimension from a history record: 'total' returns the total score;
 * otherwise subscale score takes priority, falling back to global index (GSI/PST/PSDI) score,
 * and defaulting to 0 if none found (ids do not collide).
 */
export function getDimScore(record: ResultRecord, dimKey: string): number {
  if (dimKey === 'total') return record.scores.totalScore ?? 0;
  return record.scores.subscaleScores[dimKey] ?? record.scores.indexScores?.[dimKey] ?? 0;
}

import type { Band, Item, Questionnaire } from '@/types/questionnaire';
import type { ScoreResult } from '@/types/result';

/** Returns the effective value for an item from answers (handles reverse); throws if missing. */
function effectiveValue(item: Item, answers: Record<string, number>): number {
  const raw = answers[item.id];
  if (raw === undefined) {
    throw new Error(`score(): missing answer for item "${item.id}" (all items required)`);
  }
  if (!item.reverse) return raw;
  const values = item.options.map((o) => o.value);
  const optMax = Math.max(...values);
  const optMin = Math.min(...values);
  return optMax + optMin - raw;
}

/**
 * Returns the Band containing the given score; undefined if none matched
 * (data validation guarantees continuous coverage, so this should not occur in practice).
 * - Integer dimension (default): closed interval [min, max].
 * - Continuous dimension (continuous=true, e.g. mean/PSDI): half-open [min, max),
 *   last segment closed, to avoid a decimal boundary (e.g. exactly 2.0) hitting two segments.
 */
function hitBand(bands: Band[], value: number, continuous = false): Band | undefined {
  if (!continuous) return bands.find((b) => value >= b.min && value <= b.max);
  const last = bands[bands.length - 1];
  return bands.find((b) =>
    b === last ? value >= b.min && value <= b.max : value >= b.min && value < b.max,
  );
}

/** Public alias for hitBand: reused by result page, history, and band-bar components. */
export function bandFor(bands: Band[], value: number, continuous = false): Band | undefined {
  return hitBand(bands, value, continuous);
}

/**
 * Scoring engine. Pure function — depends only on the supplied questionnaire and answers.
 * All items required: throws if any scored item is missing an answer (enforced by the answer page).
 */
export function score(questionnaire: Questionnaire, answers: Record<string, number>): ScoreResult {
  const byId = new Map(questionnaire.items.map((i) => [i.id, i]));

  /** Returns effective values for a set of items (handles reverse; throws if missing). */
  const valuesOf = (itemIds: string[]): number[] =>
    itemIds.map((id) => {
      const item = byId.get(id);
      if (!item) throw new Error(`score(): scoring references non-existent item "${id}"`);
      return effectiveValue(item, answers);
    });

  const sumOf = (itemIds: string[], multiplier: number): number =>
    valuesOf(itemIds).reduce((a, b) => a + b, 0) * multiplier;

  const subscaleScores: Record<string, number> = {};
  const interpretation: ScoreResult['interpretation'] = {};

  for (const sub of questionnaire.scoring.subscales) {
    const mean = sub.aggregate === 'mean';
    const values = valuesOf(sub.itemIds);
    const sum = values.reduce((a, b) => a + b, 0);
    const value = mean ? sum / values.length : sum * (sub.multiplier ?? 1);
    subscaleScores[sub.id] = value;
    const bands = questionnaire.interpretation[sub.id];
    const hit = bands ? hitBand(bands, value, mean) : undefined;
    if (hit) interpretation[sub.id] = hit;
  }

  const total = questionnaire.scoring.total;
  const totalScore = total.itemIds.length > 0 ? sumOf(total.itemIds, total.multiplier ?? 1) : 0;
  if (total.itemIds.length > 0) {
    const bands = questionnaire.interpretation.total;
    const hit = bands ? hitBand(bands, totalScore) : undefined;
    if (hit) interpretation.total = hit;
  }

  // Global indices (e.g. SCL-90 GSI/PSDI/PST): composite metrics derived from all items.
  let indexScores: Record<string, number> | undefined;
  for (const idx of questionnaire.scoring.indices ?? []) {
    const values = valuesOf(idx.itemIds);
    const thr = idx.positiveThreshold ?? Number.POSITIVE_INFINITY;
    let value: number;
    let continuous = false;
    if (idx.kind === 'mean-all') {
      value = values.reduce((a, b) => a + b, 0) / values.length;
      continuous = true;
    } else if (idx.kind === 'positive-count') {
      value = values.filter((v) => v >= thr).length;
    } else if (idx.kind === 'verdict') {
      // Cross-part AND verdict (MDQ): positive (1) if every condition "sum of group >= min" holds, else negative (0).
      value = (idx.conditions ?? []).every((c) => sumOf(c.itemIds, 1) >= c.min) ? 1 : 0;
    } else {
      // positive-mean (PSDI): mean of positive items; 0 when no items are positive.
      const positives = values.filter((v) => v >= thr);
      value = positives.length === 0 ? 0 : positives.reduce((a, b) => a + b, 0) / positives.length;
      continuous = true;
    }
    indexScores ??= {};
    indexScores[idx.id] = value;
    const bands = questionnaire.interpretation[idx.id];
    const hit = bands ? hitBand(bands, value, continuous) : undefined;
    if (hit) interpretation[idx.id] = hit;
  }

  return { subscaleScores, totalScore, interpretation, ...(indexScores && { indexScores }) };
}

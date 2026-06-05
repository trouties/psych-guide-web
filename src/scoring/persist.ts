import type { Questionnaire } from '@/types/questionnaire';
import type { ScoreResult, Scores } from '@/types/result';

export interface PersistedScore {
  scores: Scores;
  /** Stable severity identifier for the matched band per dimension, consistent with the storage/copy decoupling in result.ts. */
  interpretation: Record<string, string>;
}

/**
 * Converts the scoring engine output to a persistable form:
 * - scores retains only facts (no totalScore for scales without a total, no indexScores if absent);
 * - interpretation stores severity identifiers instead of Band objects
 *   (copy is resolved from the registry on demand; survives scale upgrades).
 * Pure function — no side effects such as timestamps or ids; those belong in useAutoSaveResult.
 */
export function toPersistedScore(q: Questionnaire, result: ScoreResult): PersistedScore {
  return {
    scores: {
      subscaleScores: result.subscaleScores,
      ...(q.scoring.total.itemIds.length > 0 && { totalScore: result.totalScore }),
      ...(result.indexScores && { indexScores: result.indexScores }),
    },
    interpretation: Object.fromEntries(
      Object.entries(result.interpretation).map(([k, band]) => [k, band.severity]),
    ),
  };
}

import type { Band } from '@/types/questionnaire';

/** Raw scores for each score dimension. subscaleScores keys are subscale ids; empty object when there are no subscales. */
export interface Scores {
  subscaleScores: Record<string, number>;
  /**
   * Total score (optional). Scales without a total (e.g. DASS-21 with three subscales only;
   * SCL-90 where total would duplicate GSI) do not save this field.
   * Optional for backwards compatibility with history records that already include it
   * (HISTORY_SCHEMA_VERSION unchanged).
   */
  totalScore?: number;
  /**
   * Global index scores (optional, keyed by index id, e.g. SCL-90 gsi/psdi/pst).
   * Optional for compatibility with scales that have no indices and with history records
   * that predate this field (HISTORY_SCHEMA_VERSION unchanged).
   */
  indexScores?: Record<string, number>;
}

/**
 * Runtime output of the score() engine: in addition to scores, carries the Band matched
 * for each score dimension so the result page can display it directly without querying the registry.
 * Exists in memory only; never persisted.
 * Keys are scoreKeys (subscale id or "total"). totalScore is always computed at runtime
 * (empty total → 0), so it is required here — "not saved" applies only at the persistence layer
 * (see the conditional write in ResultPage).
 */
export interface ScoreResult extends Scores {
  totalScore: number;
  interpretation: Record<string, Band>;
}

/**
 * A persisted assessment record. Stores only facts — answers, scores, and the stable severity
 * identifier for the matched band — without embedding scale copy (Band label/description).
 * At display time, instrumentId + instrumentVersion are used to look up the current Band copy
 * from the registry and localise it, fully decoupling the storage layer from scale copy:
 * copy edits and locale switches leave history data untouched, and each record avoids
 * duplicating the full bilingual text.
 */
export interface ResultRecord {
  id: string;
  instrumentId: string;
  /** Locks the scale version used for scoring and banding, for retrospective lookup and future migration. */
  instrumentVersion: string;
  completedAt: string; // ISO timestamp
  answers: Record<string, number>;
  scores: Scores;
  /** scoreKey (subscale id or "total") → severity of the matched band (unique per scoreKey, enforced by data validation). */
  interpretation: Record<string, string>;
}

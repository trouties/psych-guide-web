/**
 * An in-progress answer draft. Stores only numeric answers and timestamps; independent of UI locale.
 * At most one draft per instrument (primary key = instrumentId). Not included in JSON export — drafts are transient.
 */
export interface Draft {
  instrumentId: string;
  /** Instrument version at the time of answering; a mismatch with the current version invalidates the draft (items may no longer align). */
  instrumentVersion: string;
  answers: Record<string, number>;
  startedAt: string; // ISO timestamp of the first answer
  lastSavedAt: string; // ISO timestamp of the last answer; TTL is measured from this point
}

/**
 * Draft TTL: 24 hours from the last saved answer.
 * Instrument items are answered within the same reporting window (e.g. "past two weeks");
 * too long an interruption lets the reference window drift and distorts results.
 * Adjustable constant; can be refined per instrument time window in the future.
 */
export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

/** Valid only when the version matches and the TTL has not been exceeded (endpoint inclusive). now is a millisecond timestamp. */
export function isDraftValid(
  draft: Draft,
  currentVersion: string,
  now: number,
  ttlMs: number = DRAFT_TTL_MS,
): boolean {
  if (draft.instrumentVersion !== currentVersion) return false;
  const age = now - Date.parse(draft.lastSavedAt);
  return age <= ttlMs;
}

/**
 * Index of the first unanswered item; if all are answered, returns the last item's index
 * (so the user can go directly to the final item and submit).
 * 0 is a valid answer value, so presence must be checked with `in` / `undefined`, not truthiness.
 */
export function firstUnansweredIndex(
  items: ReadonlyArray<{ id: string }>,
  answers: Record<string, number>,
): number {
  const i = items.findIndex((it) => answers[it.id] === undefined);
  return i === -1 ? Math.max(0, items.length - 1) : i;
}

/** Number of answered items (0 counts as answered). */
export function answeredCount(
  items: ReadonlyArray<{ id: string }>,
  answers: Record<string, number>,
): number {
  return items.filter((it) => answers[it.id] !== undefined).length;
}

/** Estimated completion time for a scale (minutes): ~1-minute baseline + 1 minute per 6 items, minimum 2 minutes.
 *  Shared by the introduction page and pre-test guide card to avoid two separate values drifting apart. */
export function estimateMinutes(itemCount: number): number {
  return Math.max(2, Math.round(1 + itemCount / 6));
}

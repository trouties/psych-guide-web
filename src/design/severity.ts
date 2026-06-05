import { bandsForDim, dimMax, dimMin, isHigherBetter } from '@/scoring/dimensions';
import type { Band, Questionnaire } from '@/types/questionnaire';

/**
 * Band severity scale algorithm (0…5, calm → concern): derived from each band's
 * position within the dimension's band array, without relying on per-scale severity
 * naming conventions (avoids missing mapping when new scales are added).
 * - First band is always 0 (calm end)
 * - Two-band threshold scales (e.g. CES-D): the non-first band maps to mid-range 3,
 *   so "just crossed the screening threshold" is not rendered as the darkest color
 *   or trigger an urgent escalation
 * - Three or more bands: remaining bands are evenly distributed across 1..5;
 *   the last band is always 5 (concern end)
 * Hue and lightness advance together, remaining distinguishable in grayscale / with
 * color-vision deficiency; color is never the sole semantic carrier — text labels
 * always accompany it.
 */
export function sevScale(position: number, count: number): number {
  if (position <= 0 || count <= 1) return 0;
  const k = count - 1; // number of non-first bands
  if (k === 1) return 3;
  return Math.round(1 + ((position - 1) * 4) / (k - 1));
}

/** Mild mid-range fallback: used when a band / severity cannot be located within the segment list. */
const FALLBACK_SEV = 2;

/**
 * Computes the severity scale position from a band's ascending index.
 * Negative scales (default) use `sevScale` directly (higher index → more red);
 * positive scales (higher score = healthier) first flip the position (n-1-i), so that
 * high-score bands map to the calm end and low-score bands map to the concern end.
 * Band arrays are always sorted ascending by min (enforced by validate), so flipping is
 * equivalent to coloring by score magnitude rather than array order.
 */
export function sevPos(position: number, count: number, positive = false): number {
  return sevScale(positive ? count - 1 - position : position, count);
}

/** Computes severity scale index from a band's position in the dimension segment list; falls back to the mid-range when not found. */
export function sevIndexOfBand(bands: Band[], band: Band | undefined, positive = false): number {
  if (!band) return FALLBACK_SEV;
  return sevIndexOfSeverity(bands, band.severity, positive);
}

/** Locates a severity identifier (the stable persisted key from history records) in the dimension segment list and computes its scale index. */
export function sevIndexOfSeverity(
  bands: Band[],
  severity: string | undefined,
  positive = false,
): number {
  if (!severity) return FALLBACK_SEV;
  const i = bands.findIndex((b) => b.severity === severity);
  return i < 0 ? FALLBACK_SEV : sevPos(i, bands.length, positive);
}

/** sevIdx ≥ 4 is treated as requiring an escalated disclaimer tone. */
export const URGENT_THRESHOLD = 4;

/** Urgent escalation threshold for continuous position (0..1), aligned with the banded-path sevIdx ≥ URGENT_THRESHOLD (4/5 = 0.8). */
export const URGENT_POSITION = URGENT_THRESHOLD / 5;

/** Whether a continuous position (0..1) requires an escalated disclaimer tone (used for gradient / non-banded scales; out-of-range values are clamped first). */
export function isUrgentPosition(position: number): boolean {
  return Math.min(1, Math.max(0, position)) >= URGENT_POSITION;
}

/** Three color-role variants for a severity token, corresponding to --sev-{i} / --sev-{i}-soft / --sev-{i}-on in tokens.css. */
export interface SevColorRoles {
  solid: string;
  soft: string;
  on: string;
}

/**
 * Maps a continuous position (0..1, calm → concern) to an interpolated sev color
 * (CSS color-mix expression). Used by the GradientScale marker and meaning panel:
 * when a position falls between two adjacent severity levels, the two colors are
 * blended proportionally so the marker color varies continuously with position
 * (theme switching is handled automatically by var()). Out-of-range positions are
 * clamped to [0, 1]. The track gradient itself is a static style defined in
 * .gs-track in new-modules.css (consistent with the 0..5 → 0%..100% mapping here).
 */
export function sevMixVars(position: number): SevColorRoles {
  const p = Math.min(1, Math.max(0, position));
  const s = p * 5;
  const lo = Math.min(5, Math.floor(s));
  const hi = Math.min(5, lo + 1);
  const pct = Math.round((s - lo) * 100);
  const mix = (suffix: string) =>
    pct === 0
      ? `var(--sev-${lo}${suffix})`
      : `color-mix(in srgb, var(--sev-${hi}${suffix}) ${pct}%, var(--sev-${lo}${suffix}))`;
  return { solid: mix(''), soft: mix('-soft'), on: mix('-on') };
}

/**
 * Whether this dimension uses the "continuous gradient" coloring paradigm on the result
 * page — exactly consistent with ResultPage's `DimScale`:
 * has norms → NormGradientScale; single or no band (bands ≤ 1) → GradientScale;
 * both interpolate color by continuous position along the score range.
 * Multi-band (bands > 1) → BandScale uses discrete band colors.
 * History chips / trend chart / factor profile follow this rule to stay color-identical
 * to the result page, preventing the same score from showing different colors in two places.
 */
export function dimUsesGradient(q: Questionnaire, dimKey: string): boolean {
  if (q.norms?.[dimKey]) return true;
  return bandsForDim(q, dimKey).length <= 1;
}

/**
 * Normalized position (0…1) of a score within the dimension's range ([dimMin, dimMax]);
 * out-of-range values are clamped. Uses the same formula as the `position` passed to
 * GradientScale / NormGradientScale on the result page ((score − min) / span):
 * semantics are always "further right = more concern"; direction for reverse-scored
 * scales is expressed by the data (band cutpoints and norms), not flipped here —
 * so continuous coloring on the history side aligns exactly with the result page.
 */
export function dimPosition(q: Questionnaire, dimKey: string, score: number): number {
  const min = dimMin(q, dimKey);
  const span = dimMax(q, dimKey) - min || 1;
  return Math.min(1, Math.max(0, (score - min) / span));
}

/** Discrete severity index (0…5) → three-role CSS variables; same shape as sevMixVars, shared by chips / data points / meaning panel. */
export function sevRoles(idx: number): SevColorRoles {
  return { solid: `var(--sev-${idx})`, soft: `var(--sev-${idx}-soft)`, on: `var(--sev-${idx}-on)` };
}

/**
 * Three-role "result color" for a given dimension score, exactly matching colors rendered
 * by ResultPage's DimScale:
 * - Continuous paradigm (has norms / single band) → interpolated via dimPosition (sevMixVars),
 *   same as GradientScale;
 * - Banded paradigm (multiple bands) → discrete severity index for the matched band,
 *   same as BandScale (includes isHigherBetter flip for positive scales).
 * `severity` is the stable persisted band identifier from history records
 * (used for lookup in the banded paradigm; ignored in the continuous paradigm).
 */
export function dimColorRoles(
  q: Questionnaire,
  dimKey: string,
  score: number,
  severity?: string,
): SevColorRoles {
  if (dimUsesGradient(q, dimKey)) return sevMixVars(dimPosition(q, dimKey, score));
  return sevRoles(sevIndexOfSeverity(bandsForDim(q, dimKey), severity, isHigherBetter(q)));
}

/** Display score formatting: continuous dimensions keep up to 2 decimal places (trailing zeros removed); integer dimensions returned as-is. */
export function formatScore(value: number, continuous: boolean): string {
  if (!continuous) return String(value);
  return Number(value.toFixed(2)).toString();
}

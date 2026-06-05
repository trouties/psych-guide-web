/**
 * Pure layout computation for the left-side "meaning" gutter of TrendChart:
 * SVG text cannot wrap automatically, and actual rendered widths are unavailable
 * before rendering, so we use width estimation + line-wrapping + dynamic padL
 * to ensure long labels like "Clinically Significant …" are not clipped by the
 * left edge of the canvas.
 */

import { dimColorRoles, dimUsesGradient, sevPos } from '@/design/severity';
import { localize } from '@/i18n/localize';
import {
  bandsForDim,
  dimMax,
  getDimScore,
  isContinuousDim,
  isHigherBetter,
} from '@/scoring/dimensions';
import type { LocaleCode } from '@/types/i18n';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

/** Gutter label font size (must match .trend2 .zlabel font-size in new-modules.css). */
export const TREND_LABEL_FONT = 11;

/** x-axis date tick font size (must match .trend2 .xtick font-size in new-modules.css). */
export const TREND_XTICK_FONT = 11;

/** x-axis date label rotation angle (degrees): activated when adjacent points are too dense for horizontal labels. */
export const TREND_XTICK_ANGLE = 45;

/** Distance from the right edge of a label to the y-axis (accommodates tick marks + gap). */
export const TREND_TEXT_GAP = 12;

/** Minimum breathing room to the left of a label. */
const LEFT_PAD = 6;

/** Maximum gutter-to-chart-width ratio (prevents very long labels from squeezing out the plot area). */
const MAX_GUTTER_RATIO = 0.42;

/** Minimum gutter width (preserves quiet whitespace even with short labels). */
const MIN_PAD_L = 56;

/** CJK unified ideographs + CJK punctuation + compatibility ideographs + fullwidth forms: rendered at full width. */
const CJK_RANGE = '\\u2E80-\\u9FFF\\u3000-\\u303F\\uF900-\\uFAFF\\uFF00-\\uFFEF';
const CJK_CHAR = new RegExp(`[${CJK_RANGE}]`);
/** Tokenizer: CJK character-by-character, Latin by word, whitespace as its own token — concatenating tokens reconstructs the original string. */
const TOKEN = new RegExp(`[${CJK_RANGE}]|[^\\s${CJK_RANGE}]+|\\s`, 'gu');

/** Estimates SVG text width (px): CJK full-width ≈ fontSize, Latin/digits ≈ 0.55 × fontSize. */
export function estimateTextWidth(text: string, fontSize: number): number {
  let w = 0;
  for (const ch of text) {
    w += CJK_CHAR.test(ch) ? fontSize : fontSize * 0.55;
  }
  return w;
}

/**
 * Wraps an over-wide label into at most maxLines lines (CJK character-by-character,
 * Latin word-by-word), never truncating: overflow content is merged into the last
 * line (a slightly over-wide last line is preferable to losing text).
 */
export function wrapLabel(
  text: string,
  maxWidth: number,
  fontSize: number,
  maxLines = 2,
): string[] {
  if (estimateTextWidth(text, fontSize) <= maxWidth) return [text];
  const tokens = text.match(TOKEN) ?? [text];
  const lines: string[] = [];
  let cur = '';
  for (const tok of tokens) {
    const cand = cur + tok;
    if (
      cur.trim() &&
      estimateTextWidth(cand.trim(), fontSize) > maxWidth &&
      lines.length < maxLines - 1
    ) {
      lines.push(cur.trim());
      cur = tok.trim();
    } else {
      cur = cand;
    }
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}

export interface TrendGutter {
  /** Left gutter width (equals the trend chart's padL). */
  padL: number;
  /** Wrapped lines corresponding one-to-one with the input labels. */
  lines: string[][];
}

/**
 * Meaningful change between adjacent assessments (MID, Minimal Important Difference):
 * given a time-ascending score sequence, returns the signed delta for each adjacent
 * interval; intervals where |Δ| < mid are null (normal fluctuation, not annotated).
 * Return array length = values.length - 1.
 */
export function midDeltas(values: number[], mid: number): (number | null)[] {
  return values.slice(1).map((v, i) => {
    const delta = v - (values[i] ?? 0);
    return Math.abs(delta) >= mid ? delta : null;
  });
}

/**
 * Computes gutter width and per-label wrapping: the gutter is sized to just fit
 * the longest (post-wrap) label, capped at 42% of chart width, floored at MIN_PAD_L.
 */
export function trendGutter(
  labels: string[],
  chartWidth: number,
  fontSize: number = TREND_LABEL_FONT,
): TrendGutter {
  const maxTextW = MAX_GUTTER_RATIO * chartWidth - TREND_TEXT_GAP - LEFT_PAD;
  const lines = labels.map((label) => wrapLabel(label, maxTextW, fontSize));
  const widest = Math.max(0, ...lines.flat().map((line) => estimateTextWidth(line, fontSize)));
  const padL = Math.max(MIN_PAD_L, Math.min(widest, maxTextW) + TREND_TEXT_GAP + LEFT_PAD);
  return { padL, lines };
}

// ─── computeTrend ────────────────────────────────────────────────────────────

/** Coordinates and color for a single data point in the trend chart. */
export interface TrendPoint {
  id: string;
  x: number;
  y: number;
  v: number;
  color: string;
  iso: string;
}

/** Full layout data returned by computeTrend; TrendChart uses this directly to render the SVG. */
export interface TrendLayout {
  W: number;
  H: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  plotW: number;
  plotH: number;
  /** y-coordinate of the calm end of the gradient background (positive scale = top, negative scale = bottom). */
  calmY: number;
  /** y-coordinate of the concern end of the gradient background (positive scale = bottom, negative scale = top). */
  concernY: number;
  /** Pre-computed y-coordinates and severity indices for each band, shared by background blocks and label rendering (avoids repeated yOf calls). */
  bands: { severity: string; y1: number; y2: number; sevIdx: number }[];
  /** Wrapped meaning labels corresponding one-to-one with bands (from trendGutter). */
  lines: string[][];
  /** Whether the background uses a continuous gradient (true when bands.length <= 1, otherwise discrete band blocks). */
  useGradient: boolean;
  /**
   * Whether scores are continuous (decimal) values (= isContinuousDim):
   * passed to formatScore(p.v, continuous) to control decimal display.
   */
  continuous: boolean;
  /**
   * Whether data point coloring uses continuous interpolation (= dimUsesGradient):
   * controls whether dot fill uses the fill attribute vs the style attribute
   * (consistent with ResultPage DimScale).
   */
  continuousColor: boolean;
  pts: TrendPoint[];
  path: string;
  /** Whether x-axis date labels should be rotated (true when adjacent points are dense enough to overlap horizontally); false when no overlap. */
  rotateXLabels: boolean;
  /** Signed delta for adjacent assessment intervals where |Δ| ≥ mid (others are null); empty array when no MID is defined or only one record exists. */
  deltas: (number | null)[];
  /** MID value declared by the scale (used for footnote copy); undefined when not declared. */
  mid: number | undefined;
}

/**
 * All pure geometry for the trend chart: given a container width and locale, computes
 * coordinates, colors, band backgrounds, and MID deltas.
 * Contains no React or DOM — SVG rendering remains the responsibility of TrendChart.
 *
 * Behavior is fully equivalent to the original TrendChart computation block (lines 62-119):
 * - W/H/padR/padT/padB match the original;
 * - padL/lines come from trendGutter, matching the original;
 * - yOf/xOf/pts/path/mid/deltas match the original logic;
 * - bands.y1 = yOf(b.max), bands.y2 = yOf(b.min), bands.sevIdx = sevPos(i, n, positive).
 */
export function computeTrend(
  records: ResultRecord[],
  questionnaire: Questionnaire,
  dimKey: string,
  width: number,
  locale: LocaleCode,
): TrendLayout {
  const W = Math.max(320, Math.round(width));
  const padR = 14;
  const padT = 22;

  const bandsRaw = bandsForDim(questionnaire, dimKey);
  const positive = isHigherBetter(questionnaire);
  // Background mode: dimensions with no meaningful band segmentation (single or missing band) use a continuous gradient background
  const useGradient = bandsRaw.length <= 1;
  // Data point coloring mode: consistent with ResultPage DimScale — dimensions with norms or a single band use continuous position interpolation; multi-band dimensions use discrete band colors
  const continuousColor = dimUsesGradient(questionnaire, dimKey);

  const { padL, lines } = trendGutter(
    bandsRaw.map((b) => localize(b.label, locale)),
    W,
  );
  const plotW = W - padL - padR;

  const n = records.length;
  // Horizontal inset for first/last data points from the plot area edges: keeps the first
  // point clear of the y-axis (dot radius 5.5), and the last point clear of the right edge
  // (half-width of a centered MM-DD xtick label ≈ 16). Background bands / axes still span
  // x=padL to x=padL+plotW; only the data point sequence is inset.
  const INNER_X_PAD = 18;
  const innerW = Math.max(0, plotW - 2 * INNER_X_PAD);
  const xOf = (i: number) =>
    n <= 1 ? padL + plotW / 2 : padL + INNER_X_PAD + (i / (n - 1)) * innerW;

  // x-axis date label overlap prevention: rotate when adjacent point spacing < label width + margin,
  // otherwise keep horizontal (no rotation when there is no overlap).
  // "MM-DD" has 5 monospaced glyphs ≈ 0.6em each; centered horizontal labels need spacing ≥ full width to avoid collision.
  const X_LABEL_W = TREND_XTICK_FONT * 0.6 * 5;
  const spacing = n > 1 ? innerW / (n - 1) : innerW;
  const rotateXLabels = n > 1 && spacing < X_LABEL_W + 6;

  // Height grows gently with width: 216px for narrow screens, up to 300px for wide screens,
  // maintaining a gentle aspect ratio. When labels are rotated, the canvas is extended downward
  // (padB increases accordingly) so that plotH stays the same as in the horizontal case —
  // only the bottom area for the rotated labels' vertical projection is added.
  const padB = rotateXLabels ? 44 : 34;
  const baseH = Math.round(Math.min(300, Math.max(216, W * 0.28)));
  const H = baseH + (padB - 34);
  const plotH = H - padT - padB;

  // Whether scores are continuous (decimal), used to control decimal places in formatScore
  const continuous = isContinuousDim(questionnaire, dimKey);
  const max = dimMax(questionnaire, dimKey) || 1;
  const yOf = (v: number) => padT + (1 - v / max) * plotH;

  // Gradient background anchors (userSpaceOnUse):
  // negative scales have calm end at bottom (score 0); positive scales have calm end at top (highest score)
  const calmY = positive ? padT : padT + plotH;
  const concernY = positive ? padT + plotH : padT;

  const pts: TrendPoint[] = records.map((r, i) => {
    const v = getDimScore(r, dimKey);
    return {
      id: r.id,
      x: xOf(i),
      y: yOf(v),
      v,
      // "Result color": exactly matches result page / history chip (continuous dimensions interpolate, banded dimensions use discrete colors)
      color: dimColorRoles(questionnaire, dimKey, v, r.interpretation[dimKey]).solid,
      iso: r.completedAt,
    };
  });

  const path = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  // Pre-compute y-coordinates and severity index for each band (y1 = yOf(b.max), y2 = yOf(b.min))
  const bands = bandsRaw.map((b, i) => ({
    severity: b.severity,
    y1: yOf(b.max),
    y2: yOf(b.min),
    sevIdx: sevPos(i, bandsRaw.length, positive),
  }));

  // MID annotation: when the scale declares a minimum important difference, adjacent intervals
  // with |Δ| ≥ mid are annotated; others are null
  const mid = questionnaire.norms?.[dimKey]?.mid;
  const deltas =
    mid !== undefined && n > 1
      ? midDeltas(
          pts.map((p) => p.v),
          mid,
        )
      : [];

  return {
    W,
    H,
    padL,
    padR,
    padT,
    padB,
    plotW,
    plotH,
    calmY,
    concernY,
    bands,
    lines,
    useGradient,
    continuous,
    continuousColor,
    pts,
    path,
    rotateXLabels,
    deltas,
    mid,
  };
}

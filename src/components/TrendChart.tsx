import { useTranslation } from 'react-i18next';
import { formatScore } from '@/design/severity';
import { computeTrend, TREND_TEXT_GAP } from '@/design/trendLayout';
import { useElementWidth } from '@/hooks/useElementWidth';
import { useLocale } from '@/i18n/useLocale';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

function monthDay(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Line height for interpretation labels (zlabel font-size 11px + line spacing). */
const LABEL_LINE_H = 13;

/** Six severity colour stops (0…5) for the gradient background track, same intensity as .gs-track in new-modules.css (30% solid blended into soft). */
const SEV_STOPS = [0, 1, 2, 3, 4, 5] as const;
/** SVG gradient definition id (only one trend chart rendered at a time, so a fixed id is fine). */
const TREND_GRAD_ID = 'trend-grad';

/**
 * Line chart of a single questionnaire dimension's scores over time, drawn over the
 * dimension's severity colour bands. Data points show numbers only; interpretation
 * labels for each band are placed in the left y-axis gutter (aligned to the
 * corresponding band, coloured by severity) — calmer than per-point labels.
 * records must be for the same questionnaire, sorted oldest → newest.
 *
 * MID (minimal important difference): when the questionnaire declares
 * norms[dimKey].mid, segment midpoints where |Δ| ≥ mid are annotated with a
 * signed delta (↓ improvement / ↑ worsening); fluctuations below MID are not
 * annotated; a note line is appended below the chart.
 *
 * viewBox width = actual container width (useElementWidth), 1 SVG unit = 1 CSS px:
 * font and stroke sizes do not scale with the container; left gutter width is
 * computed dynamically from the longest label (trendGutter) so long labels
 * wrap rather than being clipped by the canvas edge.
 */
export default function TrendChart({
  records,
  questionnaire,
  dimKey,
}: {
  records: ResultRecord[];
  questionnaire: Questionnaire;
  dimKey: string;
}) {
  const locale = useLocale();
  const { t } = useTranslation();
  const { ref, width } = useElementWidth<HTMLDivElement>();

  // Container width unknown on first render — show placeholder to avoid a mis-proportioned flash
  if (width <= 0) {
    return <div ref={ref} className="trend-box" />;
  }

  const layout = computeTrend(records, questionnaire, dimKey, width, locale);
  const {
    W,
    H,
    padL,
    padT,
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
  } = layout;
  const n = records.length;
  // Rotated: labels are right-anchored directly below each tick, angled at -45° toward the lower-left
  // (read from lower-left to upper-right, aligned with the tick).
  // Not rotated: centred at the bottom of the canvas.
  const axisY = padT + plotH;

  return (
    <div ref={ref} className="trend-box">
      <svg
        className="trend trend2 fade-soft"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="trend"
      >
        {useGradient ? (
          <>
            <defs>
              <linearGradient
                id={TREND_GRAD_ID}
                gradientUnits="userSpaceOnUse"
                x1={padL}
                y1={calmY}
                x2={padL}
                y2={concernY}
              >
                {SEV_STOPS.map((i) => (
                  <stop
                    key={i}
                    offset={`${i * 20}%`}
                    style={{
                      stopColor: `color-mix(in srgb, var(--sev-${i}) 30%, var(--sev-${i}-soft))`,
                    }}
                  />
                ))}
              </linearGradient>
            </defs>
            <rect x={padL} y={padT} width={plotW} height={plotH} fill={`url(#${TREND_GRAD_ID})`} />
            {(lines[0] ?? []).length > 0
              ? (() => {
                  // Single-band dimension has no band semantics: centre the (neutral) label in the gutter, no severity colour.
                  const labelLines = lines[0] ?? [];
                  const cy = padT + plotH / 2;
                  const firstY = cy - ((labelLines.length - 1) * LABEL_LINE_H) / 2 + 3.5;
                  return labelLines.map((line, li) => (
                    <text
                      key={line}
                      x={padL - TREND_TEXT_GAP}
                      y={firstY + li * LABEL_LINE_H}
                      className="zlabel"
                      textAnchor="end"
                      fill="var(--fg-3)"
                    >
                      {line}
                    </text>
                  ));
                })()
              : null}
          </>
        ) : (
          <>
            {bands.map((b) => {
              const { y1, y2, sevIdx } = b;
              return (
                <rect
                  key={b.severity}
                  x={padL}
                  y={y1}
                  width={plotW}
                  height={Math.max(0, y2 - y1)}
                  fill={`var(--sev-${sevIdx}-soft)`}
                />
              );
            })}
            {bands.map((b, i) => {
              const { y1, y2, sevIdx } = b;
              if (y2 - y1 < 14) return null;
              const labelLines = lines[i] ?? [];
              const cy = (y1 + y2) / 2;
              const firstY = cy - ((labelLines.length - 1) * LABEL_LINE_H) / 2 + 3.5;
              return (
                <g key={`z-${b.severity}`}>
                  <line x1={padL - 6} y1={y1} x2={padL} y2={y1} className="zgrid" />
                  {labelLines.map((line, li) => (
                    <text
                      key={line}
                      x={padL - TREND_TEXT_GAP}
                      y={firstY + li * LABEL_LINE_H}
                      className="zlabel"
                      textAnchor="end"
                      fill={`var(--sev-${sevIdx}-on)`}
                    >
                      {line}
                    </text>
                  ))}
                </g>
              );
            })}
          </>
        )}
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} className="axis" />
        <line x1={padL} y1={padT + plotH} x2={W - layout.padR} y2={padT + plotH} className="axis" />
        {n > 1 ? <path d={path} className="trend-line" fill="none" /> : null}
        {deltas.map((delta, i) => {
          const a = pts[i];
          const b = pts[i + 1];
          if (delta === null || !a || !b) return null;
          const improved = delta < 0;
          const midX = (a.x + b.x) / 2;
          const midY = (a.y + b.y) / 2;
          const color = improved ? 'var(--positive)' : 'var(--caution)';
          const meaning = t(improved ? 'trend.improved' : 'trend.worsened');
          return (
            <g key={`mid-${a.id}`}>
              {/* Structural label (shown by CSS when data-cues="on"): textual meaning of the delta,
                  so improvement/worsening is not distinguished by colour + arrow alone */}
              <text
                x={midX}
                y={midY - 23}
                className="trend-mid-label"
                textAnchor="middle"
                fill={color}
              >
                {meaning}
              </text>
              <text x={midX} y={midY - 9} className="trend-mid" textAnchor="middle" fill={color}>
                <title>{meaning}</title>
                {improved ? `↓${Math.abs(delta)}` : `↑${delta}`}
              </text>
            </g>
          );
        })}
        {pts.map((p) => (
          <g key={p.id}>
            <circle
              cx={p.x}
              cy={p.y}
              r="5.5"
              fill={continuousColor ? undefined : p.color}
              style={continuousColor ? { fill: p.color } : undefined}
              stroke="var(--bg-2)"
              strokeWidth="2.5"
            />
            <text x={p.x} y={p.y - 11} className="ptlabel" textAnchor="middle">
              {formatScore(p.v, continuous)}
            </text>
            {rotateXLabels ? (
              <text
                x={p.x}
                y={axisY + 14}
                transform={`rotate(-45 ${p.x} ${axisY + 14})`}
                className="xtick"
                textAnchor="end"
              >
                {monthDay(p.iso)}
              </text>
            ) : (
              <text x={p.x} y={H - 9} className="xtick" textAnchor="middle">
                {monthDay(p.iso)}
              </text>
            )}
          </g>
        ))}
      </svg>
      {mid !== undefined && n > 1 ? (
        <p className="trend-mid-note">{t('trend.midNote', { mid })}</p>
      ) : null}
    </div>
  );
}

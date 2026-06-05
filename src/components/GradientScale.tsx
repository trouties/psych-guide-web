import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { sevMixVars } from '@/design/severity';

/** Maps interpolated colors to the same --seg-* local variable contract as BandScale (soft/solid/on). */
function mixVars(position: number): CSSProperties {
  const colors = sevMixVars(position);
  return {
    '--seg-soft': colors.soft,
    '--seg-solid': colors.solid,
    '--seg-on': colors.on,
  } as CSSProperties;
}

/** Norm reference band: a typical range for a reference population, positions all expressed as 0..1 (same scale as position). */
export interface RefBand {
  /** Population name (already localized). */
  label: string;
  /** Range start position (e.g. the 25th percentile). */
  from: number;
  /** Range end position (e.g. the 75th percentile). */
  to: number;
  /** Median tick position. */
  mid: number;
}

/**
 * Gradient scale: result color bar for scales whose result falls on a continuous axis
 * (percentile, T-score, etc.) rather than discrete bands. The track shares the same size
 * and border-radius as BandScale but uses a single continuous gradient (calm left → concern right);
 * the thumb carries the interpolated solid color for its position; the rest is the track background.
 *
 * Pure display component — does not depend on Questionnaire / Band types:
 * - `position` (0..1) controls only the thumb position and color, decoupled from `score` —
 *   percentile scales pass `percentile / 100`; T-score scales pass their own normalized value.
 *   Semantic direction is always "further right = more concern"; callers must reverse for inversely-scored scales.
 * - All copy (anchors / label / description) is passed in and localized by the caller.
 * - The disclaimer urgency upgrade (Disclaimer `urgent`) is also the caller's responsibility:
 *   use `isUrgentPosition(position)` (src/design/severity.ts), aligned with the band-path threshold.
 * - `refBands` (optional): norm reference bands rendered below the track, aligned to the same width;
 *   neutral color (--fg-3 family) — context only, does not compete with severity colors.
 */
export default function GradientScale({
  dimName,
  score,
  max,
  position,
  lowLabel,
  highLabel,
  label,
  description,
  refBands,
  refCaption,
}: {
  /** Dimension name (title row, consistent with BandScale; omitted = no title row rendered). */
  dimName?: string | undefined;
  /** Display score (raw; may be a pre-formatted string, e.g. 2 decimal places for continuous dimensions). */
  score: number | string;
  /** Achievable maximum score; when omitted the title row shows only the score (e.g. T-scores have no natural upper bound to show). */
  max?: number | string | undefined;
  /** Thumb position, 0 (calm) .. 1 (concern); out-of-range values are clamped automatically. */
  position: number;
  /** Left anchor label on the track (e.g. "Low" / "0%"). */
  lowLabel: string;
  /** Right anchor label on the track (e.g. "High" / "100%"). */
  highLabel: string;
  /** Meaning label (e.g. "78th percentile"), rendered as a colored pill in the meaning panel. */
  label?: string | undefined;
  /** Meaning description body text. */
  description?: string | undefined;
  /** Norm reference bands (optional), rendered in declaration order. */
  refBands?: RefBand[] | undefined;
  /** Caption for the reference bands (e.g. "25–75th percentile range per population; tick = median"). */
  refCaption?: string | undefined;
}) {
  const { t } = useTranslation();
  const pos = Math.min(1, Math.max(0, position));
  const vars = mixVars(pos);
  const pct = (v: number) => `${(Math.min(1, Math.max(0, v)) * 100).toFixed(2)}%`;

  return (
    <div className="bs">
      {dimName ? (
        <div className="bs-title">
          <span className="bs-dim">{dimName}</span>
          <span className="bs-now">
            {t('band.score')} <b>{score}</b>
            {max !== undefined ? ` / ${max}` : null}
          </span>
        </div>
      ) : null}
      <div
        className="gs-track"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos * 100)}
        aria-valuetext={label}
        aria-label={dimName}
      >
        {/* Position is passed as --gs-pos (0..1); left-offset clamping is done in CSS (see .gs-thumb):
            at extreme scores (pos=0/1) the 4px bar center is clamped to [2px, 100%-2px],
            keeping it fully inside the track without overflowing the uncropped track / paper border-radius. */}
        <span className="gs-thumb" style={{ ...vars, '--gs-pos': pos } as CSSProperties} />
      </div>
      <div className="gs-ends">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
      {refBands && refBands.length > 0 ? (
        <div className="gs-refs">
          {refBands.map((band) => {
            // Caption defaults to centered on the median tick; but when the median is near either edge,
            // centering causes nowrap text to overflow an unconstrained container (hitting the paper edge /
            // overlapping adjacent groups), so near the left edge we left-anchor and near the right we right-anchor.
            const capTransform =
              band.mid <= 0.12
                ? 'none'
                : band.mid >= 0.88
                  ? 'translateX(-100%)'
                  : 'translateX(-50%)';
            return (
              <div key={band.label} className="gs-ref">
                <span className="gs-ref-rail">
                  <span
                    className="gs-ref-band"
                    style={{ left: pct(band.from), width: pct(band.to - band.from) }}
                  />
                  <span className="gs-ref-mid" style={{ left: pct(band.mid) }} />
                </span>
                <span
                  className="gs-ref-cap"
                  style={{ left: pct(band.mid), transform: capTransform }}
                >
                  <span className="gs-ref-name">{band.label}</span>
                </span>
              </div>
            );
          })}
          {refCaption ? <p className="gs-ref-note">{refCaption}</p> : null}
        </div>
      ) : null}
      {label || description ? (
        <div className="bs-desc" style={vars}>
          {label ? (
            <div className="bs-desc-head">
              <span className="bs-desc-lab">
                <span className="dot" />
                {label}
              </span>
            </div>
          ) : null}
          {description ? <p>{description}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

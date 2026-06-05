import type { CSSProperties } from 'react';
import { dimColorRoles, formatScore, type SevColorRoles } from '@/design/severity';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';
import { isContinuousDim } from '@/scoring/dimensions';
import { bandFor } from '@/scoring/score';
import type { Questionnaire } from '@/types/questionnaire';

/** Maps the three colour roles to --seg-* inline custom properties (soft=background, solid=dot, on=text), matching the HistoryRow chip shape. */
function chipVars(colors: SevColorRoles): CSSProperties {
  return {
    '--seg-soft': colors.soft,
    '--seg-solid': colors.solid,
    '--seg-on': colors.on,
  } as CSSProperties;
}

/** One dimension in the summary overview, corresponding 1-to-1 with a result-page panel (key / name / score). */
export interface SummaryDim {
  key: string;
  name: string;
  score: number;
}

/**
 * Compact overview of multi-dimension questionnaire results: one severity chip per
 * dimension (colour dot + dimension name + band label + score), colour-matched 1-to-1
 * with the BandScale panels below (reuses `dimColorRoles`, same source as history chips).
 * Enables quick scanning and cross-dimension comparison by surfacing "overview first,
 * detail below". Only used for multi-dimension questionnaires; a single panel is
 * sufficient for single-dimension ones.
 */
export default function ResultSummary({ q, dims }: { q: Questionnaire; dims: SummaryDim[] }) {
  const locale = useLocale();
  return (
    <div className="result-summary">
      {dims.map((d) => {
        const bands = q.interpretation[d.key] ?? q.interpretation.total ?? [];
        const continuous = isContinuousDim(q, d.key);
        const band = bandFor(bands, d.score, continuous);
        const colors = dimColorRoles(q, d.key, d.score, band?.severity);
        return (
          <span key={d.key} className="h-chip" style={chipVars(colors)}>
            <span className="dot" />
            <span className="h-dimname">{d.name}</span>
            {band ? localize(band.label, locale) : null}
            <span className="h-score">{formatScore(d.score, continuous)}</span>
          </span>
        );
      })}
    </div>
  );
}

import { dimColorRoles, type SevColorRoles, sevIndexOfSeverity } from '@/design/severity';
import { localize } from '@/i18n/localize';
import {
  bandsForDim,
  dimMax,
  getDimScore,
  isContinuousDim,
  isHigherBetter,
} from '@/scoring/dimensions';
import { bandFor } from '@/scoring/score';
import type { LocaleCode } from '@/types/i18n';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

/** The "meaning" view of a score dimension in a history record (shared by the history row and trend chart). */
export interface HistoryDim {
  /** 'total' or a subscale id. */
  key: string;
  /** Dimension name: subscale name for multi-dim scales, empty string for single-dim. */
  name: string;
  score: number;
  max: number;
  /** Whether this is a continuous (decimal) dimension (e.g. mean factor): display with decimal places. */
  continuous: boolean;
  /** severity → 0…5 band index (for aggregate judgements like "N factors elevated"; coloring always uses colors). */
  sevIdx: number;
  /** "Result color" triple: same color derivation as the result page (interpolated for continuous dims / discrete for banded dims), for direct consumption by chips. */
  colors: SevColorRoles;
  /** Severity label (localized, taken from the current Band in the registry). */
  label: string;
}

function dimKeysOf(q: Questionnaire): string[] {
  return q.scoring.subscales.length > 0 ? q.scoring.subscales.map((s) => s.id) : ['total'];
}

/**
 * Resolves a history record into per-dimension meaning data: score + severity band index + localized label.
 * The severity band index comes from record.interpretation (the persisted stable identifier);
 * the band display text is re-fetched from the current Band in the registry and then localized —
 * consistent with the "storage / display text decoupling" described in result.ts.
 */
export function resolveHistoryDims(
  record: ResultRecord,
  q: Questionnaire,
  locale: LocaleCode,
): HistoryDim[] {
  const positive = isHigherBetter(q);
  return dimKeysOf(q).map((key) => {
    const score = getDimScore(record, key);
    const continuous = isContinuousDim(q, key);
    const bands = bandsForDim(q, key);
    const sevIdx = sevIndexOfSeverity(bands, record.interpretation[key], positive);
    const colors = dimColorRoles(q, key, score, record.interpretation[key]);
    const band = bandFor(bands, score, continuous);
    const sub = q.scoring.subscales.find((s) => s.id === key);
    return {
      key,
      name: sub ? localize(sub.name, locale) : '',
      score,
      max: dimMax(q, key),
      continuous,
      sevIdx,
      colors,
      label: band ? localize(band.label, locale) : '',
    };
  });
}

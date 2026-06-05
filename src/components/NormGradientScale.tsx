import { useTranslation } from 'react-i18next';
import GradientScale from '@/components/GradientScale';
import { formatScore } from '@/design/severity';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';
import { bandsForDim, dimMax, dimMin, isContinuousDim } from '@/scoring/dimensions';
import { bandFor } from '@/scoring/score';
import type { Questionnaire } from '@/types/questionnaire';

/**
 * Norm-referenced gradient scale: the primary result display for questionnaires that
 * declare norms (e.g. PSWQ). Maps the raw score linearly onto a [dimMin, dimMax]
 * gradient track, overlaying each norm group's 25–75th-percentile reference band and
 * median marker; label text comes from the matching interpretation band
 * (bands for these scales are derived from norm p25 cut-points, consistent with the
 * reference-band semantics).
 *
 * Adapter layer: questionnaire data → GradientScale (pure display).
 * Renders null when norms are absent; the caller (ResultPage) falls back to BandScale.
 */
export default function NormGradientScale({
  q,
  dimKey,
  score,
  dimName,
}: {
  q: Questionnaire;
  dimKey: string;
  score: number;
  dimName?: string | undefined;
}) {
  const locale = useLocale();
  const { t } = useTranslation();

  const spec = q.norms?.[dimKey];
  if (!spec) return null;

  const continuous = isContinuousDim(q, dimKey);
  const min = dimMin(q, dimKey);
  const max = dimMax(q, dimKey);
  const span = max - min || 1;
  const toPos = (v: number) => (v - min) / span;

  const bands = bandsForDim(q, dimKey);
  const hit = bandFor(bands, score, continuous);

  const refBands = spec.groups.map((g) => ({
    label: localize(g.label, locale),
    from: toPos(g.p25),
    to: toPos(g.p75),
    mid: toPos(g.p50),
  }));

  return (
    <GradientScale
      dimName={dimName}
      score={formatScore(score, continuous)}
      max={formatScore(max, continuous)}
      position={toPos(score)}
      lowLabel={formatScore(min, continuous)}
      highLabel={formatScore(max, continuous)}
      label={hit ? localize(hit.label, locale) : undefined}
      description={hit ? localize(hit.description, locale) : undefined}
      refBands={refBands}
      refCaption={t('norm.caption')}
    />
  );
}

import BandScale from '@/components/BandScale';
import GradientScale from '@/components/GradientScale';
import NormGradientScale from '@/components/NormGradientScale';
import { formatScore } from '@/design/severity';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';
import { dimMax, dimMin, isContinuousDim } from '@/scoring/dimensions';
import { bandFor } from '@/scoring/score';
import type { Questionnaire } from '@/types/questionnaire';

/**
 * Result visualization for a single score dimension (extracted from ResultPage, shared by the result page and report):
 * has norms → NormGradientScale; single or no band (bands ≤ 1) → GradientScale; otherwise → BandScale.
 */
export default function DimScale({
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
  if (q.norms?.[dimKey]) {
    return <NormGradientScale q={q} dimKey={dimKey} score={score} dimName={dimName} />;
  }
  const bands = q.interpretation[dimKey] ?? [];
  if (bands.length <= 1) {
    const continuous = isContinuousDim(q, dimKey);
    const min = dimMin(q, dimKey);
    const max = dimMax(q, dimKey);
    const span = max - min || 1;
    const hit = bandFor(bands, score, continuous);
    return (
      <GradientScale
        dimName={dimName}
        score={formatScore(score, continuous)}
        max={formatScore(max, continuous)}
        position={(score - min) / span}
        lowLabel={formatScore(min, continuous)}
        highLabel={formatScore(max, continuous)}
        label={hit ? localize(hit.label, locale) : undefined}
        description={hit ? localize(hit.description, locale) : undefined}
      />
    );
  }
  return <BandScale q={q} dimKey={dimKey} score={score} dimName={dimName} />;
}

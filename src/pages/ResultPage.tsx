import { ArrowLeft, ArrowRight, FileDown, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import DimScale from '@/components/DimScale';
import Disclaimer from '@/components/Disclaimer';
import Icon from '@/components/Icon';
import MdqParts from '@/components/MdqParts';
import PrivacyLine from '@/components/PrivacyLine';
import ResultSummary from '@/components/ResultSummary';
import ScaleInfo from '@/components/ScaleInfo';
import { getQuestionnaire } from '@/data/registry';
import { fmtDate } from '@/design/date';
import { sevIndexOfBand, URGENT_THRESHOLD } from '@/design/severity';
import { useAutoSaveResult } from '@/hooks/useAutoSaveResult';
import { localize } from '@/i18n/localize';
import { resolveProvenance } from '@/i18n/provenance';
import { useLocale } from '@/i18n/useLocale';
import { isHigherBetter } from '@/scoring/dimensions';
import { score } from '@/scoring/score';

export default function ResultPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const locale = useLocale();
  const { t } = useTranslation();

  const questionnaire = getQuestionnaire(id);
  const state = location.state as {
    answers?: Record<string, number>;
    saved?: boolean;
    completedAt?: string;
  } | null;
  const answers = state?.answers;
  const alreadySaved = Boolean(state?.saved);
  const historyDate = state?.completedAt;

  // useAutoSaveResult must be called before any return (hooks rules); the guard is inside.
  // Auto-save to history (local-first): saves immediately on reaching the result page, no user action needed.
  // The saved flag is written back to the history entry to prevent duplicate entries on page refresh.
  useAutoSaveResult(questionnaire, answers, alreadySaved);

  if (!questionnaire || !answers) return <Navigate to={`/q/${id}`} replace />;

  const result = score(questionnaire, answers);
  const provenance = resolveProvenance(questionnaire, locale);
  const multi = questionnaire.scoring.subscales.length > 0;

  const subDims = questionnaire.scoring.subscales.map((s) => ({
    key: s.id,
    name: localize(s.name, locale),
    value: result.subscaleScores[s.id] ?? 0,
    band: result.interpretation[s.id],
  }));

  // For multi-dimensional scales, append the total score (if present) and global index dimensions after subscales:
  // - Multi-dim scales with a total (WURS: 3 factors + total; SCL-90: 9 factors + total + indices) append it here;
  // - Multi-dim scales without a total (SCARED/DASS-21, total.itemIds empty) skip this, behavior unchanged.
  const indexSpecs = questionnaire.scoring.indices ?? [];
  const globalDims = [
    ...(questionnaire.scoring.total.itemIds.length > 0
      ? [{ key: 'total', name: t('result.total'), value: result.totalScore }]
      : []),
    ...indexSpecs.map((idx) => ({
      key: idx.id,
      name: localize(idx.name, locale),
      value: result.indexScores?.[idx.id] ?? 0,
    })),
  ];

  const totalBand = result.interpretation.total;
  const singleDimName = t(`category.${questionnaire.categories[0]}`, {
    defaultValue: localize(questionnaire.name, locale),
  });

  const positive = isHigherBetter(questionnaire);
  const urgent = multi
    ? subDims.some(
        (d) =>
          sevIndexOfBand(questionnaire.interpretation[d.key] ?? [], d.band, positive) >=
          URGENT_THRESHOLD,
      )
    : sevIndexOfBand(questionnaire.interpretation.total ?? [], totalBand, positive) >=
      URGENT_THRESHOLD;

  return (
    <section className="result-wrap fade">
      <button type="button" className="back-link" onClick={() => navigate('/')}>
        <Icon icon={ArrowLeft} size={16} />
        {t('nav.library')}
      </button>

      <div className="result-head">
        <span className="abbr-badge">{questionnaire.abbr}</span>
        <h1 className="rh-name">
          {localize(questionnaire.name, locale)} · {t('result.title')}
        </h1>
        {historyDate ? (
          <p className="rh-context mono">
            {t('history.title')} · {fmtDate(historyDate)}
          </p>
        ) : null}
      </div>

      {!multi ? (
        <div className="panel">
          <DimScale
            q={questionnaire}
            dimKey="total"
            score={result.totalScore}
            dimName={singleDimName}
          />
        </div>
      ) : (
        <>
          <ResultSummary
            q={questionnaire}
            dims={[...subDims, ...globalDims].map((d) => ({
              key: d.key,
              name: d.name,
              score: d.value,
            }))}
          />
          <div className="bs-multi">
            {subDims.map((d) => (
              <div key={d.key} className="panel">
                <DimScale q={questionnaire} dimKey={d.key} score={d.value} dimName={d.name} />
              </div>
            ))}
            {globalDims.map((d) => (
              <div key={d.key} className="panel">
                <DimScale q={questionnaire} dimKey={d.key} score={d.value} dimName={d.name} />
              </div>
            ))}
          </div>
        </>
      )}

      {questionnaire.id === 'mdq' ? <MdqParts q={questionnaire} answers={answers} /> : null}

      <Disclaimer urgent={urgent} />

      <div className="result-foot">
        {provenance ? <ScaleInfo q={questionnaire} provenance={provenance} /> : null}
        <PrivacyLine />
      </div>

      <div className="result-actions">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => navigate(`/q/${questionnaire.id}/answer`)}
        >
          <Icon icon={RotateCcw} size={17} />
          {t('result.again')}
        </button>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() =>
            navigate(`/q/${questionnaire.id}/report`, {
              state: { answers, completedAt: historyDate ?? new Date().toISOString() },
            })
          }
        >
          <Icon icon={FileDown} size={17} />
          {t('report.open')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => navigate('/history')}>
          {t('result.viewHistory')}
          <Icon icon={ArrowRight} size={17} />
        </button>
      </div>
    </section>
  );
}

import { Info } from 'lucide-react';
import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import DimScale from '@/components/DimScale';
import Icon from '@/components/Icon';
import ResultSummary from '@/components/ResultSummary';
import TrendChart from '@/components/TrendChart';
import { fmtDate, fmtDateTime } from '@/design/date';
import type { ReportModel } from '@/report/report-model';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';

/**
 * Report paper: the score area reuses result-page components (DimScale / ResultSummary) and
 * the trend section reuses TrendChart; the header, item detail, and footer are report-specific.
 * trendRecords: all history records for this instrument (sorted ascending) for TrendChart.
 *
 * All display attributes are inherited from <html>: theme (dark follows the app), colour-vision
 * palette (data-cvd), and structural cues (data-cues) — none are hard-coded on this node, so
 * the on-screen preview responds to the global theme and both accessibility toggles.
 * Exports (image / PDF) temporarily force the paper to light-theme in the export path
 * (see image-card / ReportPage print handling), ensuring the exported file is always a
 * light printable sheet, independent of the on-screen dark preview.
 */
export default function PrintReport({
  q,
  model,
  trendRecords = [],
  generatedAt = new Date().toISOString(),
  ref,
}: {
  q: Questionnaire;
  model: ReportModel;
  trendRecords?: ResultRecord[];
  /** Report generation timestamp (ISO); defaults to the moment of rendering. Displayed to the second in the footer. */
  generatedAt?: string;
  /** Ref to the report paper root node, used by "Save as image" to capture this DOM. */
  ref?: Ref<HTMLDivElement>;
}) {
  const { t } = useTranslation();
  return (
    <div className="report-paper" ref={ref}>
      <div className="report-head">
        <span className="abbr-badge">{q.abbr}</span>
        <h1 className="rh-name">{model.name}</h1>
        <div className="report-meta">
          <span>{t('report.completedAt', { date: fmtDate(model.completedAt) })}</span>
        </div>
      </div>

      {!model.multi ? (
        <div className="panel">
          {model.dims[0] && (
            <DimScale
              q={q}
              dimKey={model.dims[0].key}
              score={model.dims[0].score}
              dimName={model.dims[0].name}
            />
          )}
        </div>
      ) : (
        <>
          <ResultSummary
            q={q}
            dims={model.summary.map((s) => ({
              key: s.key,
              name: s.name,
              score: s.score,
            }))}
          />
          <div className="bs-multi">
            {model.dims.map((d) => (
              <div key={d.key} className="panel">
                <DimScale q={q} dimKey={d.key} score={d.score} dimName={d.name} />
              </div>
            ))}
          </div>
        </>
      )}

      {model.items ? (
        <section className="report-items">
          <div className="ng-eyebrow">{t('report.items')}</div>
          <div className="items">
            {model.items.map((it) => (
              <div key={it.no} className="item">
                <span className="no ds-num">{it.no}</span>
                <span className="q">{it.stem}</span>
                <span className="a">{it.optionText}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {model.trend ? (
        <section className="report-trend">
          <div className="ng-eyebrow">{t('report.trend')}</div>
          <TrendChart records={trendRecords} questionnaire={q} dimKey={model.trend.dimKey} />
        </section>
      ) : null}

      {/* Report disclaimer uses neutral "not a diagnosis" language: no escalated help-seeking tone, no in-the-moment reassurance — suitable for offline sharing. */}
      <div className="disclaimer" role="note">
        <Icon icon={Info} size={19} />
        <p>{t('report.disclaimer')}</p>
      </div>

      <div className="report-foot">
        <span className="privacy-line">{t('report.footerBrand')}</span>
        <span className="gen-time mono">{fmtDateTime(generatedAt)}</span>
      </div>
    </div>
  );
}

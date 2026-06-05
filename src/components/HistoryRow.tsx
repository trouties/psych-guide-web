import { ChevronRight, FileDown, Trash2 } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '@/components/Icon';
import { fmtDate } from '@/design/date';
import { subscalesShareAxis } from '@/design/profileLayout';
import { dimColorRoles, formatScore, type SevColorRoles, sevRoles } from '@/design/severity';
import { useLocale } from '@/i18n/useLocale';
import type { Questionnaire } from '@/types/questionnaire';
import type { ResultRecord } from '@/types/result';
import { resolveHistoryDims } from '@/view/historyDims';

/** Maps the three color roles to the chip's inline --seg-* local variables (soft = background, solid = dot, on = text). */
function chipVars(colors: SevColorRoles): CSSProperties {
  return {
    '--seg-soft': colors.soft,
    '--seg-solid': colors.solid,
    '--seg-on': colors.on,
  } as CSSProperties;
}

/**
 * A single history record row: abbreviation + date + per-dimension "meaning" chips (colored dot + dimension name + severity label + score).
 * Presents the severity meaning of the score consistently with the result page, rather than just a raw number.
 */
export default function HistoryRow({
  record,
  questionnaire,
  onDelete,
}: {
  record: ResultRecord;
  questionnaire: Questionnaire | undefined;
  onDelete: () => void;
}) {
  const locale = useLocale();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const abbr = questionnaire ? questionnaire.abbr : record.instrumentId;
  const dims = questionnaire ? resolveHistoryDims(record, questionnaire, locale) : [];
  const multi = (questionnaire?.scoring.subscales.length ?? 0) > 0;
  // Shared-axis multi-factor scales (SCL-90): 10 factor chips collapsed to "M of N factors elevated" summary + GSI overview.
  const profileMode = questionnaire ? subscalesShareAxis(questionnaire) : false;

  // Chip count drives row layout: a single chip follows the title (with chevron), wrapping left if needed;
  // multiple chips give the title its own row with chips left-aligned below (.h-main--stack).
  let chipCount = dims.length;
  let chips = (
    <>
      {dims.map((d) => (
        <span key={d.key} className="h-chip" style={chipVars(d.colors)}>
          <span className="dot" />
          {multi ? <span className="h-dimname">{d.name}</span> : null}
          {d.label}
          <span className="h-score">{formatScore(d.score, d.continuous)}</span>
        </span>
      ))}
    </>
  );
  if (profileMode && questionnaire) {
    const elevated = dims.filter((d) => d.sevIdx > 0).length;
    // Summary chip represents the "overall worst band" (not a single score) — discrete band color is sufficient.
    const maxSev = dims.reduce((m, d) => Math.max(m, d.sevIdx), 0);
    const gsi = record.scores.indexScores?.gsi;
    chipCount = gsi !== undefined ? 2 : 1;
    chips = (
      <>
        <span className="h-chip" style={chipVars(sevRoles(maxSev))}>
          <span className="dot" />
          {t('history.profile.elevatedSummary', { elevated, total: dims.length })}
        </span>
        {gsi !== undefined ? (
          <span
            className="h-chip"
            style={chipVars(dimColorRoles(questionnaire, 'gsi', gsi, record.interpretation.gsi))}
          >
            <span className="dot" />
            GSI
            <span className="h-score">{formatScore(gsi, true)}</span>
          </span>
        ) : null}
      </>
    );
  }

  const stacked = chipCount > 1;
  const mainCls = stacked ? 'h-main h-main--stack' : 'h-main';

  const inner = (
    <>
      <div className="h-left">
        <span className="ng-abbr">{abbr}</span>
        <span className="h-date">{fmtDate(record.completedAt)}</span>
        {questionnaire ? (
          <span className="h-chevron">
            <Icon icon={ChevronRight} size={14} />
          </span>
        ) : null}
      </div>
      <div className="h-dims">{chips}</div>
    </>
  );

  return (
    <div className="ng-card h-row">
      {questionnaire ? (
        <Link
          className={mainCls}
          to={`/q/${record.instrumentId}/result`}
          state={{ answers: record.answers, saved: true, completedAt: record.completedAt }}
          aria-label={t('history.viewDetail', { abbr, date: fmtDate(record.completedAt) })}
        >
          {inner}
        </Link>
      ) : (
        <div className={`${mainCls} h-main--static`}>{inner}</div>
      )}
      <button
        type="button"
        className="tl-del tl-export"
        aria-label={t('report.open')}
        title={t('report.open')}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          navigate(`/q/${record.instrumentId}/report`, {
            state: { answers: record.answers, completedAt: record.completedAt },
          });
        }}
      >
        <Icon icon={FileDown} size={16} />
      </button>
      <button
        type="button"
        className="tl-del"
        aria-label={t('history.delete')}
        title={t('history.delete')}
        onClick={onDelete}
      >
        <Icon icon={Trash2} size={16} />
      </button>
    </div>
  );
}

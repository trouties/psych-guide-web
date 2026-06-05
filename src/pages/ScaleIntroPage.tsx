import {
  ArrowLeft,
  CalendarDays,
  Check,
  CircleHelp,
  Clock,
  Hash,
  ListChecks,
  PencilLine,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import Icon from '@/components/Icon';
import PrivacyLine from '@/components/PrivacyLine';
import ScaleInfo from '@/components/ScaleInfo';
import { getQuestionnaire } from '@/data/registry';
import { estimateMinutes } from '@/design/estimate';
import { splitInstructionsByWindow } from '@/design/timeWindow';
import { answeredCount, type Draft, isDraftValid } from '@/draft/draft';
import { localize } from '@/i18n/localize';
import { resolveProvenance } from '@/i18n/provenance';
import { useLocale } from '@/i18n/useLocale';
import { scoreRange } from '@/scoring/dimensions';
import { useDraftStore } from '@/storage/StorageProvider';

/**
 * Scale intro page (pre-answer): confirms response requirements, highlights the time window,
 * then lets the user start answering.
 * Route /q/:id; "Start" navigates to /q/:id/answer.
 */
export default function ScaleIntroPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  // Source: when entered from the guide recommendation page, carries a `from` value to return there; otherwise goes back to the library.
  const from = (useLocation().state as { from?: string } | null)?.from;
  const locale = useLocale();
  const { t } = useTranslation();
  const draftStore = useDraftStore();
  const [draft, setDraft] = useState<Draft | null>(null);

  const questionnaire = getQuestionnaire(id);

  // Load the draft for this scale: if valid, populate the resume section; if invalid (expired/version mismatch), silently delete.
  // questionnaire may be null (guarded below); guard with if inside the effect. Must be declared before any early return (hooks rules).
  useEffect(() => {
    if (!questionnaire) return;
    let cancelled = false;
    void draftStore.get(questionnaire.id).then((d) => {
      if (cancelled) return;
      if (d && isDraftValid(d, questionnaire.version, Date.now())) {
        setDraft(d);
      } else if (d) {
        void draftStore.delete(questionnaire.id);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [questionnaire, draftStore]);

  if (!questionnaire) return <Navigate to="/" replace />;

  const provenance = resolveProvenance(questionnaire, locale);
  // "How to answer" body uses the scale's own authoritative instruction text; time-window wording is highlighted inline.
  const instructions = localize(questionnaire.instructions, locale);
  const instructionSegments = splitInstructionsByWindow(questionnaire, instructions);
  // Trait scales (no time window) have no wording to highlight; a separate line prompts the user to answer based on their general tendencies.
  const isTrait = questionnaire.timeWindow === 'none';
  const minutes = estimateMinutes(questionnaire.items.length);

  return (
    <section className="intro fade">
      <button type="button" className="intro-back" onClick={() => navigate(from ?? '/')}>
        <Icon icon={ArrowLeft} size={16} />
        {from ? t('guide.back') : t('nav.library')}
      </button>

      <div className="intro-head">
        <span className="ng-abbr">{questionnaire.abbr}</span>
        <h1 className="intro-name">{localize(questionnaire.name, locale)}</h1>
      </div>

      <div className="intro-cats">
        {questionnaire.categories.map((c) => (
          <span key={c} className="pill pill--cat">
            {t(`category.${c}`, { defaultValue: c })}
          </span>
        ))}
      </div>

      <p className="intro-desc">{localize(questionnaire.description, locale)}</p>

      <div className="intro-meta">
        <span className="m">
          <Icon icon={ListChecks} size={15} />
          <b>{questionnaire.items.length}</b> {t('scaleInfo.itemsUnit')}
        </span>
        <span className="m">
          <Icon icon={Hash} size={15} />
          {t('intro.scoringLabel')} <b>{scoreRange(questionnaire)}</b>
        </span>
        <span className="m">
          <Icon icon={Clock} size={15} />
          {t('intro.aboutLabel')} <b>{minutes}</b> {t('intro.minutesUnit')}
        </span>
      </div>

      <div className="howto">
        <span className="howto-ic">
          <Icon icon={CircleHelp} size={20} />
        </span>
        <div className="howto-body">
          <div className="howto-eyebrow">{t('intro.howToTitle')}</div>
          <p className="howto-text">
            {instructionSegments.map((seg) =>
              seg.isWindow ? (
                <span key={seg.text} className="howto-when">
                  {seg.text}
                </span>
              ) : (
                seg.text
              ),
            )}
          </p>
          {isTrait ? (
            <div className="howto-foot">
              <Icon icon={CalendarDays} size={14} />
              <span>
                {t('intro.windowTraitBefore')}
                <span className="howto-when">{t('intro.windowTraitHighlight')}</span>
                {t('intro.windowTraitAfter')}
              </span>
            </div>
          ) : null}
          <div className="howto-foot">
            <Icon icon={Check} size={14} />
            {t('intro.noWrongAnswer')}
          </div>
        </div>
      </div>

      {provenance ? (
        <div className="intro-srcrow">
          <ScaleInfo q={questionnaire} provenance={provenance} />
          <PrivacyLine />
        </div>
      ) : null}

      {draft ? (
        <div className="intro-actions intro-actions--stack">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => navigate(`/q/${questionnaire.id}/answer`)}
          >
            <Icon icon={Play} size={17} />
            {t('intro.resumeContinue', {
              answered: answeredCount(questionnaire.items, draft.answers),
              total: questionnaire.items.length,
            })}
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={async () => {
              await draftStore.delete(questionnaire.id);
              navigate(`/q/${questionnaire.id}/answer`);
            }}
          >
            <Icon icon={RotateCcw} size={17} />
            {t('intro.resumeRestart')}
          </button>
        </div>
      ) : (
        <div className="intro-actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => navigate(`/q/${questionnaire.id}/answer`)}
          >
            <Icon icon={PencilLine} size={17} />
            {t('intro.start')}
          </button>
        </div>
      )}
    </section>
  );
}

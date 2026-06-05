import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Icon from '@/components/Icon';
import { getQuestionnaire } from '@/data/registry';
import { useAnswerState } from '@/hooks/useAnswerState';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';

export default function AnswerPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const locale = useLocale();
  const { t } = useTranslation();
  const questionnaire = getQuestionnaire(id);
  const { index, answers, item, answeredCount, allAnswered, remaining, isLast, goTo, choose } =
    useAnswerState(questionnaire);

  if (!questionnaire) return <Navigate to="/" replace />;
  const items = questionnaire.items;
  if (!item) return <Navigate to="/" replace />;

  const submit = () => {
    if (!allAnswered) return;
    navigate(`/q/${questionnaire.id}/result`, { state: { answers } });
  };

  const stemId = `stem-${item.id}`;

  return (
    <section className="answer-wrap">
      <button
        type="button"
        className="back-link"
        onClick={() => navigate(`/q/${questionnaire.id}`)}
      >
        <Icon icon={ArrowLeft} size={16} />
        {t('nav.library')}
      </button>

      <div className="answer-head">
        <div className="ah-top">
          <span className="abbr-badge">{questionnaire.abbr}</span>
          <h1 className="ah-name">{localize(questionnaire.name, locale)}</h1>
        </div>
        <p className="ah-instr">{localize(questionnaire.instructions, locale)}</p>
      </div>

      <div className="progress" aria-live="polite">
        <div className="prog-top">
          <span>{t('answer.answered', { count: answeredCount, total: items.length })}</span>
          <span className="prog-q mono">
            {index + 1} / {items.length}
          </span>
        </div>
        <div className="track">
          <div className="fill" style={{ width: `${(answeredCount / items.length) * 100}%` }} />
        </div>
        <div className="dots">
          {items.map((it, i) => (
            <button
              key={it.id}
              type="button"
              aria-label={`${i + 1}`}
              aria-current={i === index ? 'step' : undefined}
              className={`pd${answers[it.id] !== undefined ? ' done' : ''}${i === index ? ' cur' : ''}`}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      </div>

      <div key={item.id} className="qcard fade">
        <div className="qnum mono">
          {index + 1} / {items.length}
        </div>
        <div className="qstem" id={stemId}>
          {localize(item.text, locale)}
        </div>
        <div className="options" role="radiogroup" aria-labelledby={stemId}>
          {item.options.map((opt) => {
            const selected = answers[item.id] === opt.value;
            // Numeric scale item (any option lacks a text anchor, e.g. R-GPTS): always show the
            // numeric value first; append " · anchor" only when an anchor label exists.
            // Never fabricate text for anchor-less values — preserve the authoritative presentation.
            const numericScale = item.options.some((o) => !o.label);
            const anchor = opt.label ? localize(opt.label, locale) : '';
            const text = numericScale ? `${opt.value}${anchor ? ` · ${anchor}` : ''}` : anchor;
            return (
              <label key={opt.value} className={selected ? 'opt sel' : 'opt'}>
                <input
                  type="radio"
                  className="sr-only"
                  name={item.id}
                  checked={selected}
                  onChange={() => choose(opt.value)}
                />
                <span className="mark" aria-hidden="true" />
                <span className="opt-label">{text}</span>
              </label>
            );
          })}
        </div>
      </div>

      <nav className="answer-nav">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => goTo(Math.max(0, index - 1))}
          disabled={index === 0}
        >
          <Icon icon={ArrowLeft} size={17} />
          {t('answer.prev')}
        </button>
        {!isLast ? (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => goTo(Math.min(items.length - 1, index + 1))}
          >
            {t('answer.next')}
            <Icon icon={ArrowRight} size={17} />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--primary"
            onClick={submit}
            disabled={!allAnswered}
          >
            <Icon icon={Check} size={17} />
            {t('answer.submit')}
          </button>
        )}
      </nav>
      {isLast && !allAnswered ? (
        <p className="submit-hint">{t('answer.remaining', { count: remaining })}</p>
      ) : null}
    </section>
  );
}

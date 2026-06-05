import { ArrowRight, History } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import Icon from '@/components/Icon';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';
import type { Questionnaire } from '@/types/questionnaire';

/** Questionnaire card grid. The list passed in has already been filtered by LibraryPage (search/category).
 *  draftIds: set of questionnaire IDs with an active draft; matching cards show an "in progress" badge. */
export default function QuestionnaireList({
  questionnaires,
  draftIds,
}: {
  questionnaires: Questionnaire[];
  draftIds?: Set<string>;
}) {
  const locale = useLocale();
  const { t } = useTranslation();

  return (
    <div className="grid">
      {questionnaires.map((item) => {
        const hasDraft = draftIds?.has(item.id) ?? false;
        return (
          <Link key={item.id} className="scale-card" to={`/q/${item.id}`}>
            <div className="sc-top">
              <span className="abbr-badge">{item.abbr}</span>
              <div className="sc-cats">
                {item.categories.map((c) => (
                  <span key={c} className="pill pill--cat">
                    {t(`category.${c}`, { defaultValue: c })}
                  </span>
                ))}
              </div>
            </div>
            <div className="sc-name">{localize(item.name, locale)}</div>
            <div className="sc-desc">{localize(item.description, locale)}</div>
            <div className="sc-meta">
              <span>{t('library.items', { count: item.items.length })}</span>
              {hasDraft ? (
                <span className="draft-badge">
                  <Icon icon={History} size={13} />
                  {t('library.draftBadge')}
                </span>
              ) : null}
              <span className="sc-go">
                <Icon icon={ArrowRight} size={18} />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

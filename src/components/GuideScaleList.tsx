import { ArrowRight, Star, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import Icon from '@/components/Icon';
import type { GuideFitMark, GuideScaleRef } from '@/data/guide/types';
import { getQuestionnaire } from '@/data/registry';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';

const MARK_ICON: Record<GuideFitMark, typeof Star> = { common: Star, person: User };

/** Pre-assessment guide level 3: scale card list. Reuses the scale library's .scale-card with an extra contextual "who it's for" row.
 *  from: source guide node path, passed through Link state so the intro page's "back" returns to the recommendation page. */
export default function GuideScaleList({
  scales,
  from,
}: {
  scales: GuideScaleRef[];
  from?: string;
}) {
  const locale = useLocale();
  const { t } = useTranslation();
  return (
    <div className="grid">
      {scales.map((ref) => {
        const q = getQuestionnaire(ref.id);
        if (!q) return null;
        const MarkIcon = ref.mark ? MARK_ICON[ref.mark] : null;
        return (
          <Link
            key={ref.id}
            className="scale-card"
            to={`/q/${q.id}`}
            state={from ? { from } : undefined}
          >
            <div className="sc-top">
              <span className="abbr-badge">{q.abbr}</span>
              <div className="sc-cats">
                {q.categories.map((c) => (
                  <span key={c} className="pill pill--cat">
                    {t(`category.${c}`, { defaultValue: c })}
                  </span>
                ))}
              </div>
            </div>
            <div className="sc-name">{localize(q.name, locale)}</div>
            <div className="guide-fit">
              <span className="guide-fit-pill">
                {MarkIcon ? <Icon icon={MarkIcon} size={14} /> : null}
                {localize(ref.fit, locale)}
              </span>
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

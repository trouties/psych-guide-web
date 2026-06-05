import { Check, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/Icon';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';
import type { Questionnaire } from '@/types/questionnaire';

/** IDs of the 13 Part 1 symptom items (matches mdq.ts). */
const PART1_IDS = Array.from({ length: 13 }, (_, i) => `mdq${i + 1}`);

/**
 * Compact read-only breakdown of the three MDQ answer parts: shows Part 1 symptom count /
 * Part 2 co-occurrence / Part 3 functional impairment — raw answers and whether each meets its
 * positive criterion — helping users understand why the verdict is positive or negative.
 * Neutral presentation (no severity color scale); "met" indicator uses privacy color (slate-teal), not an alert color.
 * Used only by MDQ (the sole verdict scale), rendered by ResultPage when q.id === 'mdq'.
 */
export default function MdqParts({
  q,
  answers,
}: {
  q: Questionnaire;
  answers: Record<string, number>;
}) {
  const { t } = useTranslation();
  const locale = useLocale();

  /** Localized label for the selected option of a single-choice item (Part 2 / Part 3). */
  const optionLabel = (itemId: string): string => {
    const item = q.items.find((i) => i.id === itemId);
    const opt = item?.options.find((o) => o.value === answers[itemId]);
    return opt?.label ? localize(opt.label, locale) : String(answers[itemId] ?? '');
  };

  const part1 = PART1_IDS.reduce((n, id) => n + (answers[id] ?? 0), 0);
  const co = answers.mdq_co ?? 0;
  const imp = answers.mdq_imp ?? 0;

  const rows = [
    { key: 'part1', label: t('result.mdqParts.part1'), value: `${part1} / 13`, met: part1 >= 7 },
    { key: 'part2', label: t('result.mdqParts.part2'), value: optionLabel('mdq_co'), met: co >= 1 },
    {
      key: 'part3',
      label: t('result.mdqParts.part3'),
      value: optionLabel('mdq_imp'),
      met: imp >= 2,
    },
  ];

  return (
    <div className="panel mdq-parts">
      <h2 className="mdq-parts-title">{t('result.mdqParts.title')}</h2>
      <dl className="mdq-parts-list">
        {rows.map((r) => (
          <div key={r.key} className="mdq-part" data-met={r.met}>
            <dt className="mdq-part-label">{r.label}</dt>
            <dd className="mdq-part-value">
              <span className="mono">{r.value}</span>
              <span className="mdq-part-mark">
                <Icon icon={r.met ? Check : Minus} size={14} />
                {t(r.met ? 'result.mdqParts.met' : 'result.mdqParts.unmet')}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mdq-parts-hint">{t('result.mdqParts.hint')}</p>
    </div>
  );
}

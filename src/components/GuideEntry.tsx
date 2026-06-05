import { ChevronRight, Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import Icon from '@/components/Icon';

/** Top entry on the scale library home page: navigates to the pre-assessment guide /guide. */
export default function GuideEntry() {
  const { t } = useTranslation();
  return (
    <Link className="guide-entry" to="/guide">
      <span className="guide-entry-ic">
        <Icon icon={Compass} size={22} />
      </span>
      <span className="guide-entry-tx">
        <span className="guide-entry-t">{t('guide.entry.title')}</span>
        <span className="guide-entry-d">{t('guide.entry.text')}</span>
      </span>
      <span className="guide-entry-go">
        <Icon icon={ChevronRight} size={20} />
      </span>
    </Link>
  );
}

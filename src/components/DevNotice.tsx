import { FlaskConical } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/Icon';

const CONTACT_EMAIL = 'haotian.zha@gmail.com';

/**
 * Temporary development notice: the site is still in testing; questionnaire collection, clinical evidence
 * verification, translation review, and copyright tracing are ongoing.
 * Uses the calm teal (accent) color rather than caution amber to distinguish it from the disclaimer
 * and avoid creating alarm. Remove once the site is stable.
 */
export default function DevNotice() {
  const { t } = useTranslation();
  return (
    <div className="dev-notice" role="note">
      <Icon icon={FlaskConical} size={18} />
      <div className="dev-notice-body">
        <p>{t('dev.notice')}</p>
        <p>
          {t('dev.contact')}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </div>
    </div>
  );
}

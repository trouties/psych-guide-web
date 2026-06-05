import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/Icon';

/** Privacy reassurance: assessment data is stored locally only, never uploaded (calm statement, not fear-based). */
export default function PrivacyLine() {
  const { t } = useTranslation();
  return (
    <span className="privacy-line">
      <Icon icon={ShieldCheck} size={15} />
      {t('privacy.line')}
    </span>
  );
}

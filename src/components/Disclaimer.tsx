import { Info, LifeBuoy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/Icon';

/**
 * Disclaimer, prominently shown on the result page and history page; preserved verbatim.
 * Uses a neutral, calm informational tone (not a warning): no exclamation icon, no alert color.
 * `urgent` is used for severe / extremely-severe results — switches to a "seek help" icon with a slight border
 * and copy that encourages reaching out; does not escalate to a warning color or create panic.
 */
export default function Disclaimer({ urgent = false }: { urgent?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={urgent ? 'disclaimer is-urgent' : 'disclaimer'} role="note">
      <Icon icon={urgent ? LifeBuoy : Info} size={19} />
      <p>{t(urgent ? 'disclaimer.urgentText' : 'disclaimer.text')}</p>
    </div>
  );
}

import { Info, ShieldCheck, X } from 'lucide-react';
import { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/Icon';
import Mark from '@/components/Mark';
import ModalShell from '@/components/ModalShell';

interface WelcomeDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * First-visit welcome dialog (display only). Shown once on first visit; calmly
 * introduces "what this is" + data privacy + medical disclaimer.
 * Lightweight welcome, not an informed-consent gate: dismissed by clicking "Start",
 * the backdrop, Esc, or the close X.
 *
 * Does not touch localStorage or routing — first-visit state and answer-page exclusion
 * are wired by App (useFirstVisit + matchPath).
 * Modal container (desktop <dialog> / mobile float) is delegated to ModalShell;
 * content is identical on both surfaces so its isMobile parameter is ignored.
 */
export default function WelcomeDialog({ open, onClose }: WelcomeDialogProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const ledeId = useId();
  const startRef = useRef<HTMLButtonElement>(null);

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      labelledById={titleId}
      describedById={ledeId}
      initialFocusRef={startRef}
      dialogClassName="welcome-dialog"
      panelClassName="welcome-pop"
    >
      {() => (
        <div className="welcome-card">
          <button
            type="button"
            className="welcome-x"
            aria-label={t('common.close')}
            onClick={onClose}
          >
            <Icon icon={X} size={18} />
          </button>

          <span className="welcome-mark" aria-hidden="true">
            <Mark />
          </span>

          <h2 className="welcome-title" id={titleId}>
            {t('welcome.title')}
          </h2>
          <p className="welcome-lede" id={ledeId}>
            {t('welcome.lede')}
          </p>

          <ul className="welcome-rows">
            <li className="welcome-row welcome-row--privacy">
              <span className="welcome-row-ic" aria-hidden="true">
                <Icon icon={ShieldCheck} size={18} />
              </span>
              <span className="welcome-row-text">{t('privacy.line')}</span>
            </li>
            <li className="welcome-row welcome-row--risk">
              <span className="welcome-row-ic" aria-hidden="true">
                <Icon icon={Info} size={18} />
              </span>
              <span className="welcome-row-text">{t('welcome.risk')}</span>
            </li>
          </ul>

          <div className="welcome-actions">
            <button
              ref={startRef}
              type="button"
              className="btn btn--primary welcome-start"
              onClick={onClose}
            >
              {t('welcome.start')}
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}

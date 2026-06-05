import { Archive, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Callout from '@/components/Callout';
import Icon from '@/components/Icon';

interface BackupReminderProps {
  shouldRemind: boolean;
  unbackedCount: number;
  onExport: () => void;
  onSnooze: () => void;
}

/**
 * Backup reminder bar at the top of the history page. Inline, non-modal, non-blocking (no overlay / scroll lock).
 * Reuses the design system's single guidance component Callout (inline variant + privacy tone),
 * sharing the same visual family as Disclaimer / empty-state / first-visit card on the same page.
 * Only renders when shouldRemind is true.
 * Uses the Archive icon (archive/keep a copy) to avoid duplicating the ShieldCheck used by PrivacyLine at the top;
 * "Export now" follows the data-page convention: Upload = export, Download = import.
 * "Not now" carries real snooze semantics (writes snoozeUntil), so uses a labeled secondary button rather than a close X.
 *
 * Pure display component: backup state/actions are owned by HistoryPage and passed down,
 * so the reminder and the main content share the same async readiness and fade in together
 * (avoids a separate hook instance causing a late-appearing reminder popup).
 */
export default function BackupReminder({
  shouldRemind,
  unbackedCount,
  onExport,
  onSnooze,
}: BackupReminderProps) {
  const { t } = useTranslation();

  if (!shouldRemind) return null;

  return (
    <div style={{ marginBottom: 10 }}>
      <Callout
        tone="privacy"
        variant="inline"
        icon={Archive}
        title={t('backup.reminderTitle')}
        text={t('backup.reminderText', { count: unbackedCount })}
        actions={
          <>
            <button type="button" className="cal-btn cal-btn--primary" onClick={onExport}>
              <Icon icon={Upload} size={15} />
              {t('backup.exportNow')}
            </button>
            <button type="button" className="cal-btn cal-btn--ghost" onClick={onSnooze}>
              {t('backup.snooze')}
            </button>
          </>
        }
      />
    </div>
  );
}

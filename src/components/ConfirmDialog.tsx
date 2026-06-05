import { type LucideIcon, Trash2 } from 'lucide-react';
import { useId } from 'react';
import Icon from '@/components/Icon';
import ModalShell from '@/components/ModalShell';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** Mobile panel header icon; defaults to Trash2 (follows the delete-confirmation semantic). */
  icon?: LucideIcon;
}

/**
 * Confirmation dialog. Modal mechanics are delegated to `ModalShell` (native <dialog> on desktop /
 * Portal frosted-glass panel on mobile); this component only provides the content layout for each surface:
 *  - Desktop: centered modal card — large title + body text + Cancel / Confirm.
 *  - Mobile: header-anchored panel — small bold heading (with icon) + compact body + Cancel / Confirm.
 *
 * No initialFocusRef passed → focus lands on the first focusable item in the panel (i.e. "Cancel"),
 * which is the safe default for destructive actions.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  icon = Trash2,
}: ConfirmDialogProps) {
  const titleId = useId();
  const msgId = useId();

  return (
    <ModalShell
      open={open}
      onClose={onCancel}
      labelledById={titleId}
      describedById={msgId}
      dialogClassName="confirm-dialog"
      panelClassName="pop-confirm"
    >
      {(isMobile) =>
        isMobile ? (
          <>
            <div className="pop-head">
              <span className="pop-ic" aria-hidden="true">
                <Icon icon={icon} size={16} />
              </span>
              <span className="pop-title" id={titleId}>
                {title}
              </span>
            </div>
            <p className="pop-msg" id={msgId}>
              {message}
            </p>
            <div className="pop-actions">
              <button type="button" className="pop-act pop-act--cancel" onClick={onCancel}>
                {cancelLabel}
              </button>
              <button type="button" className="pop-act pop-act--confirm" onClick={onConfirm}>
                {confirmLabel}
              </button>
            </div>
          </>
        ) : (
          <div className="cd-body">
            <h2 className="cd-title">{title}</h2>
            <p className="cd-msg">{message}</p>
            <div className="cd-actions">
              <button type="button" className="btn btn--secondary" onClick={onCancel}>
                {cancelLabel}
              </button>
              <button type="button" className="btn btn--primary" onClick={onConfirm}>
                {confirmLabel}
              </button>
            </div>
          </div>
        )
      }
    </ModalShell>
  );
}

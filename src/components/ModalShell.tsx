import {
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useIsMobile } from '@/hooks/useIsMobile';

interface ModalShellProps {
  open: boolean;
  /** Unified callback for overlay click / Esc / native cancel. */
  onClose: () => void;
  /** aria-labelledby for the mobile panel (the native desktop <dialog> provides its own semantics). */
  labelledById?: string;
  /** aria-describedby for the mobile panel. */
  describedById?: string;
  /** Focus target on open; defaults to the first focusable item inside the panel. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Class name for the desktop <dialog> card wrapper. */
  dialogClassName?: string;
  /** Additional class name for the mobile frosted-glass panel (.ipop). */
  panelClassName?: string;
  /**
   * Content switches with the surface — desktop centered card vs mobile header-anchored panel; the two can have
   * different internal layouts (ConfirmDialog does exactly this). Dialogs with identical content on both surfaces
   * (e.g. WelcomeDialog) can ignore this parameter.
   */
  children: (isMobile: boolean) => ReactNode;
}

/**
 * Thin modal shell: consolidates mobile / desktop modal mechanics in one place; content is injected via children.
 *  - Desktop: native <dialog showModal()> (focus trap / inert background / top-layer provided by the browser).
 *  - Mobile: Portal to body frosted-glass panel + full-screen overlay, with focus trap + scroll lock + header-bottom anchor.
 *
 * Responsible only for modal mechanics — **does not care about content semantics and does not render a close X / buttons**;
 * that is the content component's job. `ConfirmDialog` and `WelcomeDialog` both build on this.
 */
export default function ModalShell(props: ModalShellProps) {
  const isMobile = useIsMobile();
  // Mobile / desktop branches are split into two components so their side effects (focus trap vs showModal) don't cross — avoids conditional Hooks.
  return isMobile ? <MobileShell {...props} /> : <DesktopShell {...props} />;
}

/** Desktop: native <dialog>. */
function DesktopShell({
  open,
  onClose,
  initialFocusRef,
  dialogClassName,
  children,
}: ModalShellProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
      initialFocusRef?.current?.focus();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open, initialFocusRef]);

  return (
    <dialog
      ref={ref}
      className={dialogClassName}
      onCancel={(e) => {
        e.preventDefault(); // Esc: don't auto-close; let the open state handle it
        onClose();
      }}
    >
      {/* Don't render content when closed: avoids leaving content in the DOM / a11y tree while closed, and saves unnecessary renders.
          The <dialog> element itself persists; its showModal()/close() lifecycle is unaffected. */}
      {open ? children(false) : null}
    </dialog>
  );
}

/**
 * Mobile: Portal to body frosted-glass panel.
 *  - Position: top edge anchored to the header bottom via JS measurement (useLayoutEffect on .header, recalculated on resize/raf); shares the .ipop visual template.
 *  - Modal: overlay + focus trap + scroll lock — restoring the modal capabilities of the native dialog.
 */
function MobileShell({
  open,
  onClose,
  labelledById,
  describedById,
  initialFocusRef,
  panelClassName,
  children,
}: ModalShellProps) {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const [sheetTop, setSheetTop] = useState(0);
  // onClose is a new reference on every render; storing it in a ref lets the modal effect depend only on open
  // (one mount per open — not reset by parent re-renders repeatedly resetting focus / re-locking scroll).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Anchor top edge to the header bottom; recalculate when the header wraps or fonts load.
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const header = document.querySelector('.header');
      if (header) setSheetTop(header.getBoundingClientRect().bottom + 8);
    };
    update();
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const restoreFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // lock background scroll

    const focusables = () =>
      panel
        ? Array.from(
            panel.querySelectorAll<HTMLElement>(
              'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => !el.hasAttribute('disabled'))
        : [];
    // Default focus: initialFocusRef if specified by content, otherwise the first focusable item in the panel.
    (initialFocusRef?.current ?? focusables()[0])?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      restoreFocus?.focus?.();
    };
  }, [open, initialFocusRef]);

  if (!open) return null;

  return createPortal(
    <>
      {/* Full-screen overlay button: darkens background + closes on click (keyboard is already covered by Esc / content buttons). */}
      <button
        type="button"
        className="pop-scrim"
        aria-label={t('common.close')}
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className={panelClassName ? `ipop ${panelClassName}` : 'ipop'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledById}
        aria-describedby={describedById}
        style={{ top: sheetTop }}
      >
        {children(true)}
      </div>
    </>,
    document.body,
  );
}

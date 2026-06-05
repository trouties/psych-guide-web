import { Accessibility } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useColorVision } from '@/a11y/useColorVision';
import { useVisualCues } from '@/a11y/useVisualCues';
import Icon from '@/components/Icon';
import { useIsMobile } from '@/hooks/useIsMobile';

/**
 * Accessibility menu (Header): two independent toggles — "color-vision palette" and "structural cues".
 * The trigger button is fixed at the top-right of the header; clicking it opens a nearby dropdown panel.
 *
 * Two rendering modes — horizontal positioning is handled by layout rather than JS to avoid drift/overflow:
 *  - Desktop: absolute panel (.ipop) relative to the button, top:100% / right:0, arrow aligned.
 *    The panel's backdrop-filter depends on the header NOT having its own backdrop-filter
 *    (the header blur lives on .header::before, see kit.css); otherwise the header becomes the
 *    backdrop root and isolates the panel's own blur.
 *  - Mobile: Portal to body as a fixed full-width panel, positioned with equal left/right margins
 *    relative to the viewport (naturally centered, no overflow); only the top edge is measured
 *    from the header bottom (vertically stable, no overflow concerns).
 *
 * Toggles write data-cvd / data-cues on <html>; visual switching is handled entirely by CSS
 * (tokens.css / new-modules.css) — other components need no awareness.
 */
export default function A11yMenu() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const rootRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [sheetTop, setSheetTop] = useState(0);
  const colorVision = useColorVision();
  const cues = useVisualCues();

  // Anchor the mobile panel top to the header bottom (vertical); recalculate when the header wraps or fonts load.
  useLayoutEffect(() => {
    if (!open || !isMobile) return;
    const update = () => {
      const header = rootRef.current?.closest('.header');
      if (header) setSheetTop(header.getBoundingClientRect().bottom + 8);
    };
    update();
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
    };
  }, [open, isMobile]);

  // Close on Esc or outside click. The mobile panel is Portal'd to body, so both trigger and panel must be treated as "inside".
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (popRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const rows = (
    <div className="a11y-rows">
      <div className="a11y-row">
        <div className="a11y-lab">
          {t('a11y.colorVision.label')}
          <span className="a11y-sub">{t('a11y.colorVision.hint')}</span>
        </div>
        <div className="seg" role="group" aria-label={t('a11y.colorVision.label')}>
          <button
            type="button"
            className={colorVision.value === 'standard' ? 'on' : ''}
            aria-pressed={colorVision.value === 'standard'}
            onClick={() => colorVision.setValue('standard')}
          >
            {t('a11y.colorVision.standard')}
          </button>
          <button
            type="button"
            className={colorVision.value === 'assist' ? 'on' : ''}
            aria-pressed={colorVision.value === 'assist'}
            onClick={() => colorVision.setValue('assist')}
          >
            {t('a11y.colorVision.assist')}
          </button>
        </div>
      </div>
      <div className="a11y-row">
        <div className="a11y-lab">
          {t('a11y.cues.label')}
          <span className="a11y-sub">{t('a11y.cues.hint')}</span>
        </div>
        <div className="seg" role="group" aria-label={t('a11y.cues.label')}>
          <button
            type="button"
            className={cues.value === 'off' ? 'on' : ''}
            aria-pressed={cues.value === 'off'}
            onClick={() => cues.setValue('off')}
          >
            {t('a11y.cues.off')}
          </button>
          <button
            type="button"
            className={cues.value === 'on' ? 'on' : ''}
            aria-pressed={cues.value === 'on'}
            onClick={() => cues.setValue('on')}
          >
            {t('a11y.cues.on')}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="info-pop" ref={rootRef}>
      <button
        type="button"
        className={open ? 'a11y-btn active' : 'a11y-btn'}
        aria-label={t('a11y.label')}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon icon={Accessibility} size={17} />
      </button>
      {open && !isMobile ? (
        <div
          className="ipop a11y-pop"
          role="dialog"
          aria-label={t('a11y.label')}
          style={{ top: '100%', right: 0, marginTop: 8 }}
        >
          <span className="ipop-arrow" style={{ top: -7, right: 13 }} />
          <div className="a11y-head">{t('a11y.label')}</div>
          {rows}
        </div>
      ) : null}
      {open && isMobile
        ? createPortal(
            <div
              ref={popRef}
              className="ipop a11y-pop a11y-pop--mobile"
              role="dialog"
              aria-label={t('a11y.label')}
              style={{ top: sheetTop }}
            >
              <div className="a11y-head">{t('a11y.label')}</div>
              {rows}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

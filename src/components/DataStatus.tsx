import type { TFunction } from 'i18next';
import { CircleCheck, Info, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PersistState } from '@/backup/useBackupStatus';
import Icon from '@/components/Icon';
import { fmtDate } from '@/design/date';
import { useIsMobile } from '@/hooks/useIsMobile';

export interface DataStatusProps {
  persistState: PersistState;
  lastExportedAt: string | null;
  unbackedCount: number;
}

/** Badge colors reuse .prov's --prov-* triplet: exported = severity-green (sev-0), needs export = scale-label slate-teal (--privacy). */
function chipVars(good: boolean): CSSProperties {
  const trio = good
    ? {
        '--prov-solid': 'var(--sev-0)',
        '--prov-soft': 'var(--sev-0-soft)',
        '--prov-on': 'var(--sev-0-on)',
      }
    : {
        '--prov-solid': 'var(--privacy)',
        '--prov-soft': 'var(--privacy-soft)',
        '--prov-on': 'var(--privacy)',
      };
  return trio as CSSProperties;
}

/** Text for the "local retention" row value (follows the original status labels: secured / unsecured / unsupported — calm neutral presentation). */
function retentionText(persistState: PersistState, t: TFunction<'common'>): string {
  switch (persistState) {
    case 'persisted':
      return t('data.status.retentionPersisted');
    case 'unpersisted':
      return t('data.status.retentionUnpersisted');
    default:
      return t('data.status.retentionUnsupported');
  }
}

/** Detail body (shared by desktop popover and mobile sheet): local retention / last export / un-exported count, each with a plain-language explanation. */
function DataStatusBody({
  persistState,
  lastExportedAt,
  unbackedCount,
  onClose,
}: DataStatusProps & { onClose: () => void }) {
  const { t } = useTranslation();
  const retention = retentionText(persistState, t);
  return (
    <>
      <div className="idet-head">
        <span className="idet-title">{t('data.status.title')}</span>
        <button type="button" className="idet-x" onClick={onClose} aria-label={t('common.close')}>
          <Icon icon={X} size={16} />
        </button>
      </div>
      <div className="idet-list">
        <div className="idet-item">
          <span className="idet-k">{t('data.status.retentionLabel')}</span>
          <span className="dstat-v">{retention}</span>
          <p className="idet-exp">{t('data.status.retentionExp')}</p>
        </div>
        <div className="idet-item">
          <span className="idet-k">{t('data.status.lastExportLabel')}</span>
          {lastExportedAt ? (
            <span className="idet-date">{fmtDate(lastExportedAt)}</span>
          ) : (
            <span className="dstat-v">{t('data.status.neverExported')}</span>
          )}
        </div>
        <div className="idet-item">
          <span className="idet-k">{t('data.status.unexportedLabel')}</span>
          <span className="dstat-v">{unbackedCount}</span>
          {unbackedCount > 0 ? <p className="idet-exp">{t('data.status.unexportedExp')}</p> : null}
        </div>
      </div>
    </>
  );
}

/**
 * Data status badge + expandable detail panel. The badge reflects the current state (exported ✓ / needs export ●).
 * The detail panel adapts to the viewport: desktop near-button popover / mobile bottom sheet —
 * reusing the same framework as the in-app ScaleInfo panel.
 * Moves previously opaque technical info (like "persistent storage") into the detail panel with plain-language explanations.
 */
export default function DataStatus({
  persistState,
  lastExportedAt,
  unbackedCount,
}: DataStatusProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const rootRef = useRef<HTMLDivElement>(null);
  const good = unbackedCount === 0;

  // Desktop popover: close on outside click or Esc (the mobile sheet already closes via overlay click).
  useEffect(() => {
    if (!open || isMobile) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, isMobile]);

  const body = (
    <DataStatusBody
      persistState={persistState}
      lastExportedAt={lastExportedAt}
      unbackedCount={unbackedCount}
      onClose={() => setOpen(false)}
    />
  );

  return (
    <div className="info-pop" ref={rootRef}>
      <button
        type="button"
        className="prov"
        style={chipVars(good)}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('data.status.viewDetails')}
      >
        {good ? (
          <Icon icon={CircleCheck} size={14} />
        ) : (
          <span className="dstat-dot" aria-hidden="true" />
        )}
        {good ? t('data.status.chipGood') : t('data.status.chipNeeds')}
        <span className="prov-i">
          <Icon icon={Info} size={13} />
        </span>
      </button>

      {open && !isMobile ? (
        <div
          className="ipop"
          role="dialog"
          aria-label={t('data.status.title')}
          style={{ top: '100%', right: 0, marginTop: 8 }}
        >
          <span className="ipop-arrow" style={{ top: -7, right: 24 }} />
          {body}
        </div>
      ) : null}
      {open && isMobile ? (
        <div className="sheet-scrim is-fixed">
          <button
            type="button"
            className="sheet-backdrop"
            aria-label={t('common.close')}
            onClick={() => setOpen(false)}
          />
          <div className="sheet" role="dialog" aria-label={t('data.status.title')}>
            <div className="sheet-grip" />
            {body}
          </div>
        </div>
      ) : null}
    </div>
  );
}

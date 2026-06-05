import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/Icon';
import ProvenanceBadge, { provIcon, provLabelKey, provVars } from '@/components/ProvenanceBadge';
import { timeWindowLabelKey } from '@/design/timeWindow';
import { useIsMobile } from '@/hooks/useIsMobile';
import { localize } from '@/i18n/localize';
import { isVerified } from '@/i18n/provenance';
import { useLocale } from '@/i18n/useLocale';
import { scoreRange } from '@/scoring/dimensions';
import type { LocaleProvenance, Questionnaire } from '@/types/questionnaire';

// Popover width is determined by the combined content weight of source + citation:
// CJK ideographs count 1 each; Latin text counts by word (whitespace-delimited tokens
// containing letters/digits). If the sum exceeds the threshold, the wide variant
// (.ipop--wide) is used.
// Threshold 90 is calibrated against the current scale library: ordinary single-citation
// entries cluster at ≤82, while scared/asrs/scl-90 fall in 99–148, leaving a gap
// between 82 and 99 (see per-scale source+citation measurements).
const CJK_CHAR = /[㐀-鿿豈-﫿぀-ヿ]/g;
const WIDE_THRESHOLD = 90;
function textWeight(s: string): number {
  const cjk = (s.match(CJK_CHAR) ?? []).length;
  const words = s
    .replace(CJK_CHAR, ' ')
    .split(/\s+/)
    .filter((t) => /[a-z0-9]/i.test(t)).length;
  return cjk + words;
}

/** Multi-line citation text (rendered as a numbered list when multiple references are separated by \n). */
function CitationText({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length <= 1) {
    return <span className="idet-cite">{text.trim()}</span>;
  }
  return (
    <ol className="idet-cite-ol">
      {lines.map((line, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: citation lines have no stable key
        <li key={i} className="idet-cite">
          {line}
        </li>
      ))}
    </ol>
  );
}

/** Scale info detail body (shared by desktop popover and mobile bottom sheet). Fields match existing data; no new fields added. */
function InfoDetailBody({
  q,
  provenance,
  onClose,
}: {
  q: Questionnaire;
  provenance: LocaleProvenance;
  onClose: () => void;
}) {
  const locale = useLocale();
  const { t } = useTranslation();
  const verified = isVerified(provenance.kind);
  // Time window is carried by the questionnaire's declared timeWindow; trait scales (none) use the no-window template.
  const hasWindow = q.timeWindow !== 'none';
  return (
    <>
      <div className="idet-head">
        <span className="ng-abbr">{q.abbr}</span>
        <span className="idet-title">{t('scaleInfo.title')}</span>
        <button type="button" className="idet-x" onClick={onClose} aria-label={t('common.close')}>
          <Icon icon={X} size={16} />
        </button>
      </div>
      <div className="idet-list">
        <div className="idet-item">
          <span className="idet-k">{t('scaleInfo.name')}</span>
          <span className="idet-name">{localize(q.name, locale)}</span>
        </div>
        <div className="idet-item">
          <span className="idet-k">{t('scaleInfo.metaKey')}</span>
          <span className="idet-num">
            {hasWindow
              ? t('scaleInfo.metaValue', {
                  items: q.items.length,
                  range: scoreRange(q),
                  window: t(timeWindowLabelKey(q)),
                })
              : t('scaleInfo.metaValueNoWindow', {
                  items: q.items.length,
                  range: scoreRange(q),
                })}
          </span>
        </div>
        <div className="idet-item">
          <span className="idet-k">{t('scaleInfo.source')}</span>
          <span className="idet-kindrow">
            <span className="prov" style={{ ...provVars(verified), cursor: 'default' }}>
              <Icon icon={provIcon(verified)} size={13} />
              {t(provLabelKey(verified))}
            </span>
          </span>
        </div>
        <div className="idet-item">
          <span className="idet-k">{t('scaleInfo.origin')}</span>
          <CitationText text={provenance.source} />
        </div>
        {q.citation && (
          <div className="idet-item">
            <span className="idet-k">{t('scaleInfo.citation')}</span>
            <CitationText text={q.citation} />
          </div>
        )}
      </div>
    </>
  );
}

/**
 * Provenance badge + openable scale info detail. Adaptive container: desktop inline
 * popover, mobile bottom sheet (position: fixed). Used on the result page footer and
 * scale intro page.
 */
export default function ScaleInfo({
  q,
  provenance,
  align = 'left',
}: {
  q: Questionnaire;
  provenance: LocaleProvenance;
  /** Horizontal anchor for the desktop popover: 'left' expands rightward from the badge's left edge (default), 'right' expands leftward from the right edge. Mobile bottom sheet is unaffected. */
  align?: 'left' | 'right';
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const rootRef = useRef<HTMLDivElement>(null);
  const isWide = textWeight(provenance.source) + textWeight(q.citation ?? '') > WIDE_THRESHOLD;

  // Desktop popover: close on outside click or Esc (mobile sheet already has a backdrop click to close).
  // Listeners are attached only while the desktop popover is open; the badge itself is inside rootRef,
  // so re-clicking it is handled by its own onClick toggle.
  useEffect(() => {
    if (!open || isMobile) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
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

  return (
    <div className="info-pop" ref={rootRef}>
      <ProvenanceBadge provenance={provenance} onInfo={() => setOpen((v) => !v)} />
      {open && !isMobile ? (
        <div
          className={isWide ? 'ipop ipop--wide' : 'ipop'}
          role="dialog"
          aria-label={q.abbr}
          style={{ top: '100%', [align]: 0, marginTop: 8 }}
        >
          <span className="ipop-arrow" style={{ top: -7, [align]: 24 }} />
          <InfoDetailBody q={q} provenance={provenance} onClose={() => setOpen(false)} />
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
          <div className="sheet" role="dialog" aria-label={q.abbr}>
            <div className="sheet-grip" />
            <InfoDetailBody q={q} provenance={provenance} onClose={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

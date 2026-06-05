import { Info, Languages, type LucideIcon, ShieldCheck } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '@/components/Icon';
import { isVerified } from '@/i18n/provenance';
import type { LocaleProvenance } from '@/types/questionnaire';

/**
 * Provenance has two categories, both using the design-system teal palette
 * (never gray or warning-bright):
 * Verified (authoritative translation / public-domain original) → slate-blue --privacy + shield;
 * Site translation → clinical teal --accent + language icon.
 */
export function provVars(verified: boolean): CSSProperties {
  const vars: Record<string, string> = verified
    ? {
        '--prov-solid': 'var(--privacy)',
        '--prov-soft': 'var(--privacy-soft)',
        '--prov-on': 'var(--privacy)',
      }
    : {
        '--prov-solid': 'var(--accent)',
        '--prov-soft': 'var(--accent-soft)',
        '--prov-on': 'var(--accent-on-soft)',
      };
  return vars as CSSProperties;
}

export function provIcon(verified: boolean): LucideIcon {
  return verified ? ShieldCheck : Languages;
}

/** i18n key for the provenance label (two categories). */
export function provLabelKey(verified: boolean): 'provenance.authoritative' | 'provenance.site' {
  return verified ? 'provenance.authoritative' : 'provenance.site';
}

/** Provenance badge: icon + semantic colour + info entry; click triggers onInfo to open scale details. */
export default function ProvenanceBadge({
  provenance,
  onInfo,
}: {
  provenance: LocaleProvenance;
  onInfo: () => void;
}) {
  const { t } = useTranslation();
  const verified = isVerified(provenance.kind);
  const label = t(provLabelKey(verified));
  return (
    <button
      type="button"
      className="prov"
      style={provVars(verified)}
      onClick={onInfo}
      aria-label={`${label} · ${t('provenance.viewDetails')}`}
    >
      <Icon icon={provIcon(verified)} size={14} />
      {label}
      <span className="prov-i">
        <Icon icon={Info} size={13} />
      </span>
    </button>
  );
}

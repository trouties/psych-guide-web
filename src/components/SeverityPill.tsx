import { sevIndexOfBand } from '@/design/severity';
import { localize } from '@/i18n/localize';
import { useLocale } from '@/i18n/useLocale';
import type { Band } from '@/types/questionnaire';

/** Severity pill: colour + dot + text label (colour never carries meaning alone). Colour index is derived from the band's position. */
export default function SeverityPill({ band, bands }: { band: Band; bands: Band[] }) {
  const locale = useLocale();
  const idx = sevIndexOfBand(bands, band);
  return (
    <span
      className="pill"
      style={{ background: `var(--sev-${idx}-soft)`, color: `var(--sev-${idx}-on)` }}
    >
      <span className="dot" style={{ background: `var(--sev-${idx})` }} />
      {localize(band.label, locale)}
    </span>
  );
}

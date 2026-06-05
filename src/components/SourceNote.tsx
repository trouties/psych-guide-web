import { useTranslation } from 'react-i18next';
import { isVerified, VERIFY_LABEL } from '@/i18n/provenance';
import type { LocaleProvenance } from '@/types/questionnaire';

/** Displays the text provenance for the current locale: binary status badge (verified / site translation) + source citation. */
export default function SourceNote({ provenance }: { provenance: LocaleProvenance }) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'zh-CN';
  const label = isVerified(provenance.kind) ? VERIFY_LABEL.verified[lang] : VERIFY_LABEL.site[lang];
  return (
    <p className="source-note">
      <span className="source-kind">{label}</span>
      <span>{provenance.source}</span>
    </p>
  );
}

import { useTranslation } from 'react-i18next';
import { DEFAULT_LOCALE, type LocaleCode } from '@/types/i18n';

/** Current UI locale; falls back to the default when missing. Shared by localize() callers. */
export function useLocale(): LocaleCode {
  const { i18n } = useTranslation();
  return i18n.language || DEFAULT_LOCALE;
}

import { DEFAULT_LOCALE, type LocaleCode, type LocalizedString } from '@/types/i18n';

/** Returns the text for the requested locale; falls back to the default locale, then any available value, then an empty string. */
export function localize(value: LocalizedString, locale: LocaleCode): string {
  return value[locale] ?? value[DEFAULT_LOCALE] ?? Object.values(value)[0] ?? '';
}

export type LocaleCode = string; // e.g. "zh-CN" | "en"
export type LocalizedString = Record<LocaleCode, string>;

export const DEFAULT_LOCALE = 'zh-CN';
export const SUPPORTED_LOCALES = ['zh-CN', 'en'] as const;

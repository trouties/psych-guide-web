import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import enCommon from '@/locales/en/common.json';
import zhCNCommon from '@/locales/zh-CN/common.json';
import { DEFAULT_LOCALE } from '@/types/i18n';

export const resources = {
  'zh-CN': { common: zhCNCommon },
  en: { common: enCommon },
} as const;

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: DEFAULT_LOCALE,
    defaultNS: 'common',
    interpolation: { escapeValue: false },
    detection: { caches: ['localStorage'] },
  });

export default i18n;

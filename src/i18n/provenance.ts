import { DEFAULT_LOCALE, type LocaleCode } from '@/types/i18n';
import type { LocaleProvenance, Questionnaire } from '@/types/questionnaire';

/**
 * Resolves the provenance for a locale using three-level fallback, matching `localize`'s text fallback:
 * requested locale → default locale → any available source.
 * Also fixes the bug where an en-only scale had no provenance badge in the Chinese UI.
 */
export function resolveProvenance(
  q: Questionnaire,
  locale: LocaleCode,
): LocaleProvenance | undefined {
  return (
    q.localeSources[locale] ?? q.localeSources[DEFAULT_LOCALE] ?? Object.values(q.localeSources)[0]
  );
}

/** Whether the source is "verified": original public-domain text or an authoritative translation with a verifiable source. */
export function isVerified(kind: LocaleProvenance['kind']): boolean {
  return kind === 'public-domain' || kind === 'authoritative';
}

/**
 * Display labels for the "verified / site translation" binary state.
 * Follows the existing pattern of hardcoded zh-CN / en objects inside components;
 * no new common.json keys are added to avoid conflicts with uncommitted i18n changes.
 */
export const VERIFY_LABEL: Record<'verified' | 'site', { 'zh-CN': string; en: string }> = {
  verified: { 'zh-CN': '已验证', en: 'Verified' },
  site: { 'zh-CN': '本站翻译', en: 'Site translation' },
};

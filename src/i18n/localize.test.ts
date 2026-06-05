import { describe, expect, it } from 'vitest';
import { localize } from '@/i18n/localize';

describe('localize', () => {
  it('returns the string for the requested locale', () => {
    expect(localize({ 'zh-CN': '抑郁', en: 'Depression' }, 'en')).toBe('Depression');
  });

  it('falls back to zh-CN when the requested locale is missing', () => {
    expect(localize({ 'zh-CN': '抑郁' }, 'en')).toBe('抑郁');
  });

  it('falls back to the first available value when zh-CN is also missing', () => {
    expect(localize({ ja: 'うつ' }, 'en')).toBe('うつ');
  });

  it('returns empty string for an empty map', () => {
    expect(localize({}, 'en')).toBe('');
  });
});

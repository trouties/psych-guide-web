import { describe, expect, it } from 'vitest';
import { isVerified, resolveProvenance } from '@/i18n/provenance';
import { makeValidQuestionnaire } from '@/test/fixtures';
import type { Questionnaire } from '@/types/questionnaire';

describe('resolveProvenance', () => {
  it('returns the source for the requested locale', () => {
    const q = makeValidQuestionnaire();
    expect(resolveProvenance(q, 'en')?.kind).toBe('public-domain');
    expect(resolveProvenance(q, 'zh-CN')?.kind).toBe('site-translation');
  });

  it('falls back to the default locale when the requested locale has no source', () => {
    const q = makeValidQuestionnaire();
    q.localeSources = {
      'zh-CN': { kind: 'site-translation', source: '本站翻译' },
    } as Questionnaire['localeSources'];
    expect(resolveProvenance(q, 'en')?.kind).toBe('site-translation');
  });

  it('falls back to any available source for an en-only questionnaire under zh-CN', () => {
    // Reproduces and verifies the fix for the zung-sds bug: en-only scale should also return the en source in the Chinese UI (three-level fallback).
    const q = makeValidQuestionnaire();
    q.availableLocales = ['en'];
    q.localeSources = {
      en: { kind: 'public-domain', source: 'Public domain' },
    } as Questionnaire['localeSources'];
    expect(resolveProvenance(q, 'zh-CN')?.kind).toBe('public-domain');
  });

  it('returns undefined when there are no sources', () => {
    const q = makeValidQuestionnaire();
    q.localeSources = {} as Questionnaire['localeSources'];
    expect(resolveProvenance(q, 'zh-CN')).toBeUndefined();
  });
});

describe('isVerified', () => {
  it('treats public-domain and authoritative as verified', () => {
    expect(isVerified('public-domain')).toBe(true);
    expect(isVerified('authoritative')).toBe(true);
  });

  it('treats site-translation as not verified', () => {
    expect(isVerified('site-translation')).toBe(false);
  });
});

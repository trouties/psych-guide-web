import { cleanup, render, screen } from '@testing-library/react';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import SourceNote from '@/components/SourceNote';
import i18n from '@/i18n';
import type { LocaleProvenance } from '@/types/questionnaire';

const prov = (kind: LocaleProvenance['kind']): LocaleProvenance => ({ kind, source: 'cite-1' });

afterEach(cleanup);
afterAll(async () => {
  await i18n.changeLanguage('zh-CN');
});

describe('SourceNote', () => {
  it('renders the binary status in zh-CN', async () => {
    await i18n.changeLanguage('zh-CN');

    render(<SourceNote provenance={prov('public-domain')} />);
    expect(screen.getByText('已验证')).toBeInTheDocument();
    cleanup();

    render(<SourceNote provenance={prov('authoritative')} />);
    expect(screen.getByText('已验证')).toBeInTheDocument();
    cleanup();

    render(<SourceNote provenance={prov('site-translation')} />);
    expect(screen.getByText('本站翻译')).toBeInTheDocument();
  });

  it('renders the binary status in en', async () => {
    await i18n.changeLanguage('en');

    render(<SourceNote provenance={prov('public-domain')} />);
    expect(screen.getByText('Verified')).toBeInTheDocument();
    cleanup();

    render(<SourceNote provenance={prov('site-translation')} />);
    expect(screen.getByText('Site translation')).toBeInTheDocument();
  });

  it('keeps showing the citation text', async () => {
    await i18n.changeLanguage('zh-CN');
    render(<SourceNote provenance={prov('site-translation')} />);
    expect(screen.getByText('cite-1')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import GuideScaleList from '@/components/GuideScaleList';
import type { GuideScaleRef } from '@/data/guide/types';

const refs: GuideScaleRef[] = [
  { id: 'phq-9', mark: 'common', fit: { 'zh-CN': '最常用 · 简短', en: 'Most common · short' } },
  { id: 'gds-15', mark: 'person', fit: { 'zh-CN': '为老年人设计', en: 'For older adults' } },
];

describe('GuideScaleList', () => {
  it('each scale renders as a card linking to the intro page and shows the "who it\'s for" copy', () => {
    render(
      <MemoryRouter>
        <GuideScaleList scales={refs} />
      </MemoryRouter>,
    );
    const phq = screen.getByRole('link', { name: /PHQ-9/ });
    expect(phq).toHaveAttribute('href', '/q/phq-9');
    expect(screen.getByText('最常用 · 简短')).toBeInTheDocument();
    expect(screen.getByText('为老年人设计')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /GDS-15/ })).toHaveAttribute('href', '/q/gds-15');
  });
});

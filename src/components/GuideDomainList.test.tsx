import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import GuideDomainList from '@/components/GuideDomainList';
import { findGuideNode } from '@/data/guide';

describe('GuideDomainList', () => {
  it('branch / multi-scale leaf nodes link to /guide/:id; single-scale leaf nodes link directly to /q/:id', () => {
    const mood = findGuideNode('mood')!;
    render(
      <MemoryRouter>
        <GuideDomainList nodes={mood.children!} />
      </MemoryRouter>,
    );
    // Multi-scale leaf → /guide/low-mood
    expect(screen.getByRole('link', { name: /情绪低落/ })).toHaveAttribute(
      'href',
      '/guide/low-mood',
    );
    // Single-scale leaf (mood swings = mdq) → directly to /q/mdq
    expect(screen.getByRole('link', { name: /情绪起伏/ })).toHaveAttribute('href', '/q/mdq');
  });
});

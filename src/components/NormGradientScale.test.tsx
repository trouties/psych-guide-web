import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import NormGradientScale from '@/components/NormGradientScale';
import { questionnaires } from '@/data/registry';
import type { Questionnaire } from '@/types/questionnaire';

function get(id: string): Questionnaire {
  const q = questionnaires.find((x) => x.id === id);
  if (!q) throw new Error(`questionnaire not found: ${id}`);
  return q;
}

describe('NormGradientScale (norm gradient scale: questionnaires with norms, e.g. PSWQ)', () => {
  it('PSWQ score 36: thumb at (36-16)/64 = 31.25%, hits "typical adult range" band', () => {
    const { container } = render(
      <NormGradientScale q={get('pswq')} dimKey="total" score={36} dimName="焦虑" />,
    );
    const thumb = container.querySelector<HTMLElement>('.gs-thumb');
    expect(thumb?.style.getPropertyValue('--gs-pos')).toBe('0.3125');
    // interpretation panel comes from the norm-derived band (34–45 → typical)
    expect(screen.getByText(/一般人群典型范围|Typical adult range/)).toBeInTheDocument();
  });

  it('renders three norm reference bands, group names visible', () => {
    const { container } = render(<NormGradientScale q={get('pswq')} dimKey="total" score={36} />);
    const bands = container.querySelectorAll('.gs-ref-band');
    expect(bands).toHaveLength(3);
    // general population reference band: p25=34 → (34-16)/64 = 28.13%, width (50-34)/64 = 25%
    const first = bands[0] as HTMLElement;
    expect(first.style.left).toBe('28.13%');
    expect(first.style.width).toBe('25.00%');
  });

  it('track endpoints are the actual score range bounds (16 / 80)', () => {
    render(<NormGradientScale q={get('pswq')} dimKey="total" score={36} />);
    expect(screen.getByText('16')).toBeInTheDocument();
    expect(screen.getByText('80')).toBeInTheDocument();
  });

  it('score 60 (above GAD group p25) → hits top band, thumb at 68.75%', () => {
    const { container } = render(
      <NormGradientScale q={get('pswq')} dimKey="total" score={60} dimName="焦虑" />,
    );
    const thumb = container.querySelector<HTMLElement>('.gs-thumb');
    expect(thumb?.style.getPropertyValue('--gs-pos')).toBe('0.6875');
    expect(screen.getByText(/与广泛性焦虑人群相当|Generalised Anxiety range/)).toBeInTheDocument();
  });

  it('questionnaire / dimension without norms renders null (caller falls back to band strip)', () => {
    const { container } = render(<NormGradientScale q={get('phq-9')} dimKey="total" score={5} />);
    expect(container.firstChild).toBeNull();
  });
});

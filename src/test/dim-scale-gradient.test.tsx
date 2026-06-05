import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import DimScale from '@/components/DimScale';
import { makeValidQuestionnaire } from '@/test/fixtures';
import type { Questionnaire } from '@/types/questionnaire';

/**
 * DimScale visualisation selection logic (pure props, no router/registry):
 *   has norms → NormGradientScale; single band / no bands (bands ≤ 1) → GradientScale (.gs-track);
 *   multiple bands → BandScale (.bs-seg). Synthetic questionnaires cover both the single-band and multi-band branches.
 */

/** Replaces the fixture questionnaire's total with a single Band → triggers GradientScale (gradient track) instead of a segmented bar. */
function singleBandQuestionnaire(): Questionnaire {
  const base = makeValidQuestionnaire();
  return {
    ...base,
    interpretation: {
      ...base.interpretation,
      total: [
        {
          min: 0,
          max: 2,
          severity: 'all',
          label: { 'zh-CN': '连续区间', en: 'Continuous' },
          description: { 'zh-CN': '无分段', en: 'No bands' },
        },
      ],
    },
  };
}

describe('single-band dimension uses gradient track (GradientScale), not segmented bar', () => {
  it('single-band dimension renders .gs-track and does not render segmented .bs-seg', () => {
    const q = singleBandQuestionnaire();
    const { container } = render(<DimScale q={q} dimKey="total" score={1} dimName="总分" />);
    expect(container.querySelector('.gs-track'), 'should be gradient track').toBeTruthy();
    expect(container.querySelector('.bs-seg'), 'should not be segmented bar').toBeNull();
  });

  it('multi-band dimension renders segmented bar .bs-seg and does not render gradient track', () => {
    const q = makeValidQuestionnaire(); // fixture questionnaire s1 has two bands
    const { container } = render(<DimScale q={q} dimKey="s1" score={2} dimName="维度一" />);
    expect(container.querySelector('.bs-seg'), 'should be segmented bar').toBeTruthy();
    expect(container.querySelector('.gs-track'), 'should not be gradient track').toBeNull();
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import GradientScale from '@/components/GradientScale';

const BASE = {
  score: 30,
  position: 0.78,
  lowLabel: '0%',
  highLabel: '100%',
};

describe('GradientScale (gradient bar: result color bar for non-segmented scales)', () => {
  it('thumb sits at the percentage position corresponding to position, color is the interpolated color for that position', () => {
    const { container } = render(<GradientScale {...BASE} />);
    const thumb = container.querySelector<HTMLElement>('.gs-thumb');
    expect(thumb).not.toBeNull();
    // Position is passed via --gs-pos (0..1); left-offset clamping is done in CSS; 0.78 → 78%.
    expect(thumb?.style.getPropertyValue('--gs-pos')).toBe('0.78');
    // 0.78 * 5 = 3.9 → sev-3 and sev-4 blended at 90%
    expect(thumb?.style.getPropertyValue('--seg-solid')).toBe(
      'color-mix(in srgb, var(--sev-4) 90%, var(--sev-3))',
    );
  });

  it('out-of-range position is clamped to [0, 1]', () => {
    const { container } = render(<GradientScale {...BASE} position={1.4} />);
    const thumb = container.querySelector<HTMLElement>('.gs-thumb');
    // Out-of-range position clamped to 1; CSS clamp upper bound 100%-2px keeps the bar from overflowing the right edge (still visually flush right).
    expect(thumb?.style.getPropertyValue('--gs-pos')).toBe('1');
    expect(thumb?.style.getPropertyValue('--seg-solid')).toBe('var(--sev-5)');
  });

  it('track has meter semantics: aria-valuenow is the position percentage, aria-valuetext is the meaning label', () => {
    render(<GradientScale {...BASE} dimName="压力" label="第 78 百分位" />);
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuenow', '78');
    expect(meter).toHaveAttribute('aria-valuetext', '第 78 百分位');
    expect(meter).toHaveAttribute('aria-label', '压力');
  });

  it('title row: dimension name + score / max; when max is omitted only the score is shown', () => {
    const { rerender } = render(<GradientScale {...BASE} dimName="压力" max={40} />);
    expect(screen.getByText('压力')).toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();
    expect(screen.getByText(/\/ 40/)).toBeInTheDocument();

    rerender(<GradientScale {...BASE} dimName="压力" />);
    expect(screen.queryByText(/\/ 40/)).not.toBeInTheDocument();
  });

  it('both anchor labels are rendered below the track', () => {
    render(<GradientScale {...BASE} lowLabel="较低" highLabel="较高" />);
    expect(screen.getByText('较低')).toBeInTheDocument();
    expect(screen.getByText('较高')).toBeInTheDocument();
  });

  it('norm reference bands: interval bar and median tick are rendered at the correct positions, group name is visible', () => {
    const { container } = render(
      <GradientScale
        {...BASE}
        refBands={[
          { label: '一般人群', from: 0.28125, to: 0.53125, mid: 0.40625 },
          { label: '广泛性焦虑', from: 0.65625, to: 0.84375, mid: 0.75 },
        ]}
        refCaption="参考带为各人群第 25–75 百分位,刻度为中位数。"
      />,
    );
    const bands = container.querySelectorAll<HTMLElement>('.gs-ref-band');
    expect(bands).toHaveLength(2);
    expect(bands[0]?.style.left).toBe('28.13%');
    expect(bands[0]?.style.width).toBe('25.00%');
    const mids = container.querySelectorAll<HTMLElement>('.gs-ref-mid');
    expect(mids[0]?.style.left).toBe('40.63%');
    expect(screen.getByText('一般人群')).toBeInTheDocument();
    expect(screen.getByText(/25–75 百分位/)).toBeInTheDocument();

    // Caption centered on each group's median tick
    const caps = container.querySelectorAll<HTMLElement>('.gs-ref-cap');
    expect(caps[0]?.style.left).toBe('40.63%');
    expect(caps[1]?.style.left).toBe('75.00%');
  });

  it('when refBands is omitted or empty, no reference-band container is rendered', () => {
    const { container, rerender } = render(<GradientScale {...BASE} />);
    expect(container.querySelector('.gs-refs')).toBeNull();
    rerender(<GradientScale {...BASE} refBands={[]} />);
    expect(container.querySelector('.gs-refs')).toBeNull();
  });

  it('meaning panel: label renders as a colored pill, description as body text; when both are omitted no panel is rendered', () => {
    const { container, rerender } = render(
      <GradientScale {...BASE} label="第 78 百分位" description="高于约 78% 的常模人群。" />,
    );
    expect(screen.getByText('第 78 百分位')).toBeInTheDocument();
    expect(screen.getByText('高于约 78% 的常模人群。')).toBeInTheDocument();
    // Meaning panel reuses BandScale's .bs-desc class (shared visual framework), color is the interpolated value
    const desc = container.querySelector<HTMLElement>('.bs-desc');
    expect(desc?.style.getPropertyValue('--seg-on')).toBe(
      'color-mix(in srgb, var(--sev-4-on) 90%, var(--sev-3-on))',
    );

    rerender(<GradientScale {...BASE} />);
    expect(container.querySelector('.bs-desc')).toBeNull();
  });
});

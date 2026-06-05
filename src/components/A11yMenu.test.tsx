import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import A11yMenu from '@/components/A11yMenu';
import i18n from '@/i18n';

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.cvd;
  delete document.documentElement.dataset.cues;
});

describe('A11yMenu (accessibility menu: color-vision + structural cues)', () => {
  it('clicking the trigger opens the panel and shows two independent toggles', async () => {
    const user = userEvent.setup();
    render(<A11yMenu />);

    const trigger = screen.getByRole('button', { name: i18n.t('a11y.label') });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    expect(
      screen.getByRole('group', { name: i18n.t('a11y.colorVision.label') }),
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: i18n.t('a11y.cues.label') })).toBeInTheDocument();
  });

  it('toggling color-vision: writes <html data-cvd> and localStorage, aria-pressed follows', async () => {
    const user = userEvent.setup();
    render(<A11yMenu />);
    await user.click(screen.getByRole('button', { name: i18n.t('a11y.label') }));

    const assistBtn = screen.getByRole('button', { name: i18n.t('a11y.colorVision.assist') });
    expect(assistBtn.getAttribute('aria-pressed')).toBe('false');
    await user.click(assistBtn);

    expect(document.documentElement.dataset.cvd).toBe('assist');
    expect(localStorage.getItem('pg.cvd')).toBe('assist');
    expect(assistBtn.getAttribute('aria-pressed')).toBe('true');
    // The other toggle is unaffected (the two toggles are independent)
    expect(document.documentElement.dataset.cues).toBe('off');
  });

  it('toggling structural cues: writes <html data-cues> and localStorage, independent of color-vision', async () => {
    const user = userEvent.setup();
    render(<A11yMenu />);
    await user.click(screen.getByRole('button', { name: i18n.t('a11y.label') }));

    const onBtn = screen.getByRole('button', { name: i18n.t('a11y.cues.on') });
    await user.click(onBtn);

    expect(document.documentElement.dataset.cues).toBe('on');
    expect(localStorage.getItem('pg.cues')).toBe('on');
    expect(onBtn.getAttribute('aria-pressed')).toBe('true');
    // Color-vision stays at default (the two toggles are independent)
    expect(document.documentElement.dataset.cvd).toBe('standard');
    expect(localStorage.getItem('pg.cvd')).toBeNull();
  });

  it('Esc closes the panel', async () => {
    const user = userEvent.setup();
    render(<A11yMenu />);
    await user.click(screen.getByRole('button', { name: i18n.t('a11y.label') }));
    expect(screen.getByRole('dialog', { name: i18n.t('a11y.label') })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: i18n.t('a11y.label') })).toBeNull();
  });
});

describe('A11yMenu desktop panel (absolute, anchored to button)', () => {
  // Desktop: panel stays inside .info-pop, positioned relative to the button, no Portal — close and arrow-aligned.
  it('when open, desktop panel is inside .info-pop, not a full-width panel, no bottom sheet', async () => {
    const user = userEvent.setup();
    const { container } = render(<A11yMenu />);
    await user.click(screen.getByRole('button', { name: i18n.t('a11y.label') }));

    const infoPop = container.querySelector('.info-pop');
    expect(infoPop?.querySelector('.a11y-pop')).not.toBeNull();
    expect(document.querySelector('.a11y-pop--mobile')).toBeNull();
    expect(document.querySelector('.sheet-scrim')).toBeNull();
  });
});

describe('A11yMenu mobile full-width panel (Portal to body, no bottom sheet)', () => {
  const realMatchMedia = window.matchMedia;
  beforeEach(() => {
    // Simulate mobile breakpoint (≤600px): useIsMobile takes the mobile panel branch.
    window.matchMedia = ((query: string) => ({
      matches: /max-width/.test(query),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = realMatchMedia;
  });

  // Mobile panel Portal to body: fixed full-width panel positioned relative to the viewport, equal margins, no overflow.
  // No bottom sheet (user's finger doesn't have to reach the bottom of the screen).
  it("when open, full-width panel is Portal'd to body and no bottom sheet is rendered", async () => {
    const user = userEvent.setup();
    render(<A11yMenu />);
    await user.click(screen.getByRole('button', { name: i18n.t('a11y.label') }));

    const pop = document.querySelector('.a11y-pop--mobile');
    expect(pop).not.toBeNull();
    expect(pop?.parentElement).toBe(document.body);
    expect(document.querySelector('.sheet-scrim')).toBeNull();
  });
});

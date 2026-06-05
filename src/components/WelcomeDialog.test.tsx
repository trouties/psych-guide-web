import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WelcomeDialog from '@/components/WelcomeDialog';
import i18n from '@/i18n';

// Test at mobile breakpoint: useIsMobile=true → ModalShell takes the Portal float branch,
// open=false cleanly unmounts, dialog role is explicitly queryable, behaviour is deterministic.
const realMatchMedia = window.matchMedia;
beforeEach(() => {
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
  document.body.style.overflow = '';
});

describe('WelcomeDialog', () => {
  it('renders nothing when open=false', () => {
    render(<WelcomeDialog open={false} onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText(i18n.t('welcome.title'))).toBeNull();
  });

  it('renders title / lede / privacy row / risk row / start button when open', () => {
    render(<WelcomeDialog open onClose={() => {}} />);
    expect(screen.getByText(i18n.t('welcome.title'))).toBeInTheDocument();
    expect(screen.getByText(i18n.t('welcome.lede'))).toBeInTheDocument();
    expect(screen.getByText(i18n.t('privacy.line'))).toBeInTheDocument();
    expect(screen.getByText(i18n.t('welcome.risk'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: i18n.t('welcome.start') })).toBeInTheDocument();
  });

  it('initial focus lands on the "Start" button when opened', () => {
    render(<WelcomeDialog open onClose={() => {}} />);
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: i18n.t('welcome.start') }),
    );
  });

  it('clicking "Start" triggers onClose', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<WelcomeDialog open onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: i18n.t('welcome.start') }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('clicking the close X triggers onClose (backdrop and X share the same label; scope query to panel)', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<WelcomeDialog open onClose={onClose} />);
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: i18n.t('common.close') }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

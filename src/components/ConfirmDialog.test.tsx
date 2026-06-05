import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ConfirmDialog from '@/components/ConfirmDialog';
import i18n from '@/i18n';

const baseProps = {
  title: '删除记录',
  message: '确定要删除这条记录吗？',
  confirmLabel: '删除',
  cancelLabel: '取消',
};

afterEach(() => {
  document.body.style.overflow = '';
});

describe('ConfirmDialog desktop (native <dialog>, unchanged behavior)', () => {
  // happy-dom defaults to desktop viewport width, useIsMobile=false → takes the native dialog branch.
  it('when open, renders native .confirm-dialog, no mobile frosted-glass panel', () => {
    const { container } = render(
      <ConfirmDialog open onConfirm={() => {}} onCancel={() => {}} {...baseProps} />,
    );
    expect(container.querySelector('.confirm-dialog')).not.toBeNull();
    // Desktop does not use the Portal panel template
    expect(document.querySelector('.pop-confirm')).toBeNull();
    expect(document.querySelector('.pop-scrim')).toBeNull();
  });
});

describe('ConfirmDialog mobile (Portal frosted-glass panel, reusing .ipop template + modal layer)', () => {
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

  it("when open, modal panel is Portal'd to body, reuses .ipop template, no native dialog", () => {
    render(<ConfirmDialog open onConfirm={() => {}} onCancel={() => {}} {...baseProps} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog.classList.contains('ipop')).toBe(true);
    expect(dialog.classList.contains('pop-confirm')).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    // The whole panel (including overlay) is Portal'd to body
    expect(document.querySelector('.pop-scrim')?.parentElement).toBe(document.body);
    // No longer uses the desktop native dialog
    expect(document.querySelector('.confirm-dialog')).toBeNull();
  });

  it('open=false renders no panel', () => {
    render(<ConfirmDialog open={false} onConfirm={() => {}} onCancel={() => {}} {...baseProps} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('.pop-scrim')).toBeNull();
  });

  it('clicking confirm / cancel triggers the respective callback', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog open onConfirm={onConfirm} onCancel={onCancel} {...baseProps} />);

    await user.click(screen.getByRole('button', { name: baseProps.confirmLabel }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: baseProps.cancelLabel }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('Esc triggers cancel', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<ConfirmDialog open onConfirm={() => {}} onCancel={onCancel} {...baseProps} />);

    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('clicking the overlay triggers cancel', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<ConfirmDialog open onConfirm={() => {}} onCancel={onCancel} {...baseProps} />);

    await user.click(screen.getByRole('button', { name: i18n.t('common.close') }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('accepts a custom icon without errors (default is Trash2)', async () => {
    const { ShieldCheck } = await import('lucide-react');
    render(
      <ConfirmDialog
        open
        icon={ShieldCheck}
        onConfirm={() => {}}
        onCancel={() => {}}
        {...baseProps}
      />,
    );
    expect(screen.getByRole('dialog')).not.toBeNull();
  });

  it('when opened, focus lands on "cancel" (safe default for destructive actions) and background scroll is locked', () => {
    const { rerender } = render(
      <ConfirmDialog open onConfirm={() => {}} onCancel={() => {}} {...baseProps} />,
    );
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: baseProps.cancelLabel }),
    );
    expect(document.body.style.overflow).toBe('hidden');

    // Scroll is restored after closing
    rerender(
      <ConfirmDialog open={false} onConfirm={() => {}} onCancel={() => {}} {...baseProps} />,
    );
    expect(document.body.style.overflow).toBe('');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App, { WELCOME_SEEN_KEY, WELCOME_VERSION } from '@/App';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import i18n from '@/i18n';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';
import { StorageProvider } from '@/storage/StorageProvider';

// Mobile breakpoint: ModalShell takes the Portal overlay branch; open=false cleanly unmounts → presence of copy can be used to determine whether the dialog is shown.
const realMatchMedia = window.matchMedia;
beforeEach(() => {
  localStorage.clear();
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
  localStorage.clear();
  document.body.style.overflow = '';
});

function renderAt(initialPath: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <App />,
        children: [
          { index: true, element: <div>home</div> },
          { path: 'q/:id/answer', element: <div>answer</div> },
        ],
      },
    ],
    { initialEntries: [initialPath] },
  );
  return render(
    <StorageProvider store={new InMemoryHistoryStore()} draftStore={new InMemoryDraftStore()}>
      <RouterProvider router={router} />
    </StorageProvider>,
  );
}

const title = () => i18n.t('welcome.title');

describe('first-visit welcome dialog wiring', () => {
  it('first visit (no marker) on a normal page shows the dialog', () => {
    renderAt('/');
    expect(screen.getByText(title())).toBeInTheDocument();
  });

  it('first visit on the answer page /q/:id/answer does not show the dialog and does not write the marker', () => {
    renderAt('/q/phq-9/answer');
    expect(screen.queryByText(title())).toBeNull();
    expect(localStorage.getItem(WELCOME_SEEN_KEY)).toBeNull();
  });

  it('does not show dialog when the current version has already been seen', () => {
    localStorage.setItem(WELCOME_SEEN_KEY, WELCOME_VERSION);
    renderAt('/');
    expect(screen.queryByText(title())).toBeNull();
  });

  it('clicking "Start" closes the dialog and writes the marker', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByRole('button', { name: i18n.t('welcome.start') }));
    expect(screen.queryByText(title())).toBeNull();
    expect(localStorage.getItem(WELCOME_SEEN_KEY)).toBe(WELCOME_VERSION);
  });
});

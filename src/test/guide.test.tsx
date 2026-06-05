import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App, { WELCOME_SEEN_KEY, WELCOME_VERSION } from '@/App';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import GuidePage from '@/pages/GuidePage';
import LibraryPage from '@/pages/LibraryPage';
import ScaleIntroPage from '@/pages/ScaleIntroPage';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';
import { StorageProvider } from '@/storage/StorageProvider';

// Consistent with the main-path tests: suppress the async pinyin lazy-load noise.
vi.mock('@/search/pinyin', () => ({ loadPinyin: () => new Promise(() => {}) }));

// This suite focuses on the pre-test guide and is unrelated to the first-visit welcome dialog:
// mark it as seen to prevent the dialog copy ("not a substitute for professional diagnosis",
// which shares a phrase with the guide page) from interfering with assertions.
// localStorage is isolated per test file and does not affect other suites.
beforeEach(() => {
  localStorage.setItem(WELCOME_SEEN_KEY, WELCOME_VERSION);
});

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <App />,
        children: [
          { index: true, element: <LibraryPage /> },
          { path: 'guide', element: <GuidePage /> },
          { path: 'guide/:nodeId', element: <GuidePage /> },
          { path: 'q/:id', element: <ScaleIntroPage /> },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  return render(
    <StorageProvider store={new InMemoryHistoryStore()} draftStore={new InMemoryDraftStore()}>
      <RouterProvider router={router} />
    </StorageProvider>,
  );
}

describe('pre-test guide flow', () => {
  it('library home entry → /guide', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(await screen.findByRole('link', { name: /不知道测哪个|Not sure which/ }));
    expect(
      await screen.findByRole('heading', { name: /你最近比较在意哪方面|What's been on your mind/ }),
    ).toBeInTheDocument();
  });

  it('category → sub-domain → instrument card → intro page', async () => {
    const user = userEvent.setup();
    renderAt('/guide');
    // Level 1: click the "Mood / Emotions" category
    await user.click(await screen.findByRole('link', { name: /情绪 · 心情/ }));
    // Level 2: click "Low mood"
    await user.click(await screen.findByRole('link', { name: /情绪低落/ }));
    // Level 3: PHQ-9 instrument card appears; click it to go to the intro page
    const phq = await screen.findByRole('link', { name: /PHQ-9/ });
    await user.click(phq);
    // Intro page: "Start" button (or PHQ-9 abbreviation) is visible
    expect(await screen.findByRole('button', { name: /开始作答|Start/ })).toBeInTheDocument();
  });

  it('single-instrument category (somatic complaints) → goes directly to intro page (no single-item list shown)', async () => {
    const user = userEvent.setup();
    renderAt('/guide');
    await user.click(await screen.findByRole('link', { name: /身体反复不适/ }));
    // Goes directly to the PHQ-15 intro page
    expect(await screen.findByText('PHQ-15')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /开始作答|Start/ })).toBeInTheDocument();
  });

  it('"not a substitute for professional diagnosis" notice appears before instrument cards', async () => {
    renderAt('/guide/low-mood');
    expect(
      await screen.findByText(/不能替代专业诊断|not a substitute for professional diagnosis/),
    ).toBeInTheDocument();
  });
});

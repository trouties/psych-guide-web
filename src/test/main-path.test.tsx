import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import AnswerPage from '@/pages/AnswerPage';
import HistoryPage from '@/pages/HistoryPage';
import LibraryPage from '@/pages/LibraryPage';
import ResultPage from '@/pages/ResultPage';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';
import { StorageProvider } from '@/storage/StorageProvider';

// LibraryPage's pinyin enhancement is asynchronously lazy-loaded (pinyin-pro). The main-path tests
// do not care about pinyin, so mock it as never-resolving to avoid async setState noise outside act().
vi.mock('@/search/pinyin', () => ({
  loadPinyin: () => new Promise(() => {}),
}));

function renderApp(store: InMemoryHistoryStore) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <App />,
        children: [
          { index: true, element: <LibraryPage /> },
          { path: 'q/:id', element: <AnswerPage /> },
          { path: 'q/:id/result', element: <ResultPage /> },
          { path: 'history', element: <HistoryPage /> },
        ],
      },
    ],
    { initialEntries: ['/'] },
  );
  return render(
    <StorageProvider store={store} draftStore={new InMemoryDraftStore()}>
      <RouterProvider router={router} />
    </StorageProvider>,
  );
}

describe('answer page option rendering', () => {
  it('R-GPTS (numeric scale + partial anchors): options without anchors render as bare numbers, options with anchors have a numeric prefix', async () => {
    const user = userEvent.setup();
    renderApp(new InMemoryHistoryStore());

    await user.click(await screen.findByRole('link', { name: /R-GPTS/ }));

    const group = await screen.findByRole('radiogroup');
    const radios = within(group).getAllByRole('radio');
    expect(radios).toHaveLength(5);
    // The original (Oxford official PDF) has anchors only at the two ends; 1/2/3 have no label and render as bare numbers.
    const names = radios.map((r) => r.closest('label')?.textContent?.trim());
    expect(names).toEqual([
      expect.stringMatching(/^0\s*·\s*(完全没有|Not at all)$/),
      '1',
      '2',
      '3',
      expect.stringMatching(/^4\s*·\s*(完全如此|Totally)$/),
    ]);
  });

  it('GAD-7 (all anchors): options show only the anchor text with no numeric prefix', async () => {
    const user = userEvent.setup();
    renderApp(new InMemoryHistoryStore());

    await user.click(await screen.findByRole('link', { name: /GAD-7/ }));

    const group = await screen.findByRole('radiogroup');
    const radios = within(group).getAllByRole('radio');
    expect(radios).toHaveLength(4);
    const first = radios[0]?.closest('label')?.textContent?.trim();
    expect(first).toMatch(/^(完全不会|Not at all)$/);
  });
});

describe('main path', () => {
  it('select GAD-7 → answer all → result appears → saved to history', async () => {
    const user = userEvent.setup();
    const store = new InMemoryHistoryStore();
    renderApp(store);

    // 1. Click GAD-7 in the instrument library
    await user.click(await screen.findByRole('link', { name: /GAD-7/ }));

    // 2. Answer each item in turn (7 items, all selecting the first option). Items 1–6 advance automatically
    //    after selection; wait for the radiogroup to switch to the next item (aria-labelledby changes) before answering.
    for (let i = 0; i < 6; i++) {
      const group = await screen.findByRole('radiogroup');
      const before = group.getAttribute('aria-labelledby');
      await user.click(within(group).getAllByRole('radio')[0]!);
      await waitFor(() => {
        expect(screen.getByRole('radiogroup').getAttribute('aria-labelledby')).not.toBe(before);
      });
    }
    // Item 7 (last): selecting does not auto-advance and does not auto-submit
    const last = await screen.findByRole('radiogroup');
    await user.click(within(last).getAllByRole('radio')[0]!);

    // 3. Submit manually
    await user.click(await screen.findByRole('button', { name: /提交|Submit/ }));

    // 4. Result page is visible (all first options selected = score 0)
    expect(await screen.findByText(/结果|Result/)).toBeInTheDocument();

    // 5. Saved to history: store has one gad-7 record
    await waitFor(async () => {
      const recs = await store.byInstrument('gad-7');
      expect(recs).toHaveLength(1);
    });
  });
});

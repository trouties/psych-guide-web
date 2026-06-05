import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { getQuestionnaire } from '@/data/registry';
import { InMemoryDraftStore } from '@/draft/in-memory-draft-store';
import AnswerPage from '@/pages/AnswerPage';
import LibraryPage from '@/pages/LibraryPage';
import ResultPage from '@/pages/ResultPage';
import ScaleIntroPage from '@/pages/ScaleIntroPage';
import { InMemoryHistoryStore } from '@/storage/in-memory-history-store';
import { StorageProvider } from '@/storage/StorageProvider';

vi.mock('@/search/pinyin', () => ({ loadPinyin: () => new Promise(() => {}) }));

// Build a draft with the first n items answered using GAD-7's real itemIds, to avoid hardcoded item number drift.
function makeGad7Draft(n: number) {
  const q = getQuestionnaire('gad-7');
  if (!q) throw new Error('GAD-7 is not registered');
  const answers: Record<string, number> = {};
  for (const it of q.items.slice(0, n)) answers[it.id] = 1;
  const now = new Date().toISOString();
  return {
    instrumentId: 'gad-7',
    instrumentVersion: q.version,
    answers,
    startedAt: now,
    lastSavedAt: now,
  };
}

function renderApp(history: InMemoryHistoryStore, drafts: InMemoryDraftStore, initial = '/') {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <App />,
        children: [
          { index: true, element: <LibraryPage /> },
          { path: 'q/:id', element: <ScaleIntroPage /> },
          { path: 'q/:id/answer', element: <AnswerPage /> },
          { path: 'q/:id/result', element: <ResultPage /> },
        ],
      },
    ],
    { initialEntries: [initial] },
  );
  return render(
    <StorageProvider store={history} draftStore={drafts}>
      <RouterProvider router={router} />
    </StorageProvider>,
  );
}

// Answer the first n GAD-7 items (selecting the first option for each), waiting for the radiogroup to switch after each answer.
async function answerFirst(user: ReturnType<typeof userEvent.setup>, n: number) {
  for (let i = 0; i < n; i++) {
    const group = await screen.findByRole('radiogroup');
    const before = group.getAttribute('aria-labelledby');
    await user.click(within(group).getAllByRole('radio')[0]!);
    await waitFor(() => {
      expect(screen.getByRole('radiogroup').getAttribute('aria-labelledby')).not.toBe(before);
    });
  }
}

describe('answer progress protection', () => {
  it('after answering several items, the draft is persisted with matching answered count', async () => {
    const user = userEvent.setup();
    const drafts = new InMemoryDraftStore();
    renderApp(new InMemoryHistoryStore(), drafts, '/q/gad-7/answer');

    await answerFirst(user, 3); // answer 3 items (cursor lands on item 4)

    await waitFor(async () => {
      const d = await drafts.get('gad-7');
      expect(d).toBeTruthy();
      expect(Object.keys(d!.answers)).toHaveLength(3);
    });
  });

  it('intro page shows resume/restart when a draft exists; resuming preserves answers and jumps to the first unanswered item', async () => {
    const user = userEvent.setup();
    const drafts = new InMemoryDraftStore();
    await drafts.save(makeGad7Draft(2)); // first 2 items answered
    renderApp(new InMemoryHistoryStore(), drafts, '/q/gad-7');

    // Resume section: continue button shows 2/7
    const cont = await screen.findByRole('button', { name: /继续上一次作答|Resume/ });
    expect(cont.textContent).toMatch(/2\s*\/\s*7/);
    expect(screen.getByRole('button', { name: /重新开始|Start over/ })).toBeInTheDocument();

    await user.click(cont);
    // Navigates to the answer page; cursor is on item 3 (first unanswered), progress shows answered 2/7
    expect(await screen.findByText(/已答 2\/7|Answered 2\/7/)).toBeInTheDocument();
  });

  it('"Start over" clears the draft and the answer page begins from scratch', async () => {
    const user = userEvent.setup();
    const drafts = new InMemoryDraftStore();
    await drafts.save(makeGad7Draft(2));
    renderApp(new InMemoryHistoryStore(), drafts, '/q/gad-7');

    await user.click(await screen.findByRole('button', { name: /重新开始|Start over/ }));

    // Draft is cleared
    await waitFor(async () => expect(await drafts.get('gad-7')).toBeUndefined());
    // Answer page starts from 0/7 answered
    expect(await screen.findByText(/已答 0\/7|Answered 0\/7/)).toBeInTheDocument();
  });

  it('draft is cleared after completing submission and reaching the result page', async () => {
    const user = userEvent.setup();
    const drafts = new InMemoryDraftStore();
    renderApp(new InMemoryHistoryStore(), drafts, '/q/gad-7/answer');

    await answerFirst(user, 6);
    const last = await screen.findByRole('radiogroup');
    await user.click(within(last).getAllByRole('radio')[0]!);
    await user.click(await screen.findByRole('button', { name: /提交|Submit/ }));

    expect(await screen.findByText(/结果|Result/)).toBeInTheDocument();
    await waitFor(async () => expect(await drafts.get('gad-7')).toBeUndefined());
  });

  it('draft with mismatched version is treated as invalid: intro page does not show the resume section', async () => {
    const drafts = new InMemoryDraftStore();
    await drafts.save({ ...makeGad7Draft(1), instrumentVersion: 'mismatch-0.0' });
    renderApp(new InMemoryHistoryStore(), drafts, '/q/gad-7');

    // Shows the original "Start" button; does not show "Resume"
    expect(await screen.findByRole('button', { name: /开始作答|^Start$/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /继续上一次作答|Resume/ })).toBeNull();
  });

  it('instrument library shows "in progress" badge for instruments that have a draft', async () => {
    const drafts = new InMemoryDraftStore();
    await drafts.save(makeGad7Draft(1));
    renderApp(new InMemoryHistoryStore(), drafts, '/');

    const badge = await screen.findByText(/作答中|In progress/);
    expect(badge).toBeInTheDocument();
  });
});
